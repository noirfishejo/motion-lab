// ═══════════════════════════════════════════════
// 共用頁首：捲動後加底線
// ═══════════════════════════════════════════════
import { WORKS, matches, searchText } from './works.js';
import { t, lang, setLang, pick } from './i18n.js';
import { scrollToY } from './smooth.js';
import { customCursorAvailable, prefersSystemCursor, loadKit } from './interactions.js';

// ── 主選單：參考 santalarch.com 的「尺規」頁首 ──
// · 頁首底部是一條橫跨整頁的細線，每個選單項目的左邊是一條和底線相接的刻度
// · 亮的那一段從左邊延伸到「目前這一頁」的刻度；換頁時從「上一頁」的位置伸縮過去（往右或往左），不是每次都從頭跑
// · 滑過項目：整格由下往上反白，文字往上捲成另一份（同練習「按鈕動效八款」的文字上捲）；亮線也滑過去預覽
// · 手機（< 600px）：收進漢堡選單，點開後從頁首下方展開（同練習「漢堡選單」：三條線變 ×、選項從遮罩下方依序升起）
const NAV = [
  { key: 'works', href: 'works.html', page: 'works' },
  { key: 'guide', href: 'guide.html', page: 'guide' },
  { key: 'kit', href: 'kit.html', page: 'kit' },
  { key: 'lab', href: 'ease.html', page: 'ease' },
  { key: 'making', href: 'making.html', page: 'making' }
];
const FILL_KEY = 'navFill'; // 上一頁亮線停在哪裡（佔頁首寬度的比例）

function currentPage() {
  const file = location.pathname.split('/').pop() || 'index.html';
  return file.replace('.html', '') || 'index';
}

function setupNav(header) {
  const page = currentPage();
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = n => t(`nav.${n.key}`);
  const cur = n => (n.page === page ? ' aria-current="page"' : '');

  // ── 電腦、平板：尺規選單 ──
  const nav = document.createElement('nav');
  nav.className = 'site-nav';
  nav.setAttribute('aria-label', t('nav.label'));
  // 文字上下各一份：滑過時上面那份往上捲走、下面那份捲上來（讀屏只唸 aria-label）
  nav.innerHTML = `<ol>${NAV.map(n => `
    <li><a href="${n.href}"${cur(n)}><span class="nav-roll" aria-hidden="true"><span>${label(n)}</span><span>${label(n)}</span></span><span class="visually-hidden">${label(n)}</span></a></li>`).join('')}</ol>`;
  header.querySelector('.header-end').before(nav);

  const rail = document.createElement('span');
  rail.className = 'nav-rail';
  rail.setAttribute('aria-hidden', 'true');
  rail.innerHTML = '<span class="nav-fill"></span>';
  header.append(rail);
  const fill = rail.firstElementChild;

  const items = [...nav.querySelectorAll('li')];
  const current = items.find(li => li.querySelector('[aria-current]'));
  items.forEach((li, i) => li.style.setProperty('--i', i)); // 開場後一格接一格出現（CSS 的 transition-delay）
  // 亮線的長度＝從頁首最左邊到某個刻度（不在選單裡的頁面，例如作品頁，就停在作品那一格）
  const home = current || (page === 'work' ? items[0] : null);
  const target = li => (li ? li.getBoundingClientRect().left / header.clientWidth : 0);
  const go = (li, animate = true) => {
    const scaleX = target(li);
    if (!window.gsap) { fill.style.transform = `scaleX(${scaleX})`; return; }
    if (!animate || reduce()) gsap.set(fill, { scaleX });
    else gsap.to(fill, { scaleX, duration: 0.7, ease: 'expo.out', overwrite: true });
  };
  items.forEach(li => {
    li.addEventListener('pointerenter', () => go(li));
    li.querySelector('a').addEventListener('focus', () => go(li));
  });
  nav.addEventListener('pointerleave', () => go(home));
  nav.addEventListener('focusout', e => { if (!nav.contains(e.relatedTarget)) go(home); });
  // 選單文字放得下嗎？量每一格「文字寬＋左右留白」，有一格放不下就改用漢堡選單（html.nav-compact，見 base.css）
  // 不寫死斷點：英文、中文的字長不同，右邊的按鈕數也不一定（localhost 才有管理頁、有滑鼠才有游標開關）
  // 藏起來時選單仍佔著位置，所以一直量得到；漢堡按鈕出現後選單會再窄一點，要更寬才換回來，不會來回跳
  const root = document.documentElement;
  const fit = () => {
    const tight = [...nav.querySelectorAll('a')].some(a => {
      const range = document.createRange();
      range.selectNodeContents(a.querySelector('.nav-roll span'));
      const cs = getComputedStyle(a);
      return range.getBoundingClientRect().width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) > a.clientWidth + 0.5;
    });
    root.classList.toggle('nav-compact', tight && innerWidth >= 600);
  };
  fit();
  document.fonts.ready.then(fit); // 字體載入後字寬會變
  new ResizeObserver(() => { fit(); go(home, false); }).observe(header);
  // 離開這一頁時記下亮線的位置，下一頁從這裡接著伸縮
  addEventListener('pagehide', () => { try { sessionStorage.setItem(FILL_KEY, String(target(home))); } catch {} });

  // 進到頁面：亮線從上一頁的位置伸縮到這一頁（第一次進來才從左邊長出來）
  // 首頁要等開場播完（home.js 會呼叫 header.revealNav）
  let from = 0;
  try { from = parseFloat(sessionStorage.getItem(FILL_KEY)) || 0; } catch {}
  let revealed = false;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    const intro = header.classList.contains('nav-hidden');
    if (intro) {
      header.classList.add('nav-entering'); // 只有這一次用 transition（見 base.css）；播完拿掉，磁吸和滑過才不會被延遲
      setTimeout(() => header.classList.remove('nav-entering'), 2000);
    }
    header.classList.remove('nav-hidden'); // 底線、刻度、文字依序出現（CSS transition，見 base.css）
    if (window.gsap && !reduce()) gsap.fromTo(fill, { scaleX: from }, { scaleX: target(home), duration: from ? 0.9 : 1.2, ease: 'expo.out', delay: intro ? 0.6 : 0.05 });
    else go(home, false);
  };
  if (window.gsap) gsap.set(fill, { scaleX: from, transformOrigin: '0 50%' });
  else fill.style.transform = `scaleX(${from})`;
  // 首頁開場時：選單整個先藏起來（連底線都沒有），開場播完由 home.js 呼叫 revealNav 才出現
  if (document.documentElement.classList.contains('intro')) { header.classList.add('nav-hidden'); header.revealNav = reveal; setTimeout(reveal, 6500); } // 保險：開場沒播完也會出現
  else document.fonts.ready.then(reveal);

  setupMenu(header, label, cur, reduce);
}

// ── 手機：漢堡選單（練習「漢堡選單」的做法） ──
function setupMenu(header, label, cur, reduce) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'icon-toggle menu-toggle';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'siteMenu');
  btn.setAttribute('aria-label', t('nav.menu'));
  btn.innerHTML = '<span class="menu-lines" aria-hidden="true"><span></span><span></span><span></span></span>';
  header.querySelector('.header-end').append(btn);

  const panel = document.createElement('nav');
  panel.className = 'site-menu';
  panel.id = 'siteMenu';
  panel.hidden = true;
  panel.setAttribute('aria-label', t('nav.label'));
  panel.innerHTML = `<ol>${NAV.map(n => `
    <li><a href="${n.href}"${cur(n)}><span class="menu-mask"><span class="menu-text">${label(n)}</span></span><span class="menu-mask"><span class="menu-side"><i class="ph-light ph-arrow-up-right" aria-hidden="true"></i></span></span></a></li>`).join('')}</ol>`;
  header.after(panel);

  // 手機：語言和配色收進選單底部（頁首只留搜尋和選單）；按下去轉交給頁首原本的按鈕處理
  const settings = document.createElement('div');
  settings.className = 'menu-settings';
  settings.setAttribute('data-lenis-prevent', '');
  const seg = (name, options) => `
    <div class="menu-setting" role="group" aria-label="${t(`menu.${name}`)}">
      <span class="menu-setting-label" aria-hidden="true">${t(`menu.${name}`)}</span>
      <span class="menu-seg">${options.map(o => `<button type="button" data-${name}="${o.value}"${o.lang ? ` lang="${o.lang}"` : ''} aria-pressed="false">${o.label}</button>`).join('')}</span>
    </div>`;
  settings.innerHTML = seg('lang', [{ value: 'zh-TW', label: '中文', lang: 'zh-Hant' }, { value: 'en', label: 'English', lang: 'en' }])
    + seg('theme', [{ value: 'dark', label: t('menu.dark') }, { value: 'light', label: t('menu.light') }]);
  panel.append(settings);
  const syncSettings = () => {
    const light = document.documentElement.dataset.theme === 'light';
    settings.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    settings.querySelectorAll('[data-theme]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.theme === 'light') === light)));
  };
  syncSettings();
  document.addEventListener('themechange', syncSettings); // 切換配色、系統配色改變時都會觸發
  settings.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    if (b.dataset.lang) setLang(b.dataset.lang);
    else document.getElementById('themeToggle')?.click();
  });

  const [l1, l2, l3] = btn.querySelectorAll('.menu-lines span');
  const texts = panel.querySelectorAll('.menu-text, .menu-side');
  // 一條暫停的時間軸：打開 play、關閉 reverse（中途再按會從目前的位置倒回去）
  const tl = window.gsap ? gsap.timeline({ paused: true, defaults: { ease: 'expo.out' },
    onReverseComplete: () => { panel.hidden = true; } })
    .to(l1, { y: 5, rotation: 45, duration: 0.4 }, 0)   // 三條線相隔 5px：上下兩條各移 5px 到中間再轉，× 才會對稱
    .to(l3, { y: -5, rotation: -45, duration: 0.4 }, 0)
    .to(l2, { scaleX: 0, duration: 0.2 }, 0)
    .fromTo(panel, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.6 }, 0)
    .fromTo(texts, { yPercent: 110 }, { yPercent: 0, duration: 0.6, stagger: 0.04 }, 0.1)
    .fromTo(settings, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6 }, 0.3) : null;

  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  const open = () => {
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', t('nav.menuClose'));
    panel.hidden = false;
    if (!tl || reduce()) tl?.progress(1); else tl.timeScale(1).play();
  };
  const close = (focusBtn = false) => {
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', t('nav.menu'));
    if (!tl || reduce()) { tl?.progress(0); panel.hidden = true; }
    else tl.timeScale(1.6).reverse(); // 關得比開得快
    if (focusBtn) btn.focus();
  };
  btn.addEventListener('click', () => (isOpen() ? close() : open()));
  addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) close(true); });
  document.addEventListener('pointerdown', e => { if (isOpen() && !panel.contains(e.target) && !btn.contains(e.target)) close(); });
  // 視窗變寬、回到尺規選單時，把漢堡選單關掉（寬度到 600px，或選單文字又放得下了）
  const usingNav = () => innerWidth >= 600 && !document.documentElement.classList.contains('nav-compact');
  new ResizeObserver(() => { if (usingNav() && isOpen()) { tl?.progress(0); close(); panel.hidden = true; } }).observe(header);
}

export function initHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  setupNav(header);
  addManageLink(header);
  const count = header.querySelector('[data-works-count]');
  if (count) count.textContent = String(WORKS.length).padStart(2, '0');

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 8);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  setupCursorToggle();
  setupTheme();
  setupCommand(header);
  document.getElementById('langToggle')?.addEventListener('click', () => setLang(lang === 'en' ? 'zh-TW' : 'en'));

  // 頁尾「回到頂部」
  document.querySelectorAll('[data-to-top]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    scrollToY(0);
  }));
}

// ── 管理頁入口：只在自己電腦上（localhost）出現，線上網站和手機上看不到 ──
function addManageLink(header) {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
  const end = header.querySelector('.header-end');
  if (!end) return;
  const here = location.pathname.endsWith('/manage.html');
  const a = document.createElement('a');
  a.className = 'icon-toggle';
  a.href = 'manage.html';
  a.setAttribute('aria-label', t('manage.link'));
  a.dataset.tip = t('manage.link');
  if (here) a.setAttribute('aria-current', 'page');
  a.innerHTML = '<i class="ph-light ph-gear-six" aria-hidden="true"></i>';
  end.prepend(a);
}

// ── 游標切換：網站的 8px 方塊 ↔ 系統游標 ──
// 視力較弱、在系統裡把游標放大的人，看不清楚網站的小方塊；瀏覽器偵測不到系統的游標大小，
// 所以在頁首放一顆開關，按下去改用系統游標（記住設定，所有頁面都套用）。
// 只在網站會用自訂游標時出現（有滑鼠、沒開減少動態）；那些情況本來就是系統游標，不需要開關
function setupCursorToggle() {
  const theme = document.getElementById('themeToggle');
  if (!theme || !customCursorAvailable()) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'icon-toggle cursor-toggle';
  btn.id = 'cursorToggle';
  btn.setAttribute('aria-label', t('cursor.label'));
  btn.innerHTML = '<i class="ph-light ph-cursor" aria-hidden="true"></i>';
  theme.before(btn);
  // aria-pressed＝正在用系統游標；提示文字說明「按下去會怎樣」
  const render = () => {
    const system = prefersSystemCursor();
    btn.setAttribute('aria-pressed', system);
    btn.dataset.tip = t(system ? 'cursor.toSite' : 'cursor.toSystem');
  };
  render();
  btn.addEventListener('click', () => {
    const system = !prefersSystemCursor();
    try { system ? localStorage.setItem('cursor', 'system') : localStorage.removeItem('cursor'); } catch {}
    document.dispatchEvent(new Event('cursorchange'));
    render();
  });
}

// ── 亮色／深色切換 ──
// 按了就記住；沒按過就跟著系統（系統切換時也會跟著變）
function setupTheme() {
  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  const root = document.documentElement;
  const render = () => {
    const light = root.dataset.theme === 'light';
    document.dispatchEvent(new Event('themechange')); // 首頁縮圖會換成對應配色的圖片
    // 預覽和縮圖裡的練習也跟著換（練習載入時自己會讀一次，這裡處理「切換的當下」）
    document.querySelectorAll('iframe').forEach(f => {
      try { f.contentDocument.documentElement.dataset.theme = root.dataset.theme; } catch {}
    });
    // 圖示顯示「按下去會變成什麼」：現在亮色 → 月亮
    btn.querySelector('i').className = `ph-light ${light ? 'ph-moon' : 'ph-sun'}`;
    const label = t(light ? 'theme.toDark' : 'theme.toLight');
    btn.setAttribute('aria-label', label);
    btn.dataset.tip = label; // 本站樣式的提示框（js/interactions.js）
  };
  render();
  btn.addEventListener('click', () => {
    const apply = () => {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('theme', root.dataset.theme); } catch {}
      render();
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 整頁的顏色淡入淡出（瀏覽器內建的 View Transitions；不支援就直接換）
    if (document.startViewTransition && !reduce) document.startViewTransition(apply); else apply();
    // 圖示轉半圈換成新的（太陽 ↔ 月亮）
    if (window.gsap && !reduce) gsap.fromTo(btn.querySelector('i'), { rotation: -120, scale: 0.4, opacity: 0 }, { rotation: 0, scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(2)' });
  });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => {
    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch {}
    if (saved) return;
    root.dataset.theme = e.matches ? 'light' : 'dark';
    render();
  });
}

// ── 全站搜尋：動態元件包的「指令面板」（kit/command，同一份程式和樣式） ──
// 頁首一顆搜尋按鈕，⌘K（Windows 是 Ctrl+K）也能打開；可以搜練習、元件、頁面，也能切換配色和語言
// 第一次打開才載入元件和元件包的資料（每頁都會載入頁首，不要讓沒用到的人多下載）
function setupCommand(header) {
  const end = header.querySelector('.header-end');
  if (!end || !window.gsap) return;
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const shortcut = mac ? '⌘K' : 'Ctrl K';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'icon-toggle cmd-toggle';
  btn.setAttribute('aria-label', t('cmd.open'));
  btn.setAttribute('aria-keyshortcuts', mac ? 'Meta+K' : 'Control+K');
  btn.dataset.tip = `${t('cmd.open')}（${shortcut}）`;
  btn.innerHTML = '<i class="ph-light ph-magnifying-glass" aria-hidden="true"></i>';
  end.prepend(btn);

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const [emptyBefore, emptyAfter] = t('cmd.empty').split('{q}');
  const root = document.createElement('div');
  root.className = 'site-cmd';
  root.innerHTML = `
    <dialog class="k-cmd" aria-label="${esc(t('cmd.label'))}">
      <div class="k-cmd-scrim" data-k-close></div>
      <div class="k-cmd-panel">
        <div class="k-cmd-field">
          <i class="ph-light ph-magnifying-glass" aria-hidden="true"></i>
          <input class="k-cmd-input" type="text" placeholder="${esc(t('cmd.placeholder'))}" aria-label="${esc(t('cmd.inputLabel'))}" autocomplete="off" spellcheck="false">
          <kbd class="k-cmd-kbd">Esc</kbd>
        </div>
        <div class="k-cmd-list"></div>
        <p class="k-cmd-empty" hidden>${esc(emptyBefore)}<span></span>${esc(emptyAfter || '')}</p>
        <p class="k-cmd-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> ${esc(t('cmd.move'))}</span><span><kbd>Enter</kbd> ${esc(t('cmd.enter'))}</span><span><kbd>Esc</kbd> ${esc(t('cmd.close'))}</span></p>
      </div>
    </dialog>`;

  let cmd = null, loading = null;
  const ready = () => loading ??= Promise.all([loadKit('command'), import('./kit-data.js')]).then(([, { KIT }]) => {
    document.body.append(root);
    cmd = window.initCommand(root, {
      hotkey: false, // 快捷鍵由這裡接：元件還沒載入前按 ⌘K 也要能打開
      // 網站的平滑捲動（Lenis）在面板打開時停住；面板本身有 data-lenis-prevent，滾輪只捲結果列表
      onOpen: () => window.__lenis?.stop(),
      onClose: () => window.__lenis?.start(),
      match: (text, q) => matches(text, q), // 和作品頁、側欄同一套模糊比對（打錯字、漏字也找得到）
      onSelect: option => {
        if (option.dataset.value === 'theme') document.getElementById('themeToggle')?.click();
        if (option.dataset.value === 'lang') setLang(lang === 'en' ? 'zh-TW' : 'en');
      }
    });
    // 選項的圖示用 Phosphor 圖示字型（ph('house') → 'ph-house'），不是 js/icons.js 那種會動的 SVG 圖示
    const ph = name => `ph-${name}`;
    const page = (key, href, icon) => ({ label: key === 'home' ? t('cmd.home') : t(`nav.${key}`), href, icon, keywords: href.replace('.html', '') });
    cmd.setItems([
      { title: t('cmd.pages'), items: [page('home', 'index.html', ph('house')), page('works', 'works.html', ph('squares-four')), page('guide', 'guide.html', ph('book-open')), page('kit', 'kit.html', ph('package')), page('lab', 'ease.html', ph('wave-sine')), page('making', 'making.html', ph('notebook'))] },
      { title: t('cmd.works'), items: WORKS.map(w => ({ label: pick(w.title), href: `work.html?id=${w.id}`, icon: ph('play-circle'), hint: w.tech, keywords: searchText(w, t(`topic.${w.topic}`)) })) },
      // 元件用英文名稱（和元件包一致），中文、別名、互動方式都搜得到
      { title: t('cmd.kit'), items: KIT.map(k => ({ label: k.name.en, href: `kit.html?c=${k.id}`, icon: ph('cube'), hint: lang === 'zh-TW' ? k.name['zh-TW'] : '', keywords: `${k.name['zh-TW']} ${k.name.en} ${k.id} ${k.aka || ''} ${(k.ix || []).join(' ')}` })) },
      { title: t('cmd.actions'), items: [
        { label: t('cmd.theme'), value: 'theme', icon: ph('circle-half'), keywords: 'theme dark light 亮色 深色 配色' },
        { label: t('cmd.lang'), value: 'lang', icon: ph('translate'), keywords: 'language english 中文 語言' }
      ] }
    ]);
  });
  const open = () => ready().then(() => cmd.toggle()).catch(() => {});

  btn.addEventListener('click', open);
  document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) { e.preventDefault(); open(); }
  });
}
