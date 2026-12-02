// ═══════════════════════════════════════════════
// 動態元件包（kit.html）：把練習整理成可以直接複製的元件
// · 兩種畫面：kit.html＝總覽（介紹、共用變數、所有元件）；kit.html?c=<元件>＝單一元件
// · 左邊是和作品頁同一套的側欄（js/side-nav.js）：依用途分組，換頁用 View Transitions 淡出淡入
// · 每個元件的程式碼是 kit/<id>/ 的三個真檔案（markup.html、style.css、script.js），這裡讀進來顯示、組成預覽
// · 預覽放在 iframe 裡：元件的 CSS 和網站本身的 CSS 互不影響，看到的就是複製出去的樣子
// · 規則（何時用、不要、動態、無障礙）在 js/kit-data.js，中英文
// ═══════════════════════════════════════════════
import { initI18n, t, pick, lang as uiLang } from './i18n.js';
import { WORKS } from './works.js';
import { initHeader } from './header.js';
import { initSmooth } from './smooth.js';
import { initCursor, initTooltips, magnetic, slidingIndicator, copyButton, afterSettle } from './interactions.js';
import { initSideNav, cameFromSideNav } from './side-nav.js';
import { KIT, RULE_KINDS, BRIEF, CATEGORIES, INTERACTIONS } from './kit-data.js';

await initI18n();
initHeader();
initSmooth();
initCursor();
magnetic('.site-header .icon-toggle');

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = Object.fromEntries(WORKS.map(w => [w.id, w]));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const theme = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';

const FILES = { html: 'markup.html', css: 'style.css', js: 'script.js' };
const LANG_NAMES = { html: 'HTML', css: 'CSS', js: 'JS' };
const MODES = { html: 'htmlmixed', css: 'css', js: 'javascript' }; // 和作品頁相同
// 預覽的高度：元件本身＋上下留白（Toast 疊在右下角、提示框在按鈕上方，所以要多留一點）；資料裡寫了 height 就用資料的
const HEIGHT = { button: 200, switch: 220, tabs: 240, tooltip: 200, toast: 320, accordion: 330, stepper: 240, field: 250 };
const heightOf = k => k.height || HEIGHT[k.id] || 260;
const GSAP_CDN = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist';

// 分類：依元件的角色（kit-data.js 的 CATEGORIES），一個元件可以在兩個分類；第一個是主要的
// 名稱用英文（習慣用英文元件名稱找），中文只放在元件頁的標題下面
const catOf = k => k.cats[0];
const catLabel = c => t(`kit.cat.${c}`);
const nameOf = k => k.name.en;
// 上一個／下一個照「主要分類 → 資料順序」排
const ORDERED = CATEGORIES.flatMap(c => KIT.filter(k => catOf(k) === c));
// 搜尋用的文字：英文、中文、id、別名、分類、互動方式
const searchOf = k => [k.name.en, k.name['zh-TW'], k.id, k.aka, ...k.cats.map(catLabel), ...k.cats.map(c => t(`kit.catZh.${c}`)), ...k.ix].join(' ');

// 網址：?c=<元件>；不存在的元件回到總覽，並提示一下
const params = new URLSearchParams(location.search);
const requested = params.get('c');
const current = ORDERED.find(k => k.id === requested) || null;

// ── 讀程式碼 ───────────────────────────────────
const fetchText = url => fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.text(); });
const tokensP = fetchText('kit/tokens.css');
const codeOf = k => Promise.all(Object.entries(FILES).map(([l, f]) => fetchText(`kit/${k.id}/${f}`).then(s => [l, s.trimEnd()]))).then(Object.fromEntries);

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
  <link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/light/style.css">${k.fill ? `
  <!-- 「選中」的實心圖示（例如評分的星星）用 Phosphor Fill -->
  <link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/fill/style.css">` : ''}
  <style>
${tokens}
${layout}

${code.css}
  </style>
</head>
<body>
${code.html}
<script src="${GSAP_CDN}/gsap.min.js"><\/script>${(k.plugins || []).map(p => `
<script src="${GSAP_CDN}/${p}.min.js"><\/script>`).join('')}
<script>
${code.js}
<\/script>
</body>
</html>`;
}

// 規則、說明文字裡的秒數、ease、aria、變數名稱、data 屬性、函式名稱標成程式碼樣式
const rich = s => esc(s).replace(/(\d+(?:\.\d+)?\s?(?:秒|s)\b|expo 快出|expo out|back\.out\(\d\)|power2\.in|aria-[\w-]+(?:="[\w-]+")?|--[a-z][\w-]*|role="[\w/ ]+"|@media \(hover: hover\)|data-[\w-]+(?:…)?|data-\*|init[A-Z]\w*(?:\([^)]*\))?|destroy\(\)|tabs\.select\(2\)|tokens\.css)/g, '<code>$1</code>');

// 程式碼片段上色：和原始碼同一套配色（css/code.css 的 .cm-s-default），用 CodeMirror 的 runMode 只上色、不開編輯器
// 沒載入到 CodeMirror 時維持純文字
function highlight(root = document) {
  if (!window.CodeMirror?.runMode) return;
  root.querySelectorAll('pre.code-block > code[data-mode]').forEach(code => {
    const text = code.textContent;
    code.textContent = '';
    CodeMirror.runMode(text, code.dataset.mode, (tok, style) => {
      if (!style) { code.append(tok); return; }
      const span = document.createElement('span');
      span.className = style.split(' ').map(c => `cm-${c}`).join(' ');
      span.textContent = tok;
      code.append(span);
    });
    code.parentElement.classList.add('cm-s-default');
  });
}

const copyTokensBtn = () => `<button class="btn btn-ghost btn-sm" type="button" data-copy-tokens><i class="ph-light ph-copy" aria-hidden="true"></i><span>${esc(t('kit.copyTokens'))}</span></button>`;

// ── 側欄：「開始」（總覽）＋依分類分組的元件（只列英文名稱；在兩個分類的元件兩邊都出現） ─────────
initSideNav({
  scrollKey: 'kitNavScroll',
  onToggle: () => document.querySelectorAll('.CodeMirror').forEach(cm => cm.CodeMirror?.refresh()),
  groups: [
    { title: t('kit.start'), items: [{ href: 'kit.html', label: t('kit.overview'), current: !current, search: `${t('kit.overview')} overview tokens` }] },
    ...CATEGORIES.map(c => ({
      title: catLabel(c),
      items: ORDERED.filter(k => k.cats.includes(c)).map(k => ({
        href: `kit.html?c=${k.id}`, label: nameOf(k), current: k === current, search: searchOf(k)
      }))
    }))
  ]
});

const view = document.getElementById('kitView');
if (current) renderComponent(current); else { renderOverview(); highlight(view); }
initTooltips(); // 畫面產生之後才掃 data-tip
document.querySelectorAll('[data-copy-tokens]').forEach(b => copyButton(b, { getText: () => tokensP, what: () => t('kit.copiedTokens') }));
reveal();

// ═══ 總覽 ═══════════════════════════════════════
function renderOverview() {
  document.title = `${t('kit.title')}${t('site.titleSep')}Motion Lab`;
  if (requested) history.replaceState(null, '', 'kit.html' + (params.has('lang') ? `?lang=${params.get('lang')}` : ''));
  view.innerHTML = `
    <div class="kit-head" id="top">
      <h1 class="kit-title-lg">${esc(t('kit.title'))}</h1>
      <p class="kit-lead">${esc(t('kit.lead'))}</p>
      ${requested ? `<p class="kit-missing">${esc(t('kit.notFound'))}</p>` : ''}
    </div>
    <section class="panel kit-tokens" aria-labelledby="tokens-title">
      <div>
        <h2 class="label" id="tokens-title">${esc(t('kit.tokensTitle'))}</h2>
        <p>${esc(t('kit.tokensText'))}</p>
      </div>
      ${copyTokensBtn()}
    </section>
    <section class="panel kit-how" aria-labelledby="how-title">
      <h2 class="label" id="how-title">${esc(t('kit.howTitle'))}</h2>
      <ol class="kit-steps-list">
        <li><p>${rich(t('kit.how1'))}</p>
          <pre class="code-block"><code data-mode="htmlmixed">${esc(`<!-- ${t('kit.howC1')} -->\n<link rel="stylesheet" href="tokens.css">\n<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/light/style.css">\n<script src="${GSAP_CDN}/gsap.min.js"></script>`)}</code></pre></li>
        <li><p>${rich(t('kit.how2'))}</p>
          <pre class="code-block"><code data-mode="htmlmixed">${esc(`<!-- ${t('kit.howC2')} -->\n<link rel="stylesheet" href="tabs/style.css">\n<script src="tabs/script.js" defer></script>\n\n<div class="k-tabs" data-k-tabs>…</div>`)}</code></pre></li>
        <li><p>${rich(t('kit.how3'))}</p>
          <pre class="code-block"><code data-mode="javascript">${esc(`const tabs = initTabs(document.querySelector('#pricing-tabs'), { inset: 12 });\ntabs.select(2);   // ${t('kit.howC3')}\ntabs.destroy();   // ${t('kit.howC4')}`)}</code></pre></li>
        <li><p>${rich(t('kit.how4'))}</p>
          <p class="label">${esc(t('kit.howReact'))}</p>
          <pre class="code-block"><code data-mode="javascript">${esc("// main.jsx：入口引入一次\nimport './tokens.css';\n\n// Tabs.jsx：把 kit 的 tabs/script.js 存成 tabs.js，匯出 initTabs\nimport { useEffect, useRef } from 'react';\nimport { initTabs } from './tabs';\n\nexport function Tabs({ children }) {\n  const ref = useRef(null);\n  useEffect(() => {\n    const tabs = initTabs(ref.current);\n    return () => tabs.destroy();   // 卸載時清掉\n  }, []);\n  return <div className=\"k-tabs\" ref={ref}>{children}</div>;\n}")}</code></pre></li>
      </ol>
    </section>
    <div class="kit-filter" role="toolbar" aria-label="${esc(t('kit.ixLabel'))}">
      <span class="label">${esc(t('kit.ixLabel'))}</span>
      <div class="kit-chips">
        <button type="button" class="kit-chip" data-ix="" aria-pressed="true">${esc(t('kit.ixAll'))}</button>
        ${INTERACTIONS.map(x => `<button type="button" class="kit-chip" data-ix="${x}" aria-pressed="false">${esc(t(`kit.ix.${x}`))}</button>`).join('')}
      </div>
      <p class="label kit-count" aria-live="polite"></p>
    </div>
    ${CATEGORIES.map(c => `
    <section class="kit-section" data-cat="${c}" aria-labelledby="cat-${c}">
      <h2 class="kit-section-title" id="cat-${c}">${esc(catLabel(c))}${t(`kit.catZh.${c}`) ? `<span>${esc(t(`kit.catZh.${c}`))}</span>` : ''}</h2>
      <ul class="kit-grid">${ORDERED.filter(k => k.cats.includes(c)).map(k => `
        <li data-ix="${k.ix.join(' ')}" data-id="${k.id}"><a class="kit-card" href="kit.html?c=${k.id}">
          <span class="kit-card-name">${esc(nameOf(k))}</span>
          <span class="kit-card-text">${esc(pick(k.text))}</span>
          <span class="kit-card-ix">${k.ix.map(x => `<span>${esc(t(`kit.ix.${x}`))}</span>`).join('')}</span>
          <i class="ph-light ph-arrow-right kit-card-arrow" aria-hidden="true"></i>
        </a></li>`).join('')}
      </ul>
    </section>`).join('')}
    <p class="kit-empty" hidden>${esc(t('kit.noMatch'))}</p>`;
  setupFilter();
}

// ═══ 單一元件 ═══════════════════════════════════
function renderComponent(k) {
  const name = nameOf(k);
  const nameZh = uiLang === 'zh-TW' ? k.name['zh-TW'] : '';   // 介面語言（uiLang）；這個函式裡的 lang 是程式碼分頁
  const i = ORDERED.indexOf(k);
  const prev = ORDERED[i - 1], next = ORDERED[i + 1];
  document.title = `${name}${t('site.titleSep')}${t('kit.title')}${t('site.titleSep')}Motion Lab`;
  const examples = k.from.filter(id => byId[id]).map(id =>
    `<a class="ex-link" href="work.html?id=${id}">${esc(pick(byId[id].short || byId[id].title))}</a>`).join('');

  view.innerHTML = `
    <div class="kit-head" id="top">
      <p class="kit-kicker"><a href="kit.html">${esc(t('kit.title'))}</a><span class="kicker-sep" aria-hidden="true">/</span><span>${k.cats.map(c => esc(catLabel(c))).join(' · ')}</span></p>
      <h1 class="kit-title">${esc(name)}${nameZh ? `<span class="kit-title-zh">${esc(nameZh)}</span>` : ''}</h1>
      <p class="kit-text">${esc(pick(k.text))}</p>
      <p class="ex"><span class="ex-label">${t('kit.from')}</span>${examples}</p>
    </div>
    <div class="kit-demo">
      <iframe class="kit-frame" title="${esc(t('kit.previewLabel', { name }))}" style="height:${heightOf(k)}px"></iframe>
      <button class="btn btn-ghost btn-sm btn-icon kit-reset" type="button" aria-label="${esc(t('kit.reset'))}" data-tip="${esc(t('kit.reset'))}"><i class="ph-light ph-arrow-counter-clockwise" aria-hidden="true"></i></button>
    </div>
    <section class="kit-rules" aria-labelledby="rules-title">
      <div class="kit-rules-head">
        <h2 class="label" id="rules-title">${esc(t('kit.rules'))}</h2>
        <button class="btn btn-ghost btn-sm" type="button" id="rulesAll">${esc(t('making.expandAll'))}</button>
      </div>
      <ul class="kit-rule-list">${RULE_KINDS.map(kind => `
        <li class="kit-rule" data-kind="${kind}">
          <button class="kit-rule-toggle" type="button" aria-expanded="false" aria-controls="rule-${kind}">
            <span class="kit-rule-kind label">${esc(t(`kit.rule.${kind}`))}</span>
            <span class="kit-rule-brief">${rich(pick(BRIEF[k.id]?.[kind] || k.rules[kind][0]))}</span>
            <i class="ph-light ph-caret-down" aria-hidden="true"></i>
          </button>
          <div class="kit-rule-body" id="rule-${kind}" hidden>
            <ul>${k.rules[kind].map(r => `<li>${rich(pick(r))}</li>`).join('')}</ul>
          </div>
        </li>`).join('')}
      </ul>
    </section>
    <section class="kit-usage" aria-labelledby="usage-title">
      <div class="kit-usage-head">
        <h2 class="label" id="usage-title">${esc(t('kit.usage'))}</h2>
        <div class="panel-actions">
          ${copyTokensBtn()}
          <button class="btn btn-primary btn-sm" type="button" id="copyAllBtn"><i class="ph-light ph-file-html" aria-hidden="true"></i><span>${esc(t('kit.copyAll'))}</span></button>
        </div>
      </div>
      <ol class="kit-steps-list" id="kitUsage"></ol>
    </section>
    <div class="kit-source">
      <button class="kit-source-toggle" type="button" aria-expanded="false" aria-controls="kitSource">
        <span class="label">${esc(t('kit.source'))}</span><span class="kit-source-hint">${esc(t('kit.sourceHint'))}</span>
        <i class="ph-light ph-caret-down" aria-hidden="true"></i>
      </button>
      <div class="kit-source-body" id="kitSource" hidden>
    <div class="kit-code">
      <div class="panel-bar code-bar">
        <div class="code-tabs" role="tablist" aria-label="${esc(t('kit.codeLabel', { name }))}">
          ${Object.keys(FILES).map((l, j) => `<button type="button" role="tab" id="tab-${l}" data-lang="${l}" aria-selected="${j === 2}" tabindex="${j === 2 ? 0 : -1}" aria-controls="kitCode">${LANG_NAMES[l]}</button>`).join('')}
        </div>
        <div class="panel-actions">
          <button class="btn btn-ghost btn-sm" type="button" id="copyBtn"><i class="ph-light ph-copy" aria-hidden="true"></i><span></span></button>
        </div>
      </div>
      <div class="editor-wrap" id="kitCode" role="tabpanel" aria-labelledby="tab-js"></div>
    </div>
      </div>
    </div>
    <nav class="pager" aria-label="${esc(t('kit.pagerLabel'))}">${
      (prev ? `<a class="prev" href="kit.html?c=${prev.id}"><small class="label">← ${t('work.prev')}</small><span>${esc(nameOf(prev))}</span></a>` : '') +
      (next ? `<a class="next" href="kit.html?c=${next.id}"><small class="label">${t('work.next')} →</small><span>${esc(nameOf(next))}</span></a>` : '')
    }</nav>`;

  const codeP = codeOf(k);
  const frame = view.querySelector('.kit-frame');
  const wrap = document.getElementById('kitCode');
  const tabs = [...view.querySelectorAll('[role="tab"]')];
  const copyBtn = document.getElementById('copyBtn');
  let lang = 'js', docs = null;

  // 唯讀的 CodeMirror：配色、行號、字級和作品頁一樣（css/code.css）；每個分頁一份文件，切換時 swapDoc
  const editor = window.CodeMirror ? CodeMirror(wrap, { lineNumbers: true, readOnly: true, tabSize: 2, lineWrapping: false, screenReaderLabel: t('kit.codeLabel', { name }) }) : null;
  const show = async () => {
    const code = await codeP;
    if (!editor) { wrap.textContent = code[lang]; return; }
    docs ??= Object.fromEntries(Object.keys(FILES).map(l => [l, CodeMirror.Doc(code[l], MODES[l])]));
    editor.swapDoc(docs[lang]);
  };
  let copyCtl = null; // 「複製 JS」的元件（載入前先直接改 span）
  const label = () => { const text = t('work.copy', { lang: LANG_NAMES[lang] }); if (copyCtl) copyCtl.setLabel(text); else copyBtn.querySelector('span').textContent = text; };
  const moveLine = slidingIndicator(view.querySelector('.code-tabs'), 10);
  const select = tab => {
    tabs.forEach(b => { const on = b === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    wrap.setAttribute('aria-labelledby', tab.id);
    lang = tab.dataset.lang;
    label(); show(); moveLine();
  };
  tabs.forEach(b => b.addEventListener('click', () => select(b)));
  view.querySelector('.code-tabs').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const nextTab = tabs[(tabs.indexOf(document.activeElement) + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    nextTab.focus(); select(nextTab);
  });
  label(); show();

  // 複製結果在按鈕上原地顯示（元件包的複製按鈕）
  copyButton(copyBtn, { getText: async () => (await codeP)[lang], what: () => LANG_NAMES[lang] }).then(ctl => { copyCtl = ctl; label(); });
  copyButton(document.getElementById('copyAllBtn'), { getText: async () => buildPage(k, await codeP, await tokensP, { forCopy: true }), what: () => t('kit.copiedAll') });

  // ── 用法（參考 shadcn/ui：只放引入時需要的東西）：1 引入檔案 2 放上 HTML 3 自動初始化／自己呼叫 ──
  codeP.then(code => {
    const usage = document.getElementById('kitUsage');
    const fn = code.js.match(/^function (\w+)\(/m)?.[1] || 'init';
    const auto = [...code.js.matchAll(/querySelectorAll\('(\[data-k-[\w-]+\])'\)\.forEach\(el => (\w+)\(el\)\)/g)].find(m => m[2] === fn);
    const selector = auto?.[1] || `[data-k-${k.id}]`;
    const api = fn.replace(/^(init|create)/, '').replace(/^./, c => c.toLowerCase()) || k.id;
    const files = [
      `<!-- ${t('kit.usageTokens')} -->`,
      '<link rel="stylesheet" href="tokens.css">',
      '<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/light/style.css">',
      ...(k.fill ? ['<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/fill/style.css">'] : []),
      `<script src="${GSAP_CDN}/gsap.min.js"><\/script>`,
      ...(k.plugins || []).map(p => `<script src="${GSAP_CDN}/${p}.min.js"><\/script>`),
      '',
      `<!-- ${t('kit.usageThis', { name: k.id })} -->`,
      `<link rel="stylesheet" href="${k.id}/style.css">`,
      `<script src="${k.id}/script.js" defer><\/script>`
    ].join('\n');
    const init = auto
      ? `// ${t('kit.usageAuto', { attr: selector.slice(1, -1) })}\nconst ${api} = ${fn}(document.querySelector('#my-${k.id}'), { /* … */ });\n${api}.destroy(); // ${t('kit.usageDestroy')}`
      : `const ${api} = ${fn}(document.querySelector('…'), { /* … */ });`;
    const steps = [
      { text: t('kit.usage1'), code: files, copy: 'files', mode: 'htmlmixed' },
      { text: t('kit.usage2'), code: code.html, copy: 'html', mode: 'htmlmixed' },
      { text: t('kit.usage3'), code: init, copy: 'init', mode: 'javascript' }
    ];
    usage.innerHTML = steps.map((st, i) => `
      <li><p>${rich(st.text)}</p>
        <div class="kit-snippet">
          <pre class="code-block"><code data-mode="${st.mode}">${esc(st.code)}</code></pre>
          <button class="btn btn-ghost btn-sm btn-icon kit-snippet-copy" type="button" data-snippet="${i}" aria-label="${esc(t('kit.copySnippet'))}" data-tip="${esc(t('kit.copySnippet'))}"><i class="ph-light ph-copy" aria-hidden="true"></i></button>
        </div></li>`).join('');
    highlight(usage);
    usage.querySelectorAll('[data-snippet]').forEach(b => copyButton(b, { getText: () => steps[b.dataset.snippet].code, what: () => t('kit.snippet') }));
  });

  // ── 原始碼：預設收合（大部分人只要上面的用法）；打開時高度補間，CodeMirror 打開後才量得到尺寸 ──
  const srcBtn = view.querySelector('.kit-source-toggle');
  const srcBody = document.getElementById('kitSource');
  srcBtn.addEventListener('click', () => {
    const open = srcBtn.getAttribute('aria-expanded') !== 'true';
    srcBtn.setAttribute('aria-expanded', open);
    gsap.killTweensOf(srcBody);
    if (open) {
      srcBody.hidden = false;
      editor?.refresh(); moveLine();
      if (!reduce() && window.gsap) gsap.fromTo(srcBody, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.6, ease: 'expo.out', clearProps: 'height,opacity' });
    } else if (!reduce() && window.gsap) {
      gsap.to(srcBody, { height: 0, opacity: 0, duration: 0.4, ease: 'expo.out', onComplete: () => { srcBody.hidden = true; gsap.set(srcBody, { clearProps: 'height,opacity' }); } });
    } else srcBody.hidden = true;
  });

  // ── 規則：每類一行摘要，點開看完整規則；高度補間（減少動態時直接切換）──
  const ruleBtns = [...view.querySelectorAll('.kit-rule-toggle')];
  const allBtn = document.getElementById('rulesAll');
  const setRule = (btn, open) => {
    const body = document.getElementById(btn.getAttribute('aria-controls'));
    btn.setAttribute('aria-expanded', open);
    if (window.gsap) gsap.killTweensOf(body);
    if (open) {
      body.hidden = false;
      if (!reduce() && window.gsap) gsap.fromTo(body, { height: 0 }, { height: 'auto', duration: 0.5, ease: 'expo.out', clearProps: 'height' });
    } else if (!reduce() && window.gsap) {
      gsap.to(body, { height: 0, duration: 0.4, ease: 'expo.out', onComplete: () => { body.hidden = true; gsap.set(body, { clearProps: 'height' }); } });
    } else body.hidden = true;
  };
  const allOpen = () => ruleBtns.every(b => b.getAttribute('aria-expanded') === 'true');
  const syncAll = () => { allBtn.textContent = t(allOpen() ? 'making.collapseAll' : 'making.expandAll'); };
  ruleBtns.forEach(b => b.addEventListener('click', () => { setRule(b, b.getAttribute('aria-expanded') !== 'true'); syncAll(); }));
  allBtn.addEventListener('click', () => { const open = !allOpen(); ruleBtns.forEach(b => setRule(b, open)); syncAll(); });

  // 預覽：一頁只有一個元件，直接載入；重設＝重新載入
  const load = async () => { frame.srcdoc = buildPage(k, await codeP, await tokensP); };
  // 預覽高度：資料裡的高度是最小值；窄螢幕排成一欄時內容會變高（例如骨架屏的兩張卡片），量內容撐高，不讓預覽出現捲軸
  // 只量 body 的直接子元素（absolute 的下拉選單、fixed 的彈窗不算），所以打開選單時預覽不會跳
  frame.addEventListener('load', () => {
    let doc, win;
    try { doc = frame.contentDocument; win = frame.contentWindow; } catch { return; }
    const fit = () => {
      const rects = [...doc.body.children]
        .filter(el => win.getComputedStyle(el).position !== 'fixed')
        .map(el => el.getBoundingClientRect()).filter(r => r.height > 0);
      if (!rects.length) return;
      const pad = parseFloat(win.getComputedStyle(doc.body).paddingTop) + parseFloat(win.getComputedStyle(doc.body).paddingBottom);
      const need = Math.ceil(Math.max(...rects.map(r => r.bottom)) - Math.min(...rects.map(r => r.top)) + pad);
      frame.style.height = `${Math.max(heightOf(k), need)}px`;
    };
    new win.ResizeObserver(fit).observe(doc.body);
    doc.fonts?.ready.then(fit);
  });
  view.querySelector('.kit-reset').addEventListener('click', load);
  load();
  // 切換亮暗色：預覽跟著換（不用重新載入，元件的狀態保留）
  document.addEventListener('themechange', () => { try { frame.contentDocument.documentElement.dataset.theme = theme(); } catch {} });
}

// ── 互動方式篩選（總覽）：單選，再按一次「全部」回來；網址 ?ix= 記住，分享出去也一樣 ──
function setupFilter() {
  const chips = [...view.querySelectorAll('.kit-chip[data-ix]')];
  const countEl = view.querySelector('.kit-count');
  const empty = view.querySelector('.kit-empty');
  const moveLine = slidingIndicator(view.querySelector('.kit-chips'), 0);
  const apply = (ix, animate) => {
    chips.forEach(b => { const on = b.dataset.ix === ix; b.setAttribute('aria-pressed', on); b.tabIndex = on ? 0 : -1; });
    moveLine();
    const shown = new Set();
    const items = [...view.querySelectorAll('.kit-grid li')];
    items.forEach(li => { const on = !ix || li.dataset.ix.split(' ').includes(ix); li.hidden = !on; if (on) shown.add(li.dataset.id); });
    view.querySelectorAll('.kit-section').forEach(sec => { sec.hidden = !sec.querySelector('li:not([hidden])'); });
    countEl.textContent = ix ? t('kit.countFiltered', { count: shown.size, total: KIT.length }) : t('kit.count', { count: KIT.length });
    empty.hidden = shown.size > 0;
    const url = new URL(location.href);
    if (ix) url.searchParams.set('ix', ix); else url.searchParams.delete('ix');
    history.replaceState(null, '', url);
    // 篩選後留下的卡片：依序浮上來（減少動態時直接顯示）
    if (animate && !reduce() && window.gsap) gsap.fromTo(items.filter(li => !li.hidden), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: 'expo.out', stagger: 0.02, clearProps: 'opacity,transform' });
  };
  chips.forEach(b => b.addEventListener('click', () => apply(b.dataset.ix === new URLSearchParams(location.search).get('ix') ? '' : b.dataset.ix, true)));
  // 和作品頁的分類列一樣：整排只佔一個 Tab 位置，←／→ 切換
  view.querySelector('.kit-chips').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const i = chips.indexOf(document.activeElement);
    const next = chips[(i + (e.key === 'ArrowRight' ? 1 : -1) + chips.length) % chips.length];
    next.focus(); next.click();
  });
  const initial = new URLSearchParams(location.search).get('ix');
  apply(INTERACTIONS.includes(initial) ? initial : '', false);
}

// ── 進場：和作品頁一樣短（約 0.6 秒）；從側欄換頁、減少動態時不播 ──
function reveal() {
  const fromSideNav = cameFromSideNav();
  const ready = () => document.documentElement.classList.remove('reveal-pending');
  if (fromSideNav || reduce() || !window.gsap) { ready(); return; }
  const tl = gsap.timeline({ paused: true }).from(view.children.length > 1 && current
    ? [...view.querySelector('.kit-head').children, ...[...view.children].slice(1)]
    : [...view.querySelector('.kit-head').children, ...[...view.children].slice(1, 4), ...view.querySelectorAll('.kit-section-title, .kit-grid li:not([hidden])')],
  { opacity: 0, y: 16, duration: 0.6, stagger: 0.04, ease: 'expo.out', clearProps: 'transform,opacity' });
  ready();
  afterSettle(() => tl.play()); // 起點已經設好；等初始化的長畫格過去才播
}
