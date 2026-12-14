/* Matjar-MRT motion layer — presentation only: no data, cart, order or network code. */
(() => {
'use strict';
const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const weak = () => (navigator.deviceMemory && navigator.deviceMemory <= 2) || navigator.connection?.saveData;
const canAnimate = () => !reduce() && typeof Element.prototype.animate === 'function';
root.classList.add('mx');
addEventListener('touchstart', () => {}, { passive: true }); // lets iOS Safari show :active states

/* logo intro, once per visit */
try { if (!sessionStorage.getItem('intro') && !reduce()) { root.classList.add('intro'); sessionStorage.setItem('intro', '1'); setTimeout(() => root.classList.remove('intro'), 2400); } } catch {}

/* ---------- moving golden indicator (bottom bar + top navigation) ---------- */
function place() {
  const bar = $('#tabbar'), nav = $('#nav');
  if (bar) {
    const a = $('.on', bar);
    if (a && a.offsetWidth) { bar.style.setProperty('--ix', a.offsetLeft + a.offsetWidth / 2 - 17 + 'px'); bar.style.setProperty('--io', 1); requestAnimationFrame(() => bar.classList.add('ready')); }
    else bar.style.setProperty('--io', 0);
  }
  if (nav) {
    const a = $('.on', nav);
    if (a && a.offsetWidth) {
      for (const [k, v] of [['--nx', a.offsetLeft], ['--ny', a.offsetTop], ['--nw', a.offsetWidth], ['--nh', a.offsetHeight]]) nav.style.setProperty(k, v + 'px');
      nav.style.setProperty('--no', 1); requestAnimationFrame(() => nav.classList.add('ready'));
    } else nav.style.setProperty('--no', 0);
  }
}

/* ---------- ambient light in the hero, paused when off screen ---------- */
const pauser = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off-screen', !e.isIntersecting))) : null;
function decorate() {
  const hero = $('#app .hero');
  if (hero && !$('.fx', hero)) {
    const dots = reduce() || weak() ? '' : Array.from({ length: 11 }, (_, i) => `<i class="dot" style="--x:${(i * 37 + 7) % 96}%;--y:${(i * 53 + 22) % 88}%;--s:${2 + i % 3}px;--t:${5 + i % 4}s;--d:${(i * .6).toFixed(1)}s"></i>`).join('');
    hero.insertAdjacentHTML('afterbegin', `<div class="fx" aria-hidden="true"><i class="orb a"></i><i class="orb b"></i><svg viewBox="0 0 1200 500" preserveAspectRatio="none"><defs><linearGradient id="mvg" gradientUnits="userSpaceOnUse" x1="0" x2="1200"><stop offset="0" stop-color="#d8bc84" stop-opacity="0"/><stop offset=".5" stop-color="#f0dcae" stop-opacity=".55"/><stop offset="1" stop-color="#d8bc84" stop-opacity="0"/></linearGradient></defs><path pathLength="1" d="M0 390C260 300 420 470 690 390S1010 250 1200 310"/><path pathLength="1" d="M0 120C240 40 470 170 700 90S1040 20 1200 110"/></svg>${dots}</div>`);
    pauser?.observe(hero);
  }
  const promo = $('#app .promo-in');
  if (promo) pauser?.observe(promo);
}

/* ---------- grid cards appear as they are scrolled into view ---------- */
const cards = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  let n = 0;
  es.forEach(e => {
    if (!e.isIntersecting) return;
    const c = e.target; cards.unobserve(c); c.style.setProperty('--mv-d', (n++ % 4) * .07 + 's'); c.classList.remove('mv-pre'); c.classList.add('mv-in');
    c.addEventListener('animationend', (ev) => { if (ev.target === c) c.classList.remove('mv-in'); });
  });
}) : null;
function stageCards() {
  if (!cards || reduce()) return;
  document.querySelectorAll('#app .grid > .card:not([data-mv])').forEach(c => {
    c.dataset.mv = '1';
    if (c.getBoundingClientRect().top > innerHeight) { c.classList.add('mv-pre'); cards.observe(c); }
  });
}

/* ---------- route transitions; the product photo travels between list and page ---------- */
const pid = (h) => (h && h.startsWith('#/product/') ? h.slice(10).split('?')[0] : '');
const scrolls = new Map();
let shown = null, source = null;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const unname = () => document.querySelectorAll('[style*="view-transition-name"]').forEach(e => { e.style.viewTransitionName = ''; });
function swap(apply) {
  const to = location.hash || '#/', from = shown; shown = to;
  const toId = pid(to), fromId = pid(from), back = !!fromId && !toId && scrolls.has(to);
  if (from && from !== to) scrolls.set(from, scrollY);
  const animate = from && from !== to && document.startViewTransition && !reduce() && !document.hidden;
  let morph = false;
  const run = () => {
    apply();
    if (back) {
      document.querySelectorAll('#app .rv').forEach(e => e.classList.add('in'));
      scrollTo({ top: scrolls.get(to), behavior: 'instant' });
      const card = animate && $(`#app .card a.pic[href="#/product/${CSS.escape(fromId)}"]`);
      if (card) { const r = card.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) card.style.viewTransitionName = 'pimg'; }
    } else if (morph) { const m = $('#gMain'); if (m) m.style.viewTransitionName = 'pimg'; }
    stageCards();
  };
  if (!animate) { run(); source = null; return Promise.resolve(); }
  unname();
  if (toId && source?.isConnected) { source.style.viewTransitionName = 'pimg'; morph = true; }
  else if (back && $('#gMain')) $('#gMain').style.viewTransitionName = 'pimg';
  source = null;
  root.classList.add('vt');
  const vt = document.startViewTransition(run);
  vt.ready.catch(() => {});
  vt.finished.catch(() => {}).then(() => { root.classList.remove('vt'); unname(); });
  return vt.updateCallbackDone;
}

/* ---------- micro interactions ---------- */
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#/product/"]');
  if (a) source = a.closest('.card, .face, .li')?.querySelector('.pic, .face-pic') || null;
  const add = e.target.closest('[data-act="add"], [data-act="padd"]');
  if (add && canAnimate()) {
    const count = () => +($('#cartBtn [data-count]')?.textContent || 0), before = count(), from = add.getBoundingClientRect();
    setTimeout(() => { if (count() > before) fly(from); }, 0);
  }
}, true);
function fly(from) {
  const target = [$('#tabbar [data-act="cart"]'), $('#cartBtn')].find(el => el && el.offsetWidth);
  if (!target) return;
  const to = target.getBoundingClientRect(), x0 = from.left + from.width / 2, y0 = from.top + from.height / 2, x1 = to.left + to.width / 2, y1 = to.top + to.height / 2;
  const s = document.createElement('i'); s.className = 'spark'; document.body.append(s);
  s.animate([{ transform: `translate(${x0}px,${y0}px) scale(1.2)` }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 70}px) scale(1)`, offset: .5 }, { transform: `translate(${x1}px,${y1}px) scale(.4)`, opacity: .3 }],
    { duration: 650, easing: 'cubic-bezier(.45,.05,.4,1)' }).onfinish = () => s.remove();
}
let pressed = null;
const release = () => { if (!pressed) return; pressed.classList.remove('press'); pressed.style.removeProperty('--rx'); pressed.style.removeProperty('--ry'); pressed = null; };
document.addEventListener('pointerdown', (e) => {
  if (!canAnimate()) return;
  const icon = e.target.closest('.tabbar > *, .side-body > a, .side-body > button, .hdr .ib, .heart, .cat')?.querySelector('svg');
  icon?.animate([{ transform: 'none' }, { transform: 'scale(.78) rotate(-9deg)', offset: .3 }, { transform: 'scale(1.18) rotate(6deg)', offset: .65 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
  const c = e.target.closest('.card');
  if (c && e.pointerType === 'touch' && !e.target.closest('button')) {
    const r = c.getBoundingClientRect(); pressed = c; c.classList.add('press');
    c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 9 + 'deg'); c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 9 + 'deg');
  }
}, { passive: true });
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, release, { passive: true });

/* ---------- wiring ---------- */
function start() {
  const app = $('#app'); if (!app) return;
  new MutationObserver(() => { decorate(); stageCards(); }).observe(app, { childList: true, subtree: true });
  const chrome = new MutationObserver(place);
  [$('#tabbar'), $('#nav')].forEach(el => el && chrome.observe(el, { childList: true }));
  addEventListener('resize', place);
  document.fonts?.ready.then(place);
}
start();
window.MRTMotion = { swap };
})();
