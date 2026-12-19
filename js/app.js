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
Object.assign(T.ar, { allProducts: 'جميع المنتجات', catsNav: 'الأقسام', account: 'حسابي', contactUs: 'اتصل بنا', menu: 'القائمة', close: 'إغلاق', skip: 'تخطَّ إلى المحتوى', shopNow: 'تسوق الآن',
  newT: 'المنتجات الجديدة', featuredT: 'المنتجات المميزة', suggestedT: 'مقترحة لك', promoK: 'تسوّق بثقة', promoT: 'اختر ما تحب، وادفع عندما يصلك', promoP: 'طلبك يُسجَّل أولاً ثم تُرسل تفاصيله عبر واتساب. لا حساب، ولا دفع مسبق.',
  results: '{n} منتج', reset: 'مسح التصفية', price: 'السعر', inStock: 'متوفر', zoomIn: 'تكبير الصورة', prev: 'السابق', next: 'التالي', browse: 'تصفح المنتجات', drag: 'اسحب لتدوير العرض',
  feeZone: 'تُحسب حسب المنطقة', savedT: 'بياناتك المحفوظة على هذا الجهاز', savedNone: 'لا توجد بيانات محفوظة بعد. تُحفظ عند أول طلب.', clear: 'مسح البيانات', cleared: 'تم مسح البيانات', lastOrder: 'آخر طلب', noAccount: 'لا تحتاج إلى حساب للشراء.', quick: 'وصول سريع', lang: 'Français', whatsapp: 'واتساب', call: 'اتصال', email: 'البريد', noContact: 'لا توجد وسائل اتصال مضافة بعد.', qtyMax: 'هذه أقصى كمية متوفرة', picks: 'من المتجر' });
Object.assign(T.fr, { allProducts: 'Tous les produits', catsNav: 'Catégories', account: 'Mon espace', contactUs: 'Contact', menu: 'Menu', close: 'Fermer', skip: 'Aller au contenu', shopNow: 'Acheter maintenant',
  newT: 'Nouveautés', featuredT: 'Produits vedettes', suggestedT: 'Pour vous', promoK: 'Achetez en confiance', promoT: 'Choisissez, payez à la réception', promoP: 'Votre commande est enregistrée puis envoyée par WhatsApp. Sans compte, sans paiement d’avance.',
  results: '{n} produit(s)', reset: 'Effacer les filtres', price: 'Prix', inStock: 'En stock', zoomIn: 'Agrandir l’image', prev: 'Précédent', next: 'Suivant', browse: 'Voir les produits', drag: 'Glissez pour faire tourner',
  feeZone: 'Selon la zone', savedT: 'Vos informations sur cet appareil', savedNone: 'Rien d’enregistré. Vos informations le seront à la première commande.', clear: 'Effacer', cleared: 'Informations effacées', lastOrder: 'Dernière commande', noAccount: 'Aucun compte n’est nécessaire pour acheter.', quick: 'Accès rapide', lang: 'العربية', whatsapp: 'WhatsApp', call: 'Appeler', email: 'E-mail', noContact: 'Aucun contact pour le moment.', qtyMax: 'Quantité maximale disponible', picks: 'En boutique',
  s3d: 'Nom et téléphone' });
Object.assign(T.ar, { renderErrorTitle:'تعذّر عرض المتجر', renderErrorBody:'حدث خطأ أثناء تجهيز الصفحة. أعد المحاولة.', technicalDetails:'تفاصيل تقنية', browseProducts:'تصفّح المنتجات', categoryBrowse:'تصفّح القسم', productCount:'{n} منتج', stripCod:'الدفع عند الاستلام', stripFast:'طلب سريع', stripAll:'منتجات متنوعة للجميع', heroEyebrow:'MATJAR MRT • وجهتك للتسوق', heroTitle:'كل ما تبحث عنه', heroTitle2:'في مكان واحد', heroText:'اكتشف تشكيلة متنوعة من الملابس والعطور ومستحضرات التجميل والإكسسوارات والمزيد.', discoverOffers:'اكتشف العروض', shopEasy:'تسوّق بسهولة', browseCategories:'تصفّح الأقسام', featuredChoices:'اختيارات بأسعار مميزة', storeOffers:'عروض المتجر', allOffers:'كل العروض', benefitPay:'الدفع عند الاستلام', benefitPayDesc:'ادفع بعد وصول طلبك', benefitDelivery:'توصيل واضح', benefitDeliveryDesc:'التكلفة قبل التأكيد', benefitFast:'طلب سريع', benefitFastDesc:'دون إنشاء حساب', benefitPhone:'تأكيد هاتفي', benefitPhoneDesc:'نتواصل معك لتأكيد الطلب', save:'وفّر' });
Object.assign(T.fr, { renderErrorTitle:'Impossible d’afficher la boutique', renderErrorBody:'Une erreur est survenue pendant le chargement. Réessayez.', technicalDetails:'Détails techniques', browseProducts:'Parcourir les produits', categoryBrowse:'Voir la catégorie', productCount:'{n} produit(s)', stripCod:'Paiement à la livraison', stripFast:'Commande rapide', stripAll:'Un choix varié pour tous', heroEyebrow:'MATJAR MRT • Votre destination shopping', heroTitle:'Tout ce que vous cherchez', heroTitle2:'au même endroit', heroText:'Découvrez une sélection de vêtements, parfums, cosmétiques, accessoires et bien plus.', discoverOffers:'Découvrir les offres', shopEasy:'Achetez facilement', browseCategories:'Parcourir les catégories', featuredChoices:'Nos sélections à prix avantageux', storeOffers:'Offres de la boutique', allOffers:'Toutes les offres', benefitPay:'Paiement à la livraison', benefitPayDesc:'Payez à la réception', benefitDelivery:'Livraison transparente', benefitDeliveryDesc:'Frais affichés avant validation', benefitFast:'Commande rapide', benefitFastDesc:'Sans créer de compte', benefitPhone:'Confirmation par téléphone', benefitPhoneDesc:'Nous vous appelons pour confirmer', save:'Économisez' });
const S = { lang: store.get('lang', 'ar'), settings: {}, zones: [], cats: [], products: [], cart: store.get('cart', []), favs: new Set(store.get('favs', [])), ready: false };
/* ---------- privacy-conscious visitor analytics ---------- */
let visitorSession = null, visitorStartPromise = null, visitorLastBeat = Date.now();
const visitorUuid = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16);});
function getVisitorId(){let id=store.get('mrt_visitor_id','');if(!/^[0-9a-f-]{36}$/i.test(id)){id=visitorUuid();store.set('mrt_visitor_id',id);}return id;}
function readVisitorSession(){try{const s=JSON.parse(sessionStorage.getItem('mrt_visitor_session')||'null');if(s?.session_id&&s?.session_secret&&Date.now()-Number(s.created_at||0)<12*60*60*1000)return s;}catch{}return null;}
function saveVisitorSession(s){visitorSession=s;visitorLastBeat=Date.now();try{sessionStorage.setItem('mrt_visitor_session',JSON.stringify({...s,created_at:s.created_at||Date.now()}));}catch{}}
async function ensureVisitorSession(pathType='home'){
  if(visitorSession)return visitorSession;
  visitorSession=readVisitorSession();if(visitorSession)return visitorSession;
  if(visitorStartPromise)return visitorStartPromise;
  visitorStartPromise=(async()=>{
    try{
      let host=null;try{host=document.referrer?new URL(document.referrer).hostname:null;}catch{}
      const qs=new URLSearchParams(location.search),width=Math.min(screen.width||innerWidth,innerWidth);
      const device=width<700?'mobile':width<1100?'tablet':'desktop';
      const {data,error}=await sb.rpc('track_session_start',{p_visitor_id:getVisitorId(),p_entry_path:pathType,p_referrer_host:host,p_utm_source:qs.get('utm_source'),p_utm_medium:qs.get('utm_medium'),p_utm_campaign:qs.get('utm_campaign'),p_device_type:device});
      if(error||!data?.ok)return null;
      const s={session_id:data.session_id,session_secret:data.session_secret,created_at:Date.now()};saveVisitorSession(s);return s;
    }catch{return null;}finally{visitorStartPromise=null;}
  })();
  return visitorStartPromise;
}
async function visitorPage(pathType,productId=null,categorySlug=null){
  const s=await ensureVisitorSession(pathType);if(!s)return;
  visitorLastBeat=Date.now();
  sb.rpc('track_page_view',{p_session_id:s.session_id,p_secret:s.session_secret,p_path_type:pathType,p_product_id:productId,p_category_slug:categorySlug}).then(()=>{}).catch(()=>{});
}
function visitorEvent(event){
  ensureVisitorSession().then(s=>{if(s)sb.rpc('track_session_event',{p_session_id:s.session_id,p_secret:s.session_secret,p_event:event}).then(()=>{}).catch(()=>{});});
}
setInterval(()=>{
  if(document.visibilityState!=='visible')return;
  const s=visitorSession||readVisitorSession();if(!s)return;
  const now=Date.now(),delta=Math.min(20,Math.max(0,Math.round((now-visitorLastBeat)/1000)));visitorLastBeat=now;
  if(delta)sb.rpc('track_session_heartbeat',{p_session_id:s.session_id,p_secret:s.session_secret,p_active_delta:delta}).then(()=>{}).catch(()=>{});
},15000);
addEventListener('pagehide',()=>{
  const s=visitorSession||readVisitorSession();if(!s)return;
  const delta=Math.min(20,Math.max(0,Math.round((Date.now()-visitorLastBeat)/1000)));
  sb.rpc('track_session_end',{p_session_id:s.session_id,p_secret:s.session_secret,p_active_delta:delta}).then(()=>{}).catch(()=>{});
  try{sessionStorage.removeItem('mrt_visitor_session');}catch{}
});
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
// colour names (Arabic / French / English, with or without hamza and diacritics) -> swatch colour; unknown names stay plain buttons
const normC = (x) => String(x).toLowerCase().normalize('NFD').replace(/[ً-ْٰـ̀-ͯ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
const COLOR_SRC = {
  '#ffffff': 'أبيض|blanc|white|ابيض ثلجي', '#f4f1ea': 'أوف وايت|off white|blanc cassé|ابيض مكسور', '#141414': 'أسود|noir|black|اسود فحمي',
  '#8b8f96': 'رمادي|gris|grey|gray|رصاصي', '#c4c7cc': 'رمادي فاتح|gris clair|light grey', '#4a4d54': 'رمادي غامق|gris foncé|gris fonce|dark grey|anthracite|فحمي',
  '#d62828': 'أحمر|rouge|red', '#6d1a2e': 'عنابي|خمري|bordeaux|burgundy|أحمر غامق|rouge foncé', '#ef6a6a': 'أحمر فاتح|rouge clair',
  '#1f5fd6': 'أزرق|bleu|blue', '#14264d': 'كحلي|أزرق كحلي|bleu marine|navy|نيلي|bleu foncé|أزرق غامق', '#5bb8e8': 'سماوي|أزرق سماوي|bleu ciel|sky blue|أزرق فاتح|bleu clair', '#2345c9': 'أزرق ملكي|bleu roi|royal blue',
  '#1bb7b0': 'تركواز|تركوازي|فيروزي|turquoise|cyan',
  '#1f9d55': 'أخضر|vert|green', '#6b7a3a': 'زيتي|زيتوني|أخضر زيتي|أخضر زيتوني|olive|vert olive|كاكي|kaki|khaki', '#14532d': 'أخضر غامق|vert foncé|vert fonce|dark green', '#7bd389': 'أخضر فاتح|vert clair|light green', '#98e0b8': 'نعناعي|أخضر نعناعي|menthe|mint', '#0a8f5c': 'زمردي|أخضر زمردي|émeraude|emeraude|emerald',
  '#f6c928': 'أصفر|jaune|yellow', '#d4a017': 'خردلي|أصفر خردلي|moutarde|mustard', '#c5e234': 'ليموني|lime',
  '#f28b1c': 'برتقالي|orange', '#f26b5b': 'مرجاني|corail|coral', '#f4978e': 'سلموني|saumon|salmon',
  '#f08cb4': 'وردي|زهري|rose|pink', '#f8c6dc': 'وردي فاتح|rose pâle|rose pale', '#d6247d': 'فوشيا|fuchsia',
  '#7b3fbf': 'بنفسجي|violet|mauve|purple|موف', '#c8a2e0': 'ليلكي|lilas|lilac', '#b9a6e8': 'لافندر|lavande|lavender', '#b0308f': 'أرجواني|magenta',
  '#7a4a2b': 'بني|marron|brown', '#a9744f': 'بني فاتح|marron clair', '#3e2415': 'بني غامق|شوكولاتي|قهوائي|chocolat|chocolate', '#b98550': 'جملي|camel', '#a4452c': 'طوبي|brique|brick',
  '#dcc7a1': 'بيج|beige', '#f3e9d2': 'سكري|كريمي|عاجي|crème|creme|cream|ivoire|ivory', '#cdb48a': 'رملي|sable|sand',
  '#c9a24a': 'ذهبي|doré|dore|gold', '#c4c8cf': 'فضي|argent|silver', '#a46628': 'برونزي|bronze'
};
const COLOR_MAP = new Map(); for (const hex in COLOR_SRC) for (const n of COLOR_SRC[hex].split('|')) COLOR_MAP.set(normC(n), hex);
const MODS = { 'فاتح': .35, 'فاتحه': .35, 'clair': .35, 'claire': .35, 'light': .35, 'pale': .35, 'pâle': .35, 'غامق': -.35, 'داكن': -.35, 'داكنه': -.35, 'foncé': -.35, 'foncee': -.35, 'fonce': -.35, 'dark': -.35 };
const mixHex = (hex, k) => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), to = k > 0 ? 255 : 0, f = Math.abs(k); return '#' + v.map(c => Math.round(c + (to - c) * f).toString(16).padStart(2, '0')).join(''); };
const colorAlias = (key) => [...COLOR_MAP.keys()]
  .filter(alias => key === alias || key.startsWith(alias + ' ') || key.endsWith(' ' + alias))
  .sort((a, b) => b.length - a.length)[0] || null;
const hexOf = (n) => { // exact name first; tolerate Arabic definite articles and descriptive suffixes
  const raw = normC(n), k = raw.replace(/^ال(?=اسود|ابيض|احمر|ازرق|اخضر|اصفر|وردي|بني|رمادي)/, '');
  if (COLOR_MAP.has(k)) return COLOR_MAP.get(k);
  const alias = colorAlias(k); if (alias) return COLOR_MAP.get(alias);
  const parts = k.split(' '), mod = parts.find(w => MODS[w]); if (!mod) return null;
  const base = parts.filter(w => w !== mod).join(' '); return COLOR_MAP.has(base) ? mixHex(COLOR_MAP.get(base), MODS[mod]) : null;
};
const colorOf = (n) => { const h = hexOf(n) || '#e7eeeb'; const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), light = r * .299 + g * .587 + b * .114 > 170; return [h, light ? '#1a1a1a' : '#ffffff', light ? 1 : 0]; };
const COLOR_FR = {
  'ابيض':'Blanc','اوف وايت':'Blanc cassé','اسود':'Noir','رمادي':'Gris','رمادي فاتح':'Gris clair','رمادي غامق':'Gris foncé',
  'احمر':'Rouge','عنابي':'Bordeaux','خمري':'Bordeaux','ازرق':'Bleu','كحلي':'Bleu marine','سماوي':'Bleu ciel','ازرق ملكي':'Bleu roi',
  'تركواز':'Turquoise','تركوازي':'Turquoise','فيروزي':'Turquoise','اخضر':'Vert','زيتي':'Vert olive','زيتوني':'Vert olive','اخضر غامق':'Vert foncé',
  'اخضر فاتح':'Vert clair','نعناعي':'Vert menthe','زمردي':'Émeraude','اصفر':'Jaune','خردلي':'Moutarde','ليموني':'Citron vert',
  'برتقالي':'Orange','مرجاني':'Corail','سلموني':'Saumon','وردي':'Rose','زهري':'Rose','وردي فاتح':'Rose pâle','فوشيا':'Fuchsia',
  'بنفسجي':'Violet','ليلكي':'Lilas','لافندر':'Lavande','ارجواني':'Magenta','بني':'Marron','بني فاتح':'Marron clair',
  'بني غامق':'Marron foncé','جملي':'Camel','طوبي':'Brique','بيج':'Beige','سكري':'Crème','كريمي':'Crème','عاجي':'Ivoire',
  'رملي':'Sable','ذهبي':'Doré','فضي':'Argent','برونزي':'Bronze'
};
const colorLabel = (name) => {
  if (S.lang !== 'fr') return name;
  let key = normC(name).replace(/^ال(?=اسود|ابيض|احمر|ازرق|اخضر|اصفر|وردي|بني|رمادي)/, '');
  if (COLOR_FR[key]) return COLOR_FR[key];
  const mapped = COLOR_MAP.get(key) || COLOR_MAP.get(colorAlias(key));
  if (mapped) {
    for (const [ar, fr] of Object.entries(COLOR_FR)) if (COLOR_MAP.get(normC(ar)) === mapped) return fr;
  }
  return name;
};
const hasOpts = (p) => (p.options?.sizes?.length || 0) + (p.options?.colors?.length || 0) > 0;
const pById = (id) => S.products.find(p => p.id === id);

Object.assign(IC, {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  tag: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.500" cy="8.500" r="1.400"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4.500-6 8-6s7 1.500 8 6"/>', chat: '<path d="M4 5h16v11H10l-6 4z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', chev: '<path d="M9 5l7 7-7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', zoom: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500M8.500 11h5M11 8.500v5"/>'
});
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const weak = () => (navigator.deviceMemory && navigator.deviceMemory <= 2) || navigator.connection?.saveData;
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
const matches = (p, term) => norm([p.name_ar, p.name_fr, p.description_ar, p.description_fr, p.options?.brand].join(' ')).includes(norm(term));

const brandOf = (p) => String(p?.options?.brand || '').trim();
const brandsList = () => { const m = new Map(); S.products.forEach(p => { const b = brandOf(p); if (b && !m.has(norm(b))) m.set(norm(b), b); }); return [...m.values()]; };
const brandHref = (b) => '#/shop?brand=' + encodeURIComponent(b);
function card(p, i = 0) {
  const im = imgs(p)[0], out = p.stock <= 0, pct = p.sale_price ? Math.round((1 - p.sale_price / p.price) * 100) : 0;
  return `<article class="card" style="--i:${Math.min(i, 7)}">
    <a class="pic" href="#/product/${p.id}" tabindex="-1" aria-hidden="true">${im ? `<img src="${esc(im)}" alt="${esc(nm(p))}" loading="lazy" decoding="async" width="400" height="400">` : placeholder(p)}
      <span class="tags">${out ? `<span class="tag out">${t('out')}</span>` : ''}${pct > 0 ? `<span class="tag sale">${t('sale')} <bdi>${pct}%</bdi></span>` : ''}${!out && isNew(p) ? `<span class="tag new">${t('isNew')}</span>` : ''}</span></a>
    <button class="heart ${S.favs.has(p.id) ? 'on' : ''}" data-act="fav" data-id="${p.id}" aria-label="${t('favs')}" aria-pressed="${S.favs.has(p.id)}">${ico('heart')}</button>
    <div class="body">${brandOf(p) ? `<a class="pbrand" href="${brandHref(brandOf(p))}">${esc(brandOf(p))}</a>` : ''}<h3><a href="#/product/${p.id}">${esc(nm(p))}</a></h3>
      <div class="price"><b>${money(unit(p))}</b>${p.sale_price ? `<s>${money(p.price)}</s>` : ''}</div>
      <span class="low">${!out && p.stock <= p.low_stock_threshold ? t('left', { n: p.stock }) : ''}</span>
      <div class="row2"><button class="btn btn-gold" data-act="buy" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('buy')}</button><button class="btn btn-line sq" data-act="add" data-id="${p.id}" ${out ? 'disabled' : ''} aria-label="${t('add')}" title="${t('add')}"><svg viewBox="0 0 24 24"><path d="M5 9h14l-1 12H6zM9 9V7a3 3 0 0 1 6 0v2M12 12v6M9 15h6"/></svg></button></div></div></article>`;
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
  saveCart(); visitorEvent('added_to_cart'); bump($('#cartBtn')); toast(t('added'));
}
const cartLines = (lines) => lines.map(l => ({ ...l, p: pById(l.pid) })).filter(l => l.p);
const linesSub = (lines) => cartLines(lines).reduce((a, l) => a + unit(l.p) * l.qty, 0);

/* ---------- overlays: side menu, cart drawer, zoom ---------- */
let lastFocus = null;
function showPanel(el) {
  lastFocus = document.activeElement; el.inert = false; el.classList.add('open'); $('#scrim').hidden = false; document.body.classList.add('lock');
  requestAnimationFrame(() => el.querySelector('button, a, input')?.focus({ preventScroll: true }));
}
function hidePanels() {
  let had = false;
  ['#side', '#drawer'].forEach(s => { const el = $(s); if (el.classList.contains('open')) had = true; el.classList.remove('open', 'drag'); el.style.transform = ''; el.inert = true; });
  $('#menuBtn').setAttribute('aria-expanded', 'false'); $('#zoom').hidden = true;
  if (had && lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
}

const here = () => location.hash || '#/';
const navLinks = () => [['#/', 'home', t('home')], ['#/shop', 'grid', t('allProducts')], ...S.cats.map(c => [`#/shop?cat=${c.slug}`, catIcon(c.slug), nm(c)]), ['#/shop?offers=1', 'tag', t('offers')]];
const on = (u) => here() === u ? ' class="on" aria-current="page"' : '';

function openMenu() {
  const s = $('#side'), n = S.cart.reduce((a, l) => a + l.qty, 0);
  const item = ([u, icon, label, badge], i) => `<a href="${esc(u)}" data-act="close"${on(u)} style="--i:${i}">${ico(icon)}<span>${esc(label)}</span>${badge ? `<b>${badge}</b>` : ''}</a>`;
  let i = 0; const k = () => i++;
  s.innerHTML = `<div class="dh"><a class="brand" href="#/" data-act="close"><img src="assets/logo.svg" width="36" height="36" alt=""><span>Matjar-MRT</span></a><button class="ib" data-act="close" aria-label="${t('close')}">${ico('x')}</button></div>
    <div class="side-body">
      ${[['#/', 'home', t('home')], ['#/shop', 'grid', t('shop')]].map(x => item(x, k())).join('')}
      ${S.cats.length ? `<p class="side-h">${t('catsNav')}</p>${S.cats.map(c => item([`#/shop?cat=${c.slug}`, catIcon(c.slug), nm(c)], k())).join('')}<hr>` : ''}
      ${[['#/shop?offers=1', 'tag', t('offers')], ['#/favorites', 'heart', t('favs'), S.favs.size]].map(x => item(x, k())).join('')}
      <button data-act="cart" style="--i:${k()}">${ico('bag')}<span>${t('cart')}</span>${n ? `<b>${n}</b>` : ''}</button>
      ${[['#/account', 'user', t('account')], ['#/track', 'truck', t('track')], ['#/contact', 'chat', t('contactUs')]].map(x => item(x, k())).join('')}
    </div>
    <div class="side-foot"><button class="btn btn-line" data-act="lang">${t('lang')}</button></div>`;
  $('#drawer').classList.remove('open'); $('#drawer').inert = true;
  showPanel(s); $('#menuBtn').setAttribute('aria-expanded', 'true');
}

function openDrawer() {
  const lines = cartLines(S.cart), d = $('#drawer');
  const fees = [...new Set(S.zones.map(z => feeFor(z, linesSub(S.cart))))];
  const feeText = fees.length === 1 ? (fees[0] === 0 ? t('free') : money(fees[0])) : t('feeZone');
  const wasOpen = d.classList.contains('open'), listTop = wasOpen ? d.querySelector('.dl')?.scrollTop || 0 : 0;
  d.innerHTML = `<div class="dh"><span>${t('cart')}</span><button class="ib" data-act="close" aria-label="${t('close')}">${ico('x')}</button></div>
  <div class="dl">${lines.length ? lines.map(l => `<div class="li"><a class="pic" href="#/product/${l.p.id}" data-act="close">${imgs(l.p)[0] ? `<img src="${esc(imgs(l.p)[0])}" alt="" loading="lazy">` : placeholder(l.p)}</a>
    <div><h4>${esc(nm(l.p))}</h4><small>${[l.size, l.color ? colorLabel(l.color) : ''].filter(Boolean).map(esc).join(' · ')}</small><div class="price"><b>${money(unit(l.p))}</b></div>
    <div class="qty"><button data-act="dec" data-k="${esc(lineKey(l))}" aria-label="-">−</button><span>${l.qty}</span><button data-act="inc" data-k="${esc(lineKey(l))}" aria-label="+">+</button></div></div>
    <button class="rm" data-act="del" data-k="${esc(lineKey(l))}">${t('remove')}</button></div>`).join('') : `<div class="empty">${ico('bag')}<p>${t('cartEmpty')}</p><a class="btn btn-gold btn-sm" href="#/shop" data-act="close">${t('continue')}</a></div>`}</div>
  ${lines.length ? `<div class="df"><div class="sum"><span>${t('delivery')}</span><span>${feeText}</span></div><div class="sum t"><span>${t('subtotal')}</span><span>${money(linesSub(S.cart))}</span></div><button class="btn btn-gold" data-act="checkout">${t('checkout')}</button></div>` : ''}`;
  if (!wasOpen) { $('#side').classList.remove('open'); $('#side').inert = true; showPanel(d); } else d.querySelector('.dl').scrollTop = listTop;
}
function closeAll() { hidePanels(); $('#scrim').hidden = true; $('#modal').hidden = true; document.body.classList.remove('lock'); }

/* drag a panel towards its own edge to close it */
function dragToClose(el, isStartSide) {
  let x0, y0, dx = 0, active = false;
  const dir = () => ((document.documentElement.dir === 'rtl') === isStartSide ? 1 : -1); // +1: panel sits on the right
  el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; active = false; }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    const x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (!active) { if (Math.abs(x) < 12 || Math.abs(x) < Math.abs(y) * 1.4) return; active = true; el.classList.add('drag'); }
    dx = Math.max(0, x * dir()); el.style.transform = `translateX(${dx * dir()}px)`;
  }, { passive: true });
  const end = (e) => { if (!active) return; active = false; el.classList.remove('drag'); el.style.transform = ''; if (e.type === 'touchend' && dx > 80) closeAll(); };
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
}

function openZoom(src, alt) {
  const z = $('#zoom');
  z.innerHTML = `<button class="ib" data-act="zoomclose" aria-label="${t('close')}">${ico('x')}</button><div class="zs" dir="ltr"><img src="${esc(src)}" alt="${esc(alt)}"></div>`;
  z.hidden = false; document.body.classList.add('lock');
  const img = z.querySelector('img'), box = z.querySelector('.zs');
  img.onclick = (e) => {
    const big = box.classList.toggle('big'); if (!big) return;
    const r = img.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    requestAnimationFrame(() => { box.scrollLeft = (box.scrollWidth - box.clientWidth) * fx; box.scrollTop = (box.scrollHeight - box.clientHeight) * fy; });
  };
  z.querySelector('button').focus();
}

/* ---------- checkout ---------- */
let CK = null;
function openCheckout(lines) {
  const ls = cartLines(lines); if (!ls.length) return;
  const saved = store.get('cust', {});
  CK = { lines, discount: 0, code: '', zone: null, idempotencyKey: (crypto.randomUUID ? crypto.randomUUID() : 'mrt-' + Date.now() + '-' + Math.random().toString(36).slice(2)) };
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
  const f = e.target, err = $('#ckErr'), btn = $('#ckBtn'); err.innerHTML = '';
  const name = f.name.value.trim(), phone = f.phone.value.replace(/\D/g, '');
  const bad = !name ? t('needName') : phone.length < 8 ? t('needPhone') : !f.zone.value ? t('needZone') : '';
  if (bad) { err.innerHTML = `<div class="err">${bad}</div>`; return; }
  if (!navigator.onLine) { err.innerHTML = `<div class="err">${t('offline')}</div>`; return; }
  btn.disabled = true; btn.textContent = t('sending');
  const { data, error } = await sb.rpc('create_order', {
    p_name: name, p_phone: phone, p_address: 'غير محدد', p_zone_id: f.zone.value, p_payment_method: 'cod', p_note: f.note.value.trim() || null, p_discount_code: CK.code || null,
    p_items: CK.lines.map(l => ({ product_id: l.pid, quantity: l.qty, size: l.size || null, color: l.color || null })), p_idempotency_key: CK.idempotencyKey
  });
  btn.disabled = false; btn.textContent = t('confirm');
  if (error) { err.innerHTML = `<div class="err">${esc(error.message.includes('Failed to fetch') ? t('offline') : error.message)}</div>`; return; }
  visitorEvent('ordered');
  store.set('cust', { name, phone });
  if (CK.lines === S.cart) { S.cart = []; saveCart(); }
  const orderItems = CK.lines.map(l => { const p = pById(l.pid); return { name: p ? nm(p) : l.pid, qty: l.qty, size: l.size || '', color: l.color || '', unit_price: p ? unit(p) : 0 }; });
    const orderSubtotal = linesSub(CK.lines), orderZone = S.zones.find(z => z.id === f.zone.value);
    const orderTotal = Number(data.total ?? (orderSubtotal - (CK.discount || 0) + (feeFor(orderZone, orderSubtotal) || 0)));
    const orderZoneName = orderZone ? nm(orderZone) : '';
    const note = f.note.value.trim();
    store.set('last', { ...data, name, phone, address: '', zone: orderZoneName, items: orderItems, subtotal: orderSubtotal, delivery: feeFor(orderZone, orderSubtotal) || 0, discount: CK.discount || 0, at: Date.now() });
  await load().catch(() => {});   // refresh stock

  // After the order is safely created, open WhatsApp directly with its details.
  const wa = String(storeInfo().whatsapp || '').replace(/\D/g, '');
  if (wa) {
    const itemLines = orderItems.map(i => `- ${i.name}${i.size ? ' / ' + i.size : ''}${i.color ? ' / ' + colorLabel(i.color) : ''} × ${i.qty} = ${money(Number(i.unit_price || 0) * Number(i.qty || 0))}`);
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
    ].filter(Boolean).join('\n');
    closeAll();
    window.location.href = `https://wa.me/${wa}?text=${encodeURIComponent(message)}`;
    return;
  }
  closeAll();
  location.hash = '#/order/' + data.order_number;
}


/* ---------- 3D hero: a ring built from the real catalogue ---------- */
function heroPicks() {
  const live = S.products.filter(p => p.stock > 0);
  const score = (p) => (imgs(p).length ? 8 : 0) + (p.is_featured ? 4 : 0) + (p.is_bestseller ? 2 : 0);
  return live.slice().sort((a, b) => score(b) - score(a) || b.sold_count - a.sold_count).slice(0, 6);
}
function heroStage() {
  const picks = heroPicks();
  if (!picks.length) return '';
  const hv = storeInfo().hero_video;
  if (hv && !reduceMotion() && !weak()) return `<div class="stage video"><video id="heroVid" src="${esc(hv)}" muted loop autoplay playsinline></video></div>`;
  const step = 360 / picks.length;
  return `<div class="stage" id="stage" aria-label="${t('picks')}">
    <div class="halo"></div>
    <div class="ring" id="ring" style="--n:${picks.length}">${picks.map((p, i) => `<a class="face" href="#/product/${p.id}" style="--a:${i * step}deg" data-a="${i * step}" draggable="false">
      <span class="face-pic">${imgs(p)[0] ? `<img src="${esc(imgs(p)[0])}" alt="" decoding="async" draggable="false">` : placeholder(p)}</span>
      <span class="face-t">${esc(nm(p))}</span><b>${money(unit(p))}</b></a>`).join('')}</div>
    <div class="floor"></div>
    <p class="hint">${t('drag')}</p></div>`;
}
let stopRing = null;
function initHero() {
  const stage = $('#stage'), ring = $('#ring'); if (!ring) return;
  const faces = [...ring.children], auto = !reduceMotion() && !weak();
  let angle = 0, vel = 0, down = false, lastX = 0, moved = 0, raf = 0, visible = true, prev = 0, hover = false;
  const paint = () => {
    ring.style.setProperty('--r', angle + 'deg');
    faces.forEach(f => { const c = Math.cos((angle + +f.dataset.a) * Math.PI / 180); f.style.opacity = (.28 + .72 * Math.max(0, (c + 1) / 2) ** 1.5).toFixed(3); const front = c > .55; f.style.pointerEvents = front ? '' : 'none'; f.tabIndex = front ? 0 : -1; });
  };
  const loop = (now) => {
    const dt = Math.min(48, now - (prev || now)); prev = now;
    if (!down) { angle += vel + (auto && !hover && !document.body.classList.contains('lock') ? dt * .008 : 0); vel *= .93; if (Math.abs(vel) < .01) vel = 0; }
    paint();
    raf = visible && (auto || down || vel) ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => { if (!raf && visible) { prev = 0; raf = requestAnimationFrame(loop); } };
  stage.addEventListener('pointerdown', (e) => { down = true; moved = 0; lastX = e.clientX; vel = 0; wake(); });
  stage.addEventListener('pointermove', (e) => { if (!down) return; const d = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(d); angle += d * .35; vel = d * .35; wake(); });
  const up = () => { down = false; wake(); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('pointerleave', () => { hover = false; up(); });
  stage.addEventListener('pointerenter', (e) => { hover = e.pointerType === 'mouse'; });
  stage.addEventListener('click', (e) => { if (moved > 8) e.preventDefault(); }, true);
  faces.forEach(f => f.addEventListener('focus', () => { angle = -f.dataset.a; vel = 0; paint(); }));
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }); io.observe(stage);
  stopRing = () => { cancelAnimationFrame(raf); io.disconnect(); };
  paint(); wake();
}

/* ---------- views ---------- */
const views = {};
const section = (title, list, link, mode = 'grid', cls = '') => list.length ? `<section class="sec ${cls}"><div class="wrap"><div class="sec-h rv"><h2>${title}</h2>${link ? `<a class="more" href="${link}">${t('viewAll')}${ico('chev')}</a>` : ''}</div><div class="${mode} rv">${list.map(card).join('')}</div></div></section>` : '';
const empty = (icon, text, href, label) => `<div class="empty">${ico(icon)}<p>${text}</p>${href ? `<a class="btn btn-gold btn-sm" href="${href}">${label}</a>` : ''}</div>`;

const dealCard = (p, i = 0) => {
  const im = imgs(p)[0], pct = Math.max(1, Math.round((1 - p.sale_price / p.price) * 100));
  return `<article class="deal-card" style="--i:${Math.min(i,7)}">
    <a class="deal-photo" href="#/product/${p.id}">${im ? `<img src="${esc(im)}" alt="${esc(nm(p))}" loading="lazy" decoding="async">` : placeholder(p)}<span class="deal-percent">-${pct}%</span></a>
    <div class="deal-info"><a class="deal-name" href="#/product/${p.id}">${esc(nm(p))}</a><div class="deal-price"><b>${money(unit(p))}</b><s>${money(p.price)}</s></div><span class="deal-saving">${t('save')} ${money(p.price-unit(p))}</span><button class="deal-buy" data-act="buy" data-id="${p.id}">${t('buy')}</button></div>
  </article>`;
};
const homeProductRow = (p, i = 0) => {
  const im = imgs(p)[0], out = p.stock <= 0, pct = p.sale_price ? Math.round((1 - p.sale_price / p.price) * 100) : 0;
  return `<article class="home-product" style="--i:${Math.min(i, 4)}">
    <a class="home-product-photo" href="#/product/${p.id}">${im ? `<img src="${esc(im)}" alt="${esc(nm(p))}" loading="lazy" decoding="async">` : placeholder(p)}${pct ? `<span class="home-product-sale">-${pct}%</span>` : ''}</a>
    <div class="home-product-info">${brandOf(p) ? `<small class="home-product-brand">${esc(brandOf(p))}</small>` : ''}
      <a class="home-product-name" href="#/product/${p.id}">${esc(nm(p))}</a>
      <div class="home-product-price"><b>${money(unit(p))}</b>${p.sale_price ? `<s>${money(p.price)}</s>` : ''}</div>
      <span class="home-product-stock">${out ? t('out') : p.stock <= p.low_stock_threshold ? t('left',{n:p.stock}) : t('inStock')}</span>
      <div class="home-product-actions"><button class="home-buy" data-act="buy" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('buy')}</button><button class="home-fav ${S.favs.has(p.id) ? 'on' : ''}" data-act="fav" data-id="${p.id}" aria-label="${t('favs')}" aria-pressed="${S.favs.has(p.id)}">${ico('heart')}</button></div>
    </div>
  </article>`;
};
views.home = () => {
  const live = S.products.filter(p => p.stock > 0);
  const sales = live.filter(p => p.sale_price && p.sale_price < p.price).sort((a,b) => (b.price-b.sale_price)-(a.price-a.sale_price)).slice(0,3);
  const groups = S.cats.slice(0,3).map((cat,i)=>({cat,title:nm(cat),note:t('browseProducts'),tone:['blue','sand','slate'][i]}));
  const categoryLinks = groups.map(g => `<a class="home-category-link ${g.tone}" href="#home-${esc(g.cat.slug)}">${esc(g.title)}<span>${t('categoryBrowse')} ←</span></a>`).join('');
  const catTiles = groups.map((g,i) => {
    const products = live.filter(p => p.category_id === g.cat.id);
    const p = products.find(x => imgs(x).length) || products[0], im = p && imgs(p)[0];
    return `<a class="market-cat market-cat-photo" style="--i:${i}" href="#/shop?cat=${esc(g.cat.slug)}">${im ? `<img src="${esc(im)}" alt="" loading="lazy" decoding="async">` : `<span class="market-cat-icon">${ico(catIcon(g.cat.slug))}</span>`}<span class="market-cat-shade"></span><b>${esc(nm(g.cat))}</b><small>${t('productCount',{n:products.length})}</small></a>`;
  }).join('');
  const groupSections = groups.map(g => {
    const products = live.filter(p => p.category_id === g.cat.id)
      .sort((a,b)=>(b.is_featured-a.is_featured)||(b.is_bestseller-a.is_bestseller)||(b.sold_count||0)-(a.sold_count||0)).slice(0,3);
    if (!products.length) return '';
    return `<section class="home-category-section ${g.tone}" id="home-${esc(g.cat.slug)}"><div class="market-wrap">
      <div class="home-category-heading"><div><span class="market-kicker">${esc(g.note)}</span><h2>${esc(g.title)}</h2></div><a href="#/shop?cat=${esc(g.cat.slug)}" >${t('categoryBrowse')} ←</a></div>
      <div class="home-product-list">${products.map(homeProductRow).join('')}</div>
    </div></section>`;
  }).join('');
  const heroPicks = live.filter(p => p.is_featured || p.is_bestseller || p.sale_price).slice(0,3);
  const hero = (heroPicks.length ? heroPicks : live.slice(0,3));
  return `
  <div class="market-strip"><div class="market-strip-in"><span>${t('stripCod')}</span><i></i><span>${t('stripFast')}</span><i></i><span>${t('stripAll')}</span></div></div>
  <section class="market-hero"><div class="market-wrap market-hero-grid"><div class="market-hero-copy"><span class="market-eyebrow">${t('heroEyebrow')}</span><h1>${t('heroTitle')}<br><em>${t('heroTitle2')}</em></h1><p>${t('heroText')}</p><div class="market-hero-actions"><a class="market-primary" href="#/shop">${t('browseProducts')}</a><a class="market-secondary" href="#/shop?offers=1">${t('discoverOffers')}</a></div></div><div class="market-hero-side market-hero-products">${hero.map((p,i)=>{const im=imgs(p)[0];return `<a class="hero-product hero-product-${i+1}" href="#/product/${p.id}">${im ? `<img src="${esc(im)}" alt="${esc(nm(p))}" loading="${i===0?'eager':'lazy'}">` : placeholder(p)}${p.sale_price ? `<b>-${Math.round((1-p.sale_price/p.price)*100)}%</b>` : ''}</a>`;}).join('')}</div></div></section>
  <section class="home-discovery"><div class="market-wrap"><div class="home-discovery-title"><span>${t('shopEasy')}</span><h2>${t('browseCategories')}</h2></div><div class="home-category-links">${categoryLinks}</div><div class="market-cat-scroll">${catTiles}</div></div></section>
  ${sales.length ? `<section class="home-category-section blue"><div class="market-wrap"><div class="home-category-heading"><div><span class="market-kicker">${t('featuredChoices')}</span><h2>${t('storeOffers')}</h2></div><a href="#/shop?offers=1">${t('allOffers')} ←</a></div><div class="home-product-list">${sales.map(homeProductRow).join('')}</div></div></section>` : ''}
  ${groupSections}
  <section class="market-benefits"><div class="market-wrap market-benefit-grid"><div>${ico('cash')}<b>${t('benefitPay')}</b><span>${t('benefitPayDesc')}</span></div><div>${ico('truck')}<b>${t('benefitDelivery')}</b><span>${t('benefitDeliveryDesc')}</span></div><div>${ico('phone')}<b>${t('benefitFast')}</b><span>${t('benefitFastDesc')}</span></div><div>${ico('shield')}<b>${t('benefitPhone')}</b><span>${t('benefitPhoneDesc')}</span></div></div></section>`;
};

/* ---------- contact links ---------- */
const contactLinks = () => {
  const i = storeInfo(), wa = String(i.whatsapp || '').replace(/\\D/g, '');
  return [
    wa && [`https://wa.me/${wa}`, 'chat', t('whatsapp'), i.whatsapp],
    i.phone && [`tel:${String(i.phone).replace(/[^+\\d]/g, '')}`, 'phone', t('call'), i.phone],
    i.email && [`mailto:${i.email}`, 'chat', t('email'), i.email],
    i.instagram && [i.instagram, 'user', 'Instagram', ''],
    i.facebook && [i.facebook, 'user', 'Facebook', '']
  ].filter(Boolean);
};
views.contact = () => {
  const links = contactLinks();
  return `<div class="wrap page narrow"><div class="sec-h"><h1>${t('contactUs')}</h1></div>${links.length
    ? `<div class="panel links">${links.map(([url, , label, value]) => `<a class="row-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span>${label}${value ? `<small dir="ltr">${esc(value)}</small>` : ''}</span></a>`).join('')}</div>`
    : empty('bag', t('noContact'))}</div>`;
};

views.shop = (q) => {
  const cat = q.get('cat') || '', offers = q.get('offers'), brand = q.get('brand') || '', c = S.cats.find(x => x.slug === cat), bl = brandsList();
  return `<div class="wrap page"><div class="sec-h"><h1>${offers ? t('offersT') : brand ? esc(brand) : c ? esc(nm(c)) : t('allProducts')}</h1><span class="count" id="count" aria-live="polite"></span></div>
  <div class="chips"><a class="chip ${!cat && !offers && !brand ? 'on' : ''}" href="#/shop">${t('all')}</a>${S.cats.map(c => `<a class="chip ${cat === c.slug ? 'on' : ''}" href="#/shop?cat=${esc(c.slug)}">${esc(nm(c))}</a>`).join('')}<a class="chip ${offers ? 'on' : ''}" href="#/shop?offers=1">${t('offers')}</a></div>
  ${bl.length ? `<div class="chips brands" aria-label="${S.lang === 'fr' ? 'Marques' : 'الماركات'}"><span class="chips-l">${S.lang === 'fr' ? 'Marques' : 'الماركات'}</span>${bl.map(b => `<a class="chip ${norm(brand) === norm(b) ? 'on' : ''}" href="${brandHref(b)}">${esc(b)}</a>`).join('')}</div>` : ''}
  <div class="bar">
    <input class="fld grow" id="fQ" type="search" placeholder="${t('search')}" aria-label="${t('search')}" value="${esc(q.get('q') || '')}">
    <select class="fld" id="fSort" aria-label="${t('sort')}"><option value="new">${t('sNew')}</option><option value="best">${t('sBest')}</option><option value="low">${t('sLow')}</option><option value="high">${t('sHigh')}</option></select>
    <span class="range"><b>${t('price')}</b><input class="fld" id="fMin" type="number" min="0" inputmode="numeric" placeholder="${t('min')}" aria-label="${t('price')} ${t('min')}"><input class="fld" id="fMax" type="number" min="0" inputmode="numeric" placeholder="${t('max')}" aria-label="${t('price')} ${t('max')}"></span>
  </div>
  <h2 class="sr">${t('allProducts')}</h2><div class="grid" id="shopGrid"></div></div>`;
};
function fillShop(q) {
  const cat = S.cats.find(c => c.slug === q.get('cat')), s = $('#fSort').value, min = +$('#fMin').value || 0, max = +$('#fMax').value || Infinity, term = $('#fQ').value.trim();
  const brand = norm(q.get('brand') || ''), list = S.products.filter(p => (!cat || p.category_id === cat.id) && (!brand || norm(brandOf(p)) === brand) && (!q.get('offers') || p.sale_price) && unit(p) >= min && unit(p) <= max && (!term || matches(p, term)));
  list.sort(s === 'low' ? (a, b) => unit(a) - unit(b) : s === 'high' ? (a, b) => unit(b) - unit(a) : s === 'best' ? (a, b) => b.sold_count - a.sold_count : (a, b) => new Date(b.created_at) - new Date(a.created_at));
  $('#count').textContent = t('results', { n: list.length });
  $('#shopGrid').innerHTML = list.length ? list.map(card).join('') : `<div class="empty wide">${ico('bag')}<p>${t('none')}</p><button class="btn btn-gold btn-sm" data-act="reset">${t('reset')}</button></div>`;
}
views.product = (id) => {
  const p = pById(id); if (!p) return empty('bag', t('home404'), '#/shop', t('browse'));
  const ims = imgs(p), out = p.stock <= 0, c = S.cats.find(x => x.id === p.category_id), rel = S.products.filter(x => x.category_id === p.category_id && x.id !== p.id).slice(0, 8);
  const opt = (k, label, arr) => arr?.length ? `<div class="opt"><b>${label}<em class="picked" data-for="${k}"></em></b><div class="opts ${k === 'color' ? 'colors' : 'sizes'}" data-opt="${k}" role="group" aria-label="${label}">${arr.map(v => { const c = k === 'color' ? colorOf(v) : null; return `<button type="button" ${k === 'color' ? 'class="sw"' : ''} data-v="${esc(v)}" aria-pressed="false" ${c && k === 'color' ? `style="--c:${c[0]};--t:${c[1]}" title="${esc(colorLabel(v))}"` : ''}>${k === 'color' ? `<i class="chk"></i>` : ''}<span>${esc(k === 'color' ? colorLabel(v) : v)}</span></button>`; }).join('')}</div></div>` : '';
  const pct = p.sale_price ? Math.round((1 - p.sale_price / p.price) * 100) : 0, sibs = brandOf(p) ? S.products.filter(x => x.id !== p.id && norm(brandOf(x)) === norm(brandOf(p))) : [];
  return `<div class="wrap page product${brandOf(p) ? ' has-brand' : ''}${sibs.length ? ' has-sibs' : ''}" data-product-id="${p.id}"><nav class="crumb"><a href="#/">${t('home')}</a>${ico('chev')}<a href="#/shop${c ? '?cat=' + esc(c.slug) : ''}">${c ? esc(nm(c)) : t('shop')}</a></nav>
  ${sibs.length ? `<nav class="sibs" aria-label="${esc(brandOf(p))}"><a class="chip on" aria-current="page">${esc(nm(p))}</a>${sibs.map(x => `<a class="chip" href="#/product/${x.id}">${esc(nm(x))}</a>`).join('')}</nav>` : ''}
  <div class="pp">
  <div class="gal"><div class="main" id="gMain" data-i="0" data-u="${esc(ims[0] || '')}">${ims[0] ? `<button class="zb" data-act="zoom" aria-label="${t('zoomIn')}"><img src="${esc(ims[0])}" alt="${esc(nm(p))}" width="600" height="600">${ico('zoom')}</button>` : placeholder(p)}</div>
    <p class="tint-note" id="tintNote" hidden>${S.lang === 'fr' ? 'Pas encore de photo pour cette couleur' : 'لا توجد صورة لهذا اللون بعد'}</p>
    ${ims.length > 1 ? `<div class="thumbs">${ims.map((u, i) => `<button class="${i ? '' : 'on'}" data-act="thumb" data-u="${esc(u)}" aria-label="${i + 1}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</div>
  <div class="info"><div class="pinfo">${brandOf(p) ? `<a class="pbrand big" href="${brandHref(brandOf(p))}">${esc(brandOf(p))}</a>` : ''}<h1>${esc(nm(p))}</h1><div class="price"><b>${money(unit(p))}</b>${p.sale_price ? `<s>${money(p.price)}</s>` : ''}${pct > 0 ? `<span class="tag sale">${t('sale')} <bdi>${pct}%</bdi></span>` : ''}<span class="stock ${out ? 'no' : p.stock <= p.low_stock_threshold ? 'few' : ''}">${out ? t('out') : p.stock <= p.low_stock_threshold ? t('left', { n: p.stock }) : t('inStock')}</span></div>
    ${p.description_ar || p.description_fr ? `<p class="desc" tabindex="0" role="button" aria-expanded="false">${esc(S.lang === 'fr' && p.description_fr ? p.description_fr : p.description_ar || '')}</p>` : ''}</div><div class="sel">${opt('color', t('color'), p.options?.colors)}${opt('size', t('size'), p.options?.sizes)}
    <div class="opt qrow"><b>${t('qty')}</b><div class="qty"><button data-act="pdec" aria-label="-">−</button><span id="pq" data-max="${Math.max(1, Math.min(99, p.stock))}">1</span><button data-act="pinc" aria-label="+">+</button></div></div></div>
    <div class="buy"><button class="btn btn-gold" data-act="pbuy" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('buy')}</button><button class="btn btn-line" data-act="padd" data-id="${p.id}" ${out ? 'disabled' : ''}>${t('add')}</button>
    <button class="btn btn-line sq heart-btn ${S.favs.has(p.id) ? 'on' : ''}" data-act="fav" data-id="${p.id}" aria-label="${t('favs')}" aria-pressed="${S.favs.has(p.id)}">${ico('heart')}</button></div></div></div></div>
  ${section(t('related'), rel, null, 'rail')}`;
};
views.favorites = () => { const l = S.products.filter(p => S.favs.has(p.id)); return `<div class="wrap page"><div class="sec-h"><h1>${t('favs')}</h1></div><h2 class="sr">${t('allProducts')}</h2>${l.length ? `<div class="grid">${l.map(card).join('')}</div>` : empty('heart', t('favEmpty'), '#/shop', t('browse'))}</div>`; };
views.track = () => `<div class="wrap page narrow"><div class="sec-h"><div><h1>${t('trackT')}</h1><p>${t('trackP')}</p></div></div>
  <form class="form panel" id="trForm"><input class="fld" name="n" placeholder="MRT-1001" aria-label="${t('onum')}" required autocapitalize="characters" dir="ltr"><input class="fld" name="p" type="tel" placeholder="${t('phone')}" aria-label="${t('phone')}" required><button class="btn btn-gold">${t('trackBtn')}</button></form><div id="trRes"></div></div>`;
views.account = () => {
  const c = store.get('cust', null), last = store.get('last', null);
  const link = (u, i, l) => `<a class="row-link" href="${u}">${ico(i)}<span>${l}</span>${ico('chev')}</a>`;
  return `<div class="wrap page narrow"><div class="sec-h"><div><h1>${t('account')}</h1><p>${t('noAccount')}</p></div></div>
  <div class="panel"><h2>${t('savedT')}</h2>${c?.name ? `<p><b>${esc(c.name)}</b><br><bdi dir="ltr">${esc(c.phone)}</bdi></p>` : `<p class="muted">${t('savedNone')}</p>`}
    ${last?.order_number ? `<p>${t('lastOrder')}: <a class="gold" href="#/order/${esc(last.order_number)}"><bdi dir="ltr">${esc(last.order_number)}</bdi></a></p>` : ''}
    ${c?.name || last ? `<button class="btn btn-line btn-sm" data-act="forget">${t('clear')}</button>` : ''}</div>
  <div class="panel links">${link('#/track', 'truck', t('track'))}${link('#/favorites', 'heart', t('favs'))}${link('#/policies', 'shield', t('pol'))}${link('#/contact', 'chat', t('contactUs'))}</div></div>`;
};
views.order = (num) => {
  const last = store.get('last', null), info = storeInfo(), wa = (info.whatsapp || '').replace(/\D/g, '');
  const mine = last && last.order_number === num ? last : null;
  const lines = mine?.items?.length ? mine.items.map(i => `- ${i.name}${i.size ? ' / ' + i.size : ''}${i.color ? ' / ' + colorLabel(i.color) : ''} × ${i.qty} = ${money(Number(i.unit_price || 0) * Number(i.qty || 0))}`).join('\n') : '';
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
  return `<div class="wrap"><div class="ok-box"><div class="okc"><svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg></div><h1>${t('thanks')}</h1><p>${t('onum')}</p><div class="onum" dir="ltr">${esc(num)}</div>
  ${mine ? `<p><b>${t('total')}: ${money(mine.total)}</b> · ${t('cod')}</p>` : ''}<p class="muted">${t('keep')}</p>
  <div class="cta">${waUrl ? `<a class="btn btn-gold" href="${esc(waUrl)}" target="_blank" rel="noopener">${S.lang === 'fr' ? 'Envoyer la commande sur WhatsApp' : 'إرسال الطلب إلى واتساب'}</a>` : ''}<a class="btn btn-line" href="#/shop">${t('back')}</a><a class="btn btn-line" href="#/track">${t('track')}</a></div></div></div>`;
};
views.policies = () => {
  const p = S.settings.policies || {}, fr = S.lang === 'fr';
  const d = fr ? { delivery: 'La livraison se fait dans la zone choisie à la commande ; les frais sont affichés avant la confirmation. Nous vous appelons au numéro indiqué pour confirmer.', payment: 'Paiement à la livraison uniquement pour le moment. Aucune carte ni paiement d’avance.', returns: 'Pour un échange ou un retour, contactez-nous.', privacy: 'Votre nom, téléphone et adresse servent uniquement à traiter et livrer votre commande ; ils ne sont partagés avec personne.' }
    : { delivery: 'يتم التوصيل إلى المنطقة التي تختارها عند الطلب، وتظهر رسوم التوصيل بوضوح قبل تأكيد الطلب. نتصل بك على رقم الهاتف المسجل لتأكيد الطلب.', payment: 'الدفع حالياً عند الاستلام فقط. لا نطلب أي بيانات بطاقة أو دفعاً مسبقاً.', returns: 'للاستفسار عن الاستبدال والإرجاع تواصل معنا عبر وسائل الاتصال الموضحة في أسفل الصفحة.', privacy: 'نستخدم اسمك ورقم هاتفك وعنوانك فقط لمعالجة طلبك وتوصيله، ولا نشاركها مع أي جهة أخرى.' };
  const L = fr ? { delivery: 'Livraison', payment: 'Paiement', returns: 'Échanges et retours', privacy: 'Confidentialité' } : { delivery: 'التوصيل', payment: 'الدفع', returns: 'الاستبدال والإرجاع', privacy: 'الخصوصية' };
  return `<div class="wrap legal"><h1>${t('pol')}</h1>${Object.keys(L).map(k => `<h2>${L[k]}</h2><p dir="auto">${esc(p[k] || d[k])}</p>`).join('')}</div>`;
};


/* ---------- router ---------- */
let routeSeq = 0, revealIO = null;
function renderChrome() {
  const h = here();
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  $('#langBtn').textContent = S.lang === 'ar' ? 'FR' : 'ع'; $('#langBtn').setAttribute('aria-label', S.lang === 'ar' ? 'FR — Français' : 'ع — العربية'); $('#q').placeholder = t('search'); $('#q').setAttribute('aria-label', t('search'));
  [['#menuBtn', 'menu'], ['#accBtn', 'account'], ['#favBtn', 'favs'], ['#cartBtn', 'cart'], ['#drawer', 'cart'], ['#side', 'menu']].forEach(([s, k]) => $(s).setAttribute('aria-label', t(k)));
  $('.skip').textContent = t('skip');
  $('#nav').innerHTML = [...navLinks(), ['#/track', '', t('track')], ['#/contact', '', t('contactUs')]].map(([u, , label]) => `<a href="${esc(u)}"${on(u)}>${esc(label)}</a>`).join('');
  $('#tabbar').innerHTML = `<a href="#/"${on('#/')}>${ico('home')}<span>${t('home')}</span></a><a href="#/shop"${h.startsWith('#/shop') ? ' class="on"' : ''}>${ico('grid')}<span>${t('shop')}</span></a>
    <a href="#/favorites"${on('#/favorites')}>${ico('heart')}<span>${t('favs')}</span><b class="bd" data-count="fav" hidden>0</b></a><button data-act="cart">${ico('bag')}<span>${S.lang === 'fr' ? 'Panier' : 'السلة'}</span><b class="bd" data-count="cart" hidden>0</b></button><a href="#/account"${on('#/account')}>${ico('user')}<span>${t('account')}</span></a>`;
  const i = storeInfo(), contacts = contactLinks();
  $('#footer').innerHTML = `<div class="wrap ft"><div><div class="brand"><img src="assets/logo.svg" width="40" height="40" alt=""><span>Matjar-MRT</span></div><p>${esc(S.lang === 'fr' ? 'La plateforme mauritanienne de shopping en ligne' : i.tagline_ar || '')}</p></div>
    <div><h2>${t('contact')}</h2>${contacts.length ? contacts.map(([u, , a, b]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${a}${b ? `: <bdi dir="ltr">${esc(b)}</bdi>` : ''}</a>`).join('') : '<span>—</span>'}</div>
    <div><h2>${t('quick')}</h2><a href="#/shop">${t('allProducts')}</a><a href="#/track">${t('track')}</a><a href="#/policies">${t('pol')}</a></div></div><div class="cp">© ${new Date().getFullYear()} Matjar-MRT — ${t('rights')}</div>`;
  renderBadges();
}
function renderBadges() {
  const n = { cart: S.cart.reduce((a, l) => a + l.qty, 0), fav: S.favs.size };
  document.querySelectorAll('[data-count]').forEach(b => { const v = n[b.dataset.count]; b.hidden = !v; b.textContent = v; });
}
function showRouteError(error) {
  const app = $('#app');
  const detail = error && (error.message || String(error));
  console.error('[Matjar route]', error);
  app.innerHTML = `<section class="wrap page" role="alert" style="padding:36px 18px;text-align:center;min-height:42vh">
    <div class="empty">${ico('shield')}<h2>${t('renderErrorTitle')}</h2>
    <p>${t('renderErrorBody')}</p>
    <button class="btn btn-gold btn-sm" id="routeRetry">${t('retry')}</button>
    <details style="margin:18px auto;max-width:560px;text-align:start;direction:ltr"><summary style="cursor:pointer">${t('technicalDetails')}</summary><code style="display:block;white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;font-size:12px">${esc(detail || 'Unknown rendering error')}</code></details>
    </div></section>`;
  $('#routeRetry').onclick = () => route();
}
async function route() {
  const seq = ++routeSeq, app = $('#app'), raw = here().slice(1), [path, qs] = raw.split('?'), q = new URLSearchParams(qs || ''), seg = path.split('/').filter(Boolean);
  try {
    closeAll(); stopRing?.(); stopRing = null; renderChrome();
    if (!S.ready) {
      app.innerHTML = `<div class="wrap page" aria-busy="true">${skeleton(8)}</div>`;
      await load();
      if (seq !== routeSeq) return;
      renderChrome();
    }
    const visitPath = !seg[0] ? 'home' : ({shop:'shop',product:'product',favorites:'favorites',track:'track',order:'order',policies:'policies',account:'account',contact:'contact'})[seg[0]] || 'home';
    void visitorPage(visitPath, seg[0] === 'product' ? seg[1] : null, seg[0] === 'shop' ? q.get('cat') : null);
    let html;
    switch (seg[0]) {
      case undefined: html = views.home(); break; case 'shop': html = views.shop(q); break; case 'product': html = views.product(seg[1]); break;
      case 'favorites': html = views.favorites(); break; case 'track': html = views.track(); break; case 'order': html = views.order(seg[1] || ''); break; case 'policies': html = views.policies(); break;
      case 'account': html = views.account(); break; case 'contact': html = views.contact(); break;
      default: html = empty('bag', t('home404'), '#/', t('home'));
    }
    const swap = () => {
      app.innerHTML = html; app.classList.remove('pt'); void app.offsetWidth; app.classList.add('pt'); scrollTo({ top: 0, behavior: 'instant' });
      const p = seg[0] === 'product' && pById(seg[1]);
      document.title = p ? nm(p) + ' | Matjar-MRT' : 'Matjar-MRT | ' + (S.lang === 'fr' ? 'Boutique en ligne en Mauritanie' : 'المنصة الموريتانية للتسوق الإلكتروني');
      if (seg[0] === 'shop') { const sort = $('#fSort'); if (sort) { sort.value = ['new', 'best', 'low', 'high'].includes(q.get('sort')) ? q.get('sort') : 'new'; const f = () => fillShop(q); ['#fSort', '#fMin', '#fMax', '#fQ'].forEach(sel => $(sel)?.addEventListener('input', f)); f(); } }
      if (seg[0] === undefined) initHero();
      if (seg[0] === 'track' && $('#trForm')) $('#trForm').onsubmit = doTrack;
      if (p) { initSwipe(); document.querySelectorAll('.opts').forEach(g => { const b = g.querySelectorAll('button'); if (b.length === 1) pick(b[0]); }); }
      initReveal();
    };
    if (window.MRTMotion) {
      try { await window.MRTMotion.swap(swap); }
      catch (motionError) { console.warn('[Matjar motion fallback]', motionError); swap(); }
    } else swap();
  } catch (error) {
    if (seq !== routeSeq) return;
    showRouteError(error);
  }
}
function initSwipe() {
  const main = $('#gMain'), thumbs = [...document.querySelectorAll('.thumbs button')]; if (thumbs.length < 2) return;
  let x0 = 0;
  main.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  main.addEventListener('touchend', (e) => {
    const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) < 50) return;
    const step = (d < 0) === (document.documentElement.dir === 'ltr') ? 1 : -1;
    thumbs[(+main.dataset.i + step + thumbs.length) % thumbs.length].click();
  });
}
function initReveal() {
  revealIO?.disconnect();
  const els = document.querySelectorAll('.rv:not(.in)'); if (!('IntersectionObserver' in window) || reduceMotion()) return els.forEach(e => e.classList.add('in'));
  revealIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } }), { rootMargin: '0px 0px -4% 0px' });
  els.forEach(e => revealIO.observe(e));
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
  else if (a === 'menu') openMenu();
  else if (a === 'skip') { e.preventDefault(); $('#app').focus(); }
  else if (a === 'cart') openDrawer(); else if (a === 'close') closeAll();
  else if (a === 'add') addToCart(id);
  else if (a === 'buy') { const p = pById(id); if (hasOpts(p)) { location.hash = '#/product/' + id; toast(t('pickOpt'), true); } else openCheckout([{ pid: id, qty: 1, size: '', color: '' }]); }
  else if (a === 'fav') { S.favs.has(id) ? S.favs.delete(id) : S.favs.add(id); store.set('favs', [...S.favs]); renderBadges(); bump($('#favBtn')); document.querySelectorAll(`[data-act=fav][data-id="${id}"]`).forEach(b => { b.classList.toggle('on', S.favs.has(id)); b.setAttribute('aria-pressed', S.favs.has(id)); }); if (location.hash === '#/favorites') route(); }
  else if (a === 'inc' || a === 'dec' || a === 'del') { const l = S.cart.find(x => lineKey(x) === el.dataset.k), p = l && pById(l.pid); if (!l) return; if (a === 'del') S.cart = S.cart.filter(x => x !== l); else { l.qty += a === 'inc' ? 1 : -1; l.qty = Math.max(1, Math.min(l.qty, p ? p.stock : 99, 99)); } saveCart(); openDrawer(); }
  else if (a === 'checkout') openCheckout(S.cart);
  else if (a === 'applycode') applyCode();
  else if (a === 'thumb') { showThumb(el); }
  else if (a === 'zoom') { const img = el.querySelector('img'); openZoom(img.src, img.alt); }
  else if (a === 'zoomclose') { $('#zoom').hidden = true; document.body.classList.remove('lock'); }
  else if (a === 'reset') { ['#fQ', '#fMin', '#fMax'].forEach(s => $(s).value = ''); $('#fSort').value = 'new'; if (here() === '#/shop') fillShop(new URLSearchParams()); else location.hash = '#/shop'; }
  else if (a === 'forget') { try { localStorage.removeItem('cust'); localStorage.removeItem('last'); } catch {} toast(t('cleared')); route(); }
  else if (a === 'pinc' || a === 'pdec') { const s = $('#pq'), max = +s.dataset.max, n = +s.textContent + (a === 'pinc' ? 1 : -1); if (n > max) toast(t('qtyMax'), true); s.textContent = Math.max(1, Math.min(max, n)); }
  else if (a === 'padd' || a === 'pbuy') {
    const p = pById(id), sel = {}; document.querySelectorAll('.opts').forEach(g => { const on = g.querySelector('.on'); sel[g.dataset.opt] = on ? on.dataset.v : ''; });
    if ((p.options?.sizes?.length && !sel.size) || (p.options?.colors?.length && !sel.color)) { document.querySelectorAll('.opts').forEach(g => { if (!g.querySelector('.on')) { g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); } }); return toast(t('pickOpt'), true); }
    const qty = Math.min(+$('#pq').textContent, p.stock);
    if (a === 'padd') addToCart(id, sel, qty); else openCheckout([{ pid: id, qty, size: sel.size || '', color: sel.color || '' }]);
  }
});
function showThumb(button) {
  const gallery = button.closest('.gal');
  if (!gallery) return;
  const main = gallery.querySelector('.main');
  const image = main?.querySelector('.zb img');
  const url = button.dataset.u;
  if (!main || !image || !url) return;
  image.src = url;
  main.dataset.u = url;
  gallery.querySelectorAll('.thumbs button').forEach(item => {
    const active = item === button;
    item.classList.toggle('on', active);
    item.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}
const loadImg = (u) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = u; });
const toLab = ([r, g, b]) => { const f = (c) => { c /= 255; return c > .04045 ? ((c + .055) / 1.055) ** 2.4 : c / 12.92; }, R = f(r), G = f(g), B = f(b), q = (t) => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, X = q((R * .4124 + G * .3576 + B * .1805) / .95047), Y = q(R * .2126 + G * .7152 + B * .0722), Z = q((R * .0193 + G * .1192 + B * .9505) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const photoColorCache = new Map();
async function photoColor(url) { // typical colour of the garment: median of the non-background pixels in the middle of the photo
  if (photoColorCache.has(url)) return photoColorCache.get(url);
  const im = await loadImg(url), k = Math.min(1, 140 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(2, Math.round(im.naturalWidth * k)), h = Math.max(2, Math.round(im.naturalHeight * k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, w, h);
  const d = cx.getImageData(0, 0, w, h).data, n = w * h; // throws when the image host blocks pixel access
  let br = 0, bg = 0, bb = 0, bc = 0; const edge = (x, y) => { const o = (y * w + x) * 4; if (d[o + 3] > 40) { br += d[o]; bg += d[o + 1]; bb += d[o + 2]; bc++; } };
  for (let x = 0; x < w; x++) { edge(x, 0); edge(x, h - 1); } for (let y = 1; y < h - 1; y++) { edge(0, y); edge(w - 1, y); }
  if (bc) { br /= bc; bg /= bc; bb /= bc; }
  const isBg = (i) => { const o = i * 4; if (d[o + 3] <= 40) return true; if (!bc) return false; const dr = d[o] - br, dg = d[o + 1] - bg, db = d[o + 2] - bb; return dr * dr + dg * dg + db * db < 1800; };
  const bgm = new Uint8Array(n), st = new Int32Array(n); let sp = 0; const push = (i) => { if (!bgm[i] && isBg(i)) { bgm[i] = 1; st[sp++] = i; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (sp) { const i = st[--sp], x = i % w; if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < n - w) push(i + w); }
  const rs = [], gs = [], bs = []; let fg = 0; for (let i = 0; i < n; i++) if (!bgm[i]) fg++;
  const useBg = fg < n * .05; // no clear background found: use the middle of the photo
  for (let y = Math.floor(h * .25); y < h * .8; y++) for (let x = Math.floor(w * .25); x < w * .75; x++) { const i = y * w + x; if (useBg || !bgm[i]) { const o = i * 4; if (d[o + 3] > 40) { rs.push(d[o]); gs.push(d[o + 1]); bs.push(d[o + 2]); } } }
  if (rs.length < 10) { photoColorCache.set(url, null); return null; }
  const med = (a) => a.sort((p, q) => p - q)[a.length >> 1], rgb = [med(rs), med(gs), med(bs)]; photoColorCache.set(url, rgb); return rgb;
}
const permBest = (D) => { const n = D.length; let best = Infinity, arg = null; const used = Array(n).fill(false), cur = []; (function go(i, sum) { if (sum >= best) return; if (i === n) { best = sum; arg = cur.slice(); return; } for (let j = 0; j < n; j++) if (!used[j]) { used[j] = true; cur[i] = j; go(i + 1, sum + D[i][j]); used[j] = false; } })(0, 0); return arg; };
const autoMaps = new Map(); // product id -> Promise of { typed colour name: [photo urls] }, read from the photos when no photo is linked by hand
function autoMapFor(p) {
  if (autoMaps.has(p.id)) return autoMaps.get(p.id);
  const pr = (async () => {
    const urls = imgs(p), names = (p.options?.colors || []).filter(n => hexOf(n)), out = {}; if (!urls.length || !names.length) return out;
    try {
      const cols = await Promise.all(urls.map(photoColor)), refs = names.map(n => toLab([1, 3, 5].map(i => parseInt(hexOf(n).slice(i, i + 2), 16)))), D = cols.map(c => { const l = c && toLab(c); return refs.map(r => l ? dE(l, r) : 99); });
      const give = (i, j) => (out[names[j]] ||= []).push(urls[i]);
      if (names.length > 1 && urls.length === names.length && urls.length <= 8) permBest(D).forEach((j, i) => give(i, j));
      else D.forEach((row, i) => { const j = row.indexOf(Math.min(...row)); if (row[j] < 60) give(i, j); });
    } catch { /* photos unreadable: leave the gallery as it is */ }
    return out;
  })();
  autoMaps.set(p.id, pr); return pr;
}
async function applyColorImages(color) {
  const root = document.querySelector('.product[data-product-id]');
  const product = root && pById(root.dataset.productId);
  const gallery = root?.querySelector('.gal');
  if (!product || !gallery) return;
  const note = gallery.querySelector('#tintNote');
  const entry = Object.entries(product.options?.color_images || {}).find(([name]) => norm(name) === norm(color));
  const raw = entry?.[1];
  let urls = Array.isArray(raw) ? raw : raw ? [raw] : [];
  if (!urls.length) { const m = await autoMapFor(product); const k = Object.keys(m).find(n => norm(n) === norm(color)); urls = k ? m[k] : []; if (document.querySelector('.opts.colors .on')?.dataset.v !== color) return; }
  if (!urls.length) {
    if (note) { note.hidden = false; note.textContent = S.lang === 'fr' ? "Pas encore de photo associée à cette couleur" : "لم تُربط صورة بهذا اللون بعد"; }
    return;
  }
  if (note) note.hidden = true;
  const main = gallery.querySelector('.main');
  if (!main) return;
  main.dataset.i = '0';
  main.dataset.u = urls[0];
  main.innerHTML = `<button class="zb" data-act="zoom" aria-label="${t('zoomIn')}"><img src="${esc(urls[0])}" alt="${esc(nm(product))}" width="600" height="600">${ico('zoom')}</button>`;
  let thumbs = gallery.querySelector('.thumbs');
  if (urls.length > 1) {
    const html = `<div class="thumbs">${urls.map((url, i) => `<button class="${i ? '' : 'on'}" data-act="thumb" data-u="${esc(url)}" aria-label="${i + 1}" aria-pressed="${i ? 'false' : 'true'}"><img src="${esc(url)}" alt="" loading="lazy"></button>`).join('')}</div>`;
    if (thumbs) thumbs.outerHTML = html;
    else main.insertAdjacentHTML('afterend', html);
  } else if (thumbs) thumbs.remove();
}
const pick = (b) => {
  const g = b.parentElement;
  g.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
  const l = document.querySelector(`.picked[data-for="${g.dataset.opt}"]`);
  if (l) l.textContent = g.dataset.opt === 'color' ? colorLabel(b.dataset.v) : b.dataset.v;
  if (g.dataset.opt === 'color') applyColorImages(b.dataset.v);
};
document.addEventListener('click', (e) => { const b = e.target.closest('.opts button'); if (b) pick(b); const d = e.target.closest('.desc'); if (d) { d.classList.toggle('open'); d.setAttribute('aria-expanded', d.classList.contains('open')); } });
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.desc')) { e.preventDefault(); e.target.click(); } });
let sending = false; // ignores a second tap / Enter while the first order is still in progress
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'ckForm') return;
  e.preventDefault(); if (sending) return;
  sending = true; try { await submitOrder(e); } finally { sending = false; }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (!$('#zoom').hidden) { $('#zoom').hidden = true; document.body.classList.remove('lock'); } else closeAll(); return; }
  if (e.key !== 'Tab') return;
  const box = !$('#zoom').hidden ? $('#zoom') : !$('#modal').hidden ? $('#modal') : $('.side.open, .drawer.open'); if (!box) return;
  const f = [...box.querySelectorAll('a[href], button, input, select, textarea')].filter(x => !x.disabled && x.offsetParent !== null); if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  if (i === -1 || (e.shiftKey && i === 0) || (!e.shiftKey && i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
});
addEventListener('hashchange', route);
const upd = () => { const o = $('#offline'); o.hidden = navigator.onLine; o.textContent = t('offline'); }; addEventListener('online', upd); addEventListener('offline', upd);
let st; const suggest = (input) => {
  const v = input.value.trim(), box = $('#sugg');
  if (!v || !S.ready) { box.hidden = true; return; }
  const m = S.products.filter(p => matches(p, v)).slice(0, 5);
  box.innerHTML = m.map(p => `<a href="#/product/${p.id}"><span class="s-pic">${imgs(p)[0] ? `<img src="${esc(imgs(p)[0])}" alt="">` : placeholder(p)}</span><span>${esc(nm(p))}</span><b>${money(unit(p))}</b></a>`).join('') + (m.length ? '' : `<p>${t('none')}</p>`) + `<a class="all" href="#/shop?q=${encodeURIComponent(v)}">${t('viewAll')}</a>`; box.hidden = false;
};
$('#q').addEventListener('input', (e) => { clearTimeout(st); st = setTimeout(() => suggest(e.target), 150); });
$('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(st); location.hash = '#/shop?q=' + encodeURIComponent(e.target.value.trim()); $('#sugg').hidden = true; e.target.blur(); } });
document.addEventListener('click', (e) => { if (!e.target.closest('#searchBox')) $('#sugg').hidden = true; else if (e.target.closest('#sugg a')) { $('#sugg').hidden = true; $('#q').value = ''; $('#q').blur(); } });
dragToClose($('#side'), true); dragToClose($('#drawer'), false);

/* 3D tilt on pointer devices, header depth and hero parallax */
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion()) {
  document.addEventListener('pointermove', (e) => { const c = e.target.closest?.('.card, .cat'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 7 + 'deg'); c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 7 + 'deg'); }, { passive: true });
  document.addEventListener('pointerout', (e) => { const c = e.target.closest?.('.card, .cat'); if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } }, { passive: true });
}
let ticking = false;
addEventListener('scroll', () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { $('#hdr').classList.toggle('scrolled', scrollY > 8); if (!reduceMotion()) $('.hero')?.style.setProperty('--sy', Math.min(scrollY, 600)); ticking = false; }); }, { passive: true });
upd(); renderBadges(); route();
})();
