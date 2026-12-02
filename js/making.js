// ═══════════════════════════════════════════════
// 製作紀錄頁：依 js/making-data.js 產生各節
// · 起點：練習數、元件數、做了幾天（從資料即時算，不寫死）
// · 設計系統：顏色、字級即時從 css/tokens.css 讀出來，對比也當場算 → 改 token 或切換亮暗色時這頁自動跟著變
// · 改版紀錄：左邊的時間線跟著捲動畫出來，經過的節點亮起（同練習「橫向時間軸」的想法，改成直的）
// 版面、目錄側欄、進場和動態規範頁同一套（css/guide.css、js/side-nav.js、pageReveal）
// ═══════════════════════════════════════════════
import { initI18n, t, pick } from './i18n.js';
import { WORKS } from './works.js';
import { KIT } from './kit-data.js';
import { initHeader } from './header.js';
import { initSmooth, scrollToY } from './smooth.js';
import { initCursor, initTooltips, magnetic, pageReveal } from './interactions.js';
import { initSideNav } from './side-nav.js';
import { SECTIONS, TAKEAWAYS, START, REFS_INTRO, REFS, SYSTEM, CHANGES, PITFALLS_INTRO, PITFALLS, GUARDS, PROCESS } from './making-data.js';

await initI18n();
document.title = `${t('making.title')}${t('site.titleSep')}Motion Lab`;
initHeader();
initSmooth();
initCursor();
initTooltips();
magnetic('.site-header .icon-toggle');

const hasGsap = !!window.gsap;
if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = Object.fromEntries(WORKS.map(w => [w.id, w]));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 文字裡的 token、程式碼名稱標成程式碼樣式
const rich = s => esc(s).replace(/(--fs-h1[／/]h2[／/]h3|--[\w-]+|#[0-9A-F]{6}|expo\.out|cubic-bezier\([^)]*\)|kit\/[\w-]+|initXxx\(root, options\)|CLAUDE\.md|DESIGN\.md|data-lenis-prevent|skipTransition\(\)|pageswap|pagereveal|lenis\.stop\(\)|afterSettle|gsap\.context|tools\/check_site\.py|location\.hash|position: fixed|clip-path|requestAnimationFrame|long-animation-frame)/g, '<code>$1</code>');
const lang = document.documentElement.lang;

// 相關練習的連結（用側欄的短名稱；練習被刪掉或隱藏時自動略過）
function examples(ids = []) {
  const links = ids.filter(id => byId[id]).map(id =>
    `<a class="ex-link" href="work.html?id=${id}">${esc(pick(byId[id].short || byId[id].title))}</a>`);
  return links.length ? `<p class="ex"><span class="ex-label">${t('guide.examples')}</span>${links.join('')}</p>` : '';
}
const section = (s, inner) => `
  <section class="panel guide-section" id="${s.id}" aria-labelledby="${s.id}-title">
    <h2 id="${s.id}-title">${esc(pick(s.title))}</h2>
    ${inner}
  </section>`;

// ── 起點的數字：練習、元件、從第一個練習到今天幾天 ──
const first = WORKS.map(w => w.date).filter(Boolean).sort()[0];
const days = first ? Math.max(1, Math.round((Date.now() - new Date(first)) / 864e5) + 1) : 0;
const fmtDate = d => new Date(d).toLocaleDateString(lang === 'en' ? 'en' : 'zh-TW', { year: 'numeric', month: 'long', day: 'numeric' });

// 設計系統的顏色：名稱＋用途；數值由下面的 paintTokens 即時讀
const SWATCHES = ['--bg', '--surface', '--line', '--muted', '--text', '--accent', '--accent-fg'];
// 對比組合：[前景, 背景]
const PAIRS = [['--accent', '--bg'], ['--accent-fg', '--bg'], ['--accent-ink', '--accent']];

// 可展開的一列（改版紀錄、踩過的坑共用）：<details>，高度補間由下面的 setupFolds 處理
const fold = (head, body) => `
  <details class="mk-fold">
    <summary>${head}<i class="ph-light ph-caret-down mk-caret" aria-hidden="true"></i></summary>
    <div class="mk-fold-body"><div class="mk-fold-inner">${body}</div></div>
  </details>`;
const foldAll = () => `<div class="mk-fold-tools"><button class="btn btn-ghost btn-sm" type="button" data-fold-all></button></div>`;

const RENDER = {
  takeaways: () => {
    const name = id => esc(pick(SECTIONS.find(s => s.id === id).title));
    return `
    <ul class="takeaways">${TAKEAWAYS.map(k => `
      <li><a href="#${k.to}" data-jump="${k.to}"><span class="take-sec">${name(k.to)}</span><span class="take-title">${esc(pick(k.title))}</span><i class="ph-light ph-arrow-down take-arrow" aria-hidden="true"></i></a></li>`).join('')}</ul>`;
  },

  start: () => `
    <div class="mk-start">
      <div class="mk-prose">${START.map(p => `<p>${esc(pick(p))}</p>`).join('')}</div>
      <dl class="mk-stats">
        <div><dt>${t('making.statWorks')}</dt><dd>${WORKS.length}</dd></div>
        <div><dt>${t('making.statKit')}</dt><dd>${KIT.length}</dd></div>
        <div><dt>${t('making.statDays')}</dt><dd>${days}</dd></div>
      </dl>
      ${first ? `<p class="mk-since">${esc(t('making.since', { date: fmtDate(first) }))}</p>` : ''}
    </div>`,

  refs: () => `
    <p class="mk-intro">${esc(pick(REFS_INTRO))}</p>
    <ul class="mk-refs">${REFS.map(r => `
    <li>
      <h3><a class="mk-site" href="${r.href}" target="_blank" rel="noopener">${esc(r.site)}<i class="ph-light ph-arrow-up-right" aria-hidden="true"></i></a></h3>
      <dl>
        <div><dt>${t('making.from')}</dt><dd>${rich(pick(r.from))}</dd></div>
        <div><dt>${t('making.vary')}</dt><dd>${rich(pick(r.vary))}</dd></div>
      </dl>
      ${examples(r.ex)}
    </li>`).join('')}</ul>`,

  system: () => {
    const block = (key, demo) => `
      <div class="mk-sys">
        <div class="row-text"><h3>${esc(pick(SYSTEM[key].title))}</h3><p>${rich(pick(SYSTEM[key].text))}</p>${examples(SYSTEM[key].ex)}</div>
        <div class="mk-demo">${demo}</div>
      </div>`;
    return `<div class="mk-system">
      ${block('color', `
        <ul class="mk-swatches">${SWATCHES.map(v => `
          <li><span class="mk-chip" style="background:var(${v})"></span><code>${v}</code><span class="mk-val" data-token="${v}"></span></li>`).join('')}</ul>
        <ul class="mk-pairs">${PAIRS.map(([fg, bg]) => `
          <li data-fg="${fg}" data-bg="${bg}">
            <span class="mk-sample" style="color:var(${fg});background:var(${bg})">Aa</span>
            <span class="mk-pair-name"><code>${fg}</code> / <code>${bg}</code></span>
            <span class="mk-ratio"></span>
          </li>`).join('')}</ul>
        <p class="mk-note" id="lightNote" hidden>${rich(t('making.lightNote'))}</p>`)}
      ${block('type', `
        <ul class="mk-type">${['h1', 'h2', 'h3'].map(h => `
          <li><span class="mk-type-sample" style="font-size:var(--fs-${h})">${lang === 'en' ? 'Motion' : '動態練習'}</span><code>--fs-${h}</code><span class="mk-val" data-token="--fs-${h}"></span></li>`).join('')}</ul>`)}
      ${block('shape', `<div class="mk-shape"><span class="mk-square" aria-hidden="true"></span><code>border-radius: 0</code></div>`)}
      ${block('motion', `
        <div class="mk-ease">
          <svg class="curve" viewBox="0 0 92 64" aria-hidden="true">
            <path class="curve-axis" d="M0 64H64M0 64V0"></path>
            <path class="curve-line"></path>
            <line class="curve-track" x1="84" x2="84" y1="0" y2="64"></line>
            <rect class="curve-dot" width="4" height="4" x="-2" y="-2"></rect>
            <rect class="curve-block" width="8" height="8" x="80"></rect>
          </svg>
          <button class="btn btn-ghost btn-sm play" type="button" id="easeReplay" aria-label="${esc(t('making.replay'))}"><i class="ph-light ph-arrow-counter-clockwise" aria-hidden="true"></i><span>${t('making.replay')}</span></button>
        </div>`)}
    </div>`;
  },

  changes: () => `
    ${foldAll()}
    <div class="mk-timeline-wrap">
      <span class="mk-line" aria-hidden="true"><span class="mk-line-fill"></span></span>
      <ol class="mk-timeline">
      ${CHANGES.map(c => `
      <li>
        <time datetime="${c.date}">${c.date.replaceAll('-', '.')}</time>
        ${fold(`<h3>${esc(pick(c.title))}</h3>`, `<p>${rich(pick(c.why))}</p>${examples(c.ex)}`)}
      </li>`).join('')}
      </ol>
    </div>`,

  pitfalls: () => `
    <p class="mk-intro">${esc(pick(PITFALLS_INTRO))}</p>
    ${foldAll()}
    <ul class="mk-pf">${PITFALLS.map(p => `
      <li>${fold(`<span class="mk-pf-head"><h3>${esc(pick(p.title))}</h3><span class="mk-pf-problem">${rich(pick(p.problem))}</span></span>`, `
        <dl class="mk-pf-cols">
          <div><dt>${t('making.cause')}</dt><dd>${rich(pick(p.cause))}</dd></div>
          <div><dt>${t('making.fix')}</dt><dd>${rich(pick(p.fix))}</dd></div>
          <div><dt>${t('making.guard')}</dt><dd>${rich(pick(p.guard))}</dd></div>
        </dl>${examples(p.ex)}`)}</li>`).join('')}</ul>
    <div class="mk-guards">
      <div class="row-text"><h3>${esc(pick(GUARDS.title))}</h3><p>${esc(pick(GUARDS.text))}</p></div>
      <ol class="mk-guard-list">${GUARDS.items.map(g => `<li><strong>${esc(pick(g.name))}</strong><span>${rich(pick(g.text))}</span></li>`).join('')}</ol>
    </div>`,

  process: () => `
    <div class="mk-process">
      <div class="mk-sys">
        <div class="row-text"><h3>${esc(pick(PROCESS.flow.title))}</h3><p>${rich(pick(PROCESS.flow.text))}</p>${examples(['94-text-invert'])}</div>
        <ol class="mk-flow">${PROCESS.flow.steps.map(s => `<li>${esc(pick(s))}</li>`).join('<li class="mk-arrow" aria-hidden="true"><i class="ph-light ph-arrow-right"></i></li>')}</ol>
      </div>
      <div class="mk-sys">
        <div class="row-text"><h3>${esc(pick(PROCESS.loop.title))}</h3><p>${rich(pick(PROCESS.loop.text))}</p></div>
        <ol class="rules mk-loop">${PROCESS.loop.steps.map(s => `<li>${esc(pick(s))}</li>`).join('')}</ol>
      </div>
      <div class="row-text"><h3>${esc(pick(PROCESS.memory.title))}</h3><p>${rich(pick(PROCESS.memory.text))}</p></div>
    </div>`
};

document.getElementById('makingBody').innerHTML = SECTIONS.map(s => section(s, RENDER[s.id]())).join('');
// ── 目錄側欄（和動態規範同一套） ──
const sideNav = initSideNav({
  scrollKey: 'makingNavScroll',
  groups: [{
    title: t('making.toc'),
    items: SECTIONS.map((s, i) => ({
      href: `#${s.id}`, label: pick(s.title), current: i === 0,
      search: [s.title['zh-TW'], s.title.en, ...[...document.querySelectorAll(`#${s.id} h3`)].map(h => h.textContent)].join(' ')
    }))
  }]
});

// ── 展開／收合：高度補間（減少動態時直接切換）；改了高度要讓 ScrollTrigger 重算位置 ──
const refreshTriggers = () => window.ScrollTrigger?.refresh();
function setFold(d, open, instant = false) {
  const body = d.querySelector('.mk-fold-body');
  d.classList.toggle('is-open', open);
  if (hasGsap) gsap.killTweensOf(body);
  if (instant || !hasGsap || reduce()) { d.open = open; body.style.height = ''; refreshTriggers(); return; }
  if (open) {
    d.open = true;
    gsap.fromTo(body, { height: 0 }, { height: 'auto', duration: 0.5, ease: 'expo.out', onComplete: () => { body.style.height = ''; refreshTriggers(); } });
  } else {
    gsap.to(body, { height: 0, duration: 0.4, ease: 'expo.out', onComplete: () => { d.open = false; body.style.height = ''; refreshTriggers(); } });
  }
}
document.querySelectorAll('.mk-fold').forEach(d => d.querySelector('summary').addEventListener('click', e => {
  e.preventDefault(); // 開關改由 setFold 處理，才能先播高度再真的關掉
  setFold(d, !d.classList.contains('is-open'));
  syncFoldAll();
}));
// 「全部展開／全部收合」：每個區塊各一顆，目前全部展開時就變成「全部收合」
function syncFoldAll() {
  document.querySelectorAll('[data-fold-all]').forEach(b => {
    const all = [...b.closest('.guide-section').querySelectorAll('.mk-fold')];
    b.textContent = t(all.every(d => d.classList.contains('is-open')) ? 'making.collapseAll' : 'making.expandAll');
  });
}
document.querySelectorAll('[data-fold-all]').forEach(b => b.addEventListener('click', () => {
  const all = [...b.closest('.guide-section').querySelectorAll('.mk-fold')];
  const open = !all.every(d => d.classList.contains('is-open'));
  all.forEach(d => setFold(d, open));
  syncFoldAll();
}));
syncFoldAll();
// 「重點摘要」的連結：平滑捲到那一節
document.querySelectorAll('[data-jump]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  const el = document.getElementById(a.dataset.jump);
  // 面板還沒浮上來時帶著進場的位移（y），要扣掉，不然第一次會捲過頭被頁首蓋住
  if (el) scrollToY(el.getBoundingClientRect().top + scrollY - (window.gsap ? gsap.getProperty(el, 'y') : 0) - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h') || 56) - 16, { immediate: reduce() });
}));
pageReveal();

// ── 設計系統：即時讀 token、算對比 ──
const rootStyle = () => getComputedStyle(document.documentElement);
// 把 #RGB／#RRGGBB／rgb() 轉成 [r, g, b]
function toRgb(value) {
  const v = value.trim();
  if (v.startsWith('#')) {
    const h = v.length === 4 ? [...v.slice(1)].map(c => c + c).join('') : v.slice(1, 7);
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  }
  const m = v.match(/[\d.]+/g);
  return m ? m.slice(0, 3).map(Number) : [0, 0, 0];
}
// WCAG 相對亮度與對比
const lum = rgb => {
  const [r, g, b] = rgb.map(c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

function paintTokens() {
  const s = rootStyle();
  document.getElementById('lightNote').hidden = document.documentElement.dataset.theme !== 'light';
  document.querySelectorAll('.mk-val[data-token]').forEach(el => { el.textContent = s.getPropertyValue(el.dataset.token).trim().toUpperCase(); });
  document.querySelectorAll('.mk-pairs li').forEach(li => {
    const ratio = contrast(toRgb(s.getPropertyValue(li.dataset.fg)), toRgb(s.getPropertyValue(li.dataset.bg)));
    const ok = ratio >= 4.5;
    li.classList.toggle('is-fail', !ok);
    li.querySelector('.mk-ratio').innerHTML =
      `<strong>${ratio.toFixed(1)}:1</strong><span><i class="ph-light ph-${ok ? 'check' : 'x'}" aria-hidden="true"></i>${t(ok ? 'making.ok' : 'making.no')}</span>`;
  });
}
paintTokens();
// 切換亮暗色（html 的 data-theme）時重算；字級在斷點不同，視窗大小改變時也重讀
new MutationObserver(paintTokens).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(min-width: 1024px)').addEventListener('change', paintTokens);
matchMedia('(min-width: 600px)').addEventListener('change', paintTokens);

// ── 預設 ease：直接取樣 expo.out 畫出曲線，方塊沿右邊直軌走一次 ──
{
  const svg = document.querySelector('.mk-ease .curve');
  const btn = document.getElementById('easeReplay');
  const fn = hasGsap ? gsap.parseEase('expo.out') : p => (p === 1 ? 1 : 1 - 2 ** (-10 * p));
  const pt = p => [p * 64, 64 - fn(p) * 64];
  svg.querySelector('.curve-line').setAttribute('d', 'M' + Array.from({ length: 65 }, (_, i) => pt(i / 64).map(n => n.toFixed(2)).join(' ')).join('L'));
  const draw = p => {
    const [x, y] = pt(p);
    svg.querySelector('.curve-dot').setAttribute('transform', `translate(${x} ${y})`);
    svg.querySelector('.curve-block').setAttribute('y', y - 4);
  };
  draw(1); // 起點：終點狀態（減少動態、沒有 GSAP 時就停在這裡）
  if (!hasGsap) btn.hidden = true;
  const state = { p: 1 };
  const play = () => {
    if (reduce()) { draw(1); return; }
    // 時間是線性的，位置照 ease 算：點沿曲線等速移動，方塊的高度就是 expo.out 的進度
    gsap.fromTo(state, { p: 0 }, { p: 1, duration: 1.2, ease: 'none', overwrite: true, onUpdate: () => draw(state.p) });
  };
  btn.addEventListener('click', play);
  if (hasGsap && window.ScrollTrigger) ScrollTrigger.create({ trigger: svg, start: 'top 80%', once: true, onEnter: play });
}

// ── 改版紀錄：時間線跟著捲動畫出來，經過讀取線的節點亮起 ──
if (hasGsap && window.ScrollTrigger) {
  const fill = document.querySelector('.mk-line-fill');
  const items = [...document.querySelectorAll('.mk-timeline li')];
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo(fill, { scaleY: 0 }, {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: '.mk-timeline', start: 'top 60%', end: 'bottom 60%', scrub: true }
    });
    // 節點的位置和線的讀取點（畫面 60%）一致：線畫到哪，哪個節點就亮
    items.forEach(li => ScrollTrigger.create({
      trigger: li, start: 'top 60%',
      onEnter: () => li.classList.add('is-past'), onLeaveBack: () => li.classList.remove('is-past')
    }));
    return () => items.forEach(li => li.classList.remove('is-past'));
  });
  // 減少動態：整條線直接畫滿、節點全亮（沒有隨捲動的變化）
  mm.add('(prefers-reduced-motion: reduce)', () => {
    gsap.set(fill, { scaleY: 1 });
    items.forEach(li => li.classList.add('is-past'));
  });
} else {
  document.querySelectorAll('.mk-timeline li').forEach(li => li.classList.add('is-past'));
}

// ── 目錄：目前讀到哪一節，側欄就標到哪一項 ──
if (window.ScrollTrigger) {
  SECTIONS.forEach(sec => ScrollTrigger.create({
    trigger: `#${sec.id}`, start: 'top 40%', end: 'bottom 40%',
    onToggle: self => { if (self.isActive) sideNav.setCurrent(`#${sec.id}`); }
  }));
}
