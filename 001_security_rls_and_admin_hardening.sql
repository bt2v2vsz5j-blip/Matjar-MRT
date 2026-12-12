-- ============================================================================
-- MATJAR-MRT — Migration 001: Security, RLS Hardening & Audit Infrastructure
-- Safe & Idempotent: Preserves all existing tables, products, customers & orders.
-- Run this in Supabase SQL Editor (Project: tluelnmykdcwpqjkdqdg).
-- ============================================================================

BEGIN;

-- 1. Schema enhancements (non-destructive)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS description_fr text;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS stock_restored boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS orders_idempotency_key_uq
  ON public.orders (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 2. Order status history table
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  old_status text,
  new_status text NOT NULL,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id
  ON public.order_status_history(order_id, created_at DESC);

-- 3. Admin audit logs table
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at
  ON public.admin_audit_logs(created_at DESC);

-- 4. Security helper functions (SECURITY DEFINER with locked search_path)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = auth.uid() AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = auth.uid() AND role = 'owner' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.has_any_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users);
$$;

-- 5. Harden first-owner bootstrap (prevents race conditions & unauthorized claiming)
CREATE OR REPLACE FUNCTION public.claim_first_admin(
  p_name text DEFAULT 'المالك',
  p_setup_key text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_expected_key text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Serialize concurrent bootstrap attempts
  PERFORM pg_advisory_xact_lock(hashtext('matjar_mrt_claim_first_admin'));

  IF EXISTS (SELECT 1 FROM public.admin_users) THEN
    RAISE EXCEPTION 'Owner already exists';
  END IF;

  -- Bootstrap MUST be explicitly provisioned with a secret setup token.
  SELECT value->>'token' INTO v_expected_key
  FROM public.store_settings
  WHERE key = 'setup_token';

  IF v_expected_key IS NULL OR length(trim(v_expected_key)) < 16 THEN
    RAISE EXCEPTION 'Owner bootstrap is disabled: configure a setup_token of at least 16 characters first';
  END IF;
  IF p_setup_key IS NULL OR trim(p_setup_key) <> trim(v_expected_key) THEN
    RAISE EXCEPTION 'Invalid setup key';
  END IF;

  SELECT email INTO v_email FROM auth.users WHERE id = v_uid;

  INSERT INTO public.admin_users (user_id, full_name, role)
  VALUES (v_uid, COALESCE(NULLIF(trim(p_name), ''), 'المالك'), 'owner');

  INSERT INTO public.admin_audit_logs (actor_id, actor_email, action, entity_type, entity_id, details)
  VALUES (v_uid, v_email, 'claim_first_owner', 'admin_users', v_uid::text, jsonb_build_object('role', 'owner'));

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_first_admin(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_first_admin(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_owner() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_any_admin() TO anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_first_admin(text) FROM PUBLIC, anon, authenticated;

-- 6. Enable RLS on all tables
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- 7. Cleanly replace existing policies on all tables (idempotent)
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'admin_users', 'store_settings', 'categories', 'products',
        'product_images', 'delivery_zones', 'discounts', 'customers',
        'orders', 'order_items', 'order_status_history', 'admin_audit_logs'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
  END LOOP;
END $$;

-- admin_users: admins can view own row, owners can manage staff
CREATE POLICY admin_users_select ON public.admin_users
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_owner());

CREATE POLICY admin_users_owner_insert ON public.admin_users
  FOR INSERT TO authenticated
  WITH CHECK (public.is_owner());

CREATE POLICY admin_users_owner_update ON public.admin_users
  FOR UPDATE TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

CREATE POLICY admin_users_owner_delete ON public.admin_users
  FOR DELETE TO authenticated
  USING (public.is_owner() AND user_id <> auth.uid());

-- store_settings: public reads only storefront keys; owner manages all
CREATE POLICY store_settings_public_read ON public.store_settings
  FOR SELECT TO anon, authenticated
  USING (key IN ('store', 'payment_cod', 'policies', 'reviews') OR public.is_admin());

CREATE POLICY store_settings_owner_write ON public.store_settings
  FOR ALL TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- categories: public reads active; admins manage
CREATE POLICY categories_public_read ON public.categories
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY categories_admin_write ON public.categories
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- products: public reads active; admins manage
CREATE POLICY products_public_read ON public.products
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY products_admin_write ON public.products
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- product_images: public reads images of active products; admins manage
CREATE POLICY product_images_public_read ON public.product_images
  FOR SELECT TO anon, authenticated
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id AND p.is_active = true
    )
  );

CREATE POLICY product_images_admin_write ON public.product_images
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- delivery_zones: public reads active; owner manages
CREATE POLICY delivery_zones_public_read ON public.delivery_zones
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY delivery_zones_owner_write ON public.delivery_zones
  FOR ALL TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- discounts: owner only (public validates via check_discount RPC)
CREATE POLICY discounts_owner_all ON public.discounts
  FOR ALL TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- customers: admins read only (writes via create_order RPC)
CREATE POLICY customers_admin_read ON public.customers
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- orders: admins read only; NO direct delete of real orders
CREATE POLICY orders_admin_read ON public.orders
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- order_items: admins read only
CREATE POLICY order_items_admin_read ON public.order_items
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- order_status_history: admins read
CREATE POLICY order_status_history_admin_read ON public.order_status_history
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- admin_audit_logs: admins read, admins insert
CREATE POLICY admin_audit_logs_admin_read ON public.admin_audit_logs
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY admin_audit_logs_admin_insert ON public.admin_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

-- 8. Storage bucket 'product-images' RLS policies
DO $$
BEGIN
  DROP POLICY IF EXISTS "Public read product-images" ON storage.objects;
  DROP POLICY IF EXISTS "Admin upload product-images" ON storage.objects;
  DROP POLICY IF EXISTS "Admin update product-images" ON storage.objects;
  DROP POLICY IF EXISTS "Admin delete product-images" ON storage.objects;
  -- Remove policy names used by the superseded migration set as well.
  DROP POLICY IF EXISTS public_view_product_images ON storage.objects;
  DROP POLICY IF EXISTS admin_upload_product_images ON storage.objects;
  DROP POLICY IF EXISTS admin_update_product_images ON storage.objects;
  DROP POLICY IF EXISTS admin_delete_product_images ON storage.objects;
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Skipping storage.objects policy drop due to privileges';
END $$;

DO $$
BEGIN
  CREATE POLICY "Public read product-images" ON storage.objects
    FOR SELECT TO anon, authenticated
    USING (bucket_id = 'product-images');

  CREATE POLICY "Admin upload product-images" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

  CREATE POLICY "Admin update product-images" ON storage.objects
    FOR UPDATE TO authenticated
    USING (bucket_id = 'product-images' AND public.is_admin())
    WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

  CREATE POLICY "Admin delete product-images" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'product-images' AND public.is_admin());
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Configure storage.objects policies for product-images in Supabase Dashboard if needed';
END $$;

COMMIT;
