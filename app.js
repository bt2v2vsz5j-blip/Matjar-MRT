(() => {
'use strict';
const { SUPABASE_URL, SUPABASE_KEY } = window.MRT_CONFIG;
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

function genUUID() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

function normText(str) {
  return String(str ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase()
    .trim();
}

function normalizeMRPhone(raw) {
  let d = String(raw ?? '').replace(/\D/g, '');
  if (d.startsWith('00222')) d = d.slice(5);
  else if (d.startsWith('222') && d.length === 11) d = d.slice(3);
  return d;
}

/* ---------- i18n ---------- */
const T = {
  ar: {
    home: 'الرئيسية', shop: 'المتجر', offers: 'العروض', track: 'تتبع طلبك', favs: 'المفضلة', menu: 'القائمة',
    search: 'ابحث بالعربية أو الفرنسية...', start: 'ابدأ التسوق', discover: 'اكتشف العروض',
    eyebrow: 'متجر موريتاني موثوق · الدفع عند الاستلام',
    h1a: 'تسوّق بأناقة،', h1b: 'واستلم طلبك', h1c: 'والدفع عند الاستلام',
    heroP: 'عطور، أزياء، مستحضرات تجميل وإكسسوارات مختارة بعناية. اطلب في أقل من دقيقة دون إنشاء حساب.',
    p1: 'توصيل سريع', p2: 'الدفع عند الاستلام', p3: 'ضمان الجودة',
    best: 'الأكثر مبيعاً', offersT: 'العروض والخصومات', newArrivals: 'وصل حديثاً', cats: 'تصنيفات المنتجات', all: 'الكل',
    why: 'لماذا تختار Matjar-MRT؟', how: 'كيف تطلب؟', viewAll: 'عرض الكل', productsCount: '{n} منتج',
    w1: 'دفع عند الاستلام', w1d: 'لا تدفع إلا عندما يصلك طلبك وتعاينه',
    w2: 'طلب سريع بدون حساب', w2d: 'الاسم والهاتف والعنوان فقط',
    w3: 'توصيل لمناطق موريتانيا', w3d: 'رسوم واضحة قبل تأكيد الطلب',
    w4: 'تأكيد فوري بالهاتف', w4d: 'نتواصل معك لتأكيد موعد التوصيل',
    s1: 'اختر المنتج', s1d: 'تصفح واختر المقاس أو اللون المناسب',
    s2: 'أضف للسلة أو اطلب', s2d: 'اطلب منتجاً واحداً أو عدة منتجات',
    s3: 'أدخل وراجع بياناتك', s3d: 'الاسم ورقم الهاتف الموريتاني والعنوان',
    s4: 'ادفع عند الاستلام', s4d: 'استلم طلبك وادفع نقداً بأمان',
    add: 'أضف للسلة', buy: 'اطلب الآن', out: 'غير متوفر', sale: 'خصم', isNew: 'جديد',
    inStock: 'متوفر ({n})', left: 'متبقي {n} فقط', added: 'تمت الإضافة إلى السلة',
    size: 'المقاس', color: 'اللون', qty: 'الكمية', pickOpt: 'اختر المقاس/اللون أولاً', zoom: 'اضغط للتكبير',
    cart: 'سلة التسوق', cartEmpty: 'سلتك فارغة', continue: 'متابعة التسوق', checkout: 'إتمام الطلب', subtotal: 'المجموع الفرعي', remove: 'حذف',
    ckT: 'إتمام الطلب', ckReviewT: 'مراجعة الطلب قبل التأكيد', reviewBtn: 'مراجعة الطلب', editBtn: 'تعديل البيانات',
    name: 'الاسم الكامل', phone: 'رقم الهاتف الموريتاني (8 أرقام)', zone: 'منطقة التوصيل', zonePick: 'اختر المنطقة',
    addr: 'العنوان التفصيلي', note: 'ملاحظات إضافية (اختياري)', code: 'كود الخصم (اختياري)', apply: 'تطبيق', pay: 'طريقة الدفع',
    cod: 'الدفع عند الاستلام (نقداً)', delivery: 'تكلفة التوصيل', discount: 'الخصم', total: 'المجموع النهائي',
    confirm: 'تأكيد وإرسال الطلب', sending: 'جارٍ إرسال الطلب...', free: 'مجاني',
    thanks: 'تم استلام طلبك بنجاح', onum: 'رقم طلبك', keep: 'احتفظ برقم الطلب لمتابعة حالته. سنتواصل معك هاتفياً لتأكيد التوصيل.',
    wa: 'إرسال تأكيد عبر واتساب', back: 'العودة للمتجر',
    trackT: 'تتبع طلبك', trackP: 'أدخل رقم الطلب ورقم الهاتف المسجل عند الشراء', trackBtn: 'بحث عن الطلب',
    notFound: 'لم نجد طلباً مطابقاً لهذه البيانات', st_new: 'تم الاستلام', st_processing: 'قيد التجهيز', st_shipped: 'في الطريق', st_completed: 'تم التسليم', st_cancelled: 'ملغى',
    sort: 'ترتيب', sNew: 'الأحدث', sBest: 'الأكثر مبيعاً', sLow: 'السعر: الأقل', sHigh: 'السعر: الأعلى', min: 'من', max: 'إلى',
    none: 'لا توجد منتجات مطابقة', favEmpty: 'لم تضف أي منتج للمفضلة بعد',
    offline: 'انقطع الاتصال بالإنترنت — يرجى التحقق من الشبكة والمحاولة مرة أخرى',
    loadFail: 'تعذر تحميل البيانات. تحقق من اتصالك وأعد المحاولة.', retry: 'إعادة المحاولة',
    contact: 'تواصل معنا', policies: 'السياسات', pol: 'سياسات المتجر', related: 'منتجات قد تعجبك', home404: 'الصفحة غير موجودة',
    needName: 'يرجى إدخال الاسم الكامل', needPhone: 'أدخل رقم هاتف موريتاني صحيح من 8 أرقام (يبدأ بـ 2 أو 3 أو 4)',
    needZone: 'يرجى اختيار منطقة التوصيل', needAddr: 'يرجى إدخال العنوان التفصيلي', codeOk: 'تم تطبيق كود الخصم', rights: 'جميع الحقوق محفوظة',
    polDeliveryL: 'التوصيل', polDeliveryD: 'يتم التوصيل إلى المنطقة التي تختارها عند الطلب، وتظهر رسوم التوصيل بوضوح قبل تأكيد الطلب. نتصل بك على رقم الهاتف المسجل لتأكيد الموعد.',
    polPaymentL: 'الدفع', polPaymentD: 'الدفع حالياً عند الاستلام فقط (نقداً عند استلام الطلب). لا نطلب أي بيانات بطاقة أو دفعاً مسبقاً.',
    polReturnsL: 'الاستبدال والإرجاع', polReturnsD: 'للاستفسار عن الاستبدال والإرجاع تواصل معنا عبر الهاتف أو واتساب الموضحين في أسفل الصفحة.',
    polPrivacyL: 'الخصوصية', polPrivacyD: 'نستخدم اسمك ورقم هاتفك وعنوانك فقط لمعالجة طلبك وتوصيله، ولا نشاركها مع أي جهة أخرى.'
  },
  fr: {
    home: 'Accueil', shop: 'Boutique', offers: 'Offres', track: 'Suivi', favs: 'Favoris', menu: 'Menu',
    search: 'Rechercher en arabe ou français...', start: 'Découvrir la boutique', discover: 'Voir les offres',
    eyebrow: 'Boutique mauritanienne de confiance · Paiement à la livraison',
    h1a: 'Achetez avec style,', h1b: 'recevez chez vous,', h1c: 'payez à la livraison',
    heroP: 'Parfums, mode, cosmétiques et accessoires sélectionnés avec soin. Commandez en moins d’une minute sans compte.',
    p1: 'Livraison rapide', p2: 'Paiement à la livraison', p3: 'Qualité garantie',
    best: 'Meilleures ventes', offersT: 'Offres et promotions', newArrivals: 'Nouveautés', cats: 'Catégories', all: 'Tout',
    why: 'Pourquoi Matjar-MRT ?', how: 'Comment commander ?', viewAll: 'Voir tout', productsCount: '{n} articles',
    w1: 'Paiement à la livraison', w1d: 'Payez uniquement à la réception',
    w2: 'Commande rapide sans compte', w2d: 'Nom, téléphone et adresse suffisent',
    w3: 'Livraison en Mauritanie', w3d: 'Frais affichés avant confirmation',
    w4: 'Confirmation par appel', w4d: 'Nous vous appelons pour confirmer',
    s1: 'Choisissez', s1d: 'Sélectionnez taille ou couleur',
    s2: 'Ajoutez ou commandez', s2d: 'Un article ou plusieurs',
    s3: 'Vérifiez vos infos', s3d: 'Nom, téléphone mauritanien, adresse',
    s4: 'Payez à la livraison', s4d: 'Recevez puis payez en espèces',
    add: 'Ajouter', buy: 'Commander', out: 'Indisponible', sale: 'Promo', isNew: 'Nouveau',
    inStock: 'En stock ({n})', left: 'Plus que {n}', added: 'Ajouté au panier',
    size: 'Taille', color: 'Couleur', qty: 'Quantité', pickOpt: 'Choisissez taille/couleur', zoom: 'Agrandir',
    cart: 'Panier', cartEmpty: 'Votre panier est vide', continue: 'Continuer', checkout: 'Commander', subtotal: 'Sous-total', remove: 'Retirer',
    ckT: 'Finaliser la commande', ckReviewT: 'Vérification finale', reviewBtn: 'Vérifier la commande', editBtn: 'Modifier',
    name: 'Nom complet', phone: 'Téléphone mauritanien (8 chiffres)', zone: 'Zone de livraison', zonePick: 'Choisir la zone',
    addr: 'Adresse complète', note: 'Note (optionnel)', code: 'Code promo (optionnel)', apply: 'Appliquer', pay: 'Paiement',
    cod: 'Paiement à la livraison (Espèces)', delivery: 'Livraison', discount: 'Remise', total: 'Total final',
    confirm: 'Confirmer la commande', sending: 'Envoi en cours...', free: 'Gratuit',
    thanks: 'Commande reçue avec succès', onum: 'Numéro de commande', keep: 'Conservez ce numéro pour le suivi. Nous vous appellerons pour confirmer la livraison.',
    wa: 'Confirmer sur WhatsApp', back: 'Retour à la boutique',
    trackT: 'Suivre ma commande', trackP: 'Saisissez le numéro de commande et votre téléphone', trackBtn: 'Rechercher',
    notFound: 'Aucune commande trouvée', st_new: 'Reçue', st_processing: 'En préparation', st_shipped: 'En route', st_completed: 'Livrée', st_cancelled: 'Annulée',
    sort: 'Trier', sNew: 'Nouveautés', sBest: 'Meilleures ventes', sLow: 'Prix croissant', sHigh: 'Prix décroissant', min: 'Min', max: 'Max',
    none: 'Aucun produit trouvé', favEmpty: 'Aucun favori pour le moment',
    offline: 'Connexion internet perdue — veuillez vérifier votre réseau et réessayer',
    loadFail: 'Impossible de charger les données. Vérifiez votre connexion.', retry: 'Réessayer',
    contact: 'Contact', policies: 'Politiques', pol: 'Politiques de la boutique', related: 'Produits similaires', home404: 'Page introuvable',
    needName: 'Saisissez votre nom complet', needPhone: 'Numéro mauritanien invalide (8 chiffres commençant par 2, 3 ou 4)',
    needZone: 'Choisissez la zone de livraison', needAddr: 'Saisissez votre adresse', codeOk: 'Code promo appliqué', rights: 'Tous droits réservés',
    polDeliveryL: 'Livraison', polDeliveryD: 'La livraison est effectuée dans la zone choisie lors de la commande, avec des frais clairs affichés avant confirmation.',
    polPaymentL: 'Paiement', polPaymentD: 'Paiement uniquement à la livraison (en espèces). Aucune carte bancaire requise en ligne.',
    polReturnsL: 'Retours et échanges', polReturnsD: 'Pour toute demande d’échange ou de retour, contactez-nous par téléphone ou WhatsApp en bas de page.',
    polPrivacyL: 'Confidentialité', polPrivacyD: 'Vos nom, téléphone et adresse servent uniquement à traiter et livrer votre commande.'
  }
};

const S = { lang: store.get('lang', 'ar'), settings: {}, zones: [], cats: [], products: [], cart: store.get('cart', []), favs: new Set(store.get('favs', [])), ready: false };
const t = (k, v) => { let s = (T[S.lang][k] ?? T.ar[k] ?? k); if (v) for (const x in v) s = s.replace('{' + x + '}', v[x]); return s; };
const nm = (o, f = 'name') => (S.lang === 'fr' && o[f + '_fr']) ? o[f + '_fr'] : o[f + '_ar'];
const cur = () => (S.lang === 'fr' ? (S.settings.store?.currency_fr || 'MRU') : (S.settings.store?.currency_ar || 'أوقية'));
const money = (n) => Number(n || 0).toLocaleString(S.lang === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 2 }) + ' ' + cur();
const storeInfo = () => S.settings.store || {};

function toast(msg, bad) {
  const d = document.createElement('div');
  d.className = 'toast' + (bad ? ' bad' : '');
  d.textContent = msg;
  $('#toasts').append(d);
  setTimeout(() => d.remove(), 3000);
}
function bump(el) { if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

const IC = {
  shirt: '<path d="M8 3l-5 3 2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
  bottle: '<path d="M10 3h4v3h-4zM8 6h8l1 4v10a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V10z"/><path d="M10 13h4"/>',
  lip: '<path d="M9 21V11h6v10zM10 11V6l4-3v8"/>',
  watch: '<circle cx="12" cy="12" r="5"/><path d="M9 7l1-4h4l1 4M9 17l1 4h4l1-4M12 10v2l1.5 1"/>',
  bag: '<path d="M5 8h14l-1 13H6zM9 8a3 3 0 0 1 6 0"/>',
  truck: '<path d="M2 6h11v10H2zM13 10h5l3 3v3h-8zM6 19a1.5 1.5 0 1 0 0 .01M17 19a1.5 1.5 0 1 0 0 .01"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  heart: '<path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3 5 6.4 5c2 0 3.5 1.2 5.6 3 2.1-1.8 3.6-3 5.6-3C21 5 22.9 8.4 21.5 11.8 19.5 16.4 12 21 12 21z"/>',
  home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  tag: '<path d="M20.5 13.5l-7 7a2 2 0 0 1-2.8 0L3 12.8V4h8.8l8.7 8.7a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  cart: '<path d="M3 4h2.5l2.2 11h10.6l2-8H7"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  box: '<path d="M12 2l9 4.5v11L12 22l-9-4.5v-11z"/><path d="M12 22V11M21 6.5l-9 4.5-9-4.5"/>'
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
  const cat = S.cats.find(c => c.id === p.category_id);
  return `<article class="card">
    <a class="pic" href="#/product/${p.id}" aria-label="${esc(nm(p))}">${im ? `<img src="${esc(im)}" alt="${esc(nm(p))}" loading="lazy" decoding="async" width="400" height="400">` : placeholder(p)}
      <span class="tags">${out ? `<span class="tag out">${t('out')}</span>` : ''}${pct ? `<span class="tag sale">${t('sale')} ${pct}%</span>` : ''}${!out && isNew(p) ? `<span class="tag new">${t('isNew')}</span>` : ''}</span></a>
    <button class="heart ${S.favs.has(p.id) ? 'on' : ''}" data-act="fav" data-id="${p.id}" aria-label="${t('favs')}">${ico('heart')}</button>
    <div class="body">
      ${cat ? `<span class="cat-lbl">${esc(nm(cat))}</span>` : ''}
      <h3><a href="#/product/${p.id}">${esc(nm(p))}</a></h3>
      <div class="price"><b>${money(unit(p))}</b>${p.sale_price ? `<s>${money(p.price)}</s>` : ''}</div>
      ${!out && p.stock <= p.low_stock_threshold ? `<span class="low">${t('left', { n: p.stock })}</span>` : ''}
      <div class="row2">
        <button class="btn btn-line" data-act="add" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('add')}</button>
        <button class="btn btn-gold" data-act="buy" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('buy')}</button>
      </div>
    </div></article>`;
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
  const n = S.cart.reduce((a, l) => a + l.qty, 0);
  const cc = $('#cartCount'), mcc = $('#mobCartCount'), fc = $('#favCount');
  if (cc) { cc.hidden = !n; cc.textContent = n; }
  if (mcc) { mcc.hidden = !n; mcc.textContent = n; }
  if (fc) { fc.hidden = !S.favs.size; fc.textContent = S.favs.size; }
}
function addToCart(pid, opt = {}, qty = 1) {
  const p = pById(pid); if (!p || p.stock <= 0) return;
  if (hasOpts(p) && ((p.options.sizes?.length && !opt.size) || (p.options.colors?.length && !opt.color))) {
    location.hash = '#/product/' + pid; toast(t('pickOpt'), true); return;
  }
  const l = { pid, qty, size: opt.size || '', color: opt.color || '' }, ex = S.cart.find(x => lineKey(x) === lineKey(l));
  if (ex) ex.qty = Math.min(ex.qty + qty, p.stock, 99);
  else S.cart.push({ ...l, qty: Math.min(qty, p.stock) });
  saveCart(); bump($('#cartBtn')); toast(t('added'));
}
const cartLines = (lines) => lines.map(l => ({ ...l, p: pById(l.pid) })).filter(l => l.p && l.p.stock > 0);
const linesSub = (lines) => cartLines(lines).reduce((a, l) => a + unit(l.p) * l.qty, 0);

function openDrawer() {
  closeAll();
  const lines = cartLines(S.cart), d = $('#drawer');
  d.innerHTML = `<div class="dh"><span>${t('cart')}</span><button class="ib" data-act="close" aria-label="x">✕</button></div>
  <div class="dl">${lines.length ? lines.map(l => `<div class="li"><div class="pic">${imgs(l.p)[0] ? `<img src="${esc(imgs(l.p)[0])}" alt="" loading="lazy">` : placeholder(l.p)}</div>
    <div><h4>${esc(nm(l.p))}</h4><small>${[l.size, l.color].filter(Boolean).map(esc).join(' · ')}</small><div class="price"><b>${money(unit(l.p))}</b></div>
    <div class="qty"><button data-act="dec" data-k="${esc(lineKey(l))}" aria-label="-">−</button><span>${l.qty}</span><button data-act="inc" data-k="${esc(lineKey(l))}" aria-label="+">+</button></div></div>
    <button class="rm" data-act="del" data-k="${esc(lineKey(l))}">${t('remove')}</button></div>`).join('') : `<div class="empty">${t('cartEmpty')}<br><a class="btn btn-dark btn-sm" href="#/shop" data-act="close">${t('continue')}</a></div>`}</div>
  ${lines.length ? `<div class="df"><div class="sum t"><span>${t('subtotal')}</span><span>${money(linesSub(S.cart))}</span></div><button class="btn btn-gold" data-act="checkout">${t('checkout')}</button></div>` : ''}`;
  d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); $('#scrim').hidden = false; document.body.classList.add('lock');
}

function openMobileNav() {
  closeAll();
  const m = $('#mobileNav'), h = location.hash || '#/';
  m.innerHTML = `<div class="dh"><span>Matjar-MRT</span><button class="ib" data-act="close" aria-label="x">✕</button></div>
  <div class="dl mnav-links">
    <a href="#/" class="${h === '#/' ? 'on' : ''}">${t('home')}</a>
    <a href="#/shop" class="${h === '#/shop' ? 'on' : ''}">${t('shop')}</a>
    <a href="#/shop?offers=1" class="${h.includes('offers=1') ? 'on' : ''}">${t('offers')}</a>
    <a href="#/track" class="${h === '#/track' ? 'on' : ''}">${t('track')}</a>
    <a href="#/favorites" class="${h === '#/favorites' ? 'on' : ''}">${t('favs')}</a>
    <div class="mnav-sec">${t('cats')}</div>
    ${S.cats.map(c => `<a href="#/shop?cat=${esc(c.slug)}">${esc(nm(c))}</a>`).join('')}
    <div class="mnav-sec">${t('policies')}</div>
    <a href="#/policies">${t('pol')}</a>
    <button data-act="lang">${S.lang === 'ar' ? 'Français (FR)' : 'العربية (AR)'}</button>
  </div>`;
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); $('#scrim').hidden = false; document.body.classList.add('lock');
}

function closeAll() {
  $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true');
  $('#mobileNav').classList.remove('open'); $('#mobileNav').setAttribute('aria-hidden', 'true');
  $('#scrim').hidden = true; $('#modal').hidden = true; document.body.classList.remove('lock');
}

/* ---------- checkout (with review step + idempotency) ---------- */
let CK = null;
function openCheckout(lines) {
  const ls = cartLines(lines); if (!ls.length) return;
  const saved = store.get('cust', {});
  const fingerprint = JSON.stringify(cartLines(lines).map(l => [l.pid, Number(l.qty), l.size || '', l.color || '']).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))));
  const pendingKeys = store.get('pendingOrderKeys', {});
  const idempotencyKey = pendingKeys[fingerprint] || genUUID();
  pendingKeys[fingerprint] = idempotencyKey;
  store.set('pendingOrderKeys', pendingKeys);
  CK = { lines, fingerprint, discount: 0, code: '', zone: null, step: 'form', idempotencyKey, form: null };
  closeAll();
  $('#scrim').hidden = false; document.body.classList.add('lock');
  renderCheckout();
}

function renderCheckout() {
  const m = $('#modal'); m.hidden = false;
  const ls = cartLines(CK.lines), saved = store.get('cust', {});
  const cod = S.settings.payment_cod?.enabled !== false;
  if (CK.step === 'review' && CK.form) {
    const sub = linesSub(CK.lines), fee = feeFor(CK.zone, sub), tot = Math.max(0, sub - CK.discount + (fee || 0));
    m.innerHTML = `<div class="sheet"><h3>${t('ckReviewT')}<button class="ib" data-act="close" aria-label="x">✕</button></h3>
      <div class="form">
        <div class="rev-box">
          ${ls.map(l => `<div class="rev-row"><span>${esc(nm(l.p))} ${[l.size, l.color].filter(Boolean).map(esc).join(' ')} × ${l.qty}</span><b>${money(unit(l.p) * l.qty)}</b></div>`).join('')}
        </div>
        <div class="rev-box">
          <div class="rev-row"><span>${t('name')}</span><b>${esc(CK.form.name)}</b></div>
          <div class="rev-row"><span>${t('phone')}</span><b dir="ltr">${esc(CK.form.phone)}</b></div>
          <div class="rev-row"><span>${t('zone')}</span><b>${esc(nm(CK.zone))}</b></div>
          <div class="rev-row"><span>${t('addr')}</span><b>${esc(CK.form.addr)}</b></div>
          ${CK.form.note ? `<div class="rev-row"><span>${t('note')}</span><b>${esc(CK.form.note)}</b></div>` : ''}
          <div class="rev-row"><span>${t('pay')}</span><b>${t('cod')}</b></div>
        </div>
        <div class="rev-box">
          <div class="sum"><span>${t('subtotal')}</span><span>${money(sub)}</span></div>
          ${CK.discount ? `<div class="sum"><span>${t('discount')} (${esc(CK.code)})</span><span>− ${money(CK.discount)}</span></div>` : ''}
          <div class="sum"><span>${t('delivery')}</span><span>${fee === 0 ? t('free') : money(fee)}</span></div>
          <div class="sum t"><span>${t('total')}</span><span>${money(tot)}</span></div>
        </div>
        <div id="ckErr"></div>
        <div style="display:grid;grid-template-columns:1fr 1.5fr;gap:10px">
          <button type="button" class="btn btn-line" data-act="ckedit">${t('editBtn')}</button>
          <button type="button" class="btn btn-gold" id="ckConfirmBtn" data-act="cksend">${t('confirm')}</button>
        </div>
      </div></div>`;
    return;
  }

  const fv = CK.form || {};
  m.innerHTML = `<div class="sheet"><h3>${t('ckT')}<button class="ib" data-act="close" aria-label="x">✕</button></h3>
  <form class="form" id="ckForm" novalidate>
    <div>${ls.map(l => `<div class="sum"><span>${esc(nm(l.p))} ${[l.size, l.color].filter(Boolean).map(esc).join(' ')} × ${l.qty}</span><b>${money(unit(l.p) * l.qty)}</b></div>`).join('')}</div>
    <label>${t('name')}<input class="fld" name="name" autocomplete="name" required maxlength="80" value="${esc(fv.name ?? saved.name ?? '')}"></label>
    <label>${t('phone')}<input class="fld" name="phone" type="tel" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="22XXXXXX / 36XXXXXX / 46XXXXXX" required maxlength="20" value="${esc(fv.phone ?? saved.phone ?? '')}"></label>
    <label>${t('zone')}<select class="fld" name="zone" required><option value="">${t('zonePick')}</option>${S.zones.map(z => `<option value="${z.id}" ${CK.zone?.id === z.id ? 'selected' : ''}>${esc(nm(z))} (${z.fee > 0 ? money(z.fee) : t('free')})</option>`).join('')}</select></label>
    <label>${t('addr')}<textarea class="fld" name="addr" required maxlength="300">${esc(fv.addr ?? saved.addr ?? '')}</textarea></label>
    <label>${t('note')}<input class="fld" name="note" maxlength="500" value="${esc(fv.note ?? '')}"></label>
    <label>${t('code')}<span style="display:flex;gap:8px"><input class="fld" name="code" style="flex:1" autocapitalize="characters" value="${esc(CK.code || '')}"><button type="button" class="btn btn-dark btn-sm" data-act="applycode">${t('apply')}</button></span></label>
    <div class="pay"><b>${t('pay')}</b>
      <div class="po ${cod ? 'on' : 'off'}"><input type="radio" checked ${cod ? '' : 'disabled'} aria-label="${t('cod')}"> ${t('cod')}</div>
    </div>
    <div id="ckSum"></div><div id="ckErr"></div>
    <button class="btn btn-gold" id="ckBtn" type="submit" ${cod ? '' : 'disabled'}>${t('reviewBtn')}</button>
  </form></div>`;
  updateSum();
  $('#ckForm').zone.addEventListener('change', (e) => { CK.zone = S.zones.find(z => z.id === e.target.value) || null; updateSum(); });
}

function feeFor(zone, sub) { if (!zone) return null; return (zone.free_over != null && sub >= zone.free_over) ? 0 : Number(zone.fee); }
function updateSum() {
  const sub = linesSub(CK.lines), fee = feeFor(CK.zone, sub), tot = Math.max(0, sub - CK.discount + (fee || 0));
  $('#ckSum').innerHTML = `<div class="sum"><span>${t('subtotal')}</span><span>${money(sub)}</span></div>
  ${CK.discount ? `<div class="sum"><span>${t('discount')}</span><span>− ${money(CK.discount)}</span></div>` : ''}
  <div class="sum"><span>${t('delivery')}</span><span>${fee == null ? '—' : fee === 0 ? t('free') : money(fee)}</span></div>
  <div class="sum t"><span>${t('total')}</span><span>${money(tot)}</span></div>`;
}
async function applyCode() {
  const f = $('#ckForm'), code = f.code.value.trim(); if (!code) return;
  const { data, error } = await sb.rpc('check_discount', { p_code: code, p_subtotal: linesSub(CK.lines) });
  if (error) return toast(t('loadFail'), true);
  if (data.valid) { CK.discount = Number(data.discount); CK.code = code; toast(t('codeOk')); }
  else { CK.discount = 0; CK.code = ''; toast(data.message, true); }
  updateSum();
}
function reviewCheckoutForm(e) {
  e.preventDefault();
  const f = e.target, err = $('#ckErr'); err.innerHTML = '';
  const name = f.name.value.trim(), phone = normalizeMRPhone(f.phone.value), addr = f.addr.value.trim(), note = f.note.value.trim();
  const validMR = /^[234]\d{7}$/.test(phone);
  const bad = name.length < 2 ? t('needName') : !validMR ? t('needPhone') : !f.zone.value ? t('needZone') : addr.length < 3 ? t('needAddr') : '';
  if (bad) { err.innerHTML = `<div class="err">${bad}</div>`; return; }
  CK.form = { name, phone, addr, note, zoneId: f.zone.value };
  CK.step = 'review';
  renderCheckout();
}
async function confirmAndSendOrder() {
  const err = $('#ckErr'), btn = $('#ckConfirmBtn'); if (!btn || btn.disabled) return;
  err.innerHTML = '';
  if (!navigator.onLine) { err.innerHTML = `<div class="err">${t('offline')}</div>`; return; }
  btn.disabled = true; btn.textContent = t('sending');
  try {
    const { data, error } = await sb.rpc('create_order', {
      p_name: CK.form.name,
      p_phone: CK.form.phone,
      p_address: CK.form.addr,
      p_zone_id: CK.form.zoneId,
      p_payment_method: 'cod',
      p_note: CK.form.note || null,
      p_discount_code: CK.code || null,
      p_items: CK.lines.map(l => ({ product_id: l.pid, quantity: l.qty, size: l.size || null, color: l.color || null })),
      p_idempotency_key: CK.idempotencyKey
    });
    if (error) throw error;
    store.set('cust', { name: CK.form.name, phone: CK.form.phone, addr: CK.form.addr });
    const pendingKeys = store.get('pendingOrderKeys', {});
    delete pendingKeys[CK.fingerprint];
    store.set('pendingOrderKeys', pendingKeys);
    if (CK.lines === S.cart) { S.cart = []; saveCart(); }
    store.set('last', { ...data, name: CK.form.name, phone: CK.form.phone, at: Date.now() });
    await load().catch(() => {});
    closeAll();
    location.hash = '#/order/' + data.order_number;
  } catch (er) {
    btn.disabled = false; btn.textContent = t('confirm');
    const msg = er?.message || '';
    err.innerHTML = `<div class="err">${esc(/Failed to fetch|NetworkError|fetch/i.test(msg) ? t('offline') : msg)}</div>`;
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
  const newest = S.products.filter(p => p.stock > 0).slice(0, 8);
  const reviews = S.settings.reviews;
  return `<section class="hero"><div class="wrap hero-in">
    <div class="rv"><span class="eyebrow">${t('eyebrow')}</span><h1>${t('h1a')} <em>${t('h1b')}</em><br>${t('h1c')}</h1><p>${t('heroP')}</p>
      <div class="cta"><a class="btn btn-gold" href="#/shop">${t('start')}</a><a class="btn btn-line" href="#/shop?offers=1">${t('discover')}</a></div>
      <div class="hero-pills"><span>✓ ${t('p1')}</span><span>✓ ${t('p2')}</span><span>✓ ${t('p3')}</span></div>
    </div>
    ${heroScene()}</div></section>
  <section class="sec"><div class="wrap trust rv">${[['cash', 'w1'], ['phone', 'w2'], ['truck', 'w3'], ['shield', 'w4']].map(([i, k]) => `<div class="tr">${ico(i)}<div><b>${t(k)}</b><span>${t(k + 'd')}</span></div></div>`).join('')}</div></section>
  <section class="sec alt"><div class="wrap"><div class="sec-h rv"><div><h2>${t('cats')}</h2></div></div><div class="cats rv">${S.cats.map(c => {
    const cnt = S.products.filter(p => p.category_id === c.id).length;
    return `<a class="cat" href="#/shop?cat=${esc(c.slug)}">${ico(catIcon(c.slug))}<div>${esc(nm(c))}</div><small>${t('productsCount', { n: cnt })}</small></a>`;
  }).join('')}</div></div></section>
  <section class="sec"><div class="wrap"><div class="sec-h rv"><div><h2>${t('best')}</h2></div><a class="more" href="#/shop?sort=best">${t('viewAll')} ›</a></div><div class="grid rv">${best.map(card).join('') || `<div class="empty">${t('none')}</div>`}</div></div></section>
  ${sales.length ? `<section class="sec alt"><div class="wrap"><div class="sec-h rv"><div><h2>${t('offersT')}</h2></div><a class="more" href="#/shop?offers=1">${t('viewAll')} ›</a></div><div class="grid rv">${sales.map(card).join('')}</div></div></section>` : ''}
  <section class="sec ${sales.length ? '' : 'alt'}"><div class="wrap"><div class="sec-h rv"><div><h2>${t('newArrivals')}</h2></div><a class="more" href="#/shop?sort=new">${t('viewAll')} ›</a></div><div class="grid rv">${newest.map(card).join('') || `<div class="empty">${t('none')}</div>`}</div></div></section>
  <section class="sec ${sales.length ? 'alt' : ''}"><div class="wrap"><div class="sec-h rv"><div><h2>${t('how')}</h2></div></div><div class="steps rv">${[1, 2, 3, 4].map(i => `<div class="st"><b>${t('s' + i)}</b><br><span>${t('s' + i + 'd')}</span></div>`).join('')}</div></div></section>
  ${Array.isArray(reviews) && reviews.length ? `<section class="sec"><div class="wrap"><div class="sec-h rv"><div><h2>${S.lang === 'fr' ? 'Avis clients' : 'آراء العملاء'}</h2></div></div><div class="grid rv">${reviews.map(r => `<div class="st"><b>${esc(r.name)}</b><br><span>${esc(r.text)}</span></div>`).join('')}</div></div></section>` : ''}`;
};

views.shop = (q) => {
  const cat = q.get('cat') || '';
  return `<div class="wrap" style="padding-block:30px"><div class="sec-h"><h2>${q.get('offers') ? t('offersT') : t('shop')}</h2></div>
  <div class="bar"><div class="chips"><a class="chip ${!cat ? 'on' : ''}" href="#/shop">${t('all')}</a>${S.cats.map(c => `<a class="chip ${cat === c.slug ? 'on' : ''}" href="#/shop?cat=${esc(c.slug)}">${esc(nm(c))}</a>`).join('')}</div>
  <select class="fld" id="fSort" aria-label="${t('sort')}"><option value="new">${t('sNew')}</option><option value="best">${t('sBest')}</option><option value="low">${t('sLow')}</option><option value="high">${t('sHigh')}</option></select>
  <input class="fld pr" id="fMin" type="number" min="0" inputmode="numeric" placeholder="${t('min')}"><input class="fld pr" id="fMax" type="number" min="0" inputmode="numeric" placeholder="${t('max')}">
  <input class="fld" id="fQ" type="search" style="flex:1;min-width:180px" placeholder="${t('search')}" value="${esc(q.get('q') || '')}"></div>
  <div class="grid" id="shopGrid"></div></div>`;
};

function matchesSearch(p, termNorm) {
  if (!termNorm) return true;
  const hay = normText([p.name_ar, p.name_fr, p.description_ar, p.description_fr].filter(Boolean).join(' '));
  return termNorm.split(/\s+/).every(tok => hay.includes(tok));
}

function fillShop(q) {
  const cat = S.cats.find(c => c.slug === q.get('cat'));
  const s = $('#fSort').value, min = +$('#fMin').value || 0, max = +$('#fMax').value || Infinity;
  const term = normText($('#fQ').value);
  let list = S.products.filter(p =>
    (!cat || p.category_id === cat.id) &&
    (!q.get('offers') || p.sale_price) &&
    unit(p) >= min && unit(p) <= max &&
    matchesSearch(p, term)
  );
  list.sort(
    s === 'low' ? (a, b) => unit(a) - unit(b) :
    s === 'high' ? (a, b) => unit(b) - unit(a) :
    s === 'best' ? (a, b) => (b.is_bestseller - a.is_bestseller) || (b.sold_count - a.sold_count) :
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );
  $('#shopGrid').innerHTML = list.length ? list.map(card).join('') : `<div class="empty" style="grid-column:1/-1">${t('none')}</div>`;
}

views.product = (id) => {
  const p = pById(id); if (!p) return `<div class="empty">${t('home404')}<br><a class="btn btn-dark" href="#/shop">${t('shop')}</a></div>`;
  const ims = imgs(p), out = p.stock <= 0;
  const cat = S.cats.find(x => x.id === p.category_id);
  const rel = S.products.filter(x => x.category_id === p.category_id && x.id !== p.id && x.stock > 0).slice(0, 4);
  const opt = (k, label, arr) => arr?.length ? `<div class="opt"><b>${label}</b><div class="opts" data-opt="${k}">${arr.map(v => `<button type="button" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div></div>` : '';
  const stockBadge = out
    ? `<span class="stock-pill out">${t('out')}</span>`
    : p.stock <= p.low_stock_threshold
      ? `<span class="stock-pill low">${t('left', { n: p.stock })}</span>`
      : `<span class="stock-pill">${t('inStock', { n: p.stock })}</span>`;

  return `<div class="wrap"><div class="crumb"><a href="#/">${t('home')}</a> › <a href="#/shop">${t('shop')}</a>${cat ? ` › <a href="#/shop?cat=${esc(cat.slug)}">${esc(nm(cat))}</a>` : ''}</div>
  <div class="pp">
    <div class="gal">
      <div class="main" id="gMain" data-act="zoom" data-u="${esc(ims[0] || '')}">
        ${ims[0] ? `<img src="${esc(ims[0])}" alt="${esc(nm(p))}" width="600" height="600"><span class="zoom-hint">${t('zoom')}</span>` : placeholder(p)}
      </div>
      ${ims.length > 1 ? `<div class="thumbs">${ims.map((u, i) => `<button class="${i ? '' : 'on'}" data-act="thumb" data-u="${esc(u)}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
    </div>
    <div class="info">
      <h1>${esc(nm(p))}</h1>
      <div class="price"><b>${money(unit(p))}</b>${p.sale_price ? `<s>${money(p.price)}</s>` : ''}</div>
      ${stockBadge}
      <p class="desc">${esc(S.lang === 'fr' && p.description_fr ? p.description_fr : p.description_ar || '')}</p>
      ${opt('size', t('size'), p.options?.sizes)}${opt('color', t('color'), p.options?.colors)}
      <div class="opt"><b>${t('qty')}</b><div class="qty"><button data-act="pdec" aria-label="-">−</button><span id="pq">1</span><button data-act="pinc" aria-label="+">+</button></div></div>
      <div class="buy">
        <button class="btn btn-line" data-act="padd" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('add')}</button>
        <button class="btn btn-gold" data-act="pbuy" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('buy')}</button>
        <button class="btn btn-line" data-act="fav" data-id="${p.id}" aria-label="${t('favs')}">${S.favs.has(p.id) ? '♥' : '♡'}</button>
      </div>
    </div>
  </div>
  ${rel.length ? `<div class="sec"><div class="sec-h"><h2>${t('related')}</h2></div><div class="grid">${rel.map(card).join('')}</div></div>` : ''}</div>`;
};

views.favorites = () => {
  const l = S.products.filter(p => S.favs.has(p.id));
  return `<div class="wrap" style="padding-block:30px"><div class="sec-h"><h2>${t('favs')}</h2></div>${l.length ? `<div class="grid">${l.map(card).join('')}</div>` : `<div class="empty">${t('favEmpty')}<br><a class="btn btn-dark" href="#/shop">${t('start')}</a></div>`}</div>`;
};

views.track = () => `<div class="wrap" style="max-width:540px;padding-block:40px"><div class="sec-h"><div><h2>${t('trackT')}</h2><p>${t('trackP')}</p></div></div>
  <form class="form" id="trForm"><input class="fld" name="n" placeholder="MRT-XXXXXX" required autocapitalize="characters"><input class="fld" name="p" type="tel" dir="ltr" placeholder="${t('phone')}" required><button class="btn btn-gold">${t('trackBtn')}</button></form><div id="trRes"></div></div>`;

views.order = (num) => {
  const last = store.get('last', null), info = storeInfo(), wa = (info.whatsapp || '').replace(/\D/g, '');
  const mine = last && last.order_number === num ? last : null;
  const msg = mine ? encodeURIComponent(`${S.lang === 'fr' ? 'Bonjour, je confirme ma commande' : 'مرحباً، أؤكد طلبي'} ${num} — ${money(mine.total)}`) : '';
  return `<div class="wrap"><div class="ok-box"><div class="okc"><svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg></div><h2>${t('thanks')}</h2><p>${t('onum')}</p><div class="onum">${esc(num)}</div>
  ${mine ? `<p><b>${t('total')}: ${money(mine.total)}</b> · ${t('cod')}</p>` : ''}<p style="max-width:420px;margin:10px auto;color:var(--muted)">${t('keep')}</p>
  <div class="cta" style="justify-content:center;margin-top:18px">
    ${wa && mine ? `<a class="btn btn-gold" href="https://wa.me/${esc(wa)}?text=${msg}" target="_blank" rel="noopener">${t('wa')}</a>` : ''}
    <a class="btn btn-dark" href="#/shop">${t('back')}</a>
    <a class="btn btn-line" href="#/track">${t('track')}</a>
  </div></div></div>`;
};

views.policies = () => {
  const p = S.settings.policies || {};
  const d = { delivery: t('polDeliveryD'), payment: t('polPaymentD'), returns: t('polReturnsD'), privacy: t('polPrivacyD') };
  const L = { delivery: t('polDeliveryL'), payment: t('polPaymentL'), returns: t('polReturnsL'), privacy: t('polPrivacyL') };
  return `<div class="wrap legal"><h1>${t('pol')}</h1>${Object.keys(L).map(k => `<h2>${L[k]}</h2><p>${esc(p[k] || d[k])}</p>`).join('')}</div>`;
};

/* ---------- SEO Structured Data ---------- */
function updateSEO(seg) {
  const ld = $('#ld-json');
  const p = seg[0] === 'product' ? pById(seg[1]) : null;
  if (p) {
    const title = `${nm(p)} | Matjar-MRT`;
    const desc = (S.lang === 'fr' && p.description_fr ? p.description_fr : p.description_ar || title).slice(0, 160);
    document.title = title;
    $('meta[name="description"]')?.setAttribute('content', desc);
    const im = imgs(p)[0] || 'https://matjarmrt.vercel.app/assets/logo.svg';
    if (ld) {
      ld.textContent = JSON.stringify({
        '@context': 'https://schema.org/',
        '@type': 'Product',
        name: nm(p),
        image: imgs(p),
        description: desc,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'MRU',
          price: unit(p),
          availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
        }
      });
    }
  } else {
    document.title = 'Matjar-MRT | ' + (S.lang === 'fr' ? 'Boutique en ligne en Mauritanie' : 'المنصة الموريتانية للتسوق الإلكتروني');
    if (ld) {
      ld.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Store',
        name: 'Matjar-MRT',
        url: 'https://matjarmrt.vercel.app/'
      });
    }
  }
}

/* ---------- router ---------- */
let routeSeq = 0;
function renderChrome() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  $('#langBtn').textContent = S.lang === 'ar' ? 'FR' : 'ع';
  $('#q').placeholder = t('search');
  const h = location.hash || '#/';
  $('#nav').innerHTML = [['#/', 'home'], ['#/shop', 'shop'], ['#/shop?offers=1', 'offers'], ['#/track', 'track']].map(([u, k]) => `<a href="${u}" class="${h === u ? 'on' : ''}">${t(k)}</a>`).join('');

  $('#mobBar').innerHTML = `
    <a href="#/" class="${h === '#/' ? 'on' : ''}">${ico('home')}<span>${t('home')}</span></a>
    <a href="#/shop" class="${h === '#/shop' ? 'on' : ''}">${ico('grid')}<span>${t('shop')}</span></a>
    <a href="#/shop?offers=1" class="${h.includes('offers=1') ? 'on' : ''}">${ico('tag')}<span>${t('offers')}</span></a>
    <button data-act="cart">${ico('cart')}<span>${t('cart')}</span><b class="bd" id="mobCartCount" hidden>0</b></button>
    <a href="#/track" class="${h === '#/track' ? 'on' : ''}">${ico('box')}<span>${t('track')}</span></a>`;

  const i = storeInfo();
  $('#footer').innerHTML = `<div class="wrap ft"><div><div class="brand" style="color:#fff"><img src="assets/logo.svg" width="38" height="38" alt=""><span>Matjar-MRT</span></div><p style="margin-top:10px">${esc(S.lang === 'fr' ? 'La plateforme mauritanienne de shopping en ligne' : i.tagline_ar || '')}</p></div>
    <div><h4>${t('contact')}</h4>${i.whatsapp ? `<a href="https://wa.me/${esc(String(i.whatsapp).replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp: ${esc(i.whatsapp)}</a>` : ''}${i.phone ? `<a href="tel:${esc(i.phone)}">${esc(i.phone)}</a>` : ''}${i.email ? `<a href="mailto:${esc(i.email)}">${esc(i.email)}</a>` : ''}${i.instagram ? `<a href="${esc(i.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ''}${i.facebook ? `<a href="${esc(i.facebook)}" target="_blank" rel="noopener">Facebook</a>` : ''}${!(i.whatsapp || i.phone || i.email) ? `<span>—</span>` : ''}</div>
    <div><h4>${t('policies')}</h4><a href="#/policies">${t('pol')}</a><a href="#/track">${t('track')}</a><a href="#/shop">${t('shop')}</a><a href="#/favorites">${t('favs')}</a></div></div><div class="cp">© ${new Date().getFullYear()} Matjar-MRT — ${t('rights')}</div>`;
  renderBadges();
}

async function route() {
  const seq = ++routeSeq, app = $('#app'), raw = (location.hash || '#/').slice(1), [path, qs] = raw.split('?'), q = new URLSearchParams(qs || ''), seg = path.split('/').filter(Boolean);
  closeAll(); renderChrome();
  if (!S.ready) {
    app.innerHTML = `<div class="wrap" style="padding-block:40px">${skeleton(8)}</div>`;
    try { await load(); } catch { app.innerHTML = `<div class="empty">${t('loadFail')}<br><button class="btn btn-dark" id="retry">${t('retry')}</button></div>`; $('#retry').onclick = route; return; }
    if (seq !== routeSeq) return; renderChrome();
  }
  let html;
  switch (seg[0]) {
    case undefined: html = views.home(); break;
    case 'shop': html = views.shop(q); break;
    case 'product': html = views.product(seg[1]); break;
    case 'favorites': html = views.favorites(); break;
    case 'track': html = views.track(); break;
    case 'order': html = views.order(seg[1] || ''); break;
    case 'policies': html = views.policies(); break;
    default: html = `<div class="empty">${t('home404')}<br><a class="btn btn-dark" href="#/">${t('home')}</a></div>`;
  }
  app.innerHTML = html; app.classList.remove('pt'); void app.offsetWidth; app.classList.add('pt');
  scrollTo({ top: 0, behavior: 'instant' });
  updateSEO(seg);
  if (seg[0] === 'shop') {
    fillShop(q);
    const f = () => fillShop(q);
    ['#fSort', '#fMin', '#fMax', '#fQ'].forEach(s => $(s).addEventListener('input', f));
    $('#fSort').value = q.get('sort') || 'new';
    f();
  }
  if (seg[0] === undefined) initHero();
  if (seg[0] === 'track') $('#trForm').onsubmit = doTrack;
  initReveal();
}

function initReveal() {
  const els = document.querySelectorAll('.rv:not(.in)');
  if (!('IntersectionObserver' in window)) return els.forEach(e => e.classList.add('in'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach(e => io.observe(e));
}

function initHero() {
  const v = $('#heroVid'); if (!v) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hv = storeInfo().hero_video; if (!hv || reduce) return;
  Promise.resolve().then(() => { v.src = hv; v.addEventListener('canplay', () => { v.classList.add('on'); v.play().catch(() => {}); }, { once: true }); });
}

async function doTrack(e) {
  e.preventDefault(); const f = e.target, out = $('#trRes'); out.innerHTML = skeleton(1);
  const { data, error } = await sb.rpc('track_order', { p_number: f.n.value, p_phone: normalizeMRPhone(f.p.value) });
  if (error) { out.innerHTML = `<div class="err">${t('loadFail')}</div>`; return; }
  if (!data) { out.innerHTML = `<div class="err" style="margin-top:14px">${t('notFound')}</div>`; return; }
  const seq = ['new', 'processing', 'shipped', 'completed'], idx = seq.indexOf(data.status);
  out.innerHTML = `<div class="rev-box" style="margin-top:20px"><div><b>${esc(data.order_number)}</b> — <b>${money(data.total)}</b></div>
  ${data.status === 'cancelled' ? `<div class="err">${t('st_cancelled')}</div>` : `<div class="tl">${seq.map((s, i) => `<div class="${i <= idx ? 'on' : ''}">${t('st_' + s)}</div>`).join('')}</div>`}
  ${data.items.map(i => `<div class="sum"><span>${esc(i.name)} ${[i.size, i.color].filter(Boolean).map(esc).join(' ')} × ${i.qty}</span><b>${money(i.price * i.qty)}</b></div>`).join('')}</div>`;
}

/* ---------- events ---------- */
document.addEventListener('click', (e) => {
  if (e.target.closest('#mobileNav a')) { closeAll(); return; }
  const el = e.target.closest('[data-act]');
  if (!el) { if (e.target.id === 'scrim') closeAll(); return; }
  const a = el.dataset.act, id = el.dataset.id;
  if (a === 'lang') { S.lang = S.lang === 'ar' ? 'fr' : 'ar'; store.set('lang', S.lang); route(); }
  else if (a === 'mnav') openMobileNav();
  else if (a === 'cart') openDrawer();
  else if (a === 'close') closeAll();
  else if (a === 'add') addToCart(id);
  else if (a === 'buy') {
    const p = pById(id);
    if (!p || p.stock <= 0) return;
    if (hasOpts(p)) { location.hash = '#/product/' + id; toast(t('pickOpt'), true); }
    else openCheckout([{ pid: id, qty: 1, size: '', color: '' }]);
  }
  else if (a === 'fav') {
    S.favs.has(id) ? S.favs.delete(id) : S.favs.add(id);
    store.set('favs', [...S.favs]); renderBadges(); bump($('#favBtn'));
    document.querySelectorAll(`[data-act=fav][data-id="${id}"]`).forEach(b => {
      b.classList.toggle('on', S.favs.has(id));
      if (b.classList.contains('btn')) b.textContent = S.favs.has(id) ? '♥' : '♡';
    });
    if (location.hash === '#/favorites') route();
  }
  else if (a === 'inc' || a === 'dec' || a === 'del') {
    const l = S.cart.find(x => lineKey(x) === el.dataset.k), p = l && pById(l.pid);
    if (!l) return;
    if (a === 'del') S.cart = S.cart.filter(x => x !== l);
    else { l.qty += a === 'inc' ? 1 : -1; l.qty = Math.max(1, Math.min(l.qty, p ? p.stock : 99, 99)); }
    saveCart(); openDrawer();
  }
  else if (a === 'checkout') openCheckout(S.cart);
  else if (a === 'applycode') applyCode();
  else if (a === 'ckedit') { CK.step = 'form'; renderCheckout(); }
  else if (a === 'cksend') confirmAndSendOrder();
  else if (a === 'thumb') {
    const gm = $('#gMain');
    gm.dataset.u = el.dataset.u;
    gm.innerHTML = `<img src="${esc(el.dataset.u)}" alt=""><span class="zoom-hint">${t('zoom')}</span>`;
    document.querySelectorAll('.thumbs button').forEach(b => b.classList.toggle('on', b === el));
  }
  else if (a === 'zoom' && el.dataset.u) {
    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML = `<button type="button" aria-label="close">✕</button><img src="${esc(el.dataset.u)}" alt="">`;
    lb.onclick = () => lb.remove();
    document.body.append(lb);
  }
  else if (a === 'pinc' || a === 'pdec') {
    const s = $('#pq'); s.textContent = Math.max(1, Math.min(99, +s.textContent + (a === 'pinc' ? 1 : -1)));
  }
  else if (a === 'padd' || a === 'pbuy') {
    const p = pById(id), sel = {};
    document.querySelectorAll('.opts').forEach(g => { const on = g.querySelector('.on'); sel[g.dataset.opt] = on ? on.dataset.v : ''; });
    if ((p.options?.sizes?.length && !sel.size) || (p.options?.colors?.length && !sel.color)) return toast(t('pickOpt'), true);
    const qty = Math.min(+$('#pq').textContent, p.stock);
    if (a === 'padd') addToCart(id, sel, qty);
    else openCheckout([{ pid: id, qty, size: sel.size || '', color: sel.color || '' }]);
  }
});

document.addEventListener('click', (e) => {
  const b = e.target.closest('.opts button');
  if (b) b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
});
document.addEventListener('submit', (e) => { if (e.target.id === 'ckForm') reviewCheckoutForm(e); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
addEventListener('hashchange', route);
window.addEventListener('error', (ev) => { console.error('Matjar-MRT error:', ev.error || ev.message); });
window.addEventListener('unhandledrejection', (ev) => { console.error('Matjar-MRT async error:', ev.reason); });

const upd = () => { const o = $('#offline'); o.hidden = navigator.onLine; o.textContent = t('offline'); };
addEventListener('online', upd); addEventListener('offline', upd);

let st;
$('#q').addEventListener('input', (e) => {
  clearTimeout(st);
  const raw = e.target.value.trim(), v = normText(raw), box = $('#sugg');
  if (!v || !S.ready) { box.hidden = true; return; }
  st = setTimeout(() => {
    const m = S.products.filter(p => matchesSearch(p, v)).slice(0, 6);
    box.innerHTML = m.map(p => `<a href="#/product/${p.id}"><span class="sugg-l">${imgs(p)[0] ? `<img src="${esc(imgs(p)[0])}" alt="">` : ''}<span>${esc(nm(p))}</span></span><b>${money(unit(p))}</b></a>`).join('') +
      `<a href="#/shop?q=${encodeURIComponent(raw)}"><span>${t('viewAll')} (${m.length}) ›</span></a>`;
    box.hidden = false;
  }, 150);
});
$('#q').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { location.hash = '#/shop?q=' + encodeURIComponent(e.target.value.trim()); $('#sugg').hidden = true; }
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#searchBox')) $('#sugg').hidden = true;
  else if (e.target.closest('#sugg a')) { $('#sugg').hidden = true; $('#q').value = ''; }
});

upd(); renderBadges(); route();
})();
