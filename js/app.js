import { MENU, BUILD, T, PLATES, PHOTOS } from './data.js?v=12';
import { film, playWhenVisible } from './footage.js?v=12';

const $ = (s, r = document) => r.querySelector(s);
const ALL = Object.values(MENU).flat();
const byId = Object.fromEntries(ALL.map((i) => [i.id, i]));
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => n.toFixed(3);
const SECTIONS = ['spit-ch', 'burst', 'offers', 'lineup', 'build', 'roast', 'layers'];
const ICON_PLUS = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const ICON_CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

let lang = localStorage.getItem('albal-lang') || 'en';
let tab = 'shawarma';
let tray = JSON.parse(localStorage.getItem('albal-tray') || '{}');
const t = (k) => T[lang][k];
const nm = (i) => (lang === 'ar' ? i.ar : i.en);
const alt = (i) => (lang === 'ar' ? i.en : i.ar);

/* ---------- language ---------- */
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach((el) => { const v = t(el.dataset.t); if (typeof v === 'string') el.textContent = v; });
  document.querySelectorAll('[data-t-ar]').forEach((el) => {
    if (!el.dataset.tEn) el.dataset.tEn = el.textContent;
    el.textContent = lang === 'ar' ? el.dataset.tAr : el.dataset.tEn;
  });
  $('#lang').setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التحويل إلى العربية');
  renderNav(); renderStats(); renderTabs(); renderMenu(); renderPlates(); renderOffers(); renderBuild(); renderTray();
  if (window.ScrollTrigger) ScrollTrigger.refresh();
}
$('#lang').addEventListener('click', () => { lang = lang === 'en' ? 'ar' : 'en'; localStorage.setItem('albal-lang', lang); applyLang(); });

/* ---------- nav + rail ---------- */
function renderNav() {
  $('#navlist').innerHTML = t('nav').map((n, i) => `<li><a href="#${SECTIONS[i]}" data-i="${i}"><b>${String(i + 1).padStart(2, '0')}</b>${n}</a></li>`).join('');
  $('#railTicks').innerHTML = SECTIONS.map(() => '<li></li>').join('');
}
function setActive(i) {
  document.querySelectorAll('#navlist a').forEach((a) => a.setAttribute('aria-current', String(+a.dataset.i === i)));
}

function stats(list) { return list.map(([n, l]) => `<div><dt data-count="${n}">${n}</dt><dd>${l}</dd></div>`).join(''); }
function renderStats() { $('#burstStats').innerHTML = stats(t('burstStats')); $('#broteinStats').innerHTML = stats(t('broteinStats')); }

/* ---------- line-up ---------- */
function renderTabs() {
  const tabs = t('tabs');
  $('#tabs').innerHTML = Object.keys(tabs).map((k) => `<button class="tab" role="tab" id="tab-${k}" aria-selected="${k === tab}" aria-controls="menuGrid" tabindex="${k === tab ? 0 : -1}" data-tab="${k}">${tabs[k]} <span class="mono dim">${MENU[k].length}</span></button>`).join('');
  $('#menuGrid').setAttribute('aria-labelledby', `tab-${tab}`);
}
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; renderTabs(); renderMenu(); $(`#tab-${tab}`).focus(); });
$('#tabs').addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const keys = Object.keys(T.en.tabs); let i = keys.indexOf(tab);
  const fwd = (e.key === 'ArrowRight') !== (lang === 'ar');
  tab = keys[(i + (fwd ? 1 : keys.length - 1)) % keys.length]; renderTabs(); renderMenu(); $(`#tab-${tab}`).focus();
});

function priceHtml(i) {
  if (i.was) return `<s>${fmt(i.was)}</s>${fmt(i.p)}<small>${i.off}% ${t('off')}</small>`;
  if (i.straw) return `${fmt(i.p)}<small>${fmt(i.straw)} ${t('straw')}</small>`;
  return fmt(i.p);
}
function itemRow(i) {
  const tag = i.tag === 'hot' ? `<span class="tag">${t('hot')}</span>` : '';
  const inTray = tray[i.id] ? ' is-added' : '';
  const ph = PHOTOS[i.id];
  const thumb = ph ? `<img class="thumb" src="assets/menu/thumb/${ph}.webp" width="200" height="200" loading="lazy" alt="">` : '<span class="thumb thumb-empty" aria-hidden="true"></span>';
  return `<div class="item">${thumb}<p class="item-name" style="margin:0">${nm(i)}${tag}<span class="item-alt" lang="${lang === 'ar' ? 'en' : 'ar'}">${alt(i)}</span></p>
    <span class="item-price">${priceHtml(i)}</span>
    <button class="add${inTray}" type="button" data-add="${i.id}" aria-label="${t('add')}: ${nm(i)}">${inTray ? ICON_CHECK : ICON_PLUS}</button></div>`;
}
function renderMenu() { $('#menuGrid').innerHTML = MENU[tab].map(itemRow).join(''); }

/* ---------- build your own ---------- */
const form = $('#buildForm');
function buildKey() { const f = new FormData(form); return [f.get('protein'), f.get('bread'), f.get('heat')]; }
function renderBuild() {
  const [protein, bread, heat] = buildKey();
  const id = BUILD[`${protein}|${bread}|${heat}`];
  const item = id && byId[id];
  $('#buildName').textContent = item ? nm(item) : `${t(protein)} · ${t(bread)} · ${t(heat)}`;
  $('#buildPrice').textContent = item ? `${fmt(item.p)} ${t('kd')}` : '—';
  $('#buildMsg').hidden = !!item; $('#buildMsg').textContent = t('notMade');
  $('#buildAdd').disabled = !item; $('#buildAdd').dataset.add = item ? item.id : '';
  const hot = $('#wrapHot'); hot.hidden = heat !== 'spicy'; hot.textContent = t('hot');
  $('#wrapImg').alt = item ? nm(item) : '';
  if (!reduced && window.gsap) gsap.fromTo('#wrapImg', { scale: 1.04 }, { scale: 1, duration: 0.4, ease: 'power2.out' });
}
form.addEventListener('change', renderBuild);

function renderPlates() {
  $('#plates').innerHTML = PLATES.map((id) => { const it = byId[id]; return `<li class="plate"><div class="plate-photo"><img src="assets/menu/${PHOTOS[id]}.webp" width="923" height="556" loading="lazy" alt="${nm(it)}"></div>
    <div class="plate-row"><p class="plate-name">${nm(it)}<span class="item-alt">${alt(it)}</span></p><span class="item-price">${fmt(it.p)}</span>
    <button class="add${tray[it.id] ? ' is-added' : ''}" type="button" data-add="${it.id}" aria-label="${t('add')}: ${nm(it)}">${tray[it.id] ? ICON_CHECK : ICON_PLUS}</button></div></li>`; }).join('');
}

/* ---------- offers ---------- */
function renderOffers() {
  $('#offerList').innerHTML = MENU.offers.map((o) => `<article class="offer"><div class="offer-photo"><img src="assets/menu/${PHOTOS[o.id]}.webp" width="923" height="556" loading="lazy" alt="${nm(o)}"><span class="pct">−${o.off}%</span></div>
    <h3 class="display">${nm(o)}</h3><p class="offer-inc">${o.inc[lang]}</p>
    <div class="offer-foot"><span class="offer-price"><s>${fmt(o.was)}</s>${fmt(o.p)} <small>${t('kd')}</small></span>
    <button class="btn btn-ember" type="button" data-add="${o.id}">${t('add')}</button></div></article>`).join('');
}

/* ---------- tray ---------- */
function save() { localStorage.setItem('albal-tray', JSON.stringify(tray)); }
function addItem(id, btn) {
  if (!id || !byId[id]) return;
  tray[id] = (tray[id] || 0) + 1; save(); renderTray();
  if (btn && btn.classList.contains('add')) { btn.classList.add('is-added'); btn.innerHTML = ICON_CHECK; }
  if (btn && !reduced && window.gsap) gsap.fromTo('#trayCount', { scale: 1.5 }, { scale: 1, duration: 0.3, ease: 'power2.out' });
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (b && !b.disabled) addItem(b.dataset.add, b); });

function orderText() {
  const lines = Object.entries(tray).map(([id, q]) => `${q}× ${nm(byId[id])} — ${fmt(byId[id].p * q)}`);
  return `${lang === 'ar' ? 'طلب علبال' : 'Albal order'}\n${lines.join('\n')}\n${t('total')}: ${fmt(total())} ${t('kd')}`;
}
const total = () => Object.entries(tray).reduce((s, [id, q]) => s + byId[id].p * q, 0);
function renderTray() {
  const ids = Object.keys(tray).filter((id) => byId[id]);
  const count = ids.reduce((s, id) => s + tray[id], 0);
  $('#trayCount').textContent = count;
  $('#trayList').innerHTML = ids.map((id) => `<li><span>${nm(byId[id])}</span><span class="mono">${fmt(byId[id].p * tray[id])}</span>
    <span class="qty"><button type="button" data-q="-1" data-id="${id}" aria-label="−1 ${nm(byId[id])}">−</button><span>${tray[id]}</span><button type="button" data-q="1" data-id="${id}" aria-label="+1 ${nm(byId[id])}">+</button></span></li>`).join('');
  $('#trayEmpty').hidden = count > 0;
  $('#trayTotal').textContent = `${fmt(total())} ${t('kd')}`;
  const send = $('#traySend'); send.textContent = t('copy'); send.disabled = !count;
  $('#trayCall').hidden = !count; document.querySelector('.tray-hint').hidden = !count;
  $('#trayClear').hidden = !count;
}
$('#trayList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-q]'); if (!b) return;
  const id = b.dataset.id; tray[id] = (tray[id] || 0) + +b.dataset.q; if (tray[id] <= 0) delete tray[id];
  save(); renderTray(); renderMenu(); renderPlates();
});
$('#trayClear').addEventListener('click', () => { tray = {}; save(); renderTray(); renderMenu(); renderPlates(); $('#trayNote').textContent = ''; });
$('#traySend').addEventListener('click', async () => {
  const text = orderText();
  try { await navigator.clipboard.writeText(text); $('#trayNote').textContent = t('copied'); }
  catch { $('#trayNote').textContent = text; }
});
const trayEl = $('#tray'), openBtn = $('#trayOpen');
function openTray(v) {
  trayEl.hidden = !v; openBtn.setAttribute('aria-expanded', String(v));
  if (v) { $('#trayClose').focus(); if (!reduced && window.gsap) gsap.fromTo(trayEl, { x: lang === 'ar' ? -40 : 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35, ease: 'power2.out' }); }
  else openBtn.focus();
}
openBtn.addEventListener('click', () => openTray(trayEl.hidden));
$('#trayClose').addEventListener('click', () => openTray(false));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !trayEl.hidden) openTray(false); });

/* ---------- boot ---------- */
applyLang();

// the one authored entrance: the title stacks in as the spit lights
if (window.gsap && !reduced) {
  gsap.from(['.hero-a', '.hero-b', '.hero-copy .lede', '.hero-row', '#readout'], { opacity: 0.35, y: 24, duration: 0.6, ease: 'power2.out', stagger: 0.08, delay: 0.1 });
}

(() => {
  document.querySelectorAll('.roast-video, .foot-video').forEach((v) => playWhenVisible(v, reduced));
  const heroCopy = $('.hero-copy'), readout = $('#readout'), burstCopy = $('.burst-copy');
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // text rides the same eased progress as the film, so words and picture move as one
  const movie = film($('#filmSeq'), {
    spit: { dir: 'footage/spit', count: 95 }, burst: { dir: 'footage/burst', count: 190 }, reduced,
    onFrame: (p) => {
      const out = sm(0.26, 0.4, p), inn = sm(0.56, 0.64, p);
      heroCopy.style.opacity = readout.style.opacity = String(1 - out);
      heroCopy.style.transform = `translateY(${-48 * out}px)`;
      readout.style.transform = `translateY(${-24 * out}px)`;
      heroCopy.style.pointerEvents = out > 0.5 ? 'none' : '';
      burstCopy.style.opacity = String(inn);
      burstCopy.style.transform = `translateY(${36 * (1 - inn)}px)`;
    },
  });
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (reduced) gsap.globalTimeline.timeScale(20);

  // smooth, inertial scrolling (skipped for reduced motion)
  if (window.Lenis && !reduced) {
    const lenis = new Lenis({ duration: 1.25, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    document.documentElement.style.scrollBehavior = 'auto';
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]'); if (!a) return;
      const el = document.querySelector(a.getAttribute('href')); if (!el) return;
      e.preventDefault(); lenis.scrollTo(el, { offset: 0, duration: 1.6 });
    });
  }
  ScrollTrigger.create({ trigger: '#film', start: 'top top', end: 'bottom bottom', onUpdate: (s) => movie.set(s.progress) });
  // burst stats count up when the burst copy arrives
  ScrollTrigger.create({ trigger: '#burst', start: 'top 40%', once: true, onEnter: () => document.querySelectorAll('#burstStats dt').forEach((el) => {
    const end = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length, o = { v: 0 };
    gsap.to(o, { v: end, duration: 0.8, ease: 'power2.out', onUpdate: () => { el.textContent = o.v.toFixed(dec); } });
  }) });
  // stats count up once, from their own value (never blank)
  document.querySelectorAll('#broteinStats dt').forEach((el) => {
    const end = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length;
    ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => {
      const o = { v: 0 }; gsap.to(o, { v: end, duration: 0.8, ease: 'power2.out', onUpdate: () => { el.textContent = o.v.toFixed(dec); } });
    } });
  });
  SECTIONS.forEach((id, i) => ScrollTrigger.create({ trigger: `#${id}`, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => s.isActive && setActive(i) }));
  const fill = $('#railFill');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { fill.style.transform = `scaleX(${s.progress})`; } });
  const ticks = document.querySelectorAll('#railTicks li');
  const placeTicks = () => { const max = document.documentElement.scrollHeight - innerHeight; SECTIONS.forEach((id, i) => { const top = document.getElementById(id).getBoundingClientRect().top + scrollY; ticks[i].style.insetInlineStart = `${(top / max) * 100}%`; }); };
  placeTicks(); window.addEventListener('resize', placeTicks); ScrollTrigger.addEventListener('refresh', placeTicks);
})();
