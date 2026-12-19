(() => {
'use strict';
const { SUPABASE_URL, SUPABASE_KEY } = window.MRT_CONFIG;
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').trim();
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
  const { data: { session } } = await sb.auth.getSession();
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
  const { data: has } = await sb.rpc('has_any_admin');
  $('#root').innerHTML = `<div class="login"><div class="box"><img src="../assets/logo.svg" alt=""><h1>لوحة إدارة Matjar-MRT</h1>
  <form class="form" id="lf"><label>البريد الإلكتروني<input class="fld" name="e" type="email" required autocomplete="username"></label>
  <label>كلمة المرور<input class="fld" name="p" type="password" required minlength="8" autocomplete="${has ? 'current-password' : 'new-password'}"></label>
  <div id="le">${msg ? `<div class="err">${esc(msg)}</div>` : ''}</div>
  <button class="btn gold" name="in">${has ? 'تسجيل الدخول' : 'إنشاء حساب المالك'}</button>
  ${has ? '' : '<div class="note">لا يوجد مدير بعد. أول حساب يُنشأ هنا يصبح مالك المتجر، ولا يمكن إنشاء مالك آخر بعده.</div>'}</form></div></div>`;
  $('#lf').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, le = $('#le'); le.innerHTML = ''; f.in.disabled = true;
    try {
      if (has) { const { error } = await sb.auth.signInWithPassword({ email: f.e.value.trim(), password: f.p.value }); if (error) throw error; }
      else {
        const { data, error } = await sb.auth.signUp({ email: f.e.value.trim(), password: f.p.value }); if (error) throw error;
        if (!data.session) { le.innerHTML = '<div class="note">تم إنشاء الحساب. افتح رسالة التأكيد في بريدك ثم ارجع وسجّل الدخول هنا لإكمال الإعداد.</div>'; f.in.disabled = false; return; }
        const { error: e2 } = await sb.rpc('claim_first_admin', { p_name: 'المالك' }); if (e2) throw e2;
      }
      boot();
    } catch (er) { le.innerHTML = `<div class="err">${esc(/Invalid login/i.test(er.message) ? 'البريد أو كلمة المرور غير صحيحة' : er.message)}</div>`; f.in.disabled = false; }
  };
}
async function noAccess() {
  const { data: has } = await sb.rpc('has_any_admin');
  if (!has) { const { data } = await sb.rpc('claim_first_admin', { p_name: 'المالك' }); if (data) return boot(); }
  $('#root').innerHTML = `<div class="login"><div class="box"><h1>لا تملك صلاحية الإدارة</h1><p style="text-align:center;margin-bottom:14px">هذا الحساب ليس مدير متجر.</p><button class="btn" id="so" style="width:100%">تسجيل الخروج</button></div></div>`;
  $('#so').onclick = async () => { await sb.auth.signOut(); boot(); };
}

/* ---------- shell ---------- */
const NAV = [['dash', 'الرئيسية'], ['orders', 'الطلبات'], ['products', 'المنتجات'], ['visitors', 'الزائرون', 1], ['cats', 'التصنيفات'], ['customers', 'العملاء'], ['zones', 'التوصيل', 1], ['discounts', 'الخصومات', 1], ['settings', 'الإعدادات', 1]];
function shell() {
  const owner = A.me.role === 'owner';
  $('#root').innerHTML = `<div class="app"><div class="admin-scrim" id="adminScrim"></div><aside class="side" id="side"><div class="lg"><img src="../assets/logo.svg" alt=""><span>Matjar-MRT</span></div>
  ${NAV.filter(n => owner || !n[2]).map(([k, l]) => `<button data-v="${k}">${l}${k === 'orders' ? '<span class="bdg" id="nb" hidden>0</span>' : ''}</button>`).join('')}
  <div class="sp"></div><a class="btn line sm" href="../" target="_blank" style="color:#fff;background:#23262b;border:0">عرض المتجر</a><button id="so">تسجيل الخروج</button></aside>
  <main class="main"><div class="top"><button class="btn sm menu" id="mn">☰</button><h2 id="vt"></h2><div id="va"></div></div><div id="vc"></div></main></div>`;
  const closeAdminMenu=()=>{ $('#side').classList.remove('open'); $('#adminScrim').classList.remove('open'); };
  $('#side').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { go(b.dataset.v); closeAdminMenu(); } });
  $('#adminScrim').onclick=closeAdminMenu;
  $('#mn').onclick = () => { $('#side').classList.toggle('open'); $('#adminScrim').classList.toggle('open',$('#side').classList.contains('open')); };
  $('#so').onclick = async () => { await sb.auth.signOut(); location.reload(); };
}
function go(v) {
  A.view = v; document.querySelectorAll('.side [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#vt').textContent = (NAV.find(n => n[0] === v) || [])[1]; $('#va').innerHTML = ''; $('#vc').innerHTML = '<div class="panel">جارٍ التحميل...</div>';
  ({ dash, orders, products, visitors, cats, customers, zones, discounts, settings })[v]().catch(e => { $('#vc').innerHTML = `<div class="err">${esc(errMsg(e))}</div>`; });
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
// mirrors the transitions enforced by the admin_update_order_status database function
const NEXT = { new: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['completed', 'cancelled'] };
const statusErr = (e) => /unauthorized|permission|JWT/i.test(e.message) ? 'ليست لديك صلاحية، أو انتهت الجلسة. سجّل الدخول من جديد' : /fetch|network|load failed/i.test(e.message) ? 'تعذر الاتصال. تحقق من الإنترنت' : e.message;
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
  <div class="tabs" style="margin-top:12px">${Object.keys(ST).map(k => `<button class="${o.status === k ? 'on' : ''}" data-st="${k}" ${NEXT[o.status]?.includes(k) ? '' : 'disabled'}>${ST[k]}</button>`).join('')}</div>
  <button class="btn line sm" onclick="window.print()">طباعة</button>`);
  let busy = false;
  $('#modal').onclick = async (e) => {
    if (e.target.id === 'modal' || e.target.closest('[data-x]')) return closeModal();
    const b = e.target.closest('[data-st]'); if (!b || b.disabled || busy) return;
    if (b.dataset.st === 'cancelled' && !confirm('إلغاء الطلب وإرجاع الكميات للمخزون؟')) return;
    busy = true; document.querySelectorAll('#modal [data-st]').forEach(x => x.disabled = true);
    const { data, error } = await sb.rpc('admin_update_order_status', { p_order_id: o.id, p_new_status: b.dataset.st });
    if (error) toast(statusErr(error), true); else toast(data?.updated ? 'تم تحديث الحالة' : 'الحالة محدّثة من قبل');
    closeModal(); orders(); // reload either way, so the list shows what the database really holds
  };
}

/* ---------- products ---------- */
async function products() {
  const { data, error } = await sb.from('products').select('*, product_images(id,url,sort_order)').order('created_at', { ascending: false }); if (error) throw error;
  A.brands = [...new Set(data.map(p => p.options?.brand).filter(Boolean))];
  $('#va').innerHTML = `<button class="btn gold" id="np">+ منتج جديد</button> <button class="btn line sm" id="dd">حذف التجريبية</button>`;
  $('#vc').innerHTML = `<div class="panel"><input class="fld" id="ps" placeholder="ابحث عن منتج أو ماركة..." style="margin-bottom:12px"><div class="product-list" id="pt"></div></div>`;
  const draw = () => {
    const q = $('#ps').value.trim().toLowerCase();
    const list = data.filter(p => (p.name_ar + ' ' + (p.options?.brand || '')).toLowerCase().includes(q));
    $('#pt').innerHTML = list.map(p => {
      const im = (p.product_images || []).slice().sort((a,b)=>a.sort_order-b.sort_order)[0];
      return `<article class="product-row" data-product-row="${p.id}">
        <div class="product-row-main">
          <a class="product-row-photo" href="../#/product/${p.id}" target="_blank" rel="noopener" aria-label="عرض المنتج">${im ? `<img src="${esc(im.url)}" alt="">` : '<span>صورة</span>'}</a>
          <div class="product-row-info"><b>${esc(p.name_ar)}</b><small>${esc((A.cats.find(x=>x.id===p.category_id)||{}).name_ar||'بلا تصنيف')} · ${money(p.sale_price ?? p.price)}</small><small>المخزون: ${p.stock} · ${p.is_active?'معروض':'موقوف'} ${p.is_demo?'· تجريبي':''}</small></div>
          <button class="product-row-expand" type="button" data-reveal="${p.id}" aria-label="إظهار الإجراءات">⋯</button>
        </div>
        <div class="product-row-actions">
          <a class="btn line sm" href="../#/product/${p.id}" target="_blank" rel="noopener">عرض كما يراه الزائر</a>
          <button class="btn gold sm" data-ed="${p.id}">تعديل</button>
          <button class="btn line sm" data-tg="${p.id}">${p.is_active?'إخفاء':'عرض'}</button>
          <button class="btn red sm" data-del="${p.id}">حذف</button>
        </div>
      </article>`;
    }).join('') || '<p class="muted">لا توجد منتجات مطابقة.</p>';
  };
  draw(); $('#ps').oninput = draw; $('#np').onclick = () => productForm(null);
  $('#dd').onclick = async () => { if (!confirm('حذف كل المنتجات التجريبية؟')) return; const { error } = await sb.from('products').delete().eq('is_demo', true); if (error) return toast(errMsg(error), true); toast('تم الحذف'); products(); };
  let startX=0,startY=0;
  $('#pt').addEventListener('touchstart',e=>{const row=e.target.closest('.product-row');if(!row)return;startX=e.touches[0].clientX;startY=e.touches[0].clientY;},{passive:true});
  $('#pt').addEventListener('touchend',e=>{const row=e.target.closest('.product-row');if(!row)return;const dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.25){row.classList.toggle('revealed',dx>0);row.querySelector('.product-row-expand')?.setAttribute('aria-expanded',dx>0?'true':'false');}},{passive:true});
  $('#vc').onclick = async (e) => {
    const ed=e.target.closest('[data-ed]'),del=e.target.closest('[data-del]'),tg=e.target.closest('[data-tg]'),rv=e.target.closest('[data-reveal]');
    if(rv){const row=rv.closest('.product-row');row.classList.toggle('revealed');rv.setAttribute('aria-expanded',row.classList.contains('revealed')?'true':'false');}
    if(ed) productForm(data.find(p=>p.id===ed.dataset.ed));
    if(tg){const p=data.find(x=>x.id===tg.dataset.tg);const {error}=await sb.from('products').update({is_active:!p.is_active}).eq('id',p.id);if(error)return toast(errMsg(error),true);toast(p.is_active?'تم إخفاء المنتج':'تم عرض المنتج');products();}
    if(del&&confirm('حذف المنتج نهائياً؟')){const {error}=await sb.from('products').delete().eq('id',del.dataset.del);if(error)return toast(errMsg(error),true);toast('تم الحذف');products();}
  };
}

/* ---------- visitor analytics (owner only) ---------- */
async function visitors() {
  if (A.me?.role !== 'owner') throw new Error('هذه الصفحة متاحة لمالك المتجر فقط');
  let period='today',filter='all',offset=0;
  $('#va').innerHTML=`<div class="visitor-toolbar"><label>الفترة <select class="fld" id="vPeriod"><option value="today">اليوم</option><option value="yesterday">أمس</option><option value="7d">آخر 7 أيام</option><option value="30d">آخر 30 يوماً</option></select></label><button class="btn line sm" id="vRefresh">تحديث</button></div>`;
  $('#vc').innerHTML='<div class="panel">جارٍ تحميل بيانات الزائرين...</div>';
  const duration=s=>{s=Math.max(0,Number(s||0));return s<60?s+' ثانية':Math.floor(s/60)+' د '+(s%60)+' ث';};
  const labels={home:'الرئيسية',shop:'المتجر',product:'صفحة منتج',favorites:'المفضلة',track:'تتبع الطلب',order:'الطلب',policies:'السياسات',account:'الحساب',contact:'التواصل'};
  const load=async()=>{
    $('#vc').innerHTML='<div class="panel">جارٍ تحديث بيانات الزائرين...</div>';
    const {data,error}=await sb.rpc('owner_visitor_overview',{p_period:period,p_filter:filter,p_limit:30,p_offset:offset});
    if(error)throw error;
    const s=data?.summary||{},chart=data?.chart||{},visits=data?.visits||[],top=data?.top_products||[];
    $('#vc').innerHTML=`
      <div class="stats visitor-stats">
        <div class="stat hl"><b>${Number(s.now_count||0)}</b><span>يتصفحون الآن</span></div>
        <div class="stat"><b>${Number(s.total_sessions||0)}</b><span>الزيارات</span></div>
        <div class="stat"><b>${Number(s.unique_visitors||0)}</b><span>زائرون مميزون</span></div>
        <div class="stat"><b>${Number(s.cart_sessions||0)}</b><span>أضافوا للسلة</span></div>
        <div class="stat"><b>${Number(s.ordered_sessions||0)}</b><span>أكملوا طلباً</span></div>
        <div class="stat"><b>${Number(s.conversion_rate||0)}%</b><span>معدل التفاعل</span></div>
        <div class="stat"><b>${duration(s.avg_seconds)}</b><span>متوسط مدة الزيارة</span></div>
      </div>
      <div class="panel"><h3>${esc(chart.title||'حركة الزائرين')}</h3><div class="visitor-chart">${(chart.buckets||[]).map(b=>`<div class="visitor-bar"><b>${Number(b.value||0)}</b><i style="height:${Math.max(3,Number(b.value||0)/Math.max(1,...(chart.buckets||[]).map(x=>Number(x.value||0)))*100)}%"></i><small>${esc(b.label)}</small></div>`).join('')}</div><p class="muted">أعلى فترة: ${esc(chart.peak_label||'—')} · ${Number(chart.peak_value||0)} زيارة</p></div>
      <div class="panel"><h3>المنتجات الأكثر مشاهدة</h3>${top.length?top.map(p=>`<div class="visitor-top"><span>${esc(p.name_ar)}</span><b>${Number(p.views||0)} مشاهدة</b></div>`).join(''):'<p class="muted">لا توجد مشاهدات منتجات في هذه الفترة.</p>'}</div>
      <div class="panel">
        <div class="visitor-list-head"><h3>سجل الزيارات</h3><div class="tabs" id="vFilters">${[['all','الكل'],['now','يتصفحون الآن'],['cart','أضافوا للسلة'],['ordered','طلبوا']].map(([v,l])=>`<button data-vfilter="${v}" class="${filter===v?'on':''}">${l}</button>`).join('')}</div></div>
        <div class="visitor-table-wrap"><table><tr><th>بداية الزيارة</th><th>الجهاز</th><th>الصفحة الأولى</th><th>الصفحات</th><th>المدة</th><th>التفاعل</th><th>المصدر</th></tr>
        ${visits.map(v=>`<tr><td>${dt(v.started_at)}${v.is_now?'<span class="live-dot">نشط</span>':''}</td><td>${({mobile:'هاتف',tablet:'لوحي',desktop:'حاسوب'})[v.device_type]||'غير معروف'}</td><td>${esc(labels[v.entry_path]||v.entry_path||'—')}</td><td>${Number(v.page_views||0)}</td><td>${duration(v.active_seconds)}</td><td>${v.ordered?'طلب':''}${v.added_to_cart?' · سلة':''}${!v.ordered&&!v.added_to_cart?'—':''}</td><td>${esc(v.utm_source||v.referrer_host||'مباشر')}</td></tr>`).join('')||'<tr><td colspan="7">لا توجد زيارات ضمن هذا الاختيار.</td></tr>'}
        </table></div>
        <div class="visitor-pager"><span>${Number(data?.total_filtered||0)} زيارة</span><button class="btn line sm" id="vPrev" ${offset<=0?'disabled':''}>السابق</button><button class="btn line sm" id="vNext" ${offset+visits.length>=Number(data?.total_filtered||0)?'disabled':''}>التالي</button></div>
      </div>`;
    $('#vFilters').onclick=e=>{const b=e.target.closest('[data-vfilter]');if(!b)return;filter=b.dataset.vfilter;offset=0;load().catch(err=>toast(errMsg(err),true));};
    $('#vPrev').onclick=()=>{offset=Math.max(0,offset-30);load().catch(err=>toast(errMsg(err),true));};
    $('#vNext').onclick=()=>{offset+=30;load().catch(err=>toast(errMsg(err),true));};
  };
  $('#vPeriod').onchange=e=>{period=e.target.value;offset=0;load().catch(err=>toast(errMsg(err),true));};
  $('#vRefresh').onclick=()=>load().catch(err=>toast(errMsg(err),true));
  await load();
}

function detectImageColor(file) {
  return new Promise(resolve=>{
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{
      try{
        const canvas=document.createElement('canvas');canvas.width=72;canvas.height=72;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        const side=Math.min(img.naturalWidth,img.naturalHeight),sx=(img.naturalWidth-side)/2,sy=(img.naturalHeight-side)/2;
        ctx.drawImage(img,sx,sy,side,side,0,0,72,72);
        const px=ctx.getImageData(5,5,62,62).data,bins=new Map();let total=0,white=0;
        for(let i=0;i<px.length;i+=4){const r=px[i],g=px[i+1],b=px[i+2],a=px[i+3];if(a<150)continue;const max=Math.max(r,g,b),min=Math.min(r,g,b);if(max>242&&max-min<22){white++;continue;}const key=[Math.round(r/28),Math.round(g/28),Math.round(b/28)].join(',');const item=bins.get(key)||{n:0,r:0,g:0,b:0};item.n++;item.r+=r;item.g+=g;item.b+=b;bins.set(key,item);total++;}
        if(!total){resolve('أبيض');URL.revokeObjectURL(url);return;}
        const best=[...bins.values()].sort((a,b)=>b.n-a.n)[0],r=best.r/best.n,g=best.g/best.n,b=best.b/best.n;
        const mx=Math.max(r,g,b)/255,mn=Math.min(r,g,b)/255,delta=mx-mn,l=(mx+mn)/2,s=delta===0?0:delta/(1-Math.abs(2*l-1));
        let h=0;if(delta){if(mx===r/255)h=60*(((g-b)/255/delta)%6);else if(mx===g/255)h=60*((b-r)/255/delta+2);else h=60*((r-g)/255/delta+4);if(h<0)h+=360;}
        let name;
        if(s<.16)name=l<.16?'أسود':l>.91?'أبيض':l>.68?'رمادي فاتح':l<.34?'رمادي غامق':'رمادي';
        else if(h<15||h>=345)name=l<.34?'عنابي':'أحمر';
        else if(h<38)name=l<.42?'بني':'برتقالي';
        else if(h<58)name=l>.68?'أصفر فاتح':s<.42?'بيج':l<.72?'ذهبي':'أصفر';
        else if(h<82)name='أصفر';
        else if(h<155)name=s<.42?'زيتي':'أخضر';
        else if(h<190)name='تركواز';
        else if(h<250)name=l<.3?'كحلي':l>.7?'سماوي':'أزرق';
        else if(h<300)name='بنفسجي';
        else if(h<345)name=l>.72?'وردي فاتح':'وردي';
        if(white>total*.9&&l>.72)name='أبيض';
        resolve(name||'متعدد الألوان');
      }catch{resolve('');}finally{URL.revokeObjectURL(url);}
    };
    img.onerror=()=>{URL.revokeObjectURL(url);resolve('');};img.src=url;
  });
}
function productForm(p) {
  const imgs = p ? (p.product_images || []).slice().sort((a, b) => a.sort_order - b.sort_order) : [];
  const colorImages = p?.options?.color_images || {};
  const colorsNow = () => {
    const field = $('#pf [name="colors"]');
    return field ? field.value.split(/[,،]/).map(x => x.trim()).filter(Boolean) : (p?.options?.colors || []);
  };
  const imageRow = (url, id, color = '', fileIndex = null) => {
    const choices = colorsNow().map(c => `<option value="${esc(c)}" ${c === color ? 'selected' : ''}>${esc(c)}</option>`).join('');
    return `<div data-image-url="${id ? esc(url) : ''}" ${id ? `data-image-id="${id}"` : ''} ${fileIndex !== null ? `data-file-index="${fileIndex}"` : ''}><img src="${esc(url)}" alt=""><label class="image-color">لون الصورة<select class="fld" data-image-color><option value="">غير مرتبط بلون</option>${choices}</select></label>${id ? `<button type="button" data-di="${id}">✕</button>` : '<small>صورة جديدة</small>'}</div>`;
  };
  const savedColor = (url) => Object.entries(colorImages).find(([, urls]) => Array.isArray(urls) && urls.includes(url))?.[0] || '';
  modal(`<h3>${p ? 'تعديل منتج' : 'منتج جديد'}<button class="btn line sm" data-x>✕</button></h3>
  <form class="form" id="pf"><label>الاسم (عربي)<input class="fld" name="name_ar" required value="${esc(p?.name_ar)}"></label><label>الاسم (فرنسي — اختياري)<input class="fld" name="name_fr" value="${esc(p?.name_fr)}"></label>
  <label>اسم الماركة أو المجموعة (اختياري — مثال: جولدن كوليكشن)<input class="fld" name="brand" list="brandlist" maxlength="60" autocomplete="off" value="${esc(p?.options?.brand)}"><datalist id="brandlist">${(A.brands || []).map(b => `<option value="${esc(b)}">`).join('')}</datalist></label>
  <label>الوصف<textarea class="fld" name="description_ar">${esc(p?.description_ar)}</textarea></label>
  <div class="g2"><label>التصنيف<select class="fld" name="category_id"><option value="">—</option>${A.cats.map(c => `<option value="${c.id}" ${p?.category_id === c.id ? 'selected' : ''}>${esc(c.name_ar)}</option>`).join('')}</select></label>
  <label>الكمية المتاحة<input class="fld" name="stock" type="number" min="0" required value="${p?.stock ?? 0}"></label>
  <label>السعر<input class="fld" name="price" type="number" min="0" step="any" required value="${p?.price ?? ''}"></label><label>سعر الخصم (اختياري)<input class="fld" name="sale_price" type="number" min="0" step="any" value="${p?.sale_price ?? ''}"></label>
  <label>المقاسات (مفصولة بفاصلة)<input class="fld" name="sizes" value="${esc((p?.options?.sizes || []).join(','))}"></label><label>الألوان (مفصولة بفاصلة)<input class="fld" name="colors" value="${esc((p?.options?.colors || []).join(','))}"></label>
  <label>حد تنبيه المخزون<input class="fld" name="low_stock_threshold" type="number" min="0" value="${p?.low_stock_threshold ?? 5}"></label></div>
  <div class="chk"><label><input type="checkbox" name="is_active" ${!p || p.is_active ? 'checked' : ''}> معروض للبيع</label><label><input type="checkbox" name="is_featured" ${p?.is_featured ? 'checked' : ''}> مميز</label><label><input type="checkbox" name="is_bestseller" ${p?.is_bestseller ? 'checked' : ''}> الأكثر مبيعاً</label></div>
  <label>الصور (يمكن اختيار عدة صور)<input class="fld" type="file" id="pfiles" accept="image/*" multiple style="padding-top:9px"></label><p class="muted">يتعرّف المتجر تلقائياً على اللون الغالب في كل صورة ويربطها به. راجع النتيجة وصحّحها عند الحاجة.</p><div class="imgs" id="pim">${imgs.map(i => imageRow(i.url, i.id, savedColor(i.url))).join('')}</div>
  <div id="pe"></div><button class="btn gold" id="psv">حفظ</button></form>`);
  $('#pf [name="colors"]').addEventListener('input', () => {
    const choices = colorsNow();
    $('#pim').querySelectorAll('[data-image-color]').forEach(sel => {
      const current = sel.value;
      sel.innerHTML = '<option value="">غير مرتبط بلون</option>' + choices.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
      if (choices.includes(current)) sel.value = current;
    });
  });
  $('#pfiles').addEventListener('change', async () => {
    $('#pim').querySelectorAll('[data-file-index]').forEach(el => el.remove());
    $('#pim').parentElement.querySelector('.auto-color-note')?.remove();
    const files=[...$('#pfiles').files],detected=await Promise.all(files.map(detectImageColor));
    const field=$('#pf [name="colors"]'),existing=colorsNow(),resolved=detected.map(name=>{
      if(!name)return '';
      return existing.find(c=>norm(c)===norm(name))||name;
    });
    const merged=[...existing];resolved.forEach(name=>{if(name&&!merged.some(c=>norm(c)===norm(name)))merged.push(name);});
    field.value=merged.join(',');field.dispatchEvent(new Event('input',{bubbles:true}));
    files.forEach((file,i)=>$('#pim').insertAdjacentHTML('beforeend',imageRow(URL.createObjectURL(file),null,resolved[i],i)));
    const info=document.createElement('p');info.className='auto-color-note';info.textContent='تم التعرّف المبدئي على ألوان الصور وربطها تلقائياً. راجع أسماء الألوان قبل الحفظ، ويمكنك تعديل أي ربط.';$('#pim').after(info);
  });
  $('#modal').onclick = async (e) => { if (e.target.id === 'modal' || e.target.closest('[data-x]')) return closeModal();
    const di = e.target.closest('[data-di]'); if (di) { const { error } = await sb.from('product_images').delete().eq('id', di.dataset.di); if (error) return toast(errMsg(error), true); di.parentElement.remove(); } };
  $('#pf').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, btn = $('#psv'), pe = $('#pe'); pe.innerHTML = ''; btn.disabled = true; btn.textContent = 'جارٍ الحفظ...';
    const list = (s) => s.split(/[,،]/).map(x => x.trim()).filter(Boolean);
    const colorImages = {};
    $('#pim').querySelectorAll('[data-image-url]:not([data-image-url=""])').forEach(card => {
      const color = card.querySelector('[data-image-color]')?.value;
      if (color) (colorImages[color] ||= []).push(card.dataset.imageUrl);
    });
    const row = { name_ar: f.name_ar.value.trim(), name_fr: f.name_fr.value.trim() || null, description_ar: f.description_ar.value.trim() || null, category_id: f.category_id.value || null, stock: +f.stock.value, price: +f.price.value,
      sale_price: f.sale_price.value ? +f.sale_price.value : null, low_stock_threshold: +f.low_stock_threshold.value, options: (() => { const o = { ...(p?.options || {}), sizes: list(f.sizes.value), colors: list(f.colors.value), color_images: colorImages }, b = f.brand.value.trim().replace(/\s+/g, ' '); if (b) o.brand = b; else delete o.brand; return o; })(),
      is_active: f.is_active.checked, is_featured: f.is_featured.checked, is_bestseller: f.is_bestseller.checked, is_demo: false };
    try {
      if (row.sale_price != null && row.sale_price >= row.price) throw new Error('سعر الخصم يجب أن يكون أقل من السعر');
      let id = p?.id;
      if (id) { const { error } = await sb.from('products').update(row).eq('id', id); if (error) throw error; }
      else { const { data, error } = await sb.from('products').insert(row).select('id').single(); if (error) throw error; id = data.id; }
      const files = [...$('#pfiles').files]; let n = imgs.length;
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.size > 5 * 1024 * 1024) throw new Error('الصورة أكبر من 5MB: ' + file.name);
        const path = `${id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${(file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')}`;
        const up = await sb.storage.from('product-images').upload(path, file, { cacheControl: '31536000', contentType: file.type }); if (up.error) throw up.error;
        const url = sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
        const { error } = await sb.from('product_images').insert({ product_id: id, url, sort_order: n++ }); if (error) throw error;
        const color = $('#pim').querySelector(`[data-file-index="${i}"] [data-image-color]`)?.value;
        if (color) (colorImages[color] ||= []).push(url);
      }
      row.options.color_images = colorImages;
      const { error: mapError } = await sb.from('products').update({ options: row.options }).eq('id', id);
      if (mapError) throw mapError;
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

boot();
})();
