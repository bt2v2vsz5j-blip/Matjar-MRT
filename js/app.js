(() => {
'use strict';
const { SUPABASE_URL, SUPABASE_KEY } = window.MRT_CONFIG;
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

/* ---------- i18n ---------- */
const T = {
  ar: { home: 'الرئيسية', shop: 'المتجر', offers: 'العروض', track: 'تتبع طلبك', favs: 'المفضلة', search: 'ابحث عن منتج...', start: 'ابدأ التسوق', discover: 'اكتشف العروض',
    eyebrow: 'متجر موريتاني موثوق', h1a: 'تسوّق بذكاء،', h1b: 'واستلم طلبك', h1c: 'والدفع عند الاستلام', heroP: 'أزياء وعطور ومستحضرات تجميل وإكسسوارات بأسعار واضحة. اطلب في أقل من دقيقة دون إنشاء حساب.',
    best: 'الأكثر مبيعاً', offersT: 'العروض والخصومات', cats: 'تصنيفات المنتجات', all: 'الكل', why: 'لماذا تختار Matjar-MRT؟', how: 'كيف تطلب؟', viewAll: 'عرض الكل',
    w1: 'دفع عند الاستلام', w1d: 'لا تدفع إلا عندما يصلك طلبك', w2: 'طلب سريع بدون حساب', w2d: 'الاسم ورقم الهاتف فقط', w3: 'توصيل لمدينتك', w3d: 'رسوم واضحة قبل التأكيد', w4: 'تأكيد بالهاتف', w4d: 'نتواصل معك لتأكيد الطلب',
    s1: 'اختر المنتج', s1d: 'تصفح واختر المقاس أو اللون', s2: 'اضغط اطلب الآن', s2d: 'أو أضفه إلى السلة', s3: 'أدخل بياناتك', s3d: 'الاسم ورقم الهاتف', s4: 'ادفع عند الاستلام', s4d: 'استلم طلبك وادفع نقداً',
    add: 'أضف إلى السلة', buy: 'اطلب الآن', out: 'غير متوفر', sale: 'خصم', isNew: 'جديد', left: 'متبقي {n} فقط', added: 'تمت الإضافة إلى السلة', size: 'المقاس', color: 'اللون', qty: 'الكمية', pickOpt: 'اختر المقاس/اللون أولاً',
    cart: 'سلة التسوق', cartEmpty: 'سلتك فارغة', continue: 'متابعة التسوق', checkout: 'إتمام الطلب', subtotal: 'المجموع', remove: 'حذف',
    ckT: 'تأكيد الطلب', name: 'الاسم الكامل', phone: 'رقم الهاتف', zone: 'منطقة التوصيل', zonePick: 'اختر المنطقة', addr: 'العنوان', note: 'ملاحظة (اختياري)', code: 'كود الخصم (اختياري)', apply: 'تطبيق', pay: 'طريقة الدفع',
    cod: 'الدفع عند الاستلام', onlineSoon: 'الدفع الإلكتروني', soon: 'غير متاح حالياً', delivery: 'التوصيل', discount: 'الخصم', total: 'الإجمالي', confirm: 'تأكيد الطلب', sending: 'جارٍ الإرسال...', free: 'مجاني',
    thanks: 'تم استلام طلبك', onum: 'رقم طلبك', keep: 'احتفظ بالرقم لتتبع الطلب. سنتواصل معك على هاتفك لتأكيد التوصيل.', wa: 'تأكيد الطلب عبر واتساب', back: 'العودة للمتجر',
    trackT: 'تتبع طلبك', trackP: 'أدخل رقم الطلب ورقم الهاتف الذي سجلته', trackBtn: 'بحث', notFound: 'لم نجد طلباً بهذه البيانات', st_new: 'تم الاستلام', st_processing: 'قيد التجهيز', st_shipped: 'في الطريق', st_completed: 'تم التسليم', st_cancelled: 'ملغى',
    sort: 'ترتيب', sNew: 'الأحدث', sBest: 'الأكثر مبيعاً', sLow: 'السعر: الأقل', sHigh: 'السعر: الأعلى', min: 'من', max: 'إلى', none: 'لا توجد منتجات مطابقة', favEmpty: 'لم تضف أي منتج للمفضلة بعد',
    offline: 'لا يوجد اتصال بالإنترنت', loadFail: 'تعذر تحميل البيانات', retry: 'إعادة المحاولة', contact: 'تواصل معنا', policies: 'السياسات', pol: 'سياسات المتجر', related: 'منتجات مشابهة', home404: 'الصفحة غير موجودة',
    needName: 'أدخل الاسم', needPhone: 'أدخل رقماً صحيحاً', needZone: 'اختر منطقة التوصيل', needAddr: 'أدخل العنوان', codeOk: 'تم تطبيق الخصم', rights: 'جميع الحقوق محفوظة' },
  fr: { home: 'Accueil', shop: 'Boutique', offers: 'Offres', track: 'Suivre ma commande', favs: 'Favoris', search: 'Rechercher un produit...', start: 'Commencer', discover: 'Voir les offres',
    eyebrow: 'Boutique mauritanienne de confiance', h1a: 'Achetez malin,', h1b: 'recevez chez vous,', h1c: 'payez à la livraison', heroP: 'Mode, parfums, cosmétiques et accessoires à prix clairs. Commandez en moins d’une minute sans compte.',
    best: 'Meilleures ventes', offersT: 'Offres et promotions', cats: 'Catégories', all: 'Tout', why: 'Pourquoi Matjar-MRT ?', how: 'Comment commander ?', viewAll: 'Voir tout',
    w1: 'Paiement à la livraison', w1d: 'Payez seulement à la réception', w2: 'Commande rapide sans compte', w2d: 'Nom et téléphone', w3: 'Livraison dans votre ville', w3d: 'Frais clairs avant validation', w4: 'Confirmation par téléphone', w4d: 'Nous vous appelons pour confirmer',
    s1: 'Choisissez', s1d: 'Taille ou couleur', s2: 'Cliquez Commander', s2d: 'ou ajoutez au panier', s3: 'Vos informations', s3d: 'Nom, téléphone, adresse', s4: 'Payez à la livraison', s4d: 'Recevez puis payez en espèces',
    add: 'Ajouter au panier', buy: 'Commander', out: 'Indisponible', sale: 'Promo', isNew: 'Nouveau', left: 'Plus que {n}', added: 'Ajouté au panier', size: 'Taille', color: 'Couleur', qty: 'Quantité', pickOpt: 'Choisissez taille/couleur',
    cart: 'Panier', cartEmpty: 'Votre panier est vide', continue: 'Continuer', checkout: 'Valider', subtotal: 'Sous-total', remove: 'Retirer',
    ckT: 'Confirmer la commande', name: 'Nom complet', phone: 'Téléphone', zone: 'Zone de livraison', zonePick: 'Choisir la zone', addr: 'Adresse', note: 'Note (optionnel)', code: 'Code promo (optionnel)', apply: 'Appliquer', pay: 'Paiement',
    cod: 'Paiement à la livraison', onlineSoon: 'Paiement en ligne', soon: 'Indisponible', delivery: 'Livraison', discount: 'Remise', total: 'Total', confirm: 'Confirmer', sending: 'Envoi...', free: 'Gratuit',
    thanks: 'Commande reçue', onum: 'Numéro de commande', keep: 'Gardez ce numéro pour le suivi. Nous vous appellerons pour confirmer.', wa: 'Confirmer sur WhatsApp', back: 'Retour à la boutique',
    trackT: 'Suivre ma commande', trackP: 'Saisissez le numéro de commande et votre téléphone', trackBtn: 'Rechercher', notFound: 'Aucune commande trouvée', st_new: 'Reçue', st_processing: 'En préparation', st_shipped: 'En route', st_completed: 'Livrée', st_cancelled: 'Annulée',
    sort: 'Trier', sNew: 'Récents', sBest: 'Meilleures ventes', sLow: 'Prix croissant', sHigh: 'Prix décroissant', min: 'De', max: 'À', none: 'Aucun produit', favEmpty: 'Aucun favori pour le moment',
    offline: 'Pas de connexion internet', loadFail: 'Chargement impossible', retry: 'Réessayer', contact: 'Contact', policies: 'Politiques', pol: 'Politiques de la boutique', related: 'Produits similaires', home404: 'Page introuvable',
    needName: 'Saisissez le nom', needPhone: 'Numéro invalide', needZone: 'Choisissez la zone', needAddr: 'Saisissez l’adresse', codeOk: 'Remise appliquée', rights: 'Tous droits réservés' }
};
const S = { lang: store.get('lang', 'ar'), settings: {}, zones: [], cats: [], products: [], cart: store.get('cart', []), favs: new Set(store.get('favs', [])), ready: false };
const t = (k, v) => { let s = (T[S.lang][k] ?? T.ar[k] ?? k); if (v) for (const x in v) s = s.replace('{' + x + '}', v[x]); return s; };
const nm = (o, f = 'name') => (S.lang === 'fr' && o[f + '_fr']) ? o[f + '_fr'] : o[f + '_ar'];
const cur = () => (S.lang === 'fr' ? (S.settings.store?.currency_fr || 'MRU') : (S.settings.store?.currency_ar || 'أوقية'));
const money = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + cur();
const storeInfo = () => S.settings.store || {};

/* ---------- UI helpers ---------- */
function toast(msg, bad) { const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.textContent = msg; $('#toasts').append(d); setTimeout(() => d.remove(), 2600); }
function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
const IC = {
  shirt: '<path d="M8 3l-5 3 2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z"/>', bottle: '<path d="M10 3h4v3h-4zM8 6h8l1 4v10a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V10z"/><path d="M10 13h4"/>',
  lip: '<path d="M9 21V11h6v10zM10 11V6l4-3v8"/>', watch: '<circle cx="12" cy="12" r="5"/><path d="M9 7l1-4h4l1 4M9 17l1 4h4l1-4M12 10v2l1.500 1"/>', bag: '<path d="M5 8h14l-1 13H6zM9 8a3 3 0 0 1 6 0"/>',
  truck: '<path d="M2 6h11v10H2zM13 10h5l3 3v3h-8zM6 19a1.500 1.500 0 1 0 0 .01M17 19a1.500 1.500 0 1 0 0 .01"/>', phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>', cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.500"/>', heart: '<path d="M12 21s-7.500-4.600-9.500-9.200C1.100 8.400 3 5 6.400 5c2 0 3.500 1.200 5.600 3 2.100-1.800 3.600-3 5.600-3C21 5 22.900 8.400 21.500 11.800 19.500 16.400 12 21 12 21z"/>'
};
const ico = (n) => `<svg viewBox="0 0 24 24">${IC[n]}</svg>`;
const catIcon = (slug) => ({ fashion: 'shirt', perfumes: 'bottle', cosmetics: 'lip', accessories: 'watch' }[slug] || 'bag');
const placeholder = (p) => { const c = S.cats.find(x => x.id === p.category_id); return `<div class="ph">${ico(catIcon(c?.slug))}</div>`; };
const imgs = (p) => (p.product_images || []).slice().sort((a, b) => a.sort_order - b.sort_order).map(i => i.url);
const unit = (p) => p.sale_price ?? p.price;
const isNew = (p) => Date.now() - new Date(p.created_at) < 14 * 864e5;
const hasOpts = (p) => (p.options?.sizes?.length || 0) + (p.options?.colors?.length || 0) > 0;
const pById = (id) => S.products.find(p => p.id === id);

function card(p) {
  const im = imgs(p)[0], out = p.stock <= 0, pct = p.sale_price ? Math.round((1 - p.sale_price / p.price) * 100) : 0;
  return `<article class="card">
    <a class="pic" href="#/product/${p.id}" aria-label="${esc(nm(p))}">${im ? `<img src="${esc(im)}" alt="${esc(nm(p))}" loading="lazy" decoding="async" width="400" height="400">` : placeholder(p)}
      <span class="tags">${out ? `<span class="tag out">${t('out')}</span>` : ''}${pct ? `<span class="tag sale">${t('sale')} ${pct}%</span>` : ''}${!out && isNew(p) ? `<span class="tag new">${t('isNew')}</span>` : ''}</span></a>
    <button class="heart ${S.favs.has(p.id) ? 'on' : ''}" data-act="fav" data-id="${p.id}" aria-label="${t('favs')}">${ico('heart')}</button>
    <div class="body"><h3><a href="#/product/${p.id}">${esc(nm(p))}</a></h3>
      <div class="price"><b>${money(unit(p))}</b>${p.sale_price ? `<s>${money(p.price)}</s>` : ''}</div>
      ${!out && p.stock <= p.low_stock_threshold ? `<span class="low">${t('left', { n: p.stock })}</span>` : ''}
      <div class="row2"><button class="btn btn-line" data-act="add" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('add')}</button><button class="btn btn-gold" data-act="buy" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('buy')}</button></div></div></article>`;
}
const skeleton = (n = 4) => `<div class="grid">${'<div class="sk card"></div>'.repeat(n)}</div>`;

/* ---------- data ---------- */
async function load() {
  const [s, z, c, p] = await Promise.all([
    sb.from('store_settings').select('*'),
    sb.from('delivery_zones').select('*').eq('is_active', true).order('sort_order'),
    sb.from('categories').select('*').eq('is_active', true).order('sort_order'),
    sb.from('products').select('*, product_images(url,sort_order)').eq('is_active', true).order('created_at', { ascending: false })
  ]);
  const e = s.error || z.error || c.error || p.error; if (e) throw e;
  S.settings = Object.fromEntries(s.data.map(r => [r.key, r.value]));
  S.zones = z.data; S.cats = c.data; S.products = p.data; S.ready = true;
}

/* ---------- cart ---------- */
const lineKey = (l) => [l.pid, l.size || '', l.color || ''].join('|');
function saveCart() { store.set('cart', S.cart); renderBadges(); }
function renderBadges() {
  const n = S.cart.reduce((a, l) => a + l.qty, 0), cc = $('#cartCount'), fc = $('#favCount');
  cc.hidden = !n; cc.textContent = n; fc.hidden = !S.favs.size; fc.textContent = S.favs.size;
}
function addToCart(pid, opt = {}, qty = 1) {
  const p = pById(pid); if (!p || p.stock <= 0) return;
  if (hasOpts(p) && ((p.options.sizes?.length && !opt.size) || (p.options.colors?.length && !opt.color))) { location.hash = '#/product/' + pid; toast(t('pickOpt'), true); return; }
  const l = { pid, qty, size: opt.size || '', color: opt.color || '' }, ex = S.cart.find(x => lineKey(x) === lineKey(l));
  if (ex) ex.qty = Math.min(ex.qty + qty, p.stock, 99); else S.cart.push({ ...l, qty: Math.min(qty, p.stock) });
  saveCart(); bump($('#cartBtn')); toast(t('added'));
}
const cartLines = (lines) => lines.map(l => ({ ...l, p: pById(l.pid) })).filter(l => l.p);
const linesSub = (lines) => cartLines(lines).reduce((a, l) => a + unit(l.p) * l.qty, 0);

function openDrawer() {
  const lines = cartLines(S.cart), d = $('#drawer');
  d.innerHTML = `<div class="dh"><span>${t('cart')}</span><button class="ib" data-act="close" aria-label="x">✕</button></div>
  <div class="dl">${lines.length ? lines.map(l => `<div class="li"><div class="pic">${imgs(l.p)[0] ? `<img src="${esc(imgs(l.p)[0])}" alt="" loading="lazy">` : placeholder(l.p)}</div>
    <div><h4>${esc(nm(l.p))}</h4><small>${[l.size, l.color].filter(Boolean).map(esc).join(' · ')}</small><div class="price"><b>${money(unit(l.p))}</b></div>
    <div class="qty"><button data-act="dec" data-k="${esc(lineKey(l))}" aria-label="-">−</button><span>${l.qty}</span><button data-act="inc" data-k="${esc(lineKey(l))}" aria-label="+">+</button></div></div>
    <button class="rm" data-act="del" data-k="${esc(lineKey(l))}">${t('remove')}</button></div>`).join('') : `<div class="empty">${t('cartEmpty')}<br><a class="btn btn-dark btn-sm" href="#/shop" data-act="close">${t('continue')}</a></div>`}</div>
  ${lines.length ? `<div class="df"><div class="sum t"><span>${t('subtotal')}</span><span>${money(linesSub(S.cart))}</span></div><button class="btn btn-gold" data-act="checkout">${t('checkout')}</button></div>` : ''}`;
  d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); $('#scrim').hidden = false; document.body.classList.add('lock');
}
function closeAll() { $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#scrim').hidden = true; $('#modal').hidden = true; document.body.classList.remove('lock'); }

/* ---------- checkout ---------- */
let CK = null;
function openCheckout(lines) {
  const ls = cartLines(lines); if (!ls.length) return;
  const saved = store.get('cust', {});
  CK = { lines, discount: 0, code: '', zone: null, idempotencyKey: (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')) };
  $('#scrim').hidden = false; document.body.classList.add('lock'); $('#drawer').classList.remove('open');
  const m = $('#modal'); m.hidden = false;
  const cod = S.settings.payment_cod?.enabled !== false;
  m.innerHTML = `<div class="sheet"><h3>${t('ckT')}<button class="ib" data-act="close" aria-label="x">✕</button></h3>
  <form class="form" id="ckForm" novalidate>
    <div>${ls.map(l => `<div class="sum"><span>${esc(nm(l.p))} ${[l.size, l.color].filter(Boolean).map(esc).join(' ')} × ${l.qty}</span><b>${money(unit(l.p) * l.qty)}</b></div>`).join('')}</div>
    <label>${t('name')}<input class="fld" name="name" autocomplete="name" required maxlength="80" value="${esc(saved.name || '')}"></label>
    <label>${t('phone')}<input class="fld" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" value="${esc(saved.phone || '')}"></label>
    <label>${t('zone')}<select class="fld" name="zone" required><option value="">${t('zonePick')}</option>${S.zones.map(z => `<option value="${z.id}">${esc(nm(z))}</option>`).join('')}</select></label>
    <label>${t('note')}<input class="fld" name="note" maxlength="500"></label>
    <label>${t('code')}<span style="display:flex;gap:8px"><input class="fld" name="code" style="flex:1" autocapitalize="characters"><button type="button" class="btn btn-dark btn-sm" data-act="applycode">${t('apply')}</button></span></label>
    <div class="pay"><b>${t('pay')}</b>
      <div class="po ${cod ? 'on' : 'off'}"><input type="radio" checked ${cod ? '' : 'disabled'} aria-label="${t('cod')}"> ${t('cod')}</div>
      <div class="po off"><input type="radio" disabled aria-label=""> ${t('onlineSoon')} <small>${t('soon')}</small></div></div>
    <div id="ckSum"></div><div id="ckErr"></div>
    <button class="btn btn-gold" id="ckBtn" type="submit" ${cod ? '' : 'disabled'}>${t('confirm')}</button>
  </form></div>`;
  updateSum();
  $('#ckForm').zone.addEventListener('change', (e) => { CK.zone = S.zones.find(z => z.id === e.target.value) || null; updateSum(); });
}
function feeFor(zone, sub) { if (!zone) return null; return (zone.free_over != null && sub >= zone.free_over) ? 0 : Number(zone.fee); }
function updateSum() {
  const sub = linesSub(CK.lines), fee = feeFor(CK.zone, sub), tot = sub - CK.discount + (fee || 0);
  $('#ckSum').innerHTML = `<div class="sum"><span>${t('subtotal')}</span><span>${money(sub)}</span></div>
  ${CK.discount ? `<div class="sum"><span>${t('discount')}</span><span>− ${money(CK.discount)}</span></div>` : ''}
  <div class="sum"><span>${t('delivery')}</span><span>${fee == null ? '—' : fee === 0 ? t('free') : money(fee)}</span></div>
  <div class="sum t"><span>${t('total')}</span><span>${money(tot)}</span></div>`;
}
async function applyCode() {
  const f = $('#ckForm'), code = f.code.value.trim(); if (!code) return;
  const { data, error } = await sb.rpc('check_discount', { p_code: code, p_subtotal: linesSub(CK.lines) });
  if (error) return toast(t('loadFail'), true);
  if (data.valid) { CK.discount = Number(data.discount); CK.code = code; toast(t('codeOk')); } else { CK.discount = 0; CK.code = ''; toast(data.message, true); }
  updateSum();
}
async function submitOrder(e) {
  e.preventDefault();
  if (!CK || !CK.lines?.length) return;
  const f = e.target, err = $('#ckErr'), btn = $('#ckBtn');
  err.innerHTML = '';
  const name = f.name.value.trim(), phone = f.phone.value.replace(/\D/g, '');
  const bad = !name ? t('needName') : phone.length < 8 ? t('needPhone') : !f.zone.value ? t('needZone') : '';
  if (bad) { err.innerHTML = `<div class="err">${esc(bad)}</div>`; return; }
  if (!navigator.onLine) { err.innerHTML = `<div class="err">${t('offline')}</div>`; return; }
  btn.disabled = true; btn.textContent = t('sending');
  try {
    const { data, error } = await sb.rpc('create_order', {
      p_name: name, p_phone: phone, p_address: 'غير محدد', p_zone_id: f.zone.value,
      p_payment_method: 'cod', p_note: f.note.value.trim() || null,
      p_discount_code: CK.code || null,
      p_items: CK.lines.map(l => ({ product_id: l.pid, quantity: l.qty, size: l.size || null, color: l.color || null })),
      p_idempotency_key: CK.idempotencyKey
    });
    if (error) throw error;
    if (!data?.order_number) throw new Error('لم نتلقَّ تأكيداً صالحاً للطلب. لا تعاود المحاولة من صفحة جديدة؛ اضغط التأكيد مرة أخرى.');
    store.set('cust', { name, phone });
    if (CK.lines === S.cart) { S.cart = []; saveCart(); }
    const orderItems = CK.lines.map(l => { const p = pById(l.pid); return { name: p ? nm(p) : l.pid, qty: l.qty, size: l.size || '', color: l.color || '', unit_price: p ? unit(p) : 0 }; });
    const orderSubtotal = linesSub(CK.lines), orderZone = S.zones.find(z => z.id === f.zone.value);
    const orderTotal = Number(data.total ?? (orderSubtotal - (CK.discount || 0) + (feeFor(orderZone, orderSubtotal) || 0)));
    const orderZoneName = orderZone ? nm(orderZone) : '';
    const note = f.note.value.trim();
    store.set('last', { ...data, name, phone, address: '', zone: orderZoneName, items: orderItems, subtotal: orderSubtotal, delivery: feeFor(orderZone, orderSubtotal) || 0, discount: CK.discount || 0, at: Date.now() });
    await load().catch(() => {});

    // Open WhatsApp directly after the order is safely created.
    const wa = String(storeInfo().whatsapp || '').replace(/\\D/g, '');
    if (wa) {
      const itemLines = orderItems.map(i => `- ${i.name}${i.size ? ' / ' + i.size : ''}${i.color ? ' / ' + i.color : ''} × ${i.qty} = ${money(Number(i.unit_price || 0) * Number(i.qty || 0))}`);
      const message = [
        S.lang === 'fr' ? 'Nouvelle commande — Matjar-MRT' : 'طلب جديد — Matjar-MRT',
        `${S.lang === 'fr' ? 'Commande' : 'رقم الطلب'}: ${data.order_number}`,
        `${S.lang === 'fr' ? 'Nom' : 'الاسم'}: ${name}`,
        `${S.lang === 'fr' ? 'Téléphone' : 'الهاتف'}: ${phone}`,
        `${S.lang === 'fr' ? 'Zone' : 'منطقة التوصيل'}: ${orderZoneName}`,
        S.lang === 'fr' ? 'Articles:' : 'المنتجات:',
        ...itemLines,
        note ? `${S.lang === 'fr' ? 'Note' : 'ملاحظة'}: ${note}` : '',
        `${S.lang === 'fr' ? 'Total' : 'الإجمالي'}: ${money(orderTotal)}`,
        S.lang === 'fr' ? 'Paiement à la livraison.' : 'طريقة الدفع: عند الاستلام.'
      ].filter(Boolean).join('\\n');
      closeAll();
      window.location.href = `https://wa.me/${wa}?text=${encodeURIComponent(message)}`;
      return;
    }
    closeAll();
    location.hash = '#/order/' + data.order_number;
  } catch (er) {
    const message = /Failed to fetch|NetworkError|fetch/i.test(er.message || '') ? t('offline') : (er.message || t('loadFail'));
    err.innerHTML = `<div class="err">${esc(message)}</div>`;
  } finally {
    if ($('#ckBtn')) { btn.disabled = false; btn.textContent = t('confirm'); }
  }
}


function heroScene() {
  const jk = (x, c, hood) => `<g transform="translate(${x} 168) scale(.86)"><path d="M30 -22c0-8 9-8 9-1" fill="none" stroke="#7a5d36" stroke-width="2.2" stroke-linecap="round"/><path d="M30 -14L-2 6h64z" fill="none" stroke="#b08a50" stroke-width="2.4" stroke-linejoin="round"/>
    ${hood ? `<path d="M12 4C10 -18 50 -18 48 4L30 24z" fill="${c}"/><path d="M12 4C10 -18 50 -18 48 4" fill="#00000022"/>` : ''}
    <path d="M14 4L30 10L46 4L62 14L70 72L57 74L55 122L5 122L3 74L-10 72L-2 14Z" fill="${c}"/><path d="M20 6L30 28L40 6M30 28V122" fill="none" stroke="#00000030" stroke-width="2"/>
    <path d="M-10 72L-2 14M70 72L62 14" stroke="#ffffff30" stroke-width="2"/></g>`;
  const tile = (i) => { const x = 146 + (i % 3) * 84, y = 322 + Math.floor(i / 3) * 74, cols = ['#8a4a2a', '#2f4a6b', '#e9e2d3', '#c08a55', '#4a6c8f', '#b23a2e'];
    return `<rect x="${x}" y="${y}" width="76" height="66" rx="10" fill="#f3f1ec"/><g transform="translate(${x + 25} ${y + 12}) scale(.38)"><path d="M14 4L30 10L46 4L62 14L70 72L57 74L55 122L5 122L3 74L-10 72L-2 14Z" fill="${cols[i]}"/></g><rect x="${x + 16}" y="${y + 56}" width="44" height="4" rx="2" fill="#d8d3c8"/>`; };
  const fold = (x, y, w, c) => `<rect x="${x}" y="${y}" width="${w}" height="21" rx="6" fill="${c}"/><rect x="${x}" y="${y + 15}" width="${w}" height="6" rx="3" fill="#00000018"/>`;
  return `<div class="stage" id="stage" aria-hidden="true"><video id="heroVid" muted loop playsinline preload="none"></video>
  <svg class="scene" viewBox="0 0 520 520" xmlns="http://www.w3.org/2000/svg"><ellipse cx="260" cy="506" rx="200" ry="10" fill="#7a4e1f" opacity=".22"/>
    <rect x="128" y="24" width="266" height="478" rx="40" fill="#1b1d20"/><rect x="136" y="32" width="250" height="462" rx="33" fill="#fffdf9"/><rect x="220" y="38" width="82" height="18" rx="9" fill="#1b1d20"/>
    <rect x="152" y="68" width="22" height="22" rx="7" fill="#b8873f"/><rect x="182" y="70" width="150" height="18" rx="9" fill="#f3ebdc"/><circle cx="352" cy="79" r="10" fill="#2b4260"/><circle cx="352" cy="79" r="4" fill="#dcae6b"/>
    <rect x="152" y="102" width="218" height="6" rx="3" fill="#efe3cc"/>
    <path d="M104 150H420" stroke="#6a5030" stroke-width="3.5" stroke-linecap="round"/>
    ${jk(138, '#2f4a6b', true)}${jk(176, '#c08a55')}${jk(214, '#e9e2d3')}${jk(252, '#4a6c8f')}${jk(290, '#f4f0e6')}${jk(332, '#8a4a2a')}
    ${[0, 1, 2, 3, 4, 5].map(tile).join('')}
    <rect x="152" y="472" width="218" height="2" fill="#efe3cc"/>${[0, 1, 2, 3].map(i => `<circle cx="${178 + i * 56}" cy="484" r="4" fill="${i === 0 ? '#b8873f' : '#cfc9bb'}"/>`).join('')}
    ${fold(22, 392, 120, '#2f4a6b')}${fold(26, 413, 112, '#e9e2d3')}${fold(20, 434, 124, '#3d5f86')}${fold(28, 455, 108, '#f1ece0')}${fold(22, 476, 120, '#c08a55')}
    ${fold(388, 440, 110, '#b23a2e')}${fold(392, 461, 104, '#e07a5f')}${fold(386, 482, 112, '#3a2a22')}</svg>
  <div class="gl g1"><svg viewBox="0 0 24 24"><path d="M3 15c0-5 4-8 9-8s9 3 9 8M3 15h18M12 7V4"/><path d="M3 15c3 2 15 2 18 0"/></svg></div>
  <div class="gl g2"><svg viewBox="0 0 24 24"><circle cx="7" cy="13" r="4"/><circle cx="17" cy="13" r="4"/><path d="M11 13h2M3 13l1-5M21 13l-1-5"/></svg></div>
  <div class="gl g3"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8"/></svg></div>
  <div class="gl g4"><svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h5"/></svg></div>
  <div class="gl g5"><span class="mini"><i></i><b></b></span><em>${t('add')}</em></div></div>`;
}

/* ---------- views ---------- */
const views = {};
views.home = () => {
  const best = S.products.filter(p => p.stock > 0).sort((a, b) => (b.is_bestseller - a.is_bestseller) || (b.sold_count - a.sold_count)).slice(0, 8);
  const sales = S.products.filter(p => p.sale_price && p.stock > 0).slice(0, 8);
  const reviews = S.settings.reviews;
  return `<section class="hero"><div class="wrap hero-in">
    <div class="rv"><span class="eyebrow">${t('eyebrow')}</span><h1>${t('h1a')} <em>${t('h1b')}</em><br>${t('h1c')}</h1><p>${t('heroP')}</p>
      <div class="cta"><a class="btn btn-gold" href="#/shop">${t('start')}</a><a class="btn btn-line" href="#/shop?offers=1">${t('discover')}</a></div></div>
    ${heroScene()}</div></section>
  <section class="sec"><div class="wrap trust rv">${[['cash', 'w1'], ['phone', 'w2'], ['truck', 'w3'], ['shield', 'w4']].map(([i, k]) => `<div class="tr">${ico(i)}<div><b>${t(k)}</b><span>${t(k + 'd')}</span></div></div>`).join('')}</div></section>
  <section class="sec alt"><div class="wrap"><div class="sec-h rv"><h2>${t('cats')}</h2></div><div class="cats rv">${S.cats.map(c => `<a class="cat" href="#/shop?cat=${esc(c.slug)}">${ico(catIcon(c.slug))}<div>${esc(nm(c))}</div></a>`).join('')}</div></div></section>
  <section class="sec"><div class="wrap"><div class="sec-h rv"><h2>${t('best')}</h2><a class="more" href="#/shop?sort=best">${t('viewAll')} ›</a></div><div class="grid rv">${best.map(card).join('') || `<div class="empty">${t('none')}</div>`}</div></div></section>
  ${sales.length ? `<section class="sec alt"><div class="wrap"><div class="sec-h rv"><h2>${t('offersT')}</h2><a class="more" href="#/shop?offers=1">${t('viewAll')} ›</a></div><div class="grid rv">${sales.map(card).join('')}</div></div></section>` : ''}
  <section class="sec"><div class="wrap"><div class="sec-h rv"><h2>${t('how')}</h2></div><div class="steps rv">${[1, 2, 3, 4].map(i => `<div class="st"><b>${t('s' + i)}</b><br><span>${t('s' + i + 'd')}</span></div>`).join('')}</div></div></section>
  ${Array.isArray(reviews) && reviews.length ? `<section class="sec alt"><div class="wrap"><div class="sec-h rv"><h2>${S.lang === 'fr' ? 'Avis clients' : 'آراء العملاء'}</h2></div><div class="grid rv">${reviews.map(r => `<div class="st"><b>${esc(r.name)}</b><br><span>${esc(r.text)}</span></div>`).join('')}</div></div></section>` : ''}`;
};
views.shop = (q) => {
  const cat = q.get('cat') || '';
  return `<div class="wrap" style="padding-block:30px"><div class="sec-h"><h2>${q.get('offers') ? t('offersT') : t('shop')}</h2></div>
  <div class="bar"><div class="chips"><a class="chip ${!cat ? 'on' : ''}" href="#/shop">${t('all')}</a>${S.cats.map(c => `<a class="chip ${cat === c.slug ? 'on' : ''}" href="#/shop?cat=${esc(c.slug)}">${esc(nm(c))}</a>`).join('')}</div>
  <select class="fld" id="fSort" aria-label="${t('sort')}"><option value="new">${t('sNew')}</option><option value="best">${t('sBest')}</option><option value="low">${t('sLow')}</option><option value="high">${t('sHigh')}</option></select>
  <input class="fld pr" id="fMin" type="number" min="0" inputmode="numeric" placeholder="${t('min')}"><input class="fld pr" id="fMax" type="number" min="0" inputmode="numeric" placeholder="${t('max')}">
  <input class="fld" id="fQ" type="search" placeholder="${t('search')}" value="${esc(q.get('q') || '')}"></div>
  <div class="grid" id="shopGrid"></div></div>`;
};
function fillShop(q) {
  const cat = S.cats.find(c => c.slug === q.get('cat')), s = $('#fSort').value, min = +$('#fMin').value || 0, max = +$('#fMax').value || Infinity, term = $('#fQ').value.trim().toLowerCase();
  let list = S.products.filter(p => (!cat || p.category_id === cat.id) && (!q.get('offers') || p.sale_price) && unit(p) >= min && unit(p) <= max &&
    (!term || (p.name_ar + ' ' + (p.name_fr || '') + ' ' + (p.description_ar || '')).toLowerCase().includes(term)));
  list.sort(s === 'low' ? (a, b) => unit(a) - unit(b) : s === 'high' ? (a, b) => unit(b) - unit(a) : s === 'best' ? (a, b) => b.sold_count - a.sold_count : (a, b) => new Date(b.created_at) - new Date(a.created_at));
  $('#shopGrid').innerHTML = list.length ? list.map(card).join('') : `<div class="empty" style="grid-column:1/-1">${t('none')}</div>`;
}
views.product = (id) => {
  const p = pById(id); if (!p) return `<div class="empty">${t('home404')}<br><a class="btn btn-dark" href="#/shop">${t('shop')}</a></div>`;
  const ims = imgs(p), out = p.stock <= 0, rel = S.products.filter(x => x.category_id === p.category_id && x.id !== p.id).slice(0, 4);
  const opt = (k, label, arr) => arr?.length ? `<div class="opt"><b>${label}</b><div class="opts" data-opt="${k}">${arr.map(v => `<button type="button" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div></div>` : '';
  return `<div class="wrap"><div class="crumb"><a href="#/">${t('home')}</a> › <a href="#/shop">${t('shop')}</a></div><div class="pp">
  <div class="gal"><div class="main" id="gMain">${ims[0] ? `<img src="${esc(ims[0])}" alt="${esc(nm(p))}" width="600" height="600">` : placeholder(p)}</div>
    ${ims.length > 1 ? `<div class="thumbs">${ims.map((u, i) => `<button class="${i ? '' : 'on'}" data-act="thumb" data-u="${esc(u)}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</div>
  <div class="info"><h1>${esc(nm(p))}</h1><div class="price"><b>${money(unit(p))}</b>${p.sale_price ? `<s>${money(p.price)}</s>` : ''}</div>
    ${out ? `<span class="tag out">${t('out')}</span>` : p.stock <= p.low_stock_threshold ? `<span class="low">${t('left', { n: p.stock })}</span>` : ''}
    <p class="desc">${esc(S.lang === 'fr' && p.description_fr ? p.description_fr : p.description_ar || '')}</p>
    ${opt('size', t('size'), p.options?.sizes)}${opt('color', t('color'), p.options?.colors)}
    <div class="opt"><b>${t('qty')}</b><div class="qty"><button data-act="pdec" aria-label="-">−</button><span id="pq">1</span><button data-act="pinc" aria-label="+">+</button></div></div>
    <div class="buy"><button class="btn btn-line" data-act="padd" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('add')}</button><button class="btn btn-gold" data-act="pbuy" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('buy')}</button>
    <button class="btn btn-line" data-act="fav" data-id="${p.id}" aria-label="${t('favs')}">${S.favs.has(p.id) ? '♥' : '♡'}</button></div></div></div>
  ${rel.length ? `<div class="sec"><div class="sec-h"><h2>${t('related')}</h2></div><div class="grid">${rel.map(card).join('')}</div></div>` : ''}</div>`;
};
views.favorites = () => { const l = S.products.filter(p => S.favs.has(p.id)); return `<div class="wrap" style="padding-block:30px"><div class="sec-h"><h2>${t('favs')}</h2></div>${l.length ? `<div class="grid">${l.map(card).join('')}</div>` : `<div class="empty">${t('favEmpty')}<br><a class="btn btn-dark" href="#/shop">${t('start')}</a></div>`}</div>`; };
views.track = () => `<div class="wrap" style="max-width:520px;padding-block:40px"><div class="sec-h"><div><h2>${t('trackT')}</h2><p>${t('trackP')}</p></div></div>
  <form class="form" id="trForm"><input class="fld" name="n" placeholder="MRT-1001" required autocapitalize="characters"><input class="fld" name="p" type="tel" placeholder="${t('phone')}" required><button class="btn btn-gold">${t('trackBtn')}</button></form><div id="trRes"></div></div>`;
views.order = (num) => {
  const last = store.get('last', null), info = storeInfo(), wa = (info.whatsapp || '').replace(/\D/g, '');
  const mine = last && last.order_number === num ? last : null;
  const lines = mine?.items?.length ? mine.items.map(i => `- ${i.name}${i.size ? ' / ' + i.size : ''}${i.color ? ' / ' + i.color : ''} × ${i.qty} = ${money(Number(i.unit_price || 0) * Number(i.qty || 0))}`).join('\n') : '';
  const message = mine ? [
    S.lang === 'fr' ? 'Nouvelle commande — Matjar-MRT' : 'طلب جديد — Matjar-MRT',
    `${S.lang === 'fr' ? 'Commande' : 'رقم الطلب'}: ${num}`,
    `${S.lang === 'fr' ? 'Nom' : 'الاسم'}: ${mine.name || ''}`,
    `${S.lang === 'fr' ? 'Téléphone' : 'الهاتف'}: ${mine.phone || ''}`,
    `${S.lang === 'fr' ? 'Zone' : 'منطقة التوصيل'}: ${mine.zone || ''}`,
    lines ? (S.lang === 'fr' ? 'Articles:' : 'المنتجات:') + '\n' + lines : '',
    `${S.lang === 'fr' ? 'Total' : 'الإجمالي'}: ${money(mine.total)}`,
    S.lang === 'fr' ? 'Paiement à la livraison.' : 'طريقة الدفع: عند الاستلام.'
  ].filter(Boolean).join('\n') : '';
  const waUrl = mine && wa ? `https://wa.me/${wa}?text=${encodeURIComponent(message)}` : '';
  return `<div class="wrap"><div class="ok-box"><div class="okc"><svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg></div><h2>${t('thanks')}</h2><p>${t('onum')}</p><div class="onum">${esc(num)}</div>
  ${mine ? `<p><b>${t('total')}: ${money(mine.total)}</b> · ${t('cod')}</p>` : ''}<p style="max-width:420px;margin:10px auto;color:var(--muted)">${t('keep')}</p>
  <div class="cta" style="justify-content:center;margin-top:16px">${waUrl ? `<a class="btn btn-gold" href="${esc(waUrl)}" target="_blank" rel="noopener">${S.lang === 'fr' ? 'Envoyer la commande sur WhatsApp' : 'إرسال الطلب إلى واتساب'}</a>` : ''}<a class="btn btn-dark" href="#/shop">${t('back')}</a><a class="btn btn-line" href="#/track">${t('track')}</a></div></div></div>`;
};
views.policies = () => { const p = S.settings.policies || {};
  const d = { delivery: 'يتم التوصيل إلى المنطقة التي تختارها عند الطلب، وتظهر رسوم التوصيل بوضوح قبل تأكيد الطلب. نتصل بك على رقم الهاتف المسجل لتأكيد الطلب.', payment: 'الدفع حالياً عند الاستلام فقط. لا نطلب أي بيانات بطاقة أو دفعاً مسبقاً.', returns: 'للاستفسار عن الاستبدال والإرجاع تواصل معنا عبر وسائل الاتصال الموضحة في أسفل الصفحة.', privacy: 'نستخدم اسمك ورقم هاتفك وعنوانك فقط لمعالجة طلبك وتوصيله، ولا نشاركها مع أي جهة أخرى.' };
  const L = { delivery: 'التوصيل', payment: 'الدفع', returns: 'الاستبدال والإرجاع', privacy: 'الخصوصية' };
  return `<div class="wrap legal"><h1>${t('pol')}</h1>${Object.keys(L).map(k => `<h2>${L[k]}</h2><p>${esc(p[k] || d[k])}</p>`).join('')}</div>`; };

/* ---------- router ---------- */
let routeSeq = 0;
function renderChrome() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  $('#langBtn').textContent = S.lang === 'ar' ? 'FR' : 'ع'; $('#q').placeholder = t('search');
  const h = location.hash || '#/';
  $('#nav').innerHTML = [['#/', 'home'], ['#/shop', 'shop'], ['#/shop?offers=1', 'offers'], ['#/track', 'track']].map(([u, k]) => `<a href="${u}" class="${h === u ? 'on' : ''}">${t(k)}</a>`).join('');
  const i = storeInfo();
  $('#footer').innerHTML = `<div class="wrap ft"><div><div class="brand" style="color:#fff"><img src="assets/logo.svg" width="40" height="40" alt=""><span>Matjar-MRT</span></div><p style="margin-top:10px">${esc(S.lang === 'fr' ? 'La plateforme mauritanienne de shopping en ligne' : i.tagline_ar || '')}</p></div>
    <div><h4>${t('contact')}</h4>${i.whatsapp ? `<a href="https://wa.me/${esc(String(i.whatsapp).replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp: ${esc(i.whatsapp)}</a>` : ''}${i.phone ? `<a href="tel:${esc(i.phone)}">${esc(i.phone)}</a>` : ''}${i.email ? `<a href="mailto:${esc(i.email)}">${esc(i.email)}</a>` : ''}${i.instagram ? `<a href="${esc(i.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ''}${i.facebook ? `<a href="${esc(i.facebook)}" target="_blank" rel="noopener">Facebook</a>` : ''}${!(i.whatsapp || i.phone || i.email) ? `<span>—</span>` : ''}</div>
    <div><h4>${t('policies')}</h4><a href="#/policies">${t('pol')}</a><a href="#/track">${t('track')}</a><a href="#/shop">${t('shop')}</a></div></div><div class="cp">© ${new Date().getFullYear()} Matjar-MRT — ${t('rights')}</div>`;
  renderBadges();
}
async function route() {
  const seq = ++routeSeq, app = $('#app'), raw = (location.hash || '#/').slice(1), [path, qs] = raw.split('?'), q = new URLSearchParams(qs || ''), seg = path.split('/').filter(Boolean);
  closeAll(); renderChrome();
  if (!S.ready) {
    app.innerHTML = `<div class="wrap" style="padding-block:40px">${skeleton(8)}</div>`;
    try { await load(); } catch (e) { app.innerHTML = `<div class="empty">${t('loadFail')}<br><button class="btn btn-dark" id="retry">${t('retry')}</button></div>`; $('#retry').onclick = route; return; }
    if (seq !== routeSeq) return; renderChrome();
  }
  let html;
  switch (seg[0]) {
    case undefined: html = views.home(); break; case 'shop': html = views.shop(q); break; case 'product': html = views.product(seg[1]); break;
    case 'favorites': html = views.favorites(); break; case 'track': html = views.track(); break; case 'order': html = views.order(seg[1] || ''); break; case 'policies': html = views.policies(); break;
    default: html = `<div class="empty">${t('home404')}<br><a class="btn btn-dark" href="#/">${t('home')}</a></div>`;
  }
  app.innerHTML = html; app.classList.remove('pt'); void app.offsetWidth; app.classList.add('pt'); scrollTo({ top: 0, behavior: 'instant' });
  document.title = seg[0] === 'product' && pById(seg[1]) ? nm(pById(seg[1])) + ' | Matjar-MRT' : 'Matjar-MRT | ' + (S.lang === 'fr' ? 'Boutique en ligne en Mauritanie' : 'المنصة الموريتانية للتسوق الإلكتروني');
  if (seg[0] === 'shop') { fillShop(q); const f = () => fillShop(q); ['#fSort', '#fMin', '#fMax', '#fQ'].forEach(s => $(s).addEventListener('input', f)); $('#fSort').value = q.get('sort') || 'new'; f(); }
  if (seg[0] === undefined) initHero();
  if (seg[0] === 'track') $('#trForm').onsubmit = doTrack;
  initReveal();
}
function initReveal() {
  const els = document.querySelectorAll('.rv:not(.in)'); if (!('IntersectionObserver' in window)) return els.forEach(e => e.classList.add('in'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach(e => io.observe(e));
}
function initHero() {
  const v = $('#heroVid'); if (!v) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hv = storeInfo().hero_video; if (!hv || reduce) return;
  Promise.resolve().then(() => { v.src = hv; v.addEventListener('canplay', () => { v.classList.add('on'); v.play().catch(() => {}); }, { once: true }); });
  if (!reduce) { const st = $('#stage'); let tk = false; addEventListener('scroll', () => { if (tk) return; tk = true; requestAnimationFrame(() => { st && st.style.setProperty('transform', `translateY(${Math.min(scrollY * .08, 40)}px)`); tk = false; }); }, { passive: true }); }
}
async function doTrack(e) {
  e.preventDefault(); const f = e.target, out = $('#trRes'); out.innerHTML = skeleton(1);
  const { data, error } = await sb.rpc('track_order', { p_number: f.n.value, p_phone: f.p.value });
  if (error) { out.innerHTML = `<div class="err">${t('loadFail')}</div>`; return; }
  if (!data) { out.innerHTML = `<div class="err" style="margin-top:14px">${t('notFound')}</div>`; return; }
  const seq = ['new', 'processing', 'shipped', 'completed'], idx = seq.indexOf(data.status);
  out.innerHTML = `<div style="margin-top:20px"><b>${esc(data.order_number)}</b> — ${money(data.total)}
  ${data.status === 'cancelled' ? `<div class="err" style="margin-top:12px">${t('st_cancelled')}</div>` : `<div class="tl">${seq.map((s, i) => `<div class="${i <= idx ? 'on' : ''}">${t('st_' + s)}</div>`).join('')}</div>`}
  ${data.items.map(i => `<div class="sum"><span>${esc(i.name)} × ${i.qty}</span><b>${money(i.price * i.qty)}</b></div>`).join('')}</div>`;
}

/* ---------- events ---------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) { if (e.target.id === 'scrim') closeAll(); return; }
  const a = el.dataset.act, id = el.dataset.id;
  if (a === 'lang') { S.lang = S.lang === 'ar' ? 'fr' : 'ar'; store.set('lang', S.lang); route(); }
  else if (a === 'cart') openDrawer(); else if (a === 'close') closeAll();
  else if (a === 'add') addToCart(id);
  else if (a === 'buy') { const p = pById(id); if (hasOpts(p)) { location.hash = '#/product/' + id; toast(t('pickOpt'), true); } else openCheckout([{ pid: id, qty: 1, size: '', color: '' }]); }
  else if (a === 'fav') { S.favs.has(id) ? S.favs.delete(id) : S.favs.add(id); store.set('favs', [...S.favs]); renderBadges(); bump($('#favBtn')); document.querySelectorAll(`[data-act=fav][data-id="${id}"]`).forEach(b => { b.classList.toggle('on', S.favs.has(id)); if (b.classList.contains('btn')) b.textContent = S.favs.has(id) ? '♥' : '♡'; }); if (location.hash === '#/favorites') route(); }
  else if (a === 'inc' || a === 'dec' || a === 'del') { const l = S.cart.find(x => lineKey(x) === el.dataset.k), p = l && pById(l.pid); if (!l) return; if (a === 'del') S.cart = S.cart.filter(x => x !== l); else { l.qty += a === 'inc' ? 1 : -1; l.qty = Math.max(1, Math.min(l.qty, p ? p.stock : 99, 99)); } saveCart(); openDrawer(); }
  else if (a === 'checkout') openCheckout(S.cart);
  else if (a === 'applycode') applyCode();
  else if (a === 'thumb') { $('#gMain').innerHTML = `<img src="${el.dataset.u}" alt="">`; document.querySelectorAll('.thumbs button').forEach(b => b.classList.toggle('on', b === el)); }
  else if (a === 'pinc' || a === 'pdec') { const s = $('#pq'); s.textContent = Math.max(1, Math.min(99, +s.textContent + (a === 'pinc' ? 1 : -1))); }
  else if (a === 'padd' || a === 'pbuy') {
    const p = pById(id), sel = {}; document.querySelectorAll('.opts').forEach(g => { const on = g.querySelector('.on'); sel[g.dataset.opt] = on ? on.dataset.v : ''; });
    if ((p.options?.sizes?.length && !sel.size) || (p.options?.colors?.length && !sel.color)) return toast(t('pickOpt'), true);
    const qty = Math.min(+$('#pq').textContent, p.stock);
    if (a === 'padd') addToCart(id, sel, qty); else openCheckout([{ pid: id, qty, size: sel.size || '', color: sel.color || '' }]);
  }
});
document.addEventListener('click', (e) => { const b = e.target.closest('.opts button'); if (b) { b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); } });
document.addEventListener('submit', (e) => { if (e.target.id === 'ckForm') submitOrder(e); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
addEventListener('hashchange', route);
const upd = () => { const o = $('#offline'); o.hidden = navigator.onLine; o.textContent = t('offline'); }; addEventListener('online', upd); addEventListener('offline', upd);
let st; $('#q').addEventListener('input', (e) => {
  clearTimeout(st); const v = e.target.value.trim().toLowerCase(), box = $('#sugg');
  if (!v || !S.ready) { box.hidden = true; return; }
  st = setTimeout(() => { const m = S.products.filter(p => (p.name_ar + ' ' + (p.name_fr || '')).toLowerCase().includes(v)).slice(0, 5);
    box.innerHTML = m.map(p => `<a href="#/product/${p.id}"><span>${esc(nm(p))}</span><b>${money(unit(p))}</b></a>`).join('') + `<a href="#/shop?q=${encodeURIComponent(e.target.value.trim())}"><span>${t('viewAll')} ›</span></a>`; box.hidden = false; }, 150);
});
$('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { location.hash = '#/shop?q=' + encodeURIComponent(e.target.value.trim()); $('#sugg').hidden = true; } });
document.addEventListener('click', (e) => { if (!e.target.closest('#searchBox')) $('#sugg').hidden = true; else if (e.target.closest('#sugg a')) { $('#sugg').hidden = true; $('#q').value = ''; } });
upd(); renderBadges(); route();
})();
