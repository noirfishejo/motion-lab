// ═══════════════════════════════════════════════
// 動態元件包（kit.html）：把練習整理成可以直接複製的元件
// · 每個元件的程式碼是 kit/<id>/ 的三個真檔案（markup.html、style.css、script.js），這裡讀進來顯示、組成預覽
// · 預覽放在 iframe 裡：元件的 CSS 和網站本身的 CSS 互不影響，看到的就是複製出去的樣子
// · 規則（何時用、不要、動態、無障礙）在 js/kit-data.js，中英文
// ═══════════════════════════════════════════════
import { initI18n, t, pick } from './i18n.js';
import { WORKS } from './works.js';
import { initHeader } from './header.js';
import { initSmooth } from './smooth.js';
import { initCursor, initTooltips, magnetic, slidingIndicator, toast, copyText, pageReveal } from './interactions.js';
import { KIT, RULE_KINDS } from './kit-data.js';

await initI18n();
document.title = `${t('kit.title')}${t('site.titleSep')}Motion Lab`;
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
const theme = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';

const FILES = { html: 'markup.html', css: 'style.css', js: 'script.js' };
const LANG_NAMES = { html: 'HTML', css: 'CSS', js: 'JS' };
// 預覽的高度：元件本身＋上下留白（Toast 疊在右下角、提示框在按鈕上方，所以要多留一點）
const HEIGHT = { button: 200, switch: 220, tabs: 240, tooltip: 200, toast: 320, accordion: 330, stepper: 240, field: 250 };

// ── 讀程式碼 ───────────────────────────────────
const fetchText = url => fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.text(); });
const tokensP = fetchText('kit/tokens.css');
const codeP = Object.fromEntries(KIT.map(k => [k.id, Promise.all(Object.entries(FILES).map(([l, f]) => fetchText(`kit/${k.id}/${f}`).then(s => [l, s.trimEnd()]))).then(Object.fromEntries)]));

// 組成一個可以直接打開的 HTML：共用變數＋元件；預覽和「複製完整頁面」用的是同一份
function buildPage(k, code, tokens, { forCopy = false } = {}) {
  const layout = '/* 示範用：元件放在畫面中間 */\nbody { min-height: 100vh; display: grid; place-items: center; padding: 32px 20px; }';
  return `<!doctype html>
<html lang="en"${forCopy ? '' : ` data-theme="${theme()}"`}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(k.name.en)}</title>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500&family=JetBrains+Mono&display=swap">
  <link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/light/style.css">
  <style>
${tokens}
${layout}

${code.css}
  </style>
</head>
<body>
${code.html}
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js"><\/script>
<script>
${code.js}
<\/script>
</body>
</html>`;
}

// ── 程式碼上色（只分幾類：註解、字串、關鍵字、數字、標籤、屬性；夠讀就好，不載入整套編輯器） ──
const HL = {
  js: /(?<c>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<s>'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|\b(?<k>const|let|function|return|if|else|new|true|false|null|of|in|for|await|async)\b|(?<n>\b\d+(?:\.\d+)?\b)/g,
  css: /(?<c>\/\*[\s\S]*?\*\/)|(?<s>"[^"\n]*"|'[^'\n]*')|(?<a>--[\w-]+|(?<![\w-])[a-z-]+(?=\s*:(?!hover|focus|not|active|disabled|empty|root)))|(?<n>-?\b\d*\.?\d+(?:px|s|%|em|vh|vw|deg)?\b)/g,
  html: /(?<c><!--[\s\S]*?-->)|(?<t><\/?[\w-]+|\/?>)|(?<a>\b[\w-]+(?==))|(?<s>"[^"]*")/g
};
const CLASS = { c: 'tok-c', s: 'tok-s', k: 'tok-k', n: 'tok-n', t: 'tok-t', a: 'tok-a' };
function highlight(code, lang) {
  let out = '', last = 0;
  for (const m of code.matchAll(HL[lang])) {
    const kind = Object.keys(m.groups).find(g => m.groups[g] !== undefined);
    out += esc(code.slice(last, m.index)) + `<span class="${CLASS[kind]}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}

// ── 版面 ───────────────────────────────────────
const examples = ids => ids.filter(id => byId[id]).map(id =>
  `<a class="ex-link" href="work.html?id=${id}">${esc(pick(byId[id].short || byId[id].title))}</a>`).join('');

document.getElementById('kitToc').innerHTML = KIT.map((k, i) =>
  `<li><a href="#kit-${k.id}"><span class="num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${esc(pick(k.name))}</a></li>`).join('');

document.getElementById('kitBody').innerHTML = KIT.map((k, i) => {
  const name = pick(k.name);
  return `
  <section class="panel kit-section" id="kit-${k.id}" aria-labelledby="kit-${k.id}-title" data-id="${k.id}">
    <div class="kit-head">
      <h2 id="kit-${k.id}-title"><span class="num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${esc(name)}</h2>
      <p class="kit-text">${esc(pick(k.text))}</p>
      <p class="ex"><span class="ex-label">${t('kit.from')}</span>${examples(k.from)}</p>
    </div>
    <div class="kit-demo">
      <iframe class="kit-frame" title="${esc(t('kit.previewLabel', { name }))}" style="height:${HEIGHT[k.id] || 240}px"></iframe>
      <button class="btn btn-ghost btn-sm btn-icon kit-reset" type="button" aria-label="${esc(t('kit.reset'))}" data-tip="${esc(t('kit.reset'))}"><i class="ph-light ph-arrow-counter-clockwise" aria-hidden="true"></i></button>
    </div>
    <div class="kit-code">
      <div class="kit-code-bar">
        <div class="code-tabs" role="tablist" aria-label="${esc(t('kit.codeLabel', { name }))}">
          ${Object.keys(FILES).map((l, j) => `<button type="button" role="tab" id="kit-${k.id}-tab-${l}" data-lang="${l}" aria-selected="${j === 2}" tabindex="${j === 2 ? 0 : -1}" aria-controls="kit-${k.id}-code">${LANG_NAMES[l]}</button>`).join('')}
        </div>
        <div class="kit-actions">
          <button class="btn btn-ghost btn-sm kit-copy" type="button"><i class="ph-light ph-copy" aria-hidden="true"></i><span></span></button>
          <button class="btn btn-ghost btn-sm kit-copy-all" type="button"><i class="ph-light ph-file-html" aria-hidden="true"></i><span>${esc(t('kit.copyAll'))}</span></button>
        </div>
      </div>
      <pre class="kit-pre" id="kit-${k.id}-code" role="tabpanel" aria-labelledby="kit-${k.id}-tab-js" tabindex="0" data-lenis-prevent><code></code></pre>
    </div>
    <div class="kit-rules">${RULE_KINDS.map(kind => `
      <div class="kit-rule" data-kind="${kind}">
        <h3 class="label">${esc(t(`kit.rule.${kind}`))}</h3>
        <ul>${k.rules[kind].map(r => `<li>${esc(pick(r)).replace(/(\d+(?:\.\d+)?\s?(?:秒|s)\b|expo 快出|expo out|back\.out\(\d\)|power2\.in|aria-[\w-]+(?:="[\w-]+")?|role="[\w/ ]+"|@media \(hover: hover\))/g, '<code>$1</code>')}</li>`).join('')}</ul>
      </div>`).join('')}
    </div>
  </section>`;
}).join('');

const status = document.getElementById('status');
const announce = msg => { status.textContent = ''; requestAnimationFrame(() => { status.textContent = msg; }); };
async function copy(getText, what) {
  try {
    const text = await getText();
    if (!text.trim()) throw new Error('empty');
    await copyText(text);
    const msg = t('work.copiedStatus', { what });
    toast(msg); announce(msg);
  } catch { toast(t('work.copyFailed'), 'error'); announce(t('work.copyFailed')); }
}
document.getElementById('copyTokens').addEventListener('click', () => copy(() => tokensP, t('kit.copiedTokens')));

// ── 每個元件：分頁、複製、預覽 ─────────────────
for (const sec of document.querySelectorAll('.kit-section')) {
  const k = KIT.find(x => x.id === sec.dataset.id);
  const tabs = [...sec.querySelectorAll('[role="tab"]')];
  const pre = sec.querySelector('.kit-pre');
  const frame = sec.querySelector('.kit-frame');
  const copyBtn = sec.querySelector('.kit-copy');
  let lang = 'js';

  const show = async () => {
    const code = await codeP[k.id];
    pre.firstElementChild.innerHTML = highlight(code[lang], lang);
    pre.scrollTop = 0;
  };
  const label = () => { copyBtn.querySelector('span').textContent = t('work.copy', { lang: LANG_NAMES[lang] }); };
  const moveLine = slidingIndicator(sec.querySelector('.code-tabs'), b => b.getAttribute('aria-selected') === 'true', 16);
  const select = tab => {
    tabs.forEach(b => { const on = b === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    pre.setAttribute('aria-labelledby', tab.id);
    lang = tab.dataset.lang;
    label(); show(); moveLine();
  };
  tabs.forEach(b => b.addEventListener('click', () => select(b)));
  sec.querySelector('.code-tabs').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const next = tabs[(tabs.indexOf(document.activeElement) + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus(); select(next);
  });
  label(); show();

  copyBtn.addEventListener('click', () => copy(async () => (await codeP[k.id])[lang], LANG_NAMES[lang]));
  sec.querySelector('.kit-copy-all').addEventListener('click', () => copy(async () => buildPage(k, await codeP[k.id], await tokensP, { forCopy: true }), t('kit.copiedAll')));

  // 預覽：捲到附近才載入（8 個 iframe 一次載入會拖慢第一個畫面）
  const load = async () => { frame.srcdoc = buildPage(k, await codeP[k.id], await tokensP); };
  sec.querySelector('.kit-reset').addEventListener('click', load);
  new IntersectionObserver((entries, io) => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); load(); }
  }, { rootMargin: '300px 0px' }).observe(frame);
}

// 切換亮暗色：預覽跟著換（不用重新載入，元件的狀態保留）
document.addEventListener('themechange', () => document.querySelectorAll('.kit-frame').forEach(f => {
  try { f.contentDocument.documentElement.dataset.theme = theme(); } catch {}
}));

// ── 目錄：目前讀到哪一個就標起來（和動態規範頁相同：一條指示條用 y、scaleY 滑過去） ──
{
  const toc = document.getElementById('kitToc');
  const links = [...toc.querySelectorAll('a')];
  const bar = document.createElement('span');
  bar.className = 'toc-bar';
  bar.setAttribute('aria-hidden', 'true');
  toc.append(bar);
  let current = KIT[0].id;
  const mark = (id, animate = true) => {
    current = id;
    links.forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === `#kit-${id}`));
    const a = links.find(l => l.hasAttribute('aria-current'));
    if (!a) return;
    const to = { y: a.offsetTop, scaleY: a.offsetHeight / 100 };
    if (!hasGsap) bar.style.transform = `translateY(${to.y}px) scaleY(${to.scaleY})`;
    else if (!animate || reduce()) gsap.set(bar, to);
    else gsap.to(bar, { ...to, duration: 0.5, ease: 'expo.out', overwrite: true });
  };
  if (window.ScrollTrigger) {
    KIT.forEach(k => ScrollTrigger.create({
      trigger: `#kit-${k.id}`, start: 'top 40%', end: 'bottom 40%',
      onToggle: self => { if (self.isActive) mark(k.id); }
    }));
  }
  mark(current, false);
  new ResizeObserver(() => mark(current, false)).observe(toc);
}

pageReveal();
// 程式碼是讀進來之後才填上的（每段會變高）：全部填好後重新量一次，目錄的位置才對得上
Promise.allSettled(Object.values(codeP)).then(() => requestAnimationFrame(() => window.ScrollTrigger?.refresh()));
