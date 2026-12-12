(() => {
'use strict';
const { SUPABASE_URL, SUPABASE_KEY } = window.MRT_CONFIG;
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const AL = {
  ar: {
    title: 'لوحة إدارة Matjar-MRT', email: 'البريد الإلكتروني', pass: 'كلمة المرور', setupKey: 'مفتاح الإعداد (إن وُجد)',
    login: 'تسجيل الدخول', createOwner: 'إنشاء حساب المالك الأول',
    ownerNote: 'لا يوجد مدير بعد. أول حساب يُنشأ هنا يصبح مالك المتجر، ولا يمكن إنشاء مالك آخر بعده.',
    noAccessT: 'لا تملك صلاحية الإدارة', noAccessP: 'هذا الحساب غير مصرح له بالدخول إلى لوحة الإدارة. تواصل مع مالك المتجر.',
    logout: 'تسجيل الخروج', viewStore: 'عرض المتجر', loading: 'جارٍ التحميل...',
    nav: { dash: 'الرئيسية', orders: 'الطلبات', products: 'المنتجات', inventory: 'المخزون', cats: 'التصنيفات', customers: 'العملاء', zones: 'التوصيل', discounts: 'الخصومات', staff: 'الموظفون', logs: 'السجل', settings: 'الإعدادات' },
    st: { new: 'جديد', processing: 'قيد التجهيز', shipped: 'في الطريق', completed: 'مكتمل', cancelled: 'ملغى' },
    exportCsv: 'تصدير CSV', printInv: 'طباعة الفاتورة', confirmCancel: 'هل أنت متأكد من إلغاء الطلب؟ سيتم إرجاع الكميات للمخزون مرة واحدة فقط.',
    saved: 'تم الحفظ بنجاح', deleted: 'تم الحذف', updated: 'تم التحديث', errPerm: 'ليست لديك صلاحية لهذه العملية (للمالك فقط)'
  },
  fr: {
    title: 'Administration Matjar-MRT', email: 'E-mail', pass: 'Mot de passe', setupKey: 'Clé de configuration (si définie)',
    login: 'Connexion', createOwner: 'Créer le compte Propriétaire',
    ownerNote: 'Aucun administrateur configuré. Le premier compte devient propriétaire.',
    noAccessT: 'Accès refusé', noAccessP: 'Ce compte n’a pas les droits d’administration. Contactez le propriétaire.',
    logout: 'Déconnexion', viewStore: 'Voir la boutique', loading: 'Chargement...',
    nav: { dash: 'Tableau de bord', orders: 'Commandes', products: 'Produits', inventory: 'Stock', cats: 'Catégories', customers: 'Clients', zones: 'Livraison', discounts: 'Promos', staff: 'Équipe', logs: 'Journal', settings: 'Paramètres' },
    st: { new: 'Nouvelle', processing: 'En préparation', shipped: 'En route', completed: 'Livrée', cancelled: 'Annulée' },
    exportCsv: 'Exporter CSV', printInv: 'Imprimer Facture', confirmCancel: 'Annuler cette commande ? Le stock sera restauré une seule fois.',
    saved: 'Enregistré', deleted: 'Supprimé', updated: 'Mis à jour', errPerm: 'Permission refusée (Propriétaire uniquement)'
  }
};

const A = { lang: localStorage.getItem('mrt_admin_lang') || 'ar', user: null, me: null, view: 'dash', cur: 'أوقية', newCount: 0, cats: [] };
const t = (k) => AL[A.lang][k] ?? AL.ar[k] ?? k;
const money = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + (A.cur || 'أوقية');
const dt = (s) => new Date(s).toLocaleString(A.lang === 'fr' ? 'fr-FR' : 'ar-EG', { dateStyle: 'short', timeStyle: 'short', numberingSystem: 'latn' });

function toast(m, bad) { const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.textContent = m; $('#toasts').append(d); setTimeout(() => d.remove(), 3000); }
const modal = (html) => { const m = $('#modal'); m.innerHTML = `<div class="sheet">${html}</div>`; m.hidden = false; };
const closeModal = () => { $('#modal').hidden = true; };
const errMsg = (e) => /row-level security|permission|Unauthorized|Owner permission/i.test(e?.message || '') ? t('errPerm') : (e?.message || 'Error');

function beep() {
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain();
    o.connect(g); g.connect(c.destination); o.frequency.value = 880;
    g.gain.setValueAtTime(.15, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .6);
    o.start(); o.stop(c.currentTime + .6);
  } catch {}
}

async function audit(action, entity_type, entity_id, details = {}) {
  try {
    await sb.from('admin_audit_logs').insert({
      actor_id: A.user?.id || null,
      actor_email: A.user?.email || null,
      action,
      entity_type,
      entity_id: entity_id ? String(entity_id) : null,
      details
    });
  } catch {}
}

function downloadCSV(filename, headers, rows) {
  const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '\uFEFF' + [headers.map(escCsv).join(','), ...rows.map(r => r.map(escCsv).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function toWebP(file) {
  if (file.type === 'image/webp' && file.size <= 1.5 * 1024 * 1024) return file;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const max = 1200;
      let w = img.width, h = img.height;
      if (w > max || h > max) {
        if (w >= h) { h = Math.round(h * max / w); w = max; }
        else { w = Math.round(w * max / h); h = max; }
      }
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(img, 0, 0, w, h);
      cv.toBlob((blob) => {
        if (blob) resolve(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' }));
        else resolve(file);
      }, 'image/webp', 0.85);
    };
    img.onerror = () => resolve(file);
    img.src = URL.createObjectURL(file);
  });
}

/* ---------- auth (hardened: no auto-claim in noAccess) ---------- */
async function boot() {
  document.documentElement.lang = A.lang;
  document.documentElement.dir = A.lang === 'ar' ? 'rtl' : 'ltr';
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return loginView();
  A.user = session.user;
  const { data: ok } = await sb.rpc('is_admin');
  if (!ok) return noAccess();
  const { data: me } = await sb.from('admin_users').select('*').eq('user_id', A.user.id).single();
  if (!me) return noAccess();
  A.me = me;
  const { data: st } = await sb.from('store_settings').select('value').eq('key', 'store').single();
  A.cur = A.lang === 'fr' ? (st?.value?.currency_fr || 'MRU') : (st?.value?.currency_ar || 'أوقية');
  const { data: cats } = await sb.from('categories').select('*').order('sort_order');
  A.cats = cats || [];
  shell(); go(A.view || 'dash'); subscribe();
}

async function loginView(msg) {
  const { data: has } = await sb.rpc('has_any_admin');
  $('#root').innerHTML = `<div class="login"><div class="box"><img src="../assets/logo.svg" alt=""><h1>${t('title')}</h1>
  <form class="form" id="lf"><label>${t('email')}<input class="fld" name="e" type="email" required autocomplete="username"></label>
  <label>${t('pass')}<input class="fld" name="p" type="password" required minlength="8" autocomplete="${has ? 'current-password' : 'new-password'}"></label>
  ${has ? '' : `<label>${t('setupKey')}<input class="fld" name="sk" type="password" autocomplete="off"></label>`}
  <div id="le">${msg ? `<div class="err">${esc(msg)}</div>` : ''}</div>
  <button class="btn gold" name="in">${has ? t('login') : t('createOwner')}</button>
  ${has ? '' : `<div class="note">${t('ownerNote')}</div>`}</form></div></div>`;
  $('#lf').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, le = $('#le'); le.innerHTML = ''; f.in.disabled = true;
    try {
      if (has || f.dataset.awaitingConfirmation === '1') {
        const { error } = await sb.auth.signInWithPassword({ email: f.e.value.trim(), password: f.p.value });
        if (error) throw error;
        if (!has) {
          const setupKey = f.sk?.value?.trim() || '';
          if (setupKey.length < 16) throw new Error('أدخل مفتاح التهيئة السري الصحيح (16 حرفاً على الأقل).');
          const { error: e2 } = await sb.rpc('claim_first_admin', { p_name: 'المالك', p_setup_key: setupKey });
          if (e2) throw e2;
        }
      } else {
        const setupKey = f.sk?.value?.trim() || '';
        if (setupKey.length < 16) throw new Error('يجب إدخال مفتاح التهيئة السري (16 حرفاً على الأقل) قبل إنشاء حساب المالك.');
        const { data, error } = await sb.auth.signUp({ email: f.e.value.trim(), password: f.p.value });
        if (error) throw error;
        f.dataset.awaitingConfirmation = '1';
        if (!data.session) {
          f.dataset.awaitingConfirmation = '1';
          f.in.textContent = A.lang === 'fr' ? 'Se connecter après confirmation' : 'تسجيل الدخول بعد تأكيد البريد';
          le.innerHTML = `<div class="note">${A.lang === 'fr' ? 'Compte créé. Confirmez votre e-mail, puis cliquez à nouveau pour vous connecter et activer le propriétaire.' : 'تم إنشاء الحساب. أكّد بريدك الإلكتروني، ثم اضغط الزر مرة أخرى لتسجيل الدخول وتفعيل المالك.'}</div>`;
          f.in.disabled = false; return;
        }
        const { error: e2 } = await sb.rpc('claim_first_admin', { p_name: 'المالك', p_setup_key: setupKey });
        if (e2) throw e2;
      }
      boot();
    } catch (er) {
      le.innerHTML = `<div class="err">${esc(/Invalid login/i.test(er.message) ? (A.lang === 'fr' ? 'E-mail ou mot de passe incorrect' : 'البريد أو كلمة المرور غير صحيحة') : er.message)}</div>`;
      f.in.disabled = false;
    }
  };
}

async function noAccess() {
  $('#root').innerHTML = `<div class="login"><div class="box"><img src="../assets/logo.svg" alt=""><h1>${t('noAccessT')}</h1>
    <p style="text-align:center;margin-bottom:16px;color:var(--muted)">${t('noAccessP')}</p>
    <button class="btn" id="so" style="width:100%">${t('logout')}</button></div></div>`;
  $('#so').onclick = async () => { await sb.auth.signOut(); boot(); };
}

/* ---------- shell ---------- */
const NAV = [
  ['dash', 0], ['orders', 0], ['products', 0], ['inventory', 0], ['cats', 0], ['customers', 0],
  ['zones', 1], ['discounts', 1], ['staff', 1], ['logs', 0], ['settings', 1]
];
function shell() {
  const owner = A.me.role === 'owner';
  const navLabels = t('nav');
  $('#root').innerHTML = `<div class="app"><aside class="side" id="side"><div class="lg"><img src="../assets/logo.svg" alt=""><span>Matjar-MRT</span></div>
  ${NAV.filter(([, own]) => owner || !own).map(([k]) => `<button data-v="${k}">${navLabels[k]}${k === 'orders' ? '<span class="bdg" id="nb" hidden>0</span>' : ''}</button>`).join('')}
  <div class="sp"></div>
  <button id="langSw">${A.lang === 'ar' ? 'Français (FR)' : 'العربية (AR)'}</button>
  <a class="btn line sm" href="../" target="_blank" style="color:#fff;background:rgba(255,255,255,.12);border:0;margin-block:6px">${t('viewStore')}</a>
  <button id="so">${t('logout')}</button></aside>
  <main class="main"><div class="top"><div class="top-l"><button class="btn sm menu" id="mn">☰</button><h2 id="vt"></h2></div><div id="va"></div></div><div id="vc"></div></main></div>`;
  $('#side').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { go(b.dataset.v); $('#side').classList.remove('open'); } });
  $('#mn').onclick = () => $('#side').classList.toggle('open');
  $('#langSw').onclick = () => { A.lang = A.lang === 'ar' ? 'fr' : 'ar'; localStorage.setItem('mrt_admin_lang', A.lang); boot(); };
  $('#so').onclick = async () => { await sb.auth.signOut(); location.reload(); };
}

function go(v) {
  A.view = v;
  document.querySelectorAll('.side [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#vt').textContent = t('nav')[v] || v;
  $('#va').innerHTML = '';
  $('#vc').innerHTML = `<div class="panel">${t('loading')}</div>`;
  ({ dash, orders, products, inventory, cats, customers, zones, discounts, staff, logs, settings })[v]().catch(e => {
    $('#vc').innerHTML = `<div class="err">${esc(errMsg(e))}</div>`;
  });
}

function subscribe() {
  sb.channel('orders-rt').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (p) => {
    A.newCount++; const nb = $('#nb'); if (nb) { nb.hidden = false; nb.textContent = A.newCount; }
    beep(); toast(`${p.new.order_number} — ${money(p.new.total)}`);
    if (A.view === 'orders' || A.view === 'dash') go(A.view);
  }).subscribe();
}

/* ---------- dashboard ---------- */
async function dash() {
  const [o, p] = await Promise.all([
    sb.from('orders').select('id,total,status,created_at').order('created_at', { ascending: false }).limit(5000),
    sb.from('products').select('id,name_ar,stock,low_stock_threshold,is_active,is_demo')
  ]);
  if (o.error) throw o.error; if (p.error) throw p.error;
  const os = o.data, ps = p.data, by = (s) => os.filter(x => x.status === s).length;
  const sales = os.filter(x => x.status === 'completed').reduce((a, x) => a + Number(x.total), 0);
  const low = ps.filter(x => x.is_active && x.stock > 0 && x.stock <= x.low_stock_threshold), outs = ps.filter(x => x.is_active && x.stock <= 0);
  const days = [...Array(7)].map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i)); const k = d.toDateString();
    return { l: d.toLocaleDateString(A.lang === 'fr' ? 'fr-FR' : 'ar-EG', { weekday: 'short' }), n: os.filter(x => new Date(x.created_at).toDateString() === k && x.status !== 'cancelled').length };
  });
  const mx = Math.max(1, ...days.map(d => d.n)), demo = ps.filter(x => x.is_demo).length;
  $('#vc').innerHTML = `${demo ? `<div class="note" style="margin-bottom:14px">يوجد ${demo} منتجات تجريبية.</div>` : ''}
  <div class="stats">
    <div class="stat hl"><b>${money(sales)}</b><span>إجمالي المبيعات (المكتملة)</span></div>
    <div class="stat"><b>${os.length}</b><span>إجمالي الطلبات</span></div>
    <div class="stat"><b>${by('new')}</b><span>طلبات جديدة</span></div>
    <div class="stat"><b>${by('processing') + by('shipped')}</b><span>قيد التجهيز / الشحن</span></div>
    <div class="stat"><b>${by('completed')}</b><span>طلبات مكتملة</span></div>
    <div class="stat"><b>${by('cancelled')}</b><span>طلبات ملغاة</span></div>
    <div class="stat"><b>${ps.filter(x => x.is_active && x.stock > 0).length}</b><span>منتجات متوفرة</span></div>
    <div class="stat"><b>${low.length + outs.length}</b><span>تنبيهات المخزون</span></div>
  </div>
  <div class="panel"><h3>الطلبات آخر 7 أيام</h3><div class="bars">${days.map(d => `<div><i style="height:${d.n / mx * 100}%"></i>${d.n}<br>${d.l}</div>`).join('')}</div></div>
  <div class="panel"><h3>تنبيهات المخزون</h3>${low.length + outs.length ? `<table>${[...outs.map(x => [x, 'نفد']), ...low.map(x => [x, 'منخفض'])].map(([x, s]) => `<tr><td>${esc(x.name_ar)}</td><td>${x.stock}</td><td><span class="pill ${s === 'نفد' ? 's-cancelled' : 's-new'}">${s}</span></td></tr>`).join('')}</table>` : 'لا توجد تنبيهات.'}</div>`;
}

/* ---------- orders (CSV export + state machine RPC + invoice print) ---------- */
let OF = 'all';
async function orders() {
  A.newCount = 0; const nb = $('#nb'); if (nb) nb.hidden = true;
  const { data, error } = await sb.from('orders').select('*').order('created_at', { ascending: false }).limit(500);
  if (error) throw error;
  const ST = t('st');
  $('#va').innerHTML = `<button class="btn line sm" id="expCsv">${t('exportCsv')}</button>`;
  $('#expCsv').onclick = () => {
    const rows = (OF === 'all' ? data : data.filter(x => x.status === OF)).map(o => [
      o.order_number, o.customer_name, o.customer_phone, o.zone_name, o.address,
      o.subtotal, o.discount_amount, o.delivery_fee, o.total, ST[o.status] || o.status, o.created_at
    ]);
    downloadCSV(`matjar-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Order Number', 'Customer', 'Phone', 'Zone', 'Address', 'Subtotal', 'Discount', 'Delivery', 'Total', 'Status', 'Created At'], rows);
  };

  const draw = (q = '') => {
    const qn = q.trim().toLowerCase();
    const list = (OF === 'all' ? data : data.filter(x => x.status === OF)).filter(o =>
      !qn || (o.order_number + ' ' + o.customer_name + ' ' + o.customer_phone).toLowerCase().includes(qn)
    );
    $('#vc').innerHTML = `
      <div class="tabs">${['all', ...Object.keys(ST)].map(k => `<button class="${OF === k ? 'on' : ''}" data-f="${k}">${k === 'all' ? (A.lang === 'fr' ? 'Tout' : 'الكل') : ST[k]} (${k === 'all' ? data.length : data.filter(x => x.status === k).length})</button>`).join('')}</div>
      <div class="panel"><input class="fld" id="os" placeholder="بحث برقم الطلب أو الاسم أو الهاتف..." value="${esc(q)}" style="margin-bottom:10px">
      <table><tr><th>رقم الطلب</th><th>العميل</th><th>الهاتف</th><th>المنطقة</th><th>الإجمالي</th><th>الحالة</th><th>التاريخ</th></tr>
      ${list.map(o => `<tr class="click" data-id="${o.id}"><td><b>${esc(o.order_number)}</b></td><td>${esc(o.customer_name)}</td><td dir="ltr">${esc(o.customer_phone)}</td><td>${esc(o.zone_name)}</td><td>${money(o.total)}</td><td><span class="pill s-${o.status}">${ST[o.status]}</span></td><td>${dt(o.created_at)}</td></tr>`).join('') || '<tr><td colspan="7">لا توجد طلبات.</td></tr>'}</table></div>`;
    $('#os').oninput = (ev) => draw(ev.target.value);
  };
  draw();
  $('#vc').onclick = (e) => {
    const f = e.target.closest('[data-f]'); if (f) { OF = f.dataset.f; draw($('#os')?.value || ''); return; }
    const r = e.target.closest('tr[data-id]'); if (r) orderModal(data.find(x => x.id === r.dataset.id));
  };
}

async function orderModal(o) {
  const [{ data: items }, { data: hist }] = await Promise.all([
    sb.from('order_items').select('*').eq('order_id', o.id),
    sb.from('order_status_history').select('*').eq('order_id', o.id).order('created_at', { ascending: true })
  ]);
  const ST = t('st'), ph = o.customer_phone.replace(/\D/g, '');
  const locked = o.status === 'cancelled' || o.status === 'completed';
  const allowedNext = ({ new: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['completed', 'cancelled'] })[o.status] || [];

  modal(`<div class="inv-box">
    <div class="inv-head">
      <div style="display:flex;align-items:center;gap:10px"><img src="../assets/logo.svg" alt=""><div><b>Matjar-MRT</b><br><small>${dt(o.created_at)}</small></div></div>
      <div><b>${esc(o.order_number)}</b> <button class="btn line sm no-print" data-x>✕</button></div>
    </div>
    <p><b>${esc(o.customer_name)}</b> — <a href="tel:${esc(ph)}" dir="ltr">${esc(o.customer_phone)}</a> · <a class="no-print" href="https://wa.me/222${esc(ph)}" target="_blank" rel="noopener">WhatsApp</a></p>
    <p>${esc(o.zone_name)} — ${esc(o.address)}</p>${o.note ? `<p class="note" style="margin-top:6px">ملاحظة: ${esc(o.note)}</p>` : ''}
    <div class="panel" style="margin-top:10px"><table>${(items || []).map(i => `<tr><td>${esc(i.product_name)} ${[i.size, i.color].filter(Boolean).map(esc).join(' ')}</td><td>× ${i.quantity}</td><td>${money(i.unit_price * i.quantity)}</td></tr>`).join('')}
    <tr><td>المجموع الفرعي</td><td></td><td>${money(o.subtotal)}</td></tr>
    ${Number(o.discount_amount) ? `<tr><td>خصم ${esc(o.discount_code || '')}</td><td></td><td>− ${money(o.discount_amount)}</td></tr>` : ''}
    <tr><td>التوصيل</td><td></td><td>${money(o.delivery_fee)}</td></tr>
    <tr><td><b>الإجمالي</b></td><td></td><td><b>${money(o.total)}</b></td></tr></table></div>
    <p>الدفع: عند الاستلام — ${o.payment_status === 'paid' ? 'مدفوع' : 'غير مدفوع'}</p>
  </div>
  ${(hist && hist.length) ? `<div class="hist-list no-print"><b>سجل الحالات:</b>${hist.map(h => `<span>• ${ST[h.new_status] || h.new_status} — ${dt(h.created_at)}</span>`).join('')}</div>` : ''}
  <div class="tabs no-print" style="margin-top:14px">${Object.keys(ST).map(k => `<button class="${o.status === k ? 'on' : ''}" data-st="${k}" ${o.status !== k && !allowedNext.includes(k) ? 'disabled' : ''}>${ST[k]}</button>`).join('')}</div>
  <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap">
    <button class="btn gold sm" onclick="window.print()">${t('printInv')}</button>
  </div>`);

  $('#modal').onclick = async (e) => {
    if (e.target.id === 'modal' || e.target.closest('[data-x]')) return closeModal();
    const b = e.target.closest('[data-st]'); if (!b || b.disabled) return;
    const nextSt = b.dataset.st;
    if (nextSt === o.status) return;
    if (nextSt === 'cancelled' && !confirm(t('confirmCancel'))) return;
    const { error } = await sb.rpc('admin_update_order_status', { p_order_id: o.id, p_new_status: nextSt, p_note: null });
    if (error) return toast(errMsg(error), true);
    toast(t('updated')); closeModal(); orders();
  };
}

/* ---------- products ---------- */
async function products() {
  const { data, error } = await sb.from('products').select('*, product_images(id,url,sort_order)').order('created_at', { ascending: false });
  if (error) throw error;
  $('#va').innerHTML = `<button class="btn gold" id="np">+ منتج جديد</button> <button class="btn line sm" id="dd">حذف التجريبية</button>`;
  $('#vc').innerHTML = `<div class="panel"><input class="fld" id="ps" placeholder="بحث..." style="margin-bottom:10px"><table><tr><th></th><th>المنتج</th><th>التصنيف</th><th>السعر</th><th>المخزون</th><th>الحالة</th><th></th></tr><tbody id="pt"></tbody></table></div>`;
  const draw = () => {
    const q = $('#ps').value.toLowerCase();
    $('#pt').innerHTML = data.filter(p => (p.name_ar + ' ' + (p.name_fr || '')).toLowerCase().includes(q)).map(p => {
      const im = (p.product_images || []).sort((a, b) => a.sort_order - b.sort_order)[0];
      return `<tr><td>${im ? `<img src="${esc(im.url)}" width="40" height="40" style="border-radius:8px;object-fit:cover" alt="">` : ''}</td><td><b>${esc(p.name_ar)}</b>${p.is_demo ? ' <span class="pill">تجريبي</span>' : ''}</td><td>${esc((A.cats.find(c => c.id === p.category_id) || {}).name_ar || '—')}</td>
      <td>${money(p.sale_price ?? p.price)}${p.sale_price ? ` <s>${money(p.price)}</s>` : ''}</td><td>${p.stock <= 0 ? '<span class="pill s-cancelled">نفد</span>' : p.stock <= p.low_stock_threshold ? `<span class="pill s-new">${p.stock}</span>` : p.stock}</td>
      <td><button class="pill ${p.is_active ? 's-completed' : ''}" data-tg="${p.id}">${p.is_active ? 'معروض' : 'موقوف'}</button></td><td><button class="btn line sm" data-ed="${p.id}">تعديل</button> <button class="btn red sm" data-del="${p.id}">حذف</button></td></tr>`;
    }).join('');
  };
  draw(); $('#ps').oninput = draw; $('#np').onclick = () => productForm(null);
  $('#dd').onclick = async () => {
    if (!confirm('حذف كل المنتجات التجريبية؟')) return;
    const { error } = await sb.from('products').delete().eq('is_demo', true);
    if (error) return toast(errMsg(error), true);
    await audit('delete_demo_products', 'products', null);
    toast(t('deleted')); products();
  };
  $('#vc').onclick = async (e) => {
    const ed = e.target.closest('[data-ed]'), del = e.target.closest('[data-del]'), tg = e.target.closest('[data-tg]');
    if (ed) productForm(data.find(p => p.id === ed.dataset.ed));
    if (tg) {
      const p = data.find(x => x.id === tg.dataset.tg);
      const { error } = await sb.from('products').update({ is_active: !p.is_active }).eq('id', p.id);
      if (error) return toast(errMsg(error), true);
      await audit('toggle_product', 'products', p.id, { is_active: !p.is_active });
      products();
    }
    if (del && confirm('حذف المنتج نهائياً؟ (الأفضل إيقافه بدلاً من الحذف)')) {
      const { error } = await sb.from('products').delete().eq('id', del.dataset.del);
      if (error) return toast(errMsg(error), true);
      await audit('delete_product', 'products', del.dataset.del);
      toast(t('deleted')); products();
    }
  };
}

function productForm(p) {
  const imgs = p ? (p.product_images || []).slice().sort((a, b) => a.sort_order - b.sort_order) : [];
  modal(`<h3>${p ? 'تعديل منتج' : 'منتج جديد'}<button class="btn line sm" data-x>✕</button></h3>
  <form class="form" id="pf">
  <div class="g2">
    <label>الاسم (عربي)<input class="fld" name="name_ar" required value="${esc(p?.name_ar)}"></label>
    <label>الاسم (فرنسي)<input class="fld" name="name_fr" value="${esc(p?.name_fr)}"></label>
  </div>
  <label>الوصف (عربي)<textarea class="fld" name="description_ar">${esc(p?.description_ar)}</textarea></label>
  <label>الوصف (فرنسي)<textarea class="fld" name="description_fr">${esc(p?.description_fr)}</textarea></label>
  <div class="g2"><label>التصنيف<select class="fld" name="category_id"><option value="">—</option>${A.cats.map(c => `<option value="${c.id}" ${p?.category_id === c.id ? 'selected' : ''}>${esc(c.name_ar)}</option>`).join('')}</select></label>
  <label>الكمية المتاحة<input class="fld" name="stock" type="number" min="0" required value="${p?.stock ?? 0}"></label>
  <label>السعر<input class="fld" name="price" type="number" min="0" step="any" required value="${p?.price ?? ''}"></label>
  <label>سعر الخصم (اختياري)<input class="fld" name="sale_price" type="number" min="0" step="any" value="${p?.sale_price ?? ''}"></label>
  <label>المقاسات (مفصولة بفاصلة)<input class="fld" name="sizes" value="${esc((p?.options?.sizes || []).join(','))}"></label>
  <label>الألوان (مفصولة بفاصلة)<input class="fld" name="colors" value="${esc((p?.options?.colors || []).join(','))}"></label>
  <label>حد تنبيه المخزون<input class="fld" name="low_stock_threshold" type="number" min="0" value="${p?.low_stock_threshold ?? 5}"></label></div>
  <div class="chk"><label><input type="checkbox" name="is_active" ${!p || p.is_active ? 'checked' : ''}> معروض للبيع</label><label><input type="checkbox" name="is_featured" ${p?.is_featured ? 'checked' : ''}> مميز</label><label><input type="checkbox" name="is_bestseller" ${p?.is_bestseller ? 'checked' : ''}> الأكثر مبيعاً</label></div>
  <label>الصور (تُضغط تلقائياً بصيغة WebP)<input class="fld" type="file" id="pfiles" accept="image/*" multiple style="padding-top:9px"></label>
  <div class="imgs" id="pim">${imgs.map(i => `<div><img src="${esc(i.url)}" alt=""><button type="button" data-di="${i.id}" data-url="${esc(i.url)}">✕</button></div>`).join('')}</div>
  <div id="pe"></div><button class="btn gold" id="psv">حفظ</button></form>`);

  $('#modal').onclick = async (e) => {
    if (e.target.id === 'modal' || e.target.closest('[data-x]')) return closeModal();
    const di = e.target.closest('[data-di]');
    if (di) {
      const { error } = await sb.from('product_images').delete().eq('id', di.dataset.di);
      if (error) return toast(errMsg(error), true);
      const u = di.dataset.url || '';
      const marker = '/product-images/';
      const idx = u.indexOf(marker);
      if (idx !== -1) { await sb.storage.from('product-images').remove([u.slice(idx + marker.length)]).catch(() => {}); }
      di.parentElement.remove();
    }
  };

  $('#pf').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, btn = $('#psv'), pe = $('#pe'); pe.innerHTML = ''; btn.disabled = true; btn.textContent = 'جارٍ الحفظ...';
    const list = (s) => s.split(/[,،]/).map(x => x.trim()).filter(Boolean);
    const row = {
      name_ar: f.name_ar.value.trim(), name_fr: f.name_fr.value.trim() || null,
      description_ar: f.description_ar.value.trim() || null, description_fr: f.description_fr.value.trim() || null,
      category_id: f.category_id.value || null, stock: +f.stock.value, price: +f.price.value,
      sale_price: f.sale_price.value ? +f.sale_price.value : null, low_stock_threshold: +f.low_stock_threshold.value,
      options: { sizes: list(f.sizes.value), colors: list(f.colors.value) },
      is_active: f.is_active.checked, is_featured: f.is_featured.checked, is_bestseller: f.is_bestseller.checked, is_demo: false
    };
    try {
      if (row.sale_price != null && row.sale_price >= row.price) throw new Error('سعر الخصم يجب أن يكون أقل من السعر');
      let id = p?.id;
      if (id) {
        const { error } = await sb.from('products').update(row).eq('id', id); if (error) throw error;
        await audit('update_product', 'products', id, { name: row.name_ar, price: row.price, sale_price: row.sale_price, stock: row.stock });
      } else {
        const { data, error } = await sb.from('products').insert(row).select('id').single(); if (error) throw error;
        id = data.id;
        await audit('create_product', 'products', id, { name: row.name_ar, price: row.price, stock: row.stock });
      }
      const files = [...$('#pfiles').files]; let n = imgs.length;
      for (const rawFile of files) {
        if (rawFile.size > 8 * 1024 * 1024) throw new Error('الصورة أكبر من 8MB: ' + rawFile.name);
        const file = await toWebP(rawFile);
        const ext = (file.name.split('.').pop() || 'webp').toLowerCase().replace(/[^a-z0-9]/g, '');
        const path = `${id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const up = await sb.storage.from('product-images').upload(path, file, { cacheControl: '31536000', contentType: file.type || 'image/webp' });
        if (up.error) throw up.error;
        const url = sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
        const { error } = await sb.from('product_images').insert({ product_id: id, url, sort_order: n++ });
        if (error) throw error;
      }
      toast(t('saved')); closeModal(); products();
    } catch (er) { pe.innerHTML = `<div class="err">${esc(errMsg(er))}</div>`; btn.disabled = false; btn.textContent = 'حفظ'; }
  };
}

/* ---------- inventory ---------- */
async function inventory() {
  const { data, error } = await sb.from('products').select('id,name_ar,stock,low_stock_threshold,is_active').order('stock', { ascending: true });
  if (error) throw error;
  $('#vc').innerHTML = `<div class="panel"><table><tr><th>المنتج</th><th>المخزون</th><th>حد التنبيه</th><th>تعديل سريع</th></tr>
  ${data.map(p => `<tr><td>${esc(p.name_ar)}</td><td><b>${p.stock}</b></td><td>${p.low_stock_threshold}</td>
  <td style="display:flex;gap:6px"><input class="fld" type="number" min="0" value="${p.stock}" id="st_${p.id}" style="width:90px;height:36px"><button class="btn gold sm" data-savest="${p.id}">حفظ</button></td></tr>`).join('')}</table></div>`;
  $('#vc').onclick = async (e) => {
    const b = e.target.closest('[data-savest]'); if (!b) return;
    const id = b.dataset.savest, val = Math.max(0, parseInt($('#st_' + id).value || '0', 10));
    const { error: er } = await sb.from('products').update({ stock: val }).eq('id', id);
    if (er) return toast(errMsg(er), true);
    await audit('adjust_stock', 'products', id, { stock: val });
    toast(t('saved')); inventory();
  };
}

/* ---------- generic CRUD ---------- */
async function crud({ table, order, cols, fields, title, onSaved }) {
  const { data, error } = await sb.from(table).select('*').order(order, { ascending: order !== 'created_at' }); if (error) throw error;
  $('#va').innerHTML = `<button class="btn gold" id="add">+ إضافة</button>`;
  $('#vc').innerHTML = `<div class="panel"><table><tr>${cols.map(c => `<th>${c[1]}</th>`).join('')}<th></th></tr>${data.map(r => `<tr>${cols.map(c => `<td>${c[2] ? c[2](r[c[0]], r) : esc(r[c[0]])}</td>`).join('')}<td><button class="btn line sm" data-ed="${r.id}">تعديل</button> <button class="btn red sm" data-del="${r.id}">حذف</button></td></tr>`).join('') || `<tr><td colspan="${cols.length + 1}">لا توجد بيانات.</td></tr>`}</table></div>`;
  const form = (r) => {
    modal(`<h3>${title}<button class="btn line sm" data-x>✕</button></h3><form class="form" id="cf">${fields.map(([k, l, type, req]) => type === 'bool' ? `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="${k}" ${r ? (r[k] ? 'checked' : '') : 'checked'}> ${l}</label>` : type === 'datetime' ? `<label>${l}<input class="fld" type="datetime-local" name="${k}" value="${r?.[k] ? new Date(r[k]).toISOString().slice(0, 16) : ''}"></label>` : `<label>${l}<input class="fld" name="${k}" type="${type}" ${type === 'number' ? 'step="any"' : ''} ${req ? 'required' : ''} value="${esc(r?.[k] ?? '')}"></label>`).join('')}<div id="ce"></div><button class="btn gold">حفظ</button></form>`);
    $('#modal').onclick = (e) => { if (e.target.id === 'modal' || e.target.closest('[data-x]')) closeModal(); };
    $('#cf').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, row = {};
      for (const [k, , type] of fields) row[k] = type === 'bool' ? f[k].checked : type === 'number' ? (f[k].value === '' ? null : +f[k].value) : type === 'datetime' ? (f[k].value ? new Date(f[k].value).toISOString() : null) : (f[k].value.trim() || null);
      const q = r ? sb.from(table).update(row).eq('id', r.id).select() : sb.from(table).insert(row).select();
      const { data: d, error: er } = await q;
      if (er || !d?.length) { $('#ce').innerHTML = `<div class="err">${esc(er ? errMsg(er) : t('errPerm'))}</div>`; return; }
      await audit(r ? 'update_' + table : 'create_' + table, table, d[0].id, row);
      toast(t('saved')); closeModal(); if (onSaved) await onSaved(); go(A.view);
    };
  };
  $('#add').onclick = () => form(null);
  $('#vc').onclick = async (e) => {
    const ed = e.target.closest('[data-ed]'), del = e.target.closest('[data-del]');
    if (ed) form(data.find(r => r.id === ed.dataset.ed));
    if (del && confirm('حذف هذا العنصر؟')) {
      const { error: er } = await sb.from(table).delete().eq('id', del.dataset.del);
      if (er) return toast(errMsg(er), true);
      await audit('delete_' + table, table, del.dataset.del);
      toast(t('deleted')); if (onSaved) await onSaved(); go(A.view);
    }
  };
}
const cats = () => crud({ table: 'categories', order: 'sort_order', title: 'تصنيف', cols: [['name_ar', 'الاسم'], ['slug', 'المعرّف'], ['is_active', 'مفعل', v => v ? 'نعم' : 'لا']], fields: [['name_ar', 'الاسم (عربي)', 'text', 1], ['name_fr', 'الاسم (فرنسي)', 'text'], ['slug', 'معرّف إنجليزي (مثال: perfumes)', 'text', 1], ['sort_order', 'الترتيب', 'number'], ['is_active', 'مفعل', 'bool']], onSaved: async () => { A.cats = (await sb.from('categories').select('*').order('sort_order')).data || []; } });
const zones = () => crud({ table: 'delivery_zones', order: 'sort_order', title: 'منطقة توصيل', cols: [['name_ar', 'المنطقة'], ['fee', 'رسوم التوصيل', v => money(v)], ['free_over', 'مجاني فوق', v => v ? money(v) : '—'], ['is_active', 'مفعلة', v => v ? 'نعم' : 'لا']], fields: [['name_ar', 'اسم المنطقة (عربي)', 'text', 1], ['name_fr', 'الاسم (فرنسي)', 'text'], ['fee', 'رسوم التوصيل', 'number', 1], ['free_over', 'توصيل مجاني للطلبات فوق (اختياري)', 'number'], ['sort_order', 'الترتيب', 'number'], ['is_active', 'مفعلة', 'bool']] });
const discounts = () => crud({ table: 'discounts', order: 'created_at', title: 'كود خصم', cols: [['code', 'الكود'], ['kind', 'النوع', v => v === 'percent' ? 'نسبة %' : 'مبلغ ثابت'], ['value', 'القيمة'], ['used_count', 'الاستخدام'], ['is_active', 'مفعل', v => v ? 'نعم' : 'لا']], fields: [['code', 'الكود (مثال: WELCOME10)', 'text', 1], ['kind', 'النوع: percent أو fixed', 'text', 1], ['value', 'القيمة', 'number', 1], ['min_order', 'الحد الأدنى للطلب', 'number'], ['max_uses', 'أقصى عدد استخدامات', 'number'], ['starts_at', 'يبدأ في', 'datetime'], ['ends_at', 'ينتهي في', 'datetime'], ['is_active', 'مفعل', 'bool']] });

/* ---------- customers ---------- */
async function customers() {
  const { data, error } = await sb.from('customers').select('*').order('created_at', { ascending: false }).limit(1000);
  if (error) throw error;
  $('#va').innerHTML = `<button class="btn line sm" id="expCust">${t('exportCsv')}</button>`;
  $('#expCust').onclick = () => downloadCSV(`matjar-customers-${new Date().toISOString().slice(0, 10)}.csv`, ['Name', 'Phone', 'Address', 'Orders'], data.map(c => [c.full_name, c.phone, c.last_address, c.orders_count]));
  $('#vc').innerHTML = `<div class="panel"><table><tr><th>الاسم</th><th>الهاتف</th><th>آخر عنوان</th><th>عدد الطلبات</th><th>منذ</th></tr>${data.map(c => `<tr><td>${esc(c.full_name)}</td><td dir="ltr"><a href="https://wa.me/222${esc(c.phone)}" target="_blank" rel="noopener">${esc(c.phone)}</a></td><td>${esc(c.last_address)}</td><td>${c.orders_count}</td><td>${dt(c.created_at)}</td></tr>`).join('') || '<tr><td colspan="5">لا يوجد عملاء بعد.</td></tr>'}</table></div>`;
}

/* ---------- staff (owner only) ---------- */
async function staff() {
  const { data, error } = await sb.from('admin_users').select('*').order('created_at', { ascending: true });
  if (error) throw error;
  $('#va').innerHTML = `<button class="btn gold" id="addSt">+ إضافة موظف</button>`;
  $('#vc').innerHTML = `<div class="panel"><table><tr><th>الاسم</th><th>الدور</th><th>المعرف</th><th></th></tr>
  ${data.map(u => `<tr><td>${esc(u.full_name)}</td><td><span class="pill ${u.role === 'owner' ? 's-completed' : 's-processing'}">${u.role === 'owner' ? 'مالك' : 'موظف'}</span></td><td><small>${esc(u.user_id)}</small></td>
  <td>${u.user_id !== A.user.id ? `<button class="btn red sm" data-rmst="${u.user_id}">إزالة</button>` : '—'}</td></tr>`).join('')}</table></div>`;
  $('#addSt').onclick = () => {
    modal(`<h3>إضافة / تعديل صلاحية موظف<button class="btn line sm" data-x>✕</button></h3>
    <form class="form" id="stf"><label>البريد الإلكتروني للمستخدم المسجل<input class="fld" name="email" type="email" required></label>
    <label>الاسم<input class="fld" name="name" required></label>
    <label>الصلاحية<select class="fld" name="role"><option value="staff">موظف (طلبات ومنتجات ومخزون)</option><option value="owner">مالك (كامل الصلاحيات)</option></select></label>
    <div id="ste"></div><button class="btn gold">حفظ</button></form>`);
    $('#modal').onclick = (e) => { if (e.target.id === 'modal' || e.target.closest('[data-x]')) closeModal(); };
    $('#stf').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target;
      const { error: er } = await sb.rpc('admin_manage_staff', { p_action: 'add', p_email: f.email.value.trim(), p_full_name: f.name.value.trim(), p_role: f.role.value });
      if (er) { $('#ste').innerHTML = `<div class="err">${esc(errMsg(er))}</div>`; return; }
      toast(t('saved')); closeModal(); staff();
    };
  };
  $('#vc').onclick = async (e) => {
    const b = e.target.closest('[data-rmst]'); if (!b || !confirm('إزالة صلاحية هذا الموظف؟')) return;
    const { error: er } = await sb.rpc('admin_manage_staff', { p_action: 'remove', p_target_user_id: b.dataset.rmst });
    if (er) return toast(errMsg(er), true);
    toast(t('deleted')); staff();
  };
}

/* ---------- audit logs ---------- */
async function logs() {
  const { data, error } = await sb.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  $('#vc').innerHTML = `<div class="panel"><table><tr><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>الكيان</th><th>التفاصيل</th></tr>
  ${data.map(l => `<tr><td>${dt(l.created_at)}</td><td>${esc(l.actor_email || '—')}</td><td><b>${esc(l.action)}</b></td><td>${esc(l.entity_type)} ${esc(l.entity_id || '')}</td><td><small>${esc(JSON.stringify(l.details || {}))}</small></td></tr>`).join('') || '<tr><td colspan="5">لا توجد سجلات بعد.</td></tr>'}</table></div>`;
}

/* ---------- settings ---------- */
async function settings() {
  const { data, error } = await sb.from('store_settings').select('*'); if (error) throw error;
  const S = Object.fromEntries(data.map(r => [r.key, r.value])), st = S.store || {}, cod = S.payment_cod || {}, pol = S.policies || {};
  $('#vc').innerHTML = `<form class="panel form" id="sf"><h3>بيانات المتجر</h3>
  <div class="g2"><label>اسم المتجر<input class="fld" name="name" value="${esc(st.name)}"></label><label>الشعار النصي<input class="fld" name="tagline_ar" value="${esc(st.tagline_ar)}"></label>
  <label>رقم واتساب المتجر (بصيغة دولية بدون +، مثال 222XXXXXXXX)<input class="fld" name="whatsapp" dir="ltr" value="${esc(st.whatsapp)}"></label><label>هاتف الاتصال<input class="fld" name="phone" dir="ltr" value="${esc(st.phone)}"></label>
  <label>البريد<input class="fld" name="email" value="${esc(st.email)}"></label><label>العملة (عربي)<input class="fld" name="currency_ar" value="${esc(st.currency_ar)}"></label><label>رمز العملة (لاتيني)<input class="fld" name="currency_fr" value="${esc(st.currency_fr)}"></label>
  <label>رابط Instagram<input class="fld" name="instagram" dir="ltr" value="${esc(st.instagram)}"></label><label>رابط Facebook<input class="fld" name="facebook" dir="ltr" value="${esc(st.facebook)}"></label></div>
  <h3>الدفع</h3><div class="chk"><label><input type="checkbox" name="cod" ${cod.enabled !== false ? 'checked' : ''}> تفعيل الدفع عند الاستلام</label></div>
  <h3>السياسات</h3>
  ${[['delivery', 'التوصيل'], ['payment', 'الدفع'], ['returns', 'الاستبدال والإرجاع'], ['privacy', 'الخصوصية']].map(([k, l]) => `<label>${l}<textarea class="fld" name="pol_${k}">${esc(pol[k])}</textarea></label>`).join('')}
  <div id="se"></div><button class="btn gold">حفظ الإعدادات</button></form>`;
  $('#sf').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target;
    const store = {}; ['name', 'tagline_ar', 'whatsapp', 'phone', 'email', 'currency_ar', 'currency_fr', 'instagram', 'facebook'].forEach(k => store[k] = f[k].value.trim());
    store.whatsapp = store.whatsapp.replace(/\D/g, '');
    const policies = {}; ['delivery', 'payment', 'returns', 'privacy'].forEach(k => { if (f['pol_' + k].value.trim()) policies[k] = f['pol_' + k].value.trim(); });
    const rows = [{ key: 'store', value: store }, { key: 'payment_cod', value: { ...cod, enabled: f.cod.checked } }, { key: 'policies', value: policies }];
    const { data: d, error: er } = await sb.from('store_settings').upsert(rows).select();
    if (er || d.length < 3) { $('#se').innerHTML = `<div class="err">${esc(er ? errMsg(er) : t('errPerm'))}</div>`; return; }
    await audit('update_settings', 'store_settings', 'store');
    A.cur = A.lang === 'fr' ? (store.currency_fr || 'MRU') : (store.currency_ar || 'أوقية');
    toast(t('saved'));
  };
}

boot();
})();
