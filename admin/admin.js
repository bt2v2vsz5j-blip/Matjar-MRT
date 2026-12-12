(() => {
'use strict';
const { SUPABASE_URL, SUPABASE_KEY } = window.MRT_CONFIG;
const recoveryMarker = (() => {
  const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
  const query = new URLSearchParams(location.search);
  return hash.get('type') === 'recovery' || query.get('type') === 'recovery';
})();
let recoveryMode = recoveryMarker;
let recoveryViewShown = false;
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + (A.cur || 'أوقية');
const dt = (s) => new Date(s).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short', numberingSystem: 'latn' });
const ST = { new: 'جديد', processing: 'قيد التجهيز', shipped: 'في الطريق', completed: 'مكتمل', cancelled: 'ملغى' };
const A = { user: null, me: null, view: 'dash', cur: 'أوقية', newCount: 0, cats: [] };

function toast(m, bad) { const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.textContent = m; $('#toasts').append(d); setTimeout(() => d.remove(), 2800); }
const modal = (html) => { const m = $('#modal'); m.innerHTML = `<div class="sheet">${html}</div>`; m.hidden = false; };
const closeModal = () => { $('#modal').hidden = true; };
const errMsg = (e) => /row-level security|permission/i.test(e.message) ? 'ليست لديك صلاحية لهذه العملية (للمالك فقط)' : e.message;
function beep() { try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.setValueAtTime(.15, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .6); o.start(); o.stop(c.currentTime + .6); } catch {} }

/* ---------- auth ---------- */
async function boot() {
  const { data: { session }, error: sessionError } = await sb.auth.getSession();
  if (recoveryMode) {
    if (session) passwordRecoveryView();
    else recoveryLinkErrorView(sessionError?.message);
    return;
  }
  if (!session) return loginView();
  A.user = session.user;
  const { data: ok } = await sb.rpc('is_admin');
  if (!ok) return noAccess();
  const { data: me } = await sb.from('admin_users').select('*').eq('user_id', A.user.id).single(); A.me = me;
  const { data: st } = await sb.from('store_settings').select('value').eq('key', 'store').single(); A.cur = st?.value?.currency_ar || 'أوقية';
  const { data: cats } = await sb.from('categories').select('*').order('sort_order'); A.cats = cats || [];
  shell(); go('dash'); subscribe();
}
async function loginView(msg) {
  const { data: has, error: hasError } = await sb.rpc('has_any_admin');
  if (hasError) {
    $('#root').innerHTML = `<div class="login"><div class="box"><h1>تعذر التحقق من إعداد الإدارة</h1><div class="err">${esc(hasError.message)}</div><button class="btn" onclick="location.reload()">إعادة المحاولة</button></div></div>`;
    return;
  }
  let mode = 'login';
  const render = (message = '') => {
    const canBootstrap = !has;
    $('#root').innerHTML = `<div class="login"><div class="box"><img src="../assets/logo.svg" alt=""><h1>لوحة إدارة Matjar-MRT</h1>
    <form class="form" id="lf">
      <label>البريد الإلكتروني<input class="fld" name="e" type="email" required autocomplete="username"></label>
      <label>كلمة المرور<input class="fld" name="p" type="password" required minlength="8" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}"></label>
      ${canBootstrap ? '<label>مفتاح تهيئة المالك<input class="fld" name="k" type="password" autocomplete="off" placeholder="أدخل setup_token الذي حفظته في Supabase"></label><div class="note">هذا المفتاح مطلوب مرة واحدة لمنح أول حساب صلاحية المالك. لا تشاركه مع أحد ولا تضعه في GitHub.</div>' : ''}
      <div id="le">${message ? `<div class="err">${esc(message)}</div>` : ''}</div>
      <button class="btn gold" name="in">${mode === 'login' ? (canBootstrap ? 'تسجيل الدخول وتفعيل المالك' : 'تسجيل الدخول') : 'إنشاء الحساب'}</button>
      ${mode === 'login' ? '<button class="btn line" type="button" id="forgot">نسيت كلمة المرور؟</button>' : ''}
      ${canBootstrap ? `<button class="btn line" type="button" id="switch">${mode === 'login' ? 'إنشاء حساب جديد بدلاً من تسجيل الدخول' : 'لدي حساب بالفعل — تسجيل الدخول'}</button>` : ''}
    </form></div></div>`;
    if (canBootstrap) $('#switch').onclick = () => { mode = mode === 'login' ? 'signup' : 'login'; render(); };
    if (mode === 'login') $('#forgot').onclick = async () => {
      const email = $('#lf').elements.e.value.trim();
      if (!email) { $('#le').innerHTML = '<div class="err">أدخل بريدك الإلكتروني أولاً.</div>'; return; }
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/admin/' });
      $('#le').innerHTML = error ? `<div class="err">${esc(error.message)}</div>` : '<div class="note">أرسلنا رابطاً جديداً. افتحه لتعيين كلمة مرور جديدة، وسيعود بك إلى صفحة الإدارة.</div>';
    };
    $('#lf').onsubmit = async (e) => {
      e.preventDefault();
      const form = e.target, le = $('#le'), btn = form.in;
      const email = form.e.value.trim(), password = form.p.value, setupKey = form.k?.value.trim() || '';
      le.innerHTML = ''; btn.disabled = true;
      try {
        if (mode === 'signup') {
          const { data, error } = await sb.auth.signUp({ email, password });
          if (error) throw error;
          if (!data.session) {
            render('تم إنشاء حساب الدخول. أكّد بريدك الإلكتروني أولاً، ثم ارجع واختر «تسجيل الدخول» لإكمال تفعيل المالك.');
            return;
          }
        } else {
          const { error } = await sb.auth.signInWithPassword({ email, password });
          if (error) throw error;
        }
        const { data: adminExists, error: checkError } = await sb.rpc('has_any_admin');
        if (checkError) throw checkError;
        if (!adminExists) {
          if (!setupKey) throw new Error('أدخل مفتاح تهيئة المالك الذي حفظته في Supabase SQL Editor.');
          const { data: claimed, error: claimError } = await sb.rpc('claim_first_admin', { p_name: 'المالك', p_setup_key: setupKey });
          if (claimError) throw claimError;
          if (!claimed) throw new Error('لم يتم تفعيل صلاحية المالك. تحقق من مفتاح التهيئة.');
        }
        await boot();
      } catch (er) {
        const message = /Invalid login/i.test(er.message) ? 'البريد أو كلمة المرور غير صحيحة. إذا كان الحساب موجوداً، استخدم تسجيل الدخول ولا تنشئ حساباً جديداً.' : er.message;
        le.innerHTML = `<div class="err">${esc(message)}</div>`;
        btn.disabled = false;
      }
    };
  };
  render(msg || '');
}
async function noAccess() {
  $('#root').innerHTML = `<div class="login"><div class="box"><h1>لا تملك صلاحية الإدارة</h1><p style="text-align:center;margin-bottom:14px">هذا الحساب ليس مدير متجر. إذا كنت بصدد تفعيل أول مالك، سجّل الخروج ثم ادخل مع مفتاح التهيئة الصحيح.</p><button class="btn" id="so" style="width:100%">تسجيل الخروج</button></div></div>`;
  $('#so').onclick = async () => { await sb.auth.signOut(); location.reload(); };
}

/* ---------- shell ---------- */
const NAV = [['dash', 'الرئيسية'], ['orders', 'الطلبات'], ['products', 'المنتجات'], ['cats', 'التصنيفات'], ['customers', 'العملاء'], ['zones', 'التوصيل', 1], ['discounts', 'الخصومات', 1], ['settings', 'الإعدادات', 1]];
function shell() {
  const owner = A.me.role === 'owner';
  $('#root').innerHTML = `<div class="app"><aside class="side" id="side"><div class="lg"><img src="../assets/logo.svg" alt=""><span>Matjar-MRT</span></div>
  ${NAV.filter(n => owner || !n[2]).map(([k, l]) => `<button data-v="${k}">${l}${k === 'orders' ? '<span class="bdg" id="nb" hidden>0</span>' : ''}</button>`).join('')}
  <div class="sp"></div><a class="btn line sm" href="../" target="_blank" style="color:#fff;background:#23262b;border:0">عرض المتجر</a><button id="so">تسجيل الخروج</button></aside>
  <main class="main"><div class="top"><button class="btn sm menu" id="mn">☰</button><h2 id="vt"></h2><div id="va"></div></div><div id="vc"></div></main></div>`;
  $('#side').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { go(b.dataset.v); $('#side').classList.remove('open'); } });
  $('#mn').onclick = () => $('#side').classList.toggle('open');
  $('#so').onclick = async () => { await sb.auth.signOut(); location.reload(); };
}
function go(v) {
  A.view = v; document.querySelectorAll('.side [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#vt').textContent = (NAV.find(n => n[0] === v) || [])[1]; $('#va').innerHTML = ''; $('#vc').innerHTML = '<div class="panel">جارٍ التحميل...</div>';
  ({ dash, orders, products, cats, customers, zones, discounts, settings })[v]().catch(e => { $('#vc').innerHTML = `<div class="err">${esc(errMsg(e))}</div>`; });
}
function subscribe() {
  sb.channel('orders-rt').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (p) => {
    A.newCount++; const nb = $('#nb'); if (nb) { nb.hidden = false; nb.textContent = A.newCount; }
    beep(); toast(`طلب جديد ${p.new.order_number} — ${money(p.new.total)}`); if (A.view === 'orders' || A.view === 'dash') go(A.view);
  }).subscribe();
}

/* ---------- dashboard ---------- */
async function dash() {
  const [o, p] = await Promise.all([sb.from('orders').select('id,total,status,created_at').order('created_at', { ascending: false }).limit(5000), sb.from('products').select('id,name_ar,stock,low_stock_threshold,is_active,is_demo')]);
  if (o.error) throw o.error; if (p.error) throw p.error;
  const os = o.data, ps = p.data, by = (s) => os.filter(x => x.status === s).length;
  const sales = os.filter(x => x.status === 'completed').reduce((a, x) => a + Number(x.total), 0);
  const low = ps.filter(x => x.is_active && x.stock > 0 && x.stock <= x.low_stock_threshold), outs = ps.filter(x => x.is_active && x.stock <= 0);
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const k = d.toDateString(); return { l: d.toLocaleDateString('ar-EG', { weekday: 'short' }), n: os.filter(x => new Date(x.created_at).toDateString() === k && x.status !== 'cancelled').length }; });
  const mx = Math.max(1, ...days.map(d => d.n)), demo = ps.filter(x => x.is_demo).length;
  $('#vc').innerHTML = `${demo ? `<div class="note" style="margin-bottom:14px">يوجد ${demo} منتجات تجريبية. استبدلها بمنتجاتك الحقيقية من صفحة المنتجات ثم احذف التجريبية.</div>` : ''}
  <div class="stats"><div class="stat hl"><b>${money(sales)}</b><span>إجمالي المبيعات (الطلبات المكتملة)</span></div><div class="stat"><b>${os.length}</b><span>عدد الطلبات</span></div>
  <div class="stat"><b>${by('new')}</b><span>طلبات جديدة</span></div><div class="stat"><b>${by('processing') + by('shipped')}</b><span>قيد التجهيز / في الطريق</span></div>
  <div class="stat"><b>${by('completed')}</b><span>طلبات مكتملة</span></div><div class="stat"><b>${by('cancelled')}</b><span>طلبات ملغاة</span></div>
  <div class="stat"><b>${ps.filter(x => x.is_active && x.stock > 0).length}</b><span>منتجات متوفرة</span></div><div class="stat"><b>${low.length + outs.length}</b><span>مخزون منخفض / نافد</span></div></div>
  <div class="panel"><h3>الطلبات آخر 7 أيام</h3><div class="bars">${days.map(d => `<div><i style="height:${d.n / mx * 100}%"></i>${d.n}<br>${d.l}</div>`).join('')}</div></div>
  <div class="panel"><h3>تنبيهات المخزون</h3>${low.length + outs.length ? `<table>${[...outs.map(x => [x, 'نفد']), ...low.map(x => [x, 'منخفض'])].map(([x, s]) => `<tr><td>${esc(x.name_ar)}</td><td>${x.stock}</td><td><span class="pill ${s === 'نفد' ? 's-cancelled' : 's-new'}">${s}</span></td></tr>`).join('')}</table>` : 'لا توجد تنبيهات.'}</div>`;
}

/* ---------- orders ---------- */
let OF = 'all';
async function orders() {
  A.newCount = 0; const nb = $('#nb'); if (nb) nb.hidden = true;
  const { data, error } = await sb.from('orders').select('*').order('created_at', { ascending: false }).limit(500); if (error) throw error;
  const list = OF === 'all' ? data : data.filter(x => x.status === OF);
  $('#vc').innerHTML = `<div class="tabs">${['all', ...Object.keys(ST)].map(k => `<button class="${OF === k ? 'on' : ''}" data-f="${k}">${k === 'all' ? 'الكل' : ST[k]} (${k === 'all' ? data.length : data.filter(x => x.status === k).length})</button>`).join('')}</div>
  <div class="panel"><table><tr><th>رقم الطلب</th><th>العميل</th><th>الهاتف</th><th>المنطقة</th><th>الإجمالي</th><th>الدفع</th><th>الحالة</th><th>التاريخ</th></tr>
  ${list.map(o => `<tr class="click" data-id="${o.id}"><td><b>${esc(o.order_number)}</b></td><td>${esc(o.customer_name)}</td><td dir="ltr">${esc(o.customer_phone)}</td><td>${esc(o.zone_name)}</td><td>${money(o.total)}</td><td>${o.payment_status === 'paid' ? 'مدفوع' : 'عند الاستلام'}</td><td><span class="pill s-${o.status}">${ST[o.status]}</span></td><td>${dt(o.created_at)}</td></tr>`).join('') || '<tr><td colspan="8">لا توجد طلبات.</td></tr>'}</table></div>`;
  $('#vc').onclick = (e) => { const f = e.target.closest('[data-f]'); if (f) { OF = f.dataset.f; orders(); return; } const r = e.target.closest('tr[data-id]'); if (r) orderModal(data.find(x => x.id === r.dataset.id)); };
}
async function orderModal(o) {
  const { data: items } = await sb.from('order_items').select('*').eq('order_id', o.id);
  const ph = o.customer_phone.replace(/\D/g, '');
  modal(`<h3>طلب ${esc(o.order_number)}<button class="btn line sm" data-x>✕</button></h3>
  <p><b>${esc(o.customer_name)}</b> — <a href="tel:${esc(ph)}" dir="ltr">${esc(o.customer_phone)}</a> · <a href="https://wa.me/${esc(ph)}" target="_blank" rel="noopener">واتساب</a></p>
  <p>${esc(o.zone_name)} — ${esc(o.address)}</p>${o.note ? `<p class="note">ملاحظة: ${esc(o.note)}</p>` : ''}
  <div class="panel" style="margin-top:10px"><table>${(items || []).map(i => `<tr><td>${esc(i.product_name)} ${[i.size, i.color].filter(Boolean).map(esc).join(' ')}</td><td>× ${i.quantity}</td><td>${money(i.unit_price * i.quantity)}</td></tr>`).join('')}
  <tr><td>المجموع</td><td></td><td>${money(o.subtotal)}</td></tr>${Number(o.discount_amount) ? `<tr><td>خصم ${esc(o.discount_code || '')}</td><td></td><td>− ${money(o.discount_amount)}</td></tr>` : ''}<tr><td>التوصيل</td><td></td><td>${money(o.delivery_fee)}</td></tr><tr><td><b>الإجمالي</b></td><td></td><td><b>${money(o.total)}</b></td></tr></table></div>
  <p>الدفع: ${o.payment_method === 'cod' ? 'عند الاستلام' : 'إلكتروني'} — ${o.payment_status === 'paid' ? 'مدفوع' : 'غير مدفوع'}</p>
  <p style="margin-top:12px"><b>الحالة الحالية:</b> <span class="pill s-${o.status}">${ST[o.status] || o.status}</span></p>
  <div class="tabs" style="margin-top:12px">${({ new: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['completed', 'cancelled'], completed: [], cancelled: [] }[o.status] || []).map(k => `<button data-st="${k}" class="${k === 'cancelled' ? 'btn red sm' : 'btn gold sm'}">${k === 'cancelled' ? 'إلغاء الطلب' : 'نقل إلى: ' + ST[k]}</button>`).join('') || '<span class="note">لا توجد إجراءات أخرى لهذا الطلب.</span>'}</div>
  <button class="btn line sm" onclick="window.print()">طباعة</button>`);
  $('#modal').onclick = async (e) => {
    if (e.target.id === 'modal' || e.target.closest('[data-x]')) return closeModal();
    const b = e.target.closest('[data-st]'); if (!b || b.disabled) return;
    if (b.dataset.st === 'cancelled' && !confirm('إلغاء الطلب وإرجاع الكميات للمخزون؟')) return;
    b.disabled = true;
    const { data, error } = await sb.rpc('admin_update_order_status', {
      p_order_id: o.id, p_new_status: b.dataset.st,
      p_note: b.dataset.st === 'cancelled' ? 'إلغاء من لوحة الإدارة' : null
    });
    if (error) { b.disabled = false; return toast(errMsg(error), true); }
    if (!data?.updated) { b.disabled = false; return toast('لم تتغير حالة الطلب', true); }
    toast('تم تحديث الحالة والمخزون حسب قواعد الطلب'); closeModal(); orders();
  };
}

/* ---------- products ---------- */
async function products() {
  const { data, error } = await sb.from('products').select('*, product_images(id,url,sort_order)').order('created_at', { ascending: false }); if (error) throw error;
  $('#va').innerHTML = `<button class="btn gold" id="np">+ منتج جديد</button> <button class="btn line sm" id="dd">حذف التجريبية</button>`;
  $('#vc').innerHTML = `<div class="panel"><input class="fld" id="ps" placeholder="بحث..." style="margin-bottom:10px"><table><tr><th></th><th>المنتج</th><th>التصنيف</th><th>السعر</th><th>المخزون</th><th>الحالة</th><th></th></tr><tbody id="pt"></tbody></table></div>`;
  const draw = () => { const q = $('#ps').value.toLowerCase(); $('#pt').innerHTML = data.filter(p => p.name_ar.toLowerCase().includes(q)).map(p => { const im = (p.product_images || []).sort((a, b) => a.sort_order - b.sort_order)[0];
    return `<tr><td>${im ? `<img src="${esc(im.url)}" width="40" height="40" style="border-radius:8px;object-fit:cover" alt="">` : ''}</td><td><b>${esc(p.name_ar)}</b>${p.is_demo ? ' <span class="pill">تجريبي</span>' : ''}</td><td>${esc((A.cats.find(c => c.id === p.category_id) || {}).name_ar || '—')}</td>
    <td>${money(p.sale_price ?? p.price)}${p.sale_price ? ` <s>${money(p.price)}</s>` : ''}</td><td>${p.stock <= 0 ? '<span class="pill s-cancelled">نفد</span>' : p.stock <= p.low_stock_threshold ? `<span class="pill s-new">${p.stock}</span>` : p.stock}</td>
    <td><button class="pill ${p.is_active ? 's-completed' : ''}" data-tg="${p.id}">${p.is_active ? 'معروض' : 'موقوف'}</button></td><td><button class="btn line sm" data-ed="${p.id}">تعديل</button> <button class="btn red sm" data-del="${p.id}">حذف</button></td></tr>`; }).join(''); };
  draw(); $('#ps').oninput = draw; $('#np').onclick = () => productForm(null);
  $('#dd').onclick = async () => { if (!confirm('حذف كل المنتجات التجريبية؟')) return; const { error } = await sb.from('products').delete().eq('is_demo', true); if (error) return toast(errMsg(error), true); toast('تم الحذف'); products(); };
  $('#vc').onclick = async (e) => {
    const ed = e.target.closest('[data-ed]'), del = e.target.closest('[data-del]'), tg = e.target.closest('[data-tg]');
    if (ed) productForm(data.find(p => p.id === ed.dataset.ed));
    if (tg) { const p = data.find(x => x.id === tg.dataset.tg); const { error } = await sb.from('products').update({ is_active: !p.is_active }).eq('id', p.id); if (error) return toast(errMsg(error), true); products(); }
    if (del && confirm('حذف المنتج نهائياً؟ (الأفضل إيقافه بدلاً من الحذف)')) { const { error } = await sb.from('products').delete().eq('id', del.dataset.del); if (error) return toast(errMsg(error), true); toast('تم الحذف'); products(); }
  };
}
function productForm(p) {
  const imgs = p ? (p.product_images || []).slice().sort((a, b) => a.sort_order - b.sort_order) : [];
  modal(`<h3>${p ? 'تعديل منتج' : 'منتج جديد'}<button class="btn line sm" data-x>✕</button></h3>
  <form class="form" id="pf"><label>الاسم (عربي)<input class="fld" name="name_ar" required value="${esc(p?.name_ar)}"></label><label>الاسم (فرنسي — اختياري)<input class="fld" name="name_fr" value="${esc(p?.name_fr)}"></label>
  <label>الوصف<textarea class="fld" name="description_ar">${esc(p?.description_ar)}</textarea></label>
  <div class="g2"><label>التصنيف<select class="fld" name="category_id"><option value="">—</option>${A.cats.map(c => `<option value="${c.id}" ${p?.category_id === c.id ? 'selected' : ''}>${esc(c.name_ar)}</option>`).join('')}</select></label>
  <label>الكمية المتاحة<input class="fld" name="stock" type="number" min="0" required value="${p?.stock ?? 0}"></label>
  <label>السعر<input class="fld" name="price" type="number" min="0" step="any" required value="${p?.price ?? ''}"></label><label>سعر الخصم (اختياري)<input class="fld" name="sale_price" type="number" min="0" step="any" value="${p?.sale_price ?? ''}"></label>
  <label>المقاسات (مفصولة بفاصلة)<input class="fld" name="sizes" value="${esc((p?.options?.sizes || []).join(','))}"></label><label>الألوان (مفصولة بفاصلة)<input class="fld" name="colors" value="${esc((p?.options?.colors || []).join(','))}"></label>
  <label>حد تنبيه المخزون<input class="fld" name="low_stock_threshold" type="number" min="0" value="${p?.low_stock_threshold ?? 5}"></label></div>
  <div class="chk"><label><input type="checkbox" name="is_active" ${!p || p.is_active ? 'checked' : ''}> معروض للبيع</label><label><input type="checkbox" name="is_featured" ${p?.is_featured ? 'checked' : ''}> مميز</label><label><input type="checkbox" name="is_bestseller" ${p?.is_bestseller ? 'checked' : ''}> الأكثر مبيعاً</label></div>
  <label>الصور (يمكن اختيار عدة صور)<input class="fld" type="file" id="pfiles" accept="image/*" multiple style="padding-top:9px"></label><div class="imgs" id="pim">${imgs.map(i => `<div><img src="${esc(i.url)}" alt=""><button type="button" data-di="${i.id}">✕</button></div>`).join('')}</div>
  <div id="pe"></div><button class="btn gold" id="psv">حفظ</button></form>`);
  $('#modal').onclick = async (e) => { if (e.target.id === 'modal' || e.target.closest('[data-x]')) return closeModal();
    const di = e.target.closest('[data-di]'); if (di) { const { error } = await sb.from('product_images').delete().eq('id', di.dataset.di); if (error) return toast(errMsg(error), true); di.parentElement.remove(); } };
  $('#pf').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, btn = $('#psv'), pe = $('#pe'); pe.innerHTML = ''; btn.disabled = true; btn.textContent = 'جارٍ الحفظ...';
    const list = (s) => s.split(/[,،]/).map(x => x.trim()).filter(Boolean);
    const row = { name_ar: f.name_ar.value.trim(), name_fr: f.name_fr.value.trim() || null, description_ar: f.description_ar.value.trim() || null, category_id: f.category_id.value || null, stock: +f.stock.value, price: +f.price.value,
      sale_price: f.sale_price.value ? +f.sale_price.value : null, low_stock_threshold: +f.low_stock_threshold.value, options: { sizes: list(f.sizes.value), colors: list(f.colors.value) },
      is_active: f.is_active.checked, is_featured: f.is_featured.checked, is_bestseller: f.is_bestseller.checked, is_demo: false };
    try {
      if (row.sale_price != null && row.sale_price >= row.price) throw new Error('سعر الخصم يجب أن يكون أقل من السعر');
      let id = p?.id;
      if (id) { const { error } = await sb.from('products').update(row).eq('id', id); if (error) throw error; }
      else { const { data, error } = await sb.from('products').insert(row).select('id').single(); if (error) throw error; id = data.id; }
      const files = [...$('#pfiles').files]; let n = imgs.length;
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) throw new Error('الصورة أكبر من 5MB: ' + file.name);
        const path = `${id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${(file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')}`;
        const up = await sb.storage.from('product-images').upload(path, file, { cacheControl: '31536000', contentType: file.type }); if (up.error) throw up.error;
        const url = sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
        const { error } = await sb.from('product_images').insert({ product_id: id, url, sort_order: n++ }); if (error) throw error;
      }
      toast('تم الحفظ'); closeModal(); products();
    } catch (er) { pe.innerHTML = `<div class="err">${esc(errMsg(er))}</div>`; btn.disabled = false; btn.textContent = 'حفظ'; }
  };
}

/* ---------- generic CRUD ---------- */
async function crud({ table, order, cols, fields, title, onSaved }) {
  const { data, error } = await sb.from(table).select('*').order(order, { ascending: order !== 'created_at' }); if (error) throw error;
  $('#va').innerHTML = `<button class="btn gold" id="add">+ إضافة</button>`;
  $('#vc').innerHTML = `<div class="panel"><table><tr>${cols.map(c => `<th>${c[1]}</th>`).join('')}<th></th></tr>${data.map(r => `<tr>${cols.map(c => `<td>${c[2] ? c[2](r[c[0]], r) : esc(r[c[0]])}</td>`).join('')}<td><button class="btn line sm" data-ed="${r.id}">تعديل</button> <button class="btn red sm" data-del="${r.id}">حذف</button></td></tr>`).join('') || `<tr><td colspan="${cols.length + 1}">لا توجد بيانات.</td></tr>`}</table></div>`;
  const form = (r) => {
    modal(`<h3>${title}<button class="btn line sm" data-x>✕</button></h3><form class="form" id="cf">${fields.map(([k, l, type, req]) => type === 'bool' ? `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="${k}" ${r ? (r[k] ? 'checked' : '') : 'checked'}> ${l}</label>` : type === 'datetime' ? `<label>${l}<input class="fld" type="datetime-local" name="${k}" value="${r?.[k] ? new Date(r[k]).toISOString().slice(0, 16) : ''}"></label>` : type === 'select' ? '' : `<label>${l}<input class="fld" name="${k}" type="${type}" ${type === 'number' ? 'step="any"' : ''} ${req ? 'required' : ''} value="${esc(r?.[k] ?? '')}"></label>`).join('')}<div id="ce"></div><button class="btn gold">حفظ</button></form>`);
    $('#modal').onclick = (e) => { if (e.target.id === 'modal' || e.target.closest('[data-x]')) closeModal(); };
    $('#cf').onsubmit = async (e) => { e.preventDefault(); const f = e.target, row = {};
      for (const [k, , type] of fields) row[k] = type === 'bool' ? f[k].checked : type === 'number' ? (f[k].value === '' ? null : +f[k].value) : type === 'datetime' ? (f[k].value ? new Date(f[k].value).toISOString() : null) : (f[k].value.trim() || null);
      const q = r ? sb.from(table).update(row).eq('id', r.id).select() : sb.from(table).insert(row).select(); const { data: d, error } = await q;
      if (error || !d?.length) { $('#ce').innerHTML = `<div class="err">${esc(error ? errMsg(error) : 'لم يتم الحفظ (صلاحية؟)')}</div>`; return; }
      toast('تم الحفظ'); closeModal(); if (onSaved) await onSaved(); go(A.view); };
  };
  $('#add').onclick = () => form(null);
  $('#vc').onclick = async (e) => { const ed = e.target.closest('[data-ed]'), del = e.target.closest('[data-del]');
    if (ed) form(data.find(r => r.id === ed.dataset.ed));
    if (del && confirm('حذف هذا العنصر؟')) { const { error } = await sb.from(table).delete().eq('id', del.dataset.del); if (error) return toast(errMsg(error), true); toast('تم الحذف'); if (onSaved) await onSaved(); go(A.view); } };
}
const cats = () => crud({ table: 'categories', order: 'sort_order', title: 'تصنيف', cols: [['name_ar', 'الاسم'], ['slug', 'المعرّف'], ['is_active', 'مفعل', v => v ? 'نعم' : 'لا']], fields: [['name_ar', 'الاسم (عربي)', 'text', 1], ['name_fr', 'الاسم (فرنسي)', 'text'], ['slug', 'معرّف بالإنجليزية بدون مسافات (مثال: shoes)', 'text', 1], ['sort_order', 'الترتيب', 'number'], ['is_active', 'مفعل', 'bool']], onSaved: async () => { A.cats = (await sb.from('categories').select('*').order('sort_order')).data || []; } });
const zones = () => crud({ table: 'delivery_zones', order: 'sort_order', title: 'منطقة توصيل', cols: [['name_ar', 'المنطقة'], ['fee', 'رسوم التوصيل', v => money(v)], ['free_over', 'مجاني فوق', v => v ? money(v) : '—'], ['is_active', 'مفعلة', v => v ? 'نعم' : 'لا']], fields: [['name_ar', 'اسم المنطقة (عربي)', 'text', 1], ['name_fr', 'الاسم (فرنسي)', 'text'], ['fee', 'رسوم التوصيل', 'number', 1], ['free_over', 'توصيل مجاني للطلبات فوق (اختياري)', 'number'], ['sort_order', 'الترتيب', 'number'], ['is_active', 'مفعلة', 'bool']] });
const discounts = () => crud({ table: 'discounts', order: 'created_at', title: 'كود خصم', cols: [['code', 'الكود'], ['kind', 'النوع', v => v === 'percent' ? 'نسبة %' : 'مبلغ ثابت'], ['value', 'القيمة'], ['used_count', 'الاستخدام'], ['is_active', 'مفعل', v => v ? 'نعم' : 'لا']], fields: [['code', 'الكود (مثال: WELCOME10)', 'text', 1], ['kind', 'النوع: percent أو fixed', 'text', 1], ['value', 'القيمة', 'number', 1], ['min_order', 'الحد الأدنى للطلب', 'number'], ['max_uses', 'أقصى عدد استخدامات (اختياري)', 'number'], ['starts_at', 'يبدأ في', 'datetime'], ['ends_at', 'ينتهي في', 'datetime'], ['is_active', 'مفعل', 'bool']] });

async function customers() {
  const { data, error } = await sb.from('customers').select('*').order('created_at', { ascending: false }).limit(1000); if (error) throw error;
  $('#vc').innerHTML = `<div class="panel"><table><tr><th>الاسم</th><th>الهاتف</th><th>آخر عنوان</th><th>عدد الطلبات</th><th>منذ</th></tr>${data.map(c => `<tr><td>${esc(c.full_name)}</td><td dir="ltr"><a href="https://wa.me/${esc(c.phone)}" target="_blank" rel="noopener">${esc(c.phone)}</a></td><td>${esc(c.last_address)}</td><td>${c.orders_count}</td><td>${dt(c.created_at)}</td></tr>`).join('') || '<tr><td colspan="5">لا يوجد عملاء بعد.</td></tr>'}</table></div>`;
}

async function settings() {
  const { data, error } = await sb.from('store_settings').select('*'); if (error) throw error;
  const S = Object.fromEntries(data.map(r => [r.key, r.value])), st = S.store || {}, cod = S.payment_cod || {}, pol = S.policies || {};
  $('#vc').innerHTML = `<form class="panel form" id="sf"><h3>بيانات المتجر</h3>
  <div class="g2"><label>اسم المتجر<input class="fld" name="name" value="${esc(st.name)}"></label><label>الشعار النصي<input class="fld" name="tagline_ar" value="${esc(st.tagline_ar)}"></label>
  <label>رقم واتساب المتجر (بصيغة دولية بدون +، مثال 222XXXXXXXX)<input class="fld" name="whatsapp" dir="ltr" value="${esc(st.whatsapp)}"></label><label>هاتف الاتصال<input class="fld" name="phone" dir="ltr" value="${esc(st.phone)}"></label>
  <label>البريد<input class="fld" name="email" value="${esc(st.email)}"></label><label>العملة (عربي)<input class="fld" name="currency_ar" value="${esc(st.currency_ar)}"></label><label>رمز العملة (لاتيني)<input class="fld" name="currency_fr" value="${esc(st.currency_fr)}"></label>
  <label>رابط Instagram<input class="fld" name="instagram" dir="ltr" value="${esc(st.instagram)}"></label><label>رابط Facebook<input class="fld" name="facebook" dir="ltr" value="${esc(st.facebook)}"></label></div>
  <h3>الدفع</h3><div class="chk"><label><input type="checkbox" name="cod" ${cod.enabled !== false ? 'checked' : ''}> تفعيل الدفع عند الاستلام</label></div><div class="note">الدفع الإلكتروني غير مفعّل: لم تُربط أي بوابة دفع بعد.</div>
  <h3>السياسات (اتركها فارغة لاستخدام النص الافتراضي)</h3>
  ${[['delivery', 'التوصيل'], ['payment', 'الدفع'], ['returns', 'الاستبدال والإرجاع'], ['privacy', 'الخصوصية']].map(([k, l]) => `<label>${l}<textarea class="fld" name="pol_${k}">${esc(pol[k])}</textarea></label>`).join('')}
  <div id="se"></div><button class="btn gold">حفظ الإعدادات</button></form>`;
  $('#sf').onsubmit = async (e) => { e.preventDefault(); const f = e.target;
    const store = {}; ['name', 'tagline_ar', 'whatsapp', 'phone', 'email', 'currency_ar', 'currency_fr', 'instagram', 'facebook'].forEach(k => store[k] = f[k].value.trim()); store.whatsapp = store.whatsapp.replace(/\D/g, '');
    const policies = {}; ['delivery', 'payment', 'returns', 'privacy'].forEach(k => { if (f['pol_' + k].value.trim()) policies[k] = f['pol_' + k].value.trim(); });
    const rows = [{ key: 'store', value: store }, { key: 'payment_cod', value: { ...cod, enabled: f.cod.checked } }, { key: 'policies', value: policies }];
    const { data: d, error } = await sb.from('store_settings').upsert(rows).select(); if (error || d.length < 3) { $('#se').innerHTML = `<div class="err">${esc(error ? errMsg(error) : 'لم يتم الحفظ')}</div>`; return; }
    A.cur = store.currency_ar || 'أوقية'; toast('تم حفظ الإعدادات'); };
}

function recoveryLinkErrorView(detail = '') {
  recoveryViewShown = true;
  $('#root').innerHTML = `<div class="login"><div class="box"><h1>تعذّر فتح رابط الاستعادة</h1>
    <p style="text-align:center;margin:12px 0">وصلت إلى صفحة الإدارة، لكن جلسة تغيير كلمة المرور لم تصل من Supabase. قد يكون الرابط منتهي الصلاحية أو استُخدم من قبل.</p>
    ${detail ? `<div class="err">${esc(detail)}</div>` : ''}
    <button class="btn gold" id="retryRecovery">إعادة المحاولة</button>
    <button class="btn line" id="backLogin" style="margin-top:8px">العودة إلى تسجيل الدخول</button>
  </div></div>`;
  $('#retryRecovery').onclick = () => location.reload();
  $('#backLogin').onclick = () => { recoveryMode = false; history.replaceState(null, '', location.pathname); loginView(); };
}
function passwordRecoveryView() {
  if (recoveryViewShown && $('#rf')) return;
  recoveryMode = true;
  recoveryViewShown = true;
  $('#root').innerHTML = `<div class="login"><div class="box"><h1>تعيين كلمة مرور جديدة</h1>
    <p style="text-align:center;margin:10px 0">أدخل كلمة مرور جديدة لا تقل عن 8 أحرف.</p>
    <form class="form" id="rf">
      <label>كلمة المرور الجديدة<input class="fld" name="p" type="password" minlength="8" required autocomplete="new-password"></label>
      <label>تأكيد كلمة المرور<input class="fld" name="c" type="password" minlength="8" required autocomplete="new-password"></label>
      <div id="re"></div><button class="btn gold">حفظ كلمة المرور</button>
    </form></div></div>`;
  $('#rf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, p = f.p.value, c = f.c.value, out = $('#re'), btn = f.querySelector('button');
    if (p.length < 8) { out.innerHTML = '<div class="err">كلمة المرور يجب ألا تقل عن 8 أحرف.</div>'; return; }
    if (p !== c) { out.innerHTML = '<div class="err">كلمتا المرور غير متطابقتين.</div>'; return; }
    btn.disabled = true; out.innerHTML = '';
    try {
      const { data: { session }, error: sessionError } = await sb.auth.getSession();
      if (sessionError || !session) throw sessionError || new Error('انتهت جلسة الاستعادة. اطلب رابطاً جديداً.');
      const { error } = await sb.auth.updateUser({ password: p });
      if (error) throw error;
      recoveryMode = false;
      await sb.auth.signOut();
      history.replaceState(null, '', location.pathname);
      loginView('تم تغيير كلمة المرور بنجاح. سجّل الدخول الآن بكلمة المرور الجديدة.');
    } catch (er) {
      out.innerHTML = `<div class="err">${esc(er.message || 'تعذر تحديث كلمة المرور.')}</div>`;
      btn.disabled = false;
    }
  };
}
sb.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') {
    recoveryMode = true;
    passwordRecoveryView();
  }
});
boot();
})();
