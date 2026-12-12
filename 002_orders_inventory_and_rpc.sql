-- ============================================================================
-- MATJAR-MRT — Migration 002: Orders, Inventory Integrity, Idempotency & RPCs
-- Safe & Idempotent: Preserves all existing data.
-- ============================================================================

BEGIN;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS stock_deducted boolean NOT NULL DEFAULT false;

-- 1. Non-destructive preflight: do not silently drop unknown business triggers.
-- If this guard stops, inspect the listed triggers and remove only a confirmed
-- legacy stock-restoration trigger after taking a database backup.
DO $$
DECLARE
  v_names text;
BEGIN
  -- This named legacy trigger is superseded by admin_update_order_status.
  DROP TRIGGER IF EXISTS orders_lifecycle_trg ON public.orders;

  SELECT string_agg(t.tgname, ', ' ORDER BY t.tgname) INTO v_names
  FROM pg_trigger t
  WHERE t.tgrelid = 'public.orders'::regclass
    AND NOT t.tgisinternal
    AND (t.tgname ILIKE '%stock%' OR t.tgname ILIKE '%cancel%' OR t.tgname ILIKE '%lifecycle%');
  IF v_names IS NOT NULL THEN
    RAISE EXCEPTION 'Potential legacy stock/cancel trigger(s) found on public.orders: %. Review before applying this migration; no triggers were dropped.', v_names;
  END IF;
END $$;

-- 2. Helper: normalize Mauritanian phone digits
CREATE OR REPLACE FUNCTION public.normalize_mr_phone(p_phone text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_digits text;
BEGIN
  v_digits := regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g');
  IF length(v_digits) = 11 AND left(v_digits, 3) = '222' THEN
    RETURN substr(v_digits, 4);
  END IF;
  RETURN v_digits;
END;
$;

ALTER FUNCTION public.norm_phone(text) SET search_path = public;
ALTER FUNCTION public.normalize_mr_phone(text) SET search_path = public;
ALTER FUNCTION public.set_updated_at() SET search_path = public;

-- 3. Server-side discount validation
CREATE OR REPLACE FUNCTION public.check_discount(
  p_code text,
  p_subtotal numeric
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_d public.discounts%ROWTYPE;
  v_disc numeric := 0;
BEGIN
  IF p_code IS NULL OR trim(p_code) = '' THEN
    RETURN jsonb_build_object('valid', false, 'discount', 0, 'message', 'كود غير صالح');
  END IF;

  SELECT * INTO v_d
  FROM public.discounts
  WHERE upper(trim(code)) = upper(trim(p_code))
  LIMIT 1;

  IF NOT FOUND OR NOT v_d.is_active THEN
    RETURN jsonb_build_object('valid', false, 'discount', 0, 'message', 'كود الخصم غير موجود أو غير مفعل');
  END IF;

  IF v_d.starts_at IS NOT NULL AND now() < v_d.starts_at THEN
    RETURN jsonb_build_object('valid', false, 'discount', 0, 'message', 'كود الخصم لم يبدأ بعد');
  END IF;

  IF v_d.ends_at IS NOT NULL AND now() > v_d.ends_at THEN
    RETURN jsonb_build_object('valid', false, 'discount', 0, 'message', 'انتهت صلاحية كود الخصم');
  END IF;

  IF v_d.max_uses IS NOT NULL AND v_d.used_count >= v_d.max_uses THEN
    RETURN jsonb_build_object('valid', false, 'discount', 0, 'message', 'تم استنفاد الحد الأقصى لاستخدام الكود');
  END IF;

  IF v_d.min_order IS NOT NULL AND COALESCE(p_subtotal, 0) < v_d.min_order THEN
    RETURN jsonb_build_object('valid', false, 'discount', 0, 'message', format('الحد الأدنى للطلب %s', v_d.min_order));
  END IF;

  IF v_d.kind = 'percent' THEN
    v_disc := round((COALESCE(p_subtotal, 0) * v_d.value / 100.0)::numeric, 2);
  ELSE
    v_disc := LEAST(COALESCE(p_subtotal, 0), v_d.value);
  END IF;

  v_disc := GREATEST(0, LEAST(v_disc, COALESCE(p_subtotal, 0)));
  RETURN jsonb_build_object('valid', true, 'discount', v_disc, 'message', 'تم تطبيق الخصم');
END;
$$;

-- 4. Atomic, idempotent create_order RPC (all prices, discounts, fees & stock verified in DB)
CREATE OR REPLACE FUNCTION public.create_order(
  p_name text,
  p_phone text,
  p_address text,
  p_zone_id uuid,
  p_payment_method text DEFAULT 'cod',
  p_note text DEFAULT NULL,
  p_discount_code text DEFAULT NULL,
  p_items jsonb DEFAULT '[]'::jsonb,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.orders%ROWTYPE;
  v_phone text := public.normalize_mr_phone(p_phone);
  v_name text := trim(COALESCE(p_name, ''));
  v_addr text := trim(COALESCE(p_address, ''));
  v_zone public.delivery_zones%ROWTYPE;
  v_cod_enabled boolean := true;
  v_subtotal numeric := 0;
  v_discount_amount numeric := 0;
  v_delivery_fee numeric := 0;
  v_total numeric := 0;
  v_disc public.discounts%ROWTYPE;
  v_item jsonb;
  v_pid uuid;
  v_qty integer;
  v_prod public.products%ROWTYPE;
  v_unit_price numeric;
  v_order_id uuid;
  v_order_num text;
  v_cust_id uuid;
BEGIN
  -- 1. Require and serialize idempotency keys to make concurrent retries safe.
  IF p_idempotency_key IS NULL OR length(trim(p_idempotency_key)) < 16 OR length(trim(p_idempotency_key)) > 128 THEN
    RAISE EXCEPTION 'مفتاح الطلب غير صالح. أعد تحميل صفحة إتمام الطلب.';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('matjar_order:' || trim(p_idempotency_key)));
  SELECT * INTO v_existing
    FROM public.orders
    WHERE idempotency_key = trim(p_idempotency_key)
    LIMIT 1;

  IF FOUND THEN
      RETURN jsonb_build_object(
        'id', v_existing.id,
        'order_number', v_existing.order_number,
        'subtotal', v_existing.subtotal,
        'discount_amount', v_existing.discount_amount,
        'delivery_fee', v_existing.delivery_fee,
        'total', v_existing.total,
        'status', v_existing.status,
        'duplicate', true
      );
  END IF;

  -- 2. Input & payment checks
  IF length(v_name) < 2 THEN
    RAISE EXCEPTION 'يرجى إدخال الاسم الكامل';
  END IF;
  IF v_phone !~ '^[234][0-9]{7}$' THEN
    RAISE EXCEPTION 'يرجى إدخال رقم هاتف موريتاني صحيح';
  END IF;
  IF length(v_addr) < 3 THEN
    RAISE EXCEPTION 'يرجى إدخال العنوان';
  END IF;
  IF COALESCE(p_payment_method, 'cod') <> 'cod' THEN
    RAISE EXCEPTION 'الدفع الإلكتروني غير متاح حالياً';
  END IF;

  SELECT COALESCE((value->>'enabled')::boolean, true) INTO v_cod_enabled
  FROM public.store_settings WHERE key = 'payment_cod';
  IF NOT COALESCE(v_cod_enabled, true) THEN
    RAISE EXCEPTION 'الدفع عند الاستلام معطّل حالياً';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'السلة فارغة أو تحتوي على عدد غير صالح من المنتجات';
  END IF;

  -- 3. Delivery zone check
  SELECT * INTO v_zone FROM public.delivery_zones WHERE id = p_zone_id AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'منطقة التوصيل غير صالحة';
  END IF;

  -- 4. Aggregate duplicate product rows, then lock and validate each product once.
  FOR v_item IN
    SELECT jsonb_build_object('product_id', product_id, 'quantity', SUM(quantity)) AS value
    FROM (
      SELECT (value->>'product_id')::uuid AS product_id,
             (value->>'quantity')::integer AS quantity
      FROM jsonb_array_elements(p_items) AS value
    ) AS parsed
    GROUP BY product_id
    ORDER BY product_id
  LOOP
    v_pid := (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;

    IF v_qty IS NULL OR v_qty <= 0 OR v_qty > 99 THEN
      RAISE EXCEPTION 'إجمالي كمية المنتج غير صالح (الحد الأقصى 99)';
    END IF;

    SELECT * INTO v_prod
    FROM public.products
    WHERE id = v_pid
    FOR UPDATE;

    IF NOT FOUND OR NOT v_prod.is_active THEN
      RAISE EXCEPTION 'أحد المنتجات غير متاح حالياً';
    END IF;
    IF v_prod.stock < v_qty THEN
      RAISE EXCEPTION 'الكمية المطلوبة غير متوفرة للمنتج: % (المتوفر: %)', v_prod.name_ar, v_prod.stock;
    END IF;

    v_unit_price := COALESCE(v_prod.sale_price, v_prod.price);
    v_subtotal := v_subtotal + (v_unit_price * v_qty);
  END LOOP;

  -- 5. Server-side discount calculation & lock
  IF p_discount_code IS NOT NULL AND trim(p_discount_code) <> '' THEN
    SELECT * INTO v_disc
    FROM public.discounts
    WHERE upper(trim(code)) = upper(trim(p_discount_code))
    FOR UPDATE;

    IF FOUND AND v_disc.is_active
       AND (v_disc.starts_at IS NULL OR now() >= v_disc.starts_at)
       AND (v_disc.ends_at IS NULL OR now() <= v_disc.ends_at)
       AND (v_disc.max_uses IS NULL OR v_disc.used_count < v_disc.max_uses)
       AND (v_disc.min_order IS NULL OR v_subtotal >= v_disc.min_order) THEN
      IF v_disc.kind = 'percent' THEN
        v_discount_amount := round((v_subtotal * v_disc.value / 100.0)::numeric, 2);
      ELSE
        v_discount_amount := LEAST(v_subtotal, v_disc.value);
      END IF;
      v_discount_amount := GREATEST(0, LEAST(v_discount_amount, v_subtotal));
      UPDATE public.discounts SET used_count = used_count + 1 WHERE id = v_disc.id;
    ELSE
      RAISE EXCEPTION 'كود الخصم غير صالح أو منتهي الصلاحية';
    END IF;
  END IF;

  -- 6. Server-side delivery fee & total
  IF v_zone.free_over IS NOT NULL AND v_subtotal >= v_zone.free_over THEN
    v_delivery_fee := 0;
  ELSE
    v_delivery_fee := v_zone.fee;
  END IF;

  v_total := GREATEST(0, v_subtotal - v_discount_amount + v_delivery_fee);

  -- 7. Upsert customer
  SELECT id INTO v_cust_id FROM public.customers WHERE phone = v_phone LIMIT 1;
  IF FOUND THEN
    UPDATE public.customers
    SET full_name = v_name,
        last_address = v_addr,
        orders_count = orders_count + 1
    WHERE id = v_cust_id;
  ELSE
    INSERT INTO public.customers (full_name, phone, last_address, orders_count)
    VALUES (v_name, v_phone, v_addr, 1)
    RETURNING id INTO v_cust_id;
  END IF;

  -- 8. Generate order number & insert order
  v_order_num := 'MRT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.orders (
    order_number, customer_name, customer_phone, address, zone_id, zone_name,
    subtotal, discount_code, discount_amount, delivery_fee, total,
    payment_method, payment_status, status, note, idempotency_key, stock_restored, stock_deducted
  ) VALUES (
    v_order_num, v_name, v_phone, v_addr, v_zone.id, v_zone.name_ar,
    v_subtotal, NULLIF(trim(COALESCE(p_discount_code, '')), ''), v_discount_amount, v_delivery_fee, v_total,
    'cod', 'unpaid', 'new', NULLIF(trim(COALESCE(p_note, '')), ''), NULLIF(trim(COALESCE(p_idempotency_key, '')), ''), false, true
  )
  RETURNING id INTO v_order_id;

  -- 9. Preserve each cart line, then deduct aggregated quantities exactly once per product.
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) AS value LOOP
    v_pid := (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;
    IF v_qty IS NULL OR v_qty <= 0 OR v_qty > 99 THEN
      RAISE EXCEPTION 'كمية المنتج غير صالحة (الحد الأقصى 99)';
    END IF;

    SELECT * INTO v_prod FROM public.products WHERE id = v_pid;
    IF jsonb_array_length(COALESCE(v_prod.options->'sizes', '[]'::jsonb)) > 0
       AND (NULLIF(trim(COALESCE(v_item->>'size', '')), '') IS NULL
            OR NOT (v_prod.options->'sizes') ? NULLIF(trim(v_item->>'size'), '')) THEN
      RAISE EXCEPTION 'يرجى اختيار مقاس صالح للمنتج: %', v_prod.name_ar;
    END IF;
    IF jsonb_array_length(COALESCE(v_prod.options->'colors', '[]'::jsonb)) > 0
       AND (NULLIF(trim(COALESCE(v_item->>'color', '')), '') IS NULL
            OR NOT (v_prod.options->'colors') ? NULLIF(trim(v_item->>'color'), '')) THEN
      RAISE EXCEPTION 'يرجى اختيار لون صالح للمنتج: %', v_prod.name_ar;
    END IF;
    v_unit_price := COALESCE(v_prod.sale_price, v_prod.price);

    INSERT INTO public.order_items (
      order_id, product_id, product_name, unit_price, quantity, size, color
    ) VALUES (
      v_order_id, v_prod.id, v_prod.name_ar, v_unit_price, v_qty,
      NULLIF(trim(COALESCE(v_item->>'size', '')), ''),
      NULLIF(trim(COALESCE(v_item->>'color', '')), '')
    );
  END LOOP;

  FOR v_item IN
    SELECT jsonb_build_object('product_id', product_id, 'quantity', SUM(quantity)) AS value
    FROM (
      SELECT (value->>'product_id')::uuid AS product_id,
             (value->>'quantity')::integer AS quantity
      FROM jsonb_array_elements(p_items) AS value
    ) AS parsed
    GROUP BY product_id
    ORDER BY product_id
  LOOP
    v_pid := (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;
    UPDATE public.products
    SET stock = stock - v_qty,
        sold_count = COALESCE(sold_count, 0) + v_qty
    WHERE id = v_pid;
  END LOOP;

  -- 10. Record initial status history
  INSERT INTO public.order_status_history (order_id, old_status, new_status, note)
  VALUES (v_order_id, NULL, 'new', 'تم إنشاء الطلب');

  RETURN jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_num,
    'subtotal', v_subtotal,
    'discount_amount', v_discount_amount,
    'delivery_fee', v_delivery_fee,
    'total', v_total,
    'status', 'new',
    'duplicate', false
  );
END;
$$;

-- 5. Safe track_order RPC
CREATE OR REPLACE FUNCTION public.track_order(
  p_number text,
  p_phone text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_num text := upper(trim(COALESCE(p_number, '')));
  v_phone text := public.normalize_mr_phone(p_phone);
  v_o public.orders%ROWTYPE;
  v_items jsonb;
  v_hist jsonb;
BEGIN
  IF v_num = '' OR length(v_phone) < 8 THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_o
  FROM public.orders
  WHERE upper(trim(order_number)) = v_num
    AND public.normalize_mr_phone(customer_phone) = v_phone
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'name', oi.product_name,
    'qty', oi.quantity,
    'price', oi.unit_price,
    'size', oi.size,
    'color', oi.color
  )), '[]'::jsonb) INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_o.id;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'status', h.new_status,
    'note', h.note,
    'at', h.created_at
  ) ORDER BY h.created_at ASC), '[]'::jsonb) INTO v_hist
  FROM public.order_status_history h
  WHERE h.order_id = v_o.id;

  RETURN jsonb_build_object(
    'order_number', v_o.order_number,
    'status', v_o.status,
    'subtotal', v_o.subtotal,
    'discount_amount', v_o.discount_amount,
    'delivery_fee', v_o.delivery_fee,
    'total', v_o.total,
    'zone_name', v_o.zone_name,
    'created_at', v_o.created_at,
    'items', v_items,
    'history', v_hist
  );
END;
$$;

-- 6. Admin order status transition + one-time atomic stock restoration + audit log
CREATE OR REPLACE FUNCTION public.admin_update_order_status(
  p_order_id uuid,
  p_new_status text,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_o public.orders%ROWTYPE;
  v_uid uuid := auth.uid();
  v_email text;
  v_it record;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_new_status NOT IN ('new', 'processing', 'shipped', 'completed', 'cancelled') THEN
    RAISE EXCEPTION 'حالة غير صالحة';
  END IF;

  SELECT * INTO v_o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'الطلب غير موجود';
  END IF;

  IF v_o.status = p_new_status THEN
    RETURN jsonb_build_object('updated', false, 'status', v_o.status);
  END IF;

  -- Explicit state machine: new -> processing/cancelled; processing -> shipped/cancelled;
  -- shipped -> completed/cancelled. Terminal states cannot be reopened.
  IF NOT (
    (v_o.status = 'new' AND p_new_status IN ('processing', 'cancelled')) OR
    (v_o.status = 'processing' AND p_new_status IN ('shipped', 'cancelled')) OR
    (v_o.status = 'shipped' AND p_new_status IN ('completed', 'cancelled'))
  ) THEN
    RAISE EXCEPTION 'انتقال حالة الطلب غير مسموح: % -> %', v_o.status, p_new_status;
  END IF;

  -- Restore stock ONCE ONLY when cancelling
  IF p_new_status = 'cancelled' AND v_o.stock_deducted AND NOT v_o.stock_restored THEN
    FOR v_it IN
      SELECT product_id, quantity
      FROM public.order_items
      WHERE order_id = v_o.id AND product_id IS NOT NULL
    LOOP
      UPDATE public.products
      SET stock = stock + v_it.quantity,
          sold_count = GREATEST(0, COALESCE(sold_count, 0) - v_it.quantity)
      WHERE id = v_it.product_id;
    END LOOP;

    UPDATE public.orders
    SET status = p_new_status,
        payment_status = CASE WHEN p_new_status = 'completed' THEN 'paid' ELSE payment_status END,
        stock_restored = true
    WHERE id = v_o.id;
  ELSE
    UPDATE public.orders
    SET status = p_new_status,
        payment_status = CASE WHEN p_new_status = 'completed' THEN 'paid' ELSE payment_status END
    WHERE id = v_o.id;
  END IF;

  INSERT INTO public.order_status_history (order_id, old_status, new_status, changed_by, note)
  VALUES (v_o.id, v_o.status, p_new_status, v_uid, NULLIF(trim(COALESCE(p_note, '')), ''));

  SELECT email INTO v_email FROM auth.users WHERE id = v_uid;
  INSERT INTO public.admin_audit_logs (actor_id, actor_email, action, entity_type, entity_id, details)
  VALUES (
    v_uid, v_email, 'order_status_changed', 'orders', v_o.order_number,
    jsonb_build_object('old_status', v_o.status, 'new_status', p_new_status, 'stock_restored', (p_new_status = 'cancelled' AND v_o.stock_deducted AND NOT v_o.stock_restored))
  );

  RETURN jsonb_build_object('updated', true, 'status', p_new_status);
END;
$$;

-- 7. Owner staff management RPC
CREATE OR REPLACE FUNCTION public.admin_manage_staff(
  p_action text,
  p_email text DEFAULT NULL,
  p_full_name text DEFAULT NULL,
  p_role text DEFAULT 'staff',
  p_target_user_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_actor_email text;
  v_target_uid uuid;
BEGIN
  IF NOT public.is_owner() THEN
    RAISE EXCEPTION 'Owner permission required';
  END IF;

  SELECT email INTO v_actor_email FROM auth.users WHERE id = v_uid;

  IF p_action = 'add' THEN
    IF p_role NOT IN ('owner', 'staff') THEN
      RAISE EXCEPTION 'Invalid role';
    END IF;
    SELECT id INTO v_target_uid FROM auth.users WHERE lower(email) = lower(trim(p_email)) LIMIT 1;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'لا يوجد مستخدم مسجل بهذا البريد الإلكتروني. يجب أن يسجل المستخدم أولاً ثم يُضاف هنا.';
    END IF;
    INSERT INTO public.admin_users (user_id, full_name, role)
    VALUES (v_target_uid, COALESCE(NULLIF(trim(p_full_name), ''), p_email), p_role)
    ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role, full_name = EXCLUDED.full_name;

    INSERT INTO public.admin_audit_logs (actor_id, actor_email, action, entity_type, entity_id, details)
    VALUES (v_uid, v_actor_email, 'staff_upserted', 'admin_users', v_target_uid::text, jsonb_build_object('email', p_email, 'role', p_role));
    RETURN jsonb_build_object('ok', true);

  ELSIF p_action = 'remove' THEN
    IF p_target_user_id = v_uid THEN
      RAISE EXCEPTION 'لا يمكنك إزالة نفسك';
    END IF;
    DELETE FROM public.admin_users WHERE user_id = p_target_user_id;
    INSERT INTO public.admin_audit_logs (actor_id, actor_email, action, entity_type, entity_id, details)
    VALUES (v_uid, v_actor_email, 'staff_removed', 'admin_users', p_target_user_id::text, '{}'::jsonb);
    RETURN jsonb_build_object('ok', true);
  END IF;

  RAISE EXCEPTION 'Invalid action';
END;
$$;

REVOKE ALL ON FUNCTION public.check_discount(text, numeric) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_order(text, text, text, uuid, text, text, text, jsonb, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_order(text, text, text, uuid, jsonb, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.track_order(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_update_order_status(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_update_order_status(uuid, text, text) FROM anon;
REVOKE ALL ON FUNCTION public.admin_manage_staff(text, text, text, text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_manage_staff(text, text, text, text, uuid) FROM anon;

GRANT EXECUTE ON FUNCTION public.check_discount(text, numeric) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order(text, text, text, uuid, text, text, text, jsonb, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.track_order(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_order_status(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_manage_staff(text, text, text, text, uuid) TO authenticated;

COMMIT;
