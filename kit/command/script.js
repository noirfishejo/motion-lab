// 指令面板：⌘K（Windows 是 Ctrl+K）打開，輸入即篩選，↑／↓ 移動、Enter 開啟、Esc 關閉
// · 打開：背景淡入，面板從上方 8px、0.97 倍浮下來；第一次打開時選項依序出現
// · 整個列表只有一塊高亮底色，quickTo 滑到目前這一項（和下拉選單同一招）；輸入時高亮跳到第一個符合的
// · 輸入框是 combobox：焦點一直留在輸入框，目前這一項用 aria-activedescendant 告訴讀屏（打字不會被打斷）
// · 用原生 <dialog> 的 showModal()：後面的內容自動 inert，Esc 觸發 cancel；關閉後焦點回到打開它的地方
// Motion Lab 網站頁首的全站搜尋就是這一份（js/header.js 用 setItems() 放進練習、元件、頁面）
//
// 用法：initCommand(root, { hotkey, match, onSelect, onOpen, onClose })；有 data-k-command 的會自動初始化
//       root 裡要有 <dialog class="k-cmd">；data-k-open 的按鈕打開；選項是 [role="option"]（可以放在有標題的 [role="group"] 裡）
//       hotkey：要不要接 ⌘K／Ctrl+K（data-hotkey="false" 關掉）；match(text, query)：自訂比對（預設「每個字都要出現」）
//       選項是 <a href> 就跳過去；其他的呼叫 onSelect(option) 並在 root 發出冒泡的 k-select 事件（detail: { option, value }）
// 回傳 { open(), close(), toggle(), setItems(groups), destroy() }
//       setItems([{ title, items: [{ label, href, value, icon, hint, keywords }] }])：用資料換掉整個列表
let kCmdCount = 0;
function initCommand(root, options = {}) {
  const opts = {
    hotkey: root.dataset.hotkey !== 'false',
    // 預設比對：查詢拆成幾個字，每個字都要出現在名稱或關鍵字裡（不分大小寫、不分順序）
    match: (text, query) => query.toLowerCase().split(/\s+/).filter(Boolean).every(w => text.includes(w)),
    ...options
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const uid = `k-cmd-${++kCmdCount}`;
  const dialog = root.querySelector('dialog');
  const panel = dialog.querySelector('.k-cmd-panel');
  const scrim = dialog.querySelector('.k-cmd-scrim');
  const input = dialog.querySelector('.k-cmd-input');
  const list = dialog.querySelector('.k-cmd-list');
  const empty = dialog.querySelector('.k-cmd-empty');
  const triggers = [...root.querySelectorAll('[data-k-open]')];

  // combobox ↔ listbox 的連結（寫在 HTML 裡的 id 就保留）
  list.id ||= `${uid}-list`;
  list.setAttribute('role', 'listbox');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'true');
  input.setAttribute('aria-autocomplete', 'list');
  triggers.forEach(t => { t.setAttribute('aria-haspopup', 'dialog'); t.setAttribute('aria-expanded', 'false'); });
  // 滾輪只捲面板裡的列表，不捲後面的頁面：
  // · 頁面用 Lenis 這類平滑捲動時，它會攔下整頁的滾輪事件（連面板裡的列表都捲不動）；data-lenis-prevent 讓它放過這一塊
  // · 打開時鎖住 <html> 的捲動（showModal 只擋點擊和焦點，不會擋捲動）
  dialog.setAttribute('data-lenis-prevent', '');
  let savedOverflow = '';
  const lockScroll = on => {
    const html = document.documentElement;
    if (on) { savedOverflow = html.style.overflow; html.style.overflow = 'hidden'; }
    else html.style.overflow = savedOverflow;
  };

  // 高亮底色：整個列表只有一塊
  const hl = document.createElement('span');
  hl.className = 'k-cmd-hl';
  hl.setAttribute('aria-hidden', 'true');
  const moveY = gsap.quickTo(hl, 'y', { duration: reduce ? 0 : 0.3, ease: 'expo.out' });
  const moveH = gsap.quickTo(hl, 'height', { duration: reduce ? 0 : 0.3, ease: 'expo.out' });

  let options$ = [], visible = [], active = -1, opener = null, closing = false, tl = null, opened = false;

  // 每個選項：補 id、搜尋用的文字（名稱＋關鍵字，小寫）
  function prepare() {
    list.prepend(hl);
    options$ = [...list.querySelectorAll('[role="option"]')];
    options$.forEach((o, i) => {
      o.id ||= `${uid}-opt-${i}`;
      o.tabIndex = -1; // 焦點留在輸入框：選項不在 Tab 順序裡
      o._search = `${o.textContent} ${o.dataset.keywords || ''}`.toLowerCase().replace(/\s+/g, ' ');
    });
  }

  // 用資料換掉列表（網站的全站搜尋用）
  function setItems(groups) {
    const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    list.innerHTML = groups.filter(g => g.items.length).map((g, gi) => `
      <div role="group" aria-labelledby="${uid}-g${gi}">
        <p class="k-cmd-heading" id="${uid}-g${gi}">${esc(g.title)}</p>
        ${g.items.map(it => {
          const tag = it.href ? 'a' : 'div';
          return `<${tag} role="option"${it.href ? ` href="${esc(it.href)}"` : ''}${it.value != null ? ` data-value="${esc(it.value)}"` : ''}${it.keywords ? ` data-keywords="${esc(it.keywords)}"` : ''}>`
            + `${it.icon ? `<i class="ph-light ${esc(it.icon)}" aria-hidden="true"></i>` : ''}<span class="k-cmd-label">${esc(it.label)}</span>`
            + `${it.hint ? `<span class="k-cmd-hint">${esc(it.hint)}</span>` : ''}</${tag}>`;
        }).join('')}
      </div>`).join('');
    prepare();
    if (dialog.open) filter();
  }

  // 篩選：符合的留下、整組都不符合的整組藏起來；高亮跳到第一個
  function filter() {
    const q = input.value.trim().toLowerCase();
    visible = options$.filter(o => { const hit = !q || opts.match(o._search, q); o.hidden = !hit; return hit; });
    list.querySelectorAll('[role="group"]').forEach(g => { g.hidden = !g.querySelector('[role="option"]:not([hidden])'); });
    if (empty) {
      empty.hidden = visible.length > 0;
      const echo = empty.querySelector('span');
      if (echo) echo.textContent = input.value.trim();
    }
    list.hidden = !visible.length;
    setActive(visible.length ? 0 : -1, { instant: true });
    list.scrollTop = 0;
  }

  function setActive(i, { instant = false, scroll = true } = {}) {
    options$.forEach(o => o.setAttribute('aria-selected', 'false'));
    active = i;
    const o = visible[i];
    if (!o) { input.removeAttribute('aria-activedescendant'); gsap.set(hl, { opacity: 0 }); return; }
    o.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', o.id);
    const y = o.offsetTop, h = o.offsetHeight;
    if (instant) { moveY(y, y); moveH(h, h); } else { moveY(y); moveH(h); } // quickTo 第二個值是起點：起點＝終點就是直接放在那裡
    gsap.set(hl, { opacity: 1 });
    // 鍵盤移到看不到的地方：捲進列表的可視範圍
    if (scroll) {
      const top = y - list.scrollTop, bottom = top + h;
      if (top < 0) list.scrollTop = y - 4;
      else if (bottom > list.clientHeight) list.scrollTop = y + h - list.clientHeight + 4;
    }
  }

  function choose(o) {
    if (!o) return;
    const value = o.dataset.value ?? (o.querySelector('.k-cmd-label') || o).textContent.trim();
    close();
    if (o.matches('a[href]')) {
      // 連結：照常跳過去（和點它一樣）；同一頁的錨點（#…）只換 hash——用 o.href 的話，放在 iframe srcdoc 裡會解析成外層網址，整個外層頁面被載進來
      const href = o.getAttribute('href');
      if (href.startsWith('#')) location.hash = href; else location.href = o.href;
      return;
    }
    opts.onSelect?.(o, value);
    root.dispatchEvent(new CustomEvent('k-select', { bubbles: true, detail: { option: o, value } }));
  }

  function open(from = document.activeElement) {
    if (dialog.open && !closing) return;
    const wasClosing = closing;
    tl?.kill();
    closing = false;
    opener = from;
    if (!dialog.open) { dialog.showModal(); lockScroll(true); }
    input.value = '';
    filter();
    input.focus();
    triggers.forEach(t => t.setAttribute('aria-expanded', 'true'));
    opts.onOpen?.();
    if (reduce) { gsap.set([panel, scrim], { clearProps: 'all' }); return; }
    tl = gsap.timeline();
    if (wasClosing) tl.to(scrim, { opacity: 1, duration: 0.2 }).to(panel, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'expo.out' }, 0);
    else tl.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' })
      .fromTo(panel, { opacity: 0, y: -8, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'expo.out' }, 0);
    // 第一次打開：選項依序出現（之後每次都播會拖慢常用的人，只播一次）
    if (!opened) tl.fromTo(visible.slice(0, 10), { opacity: 0, y: -4 }, { opacity: 1, y: 0, duration: 0.3, ease: 'expo.out', stagger: 0.02, clearProps: 'opacity,transform' }, 0.05);
    opened = true;
  }

  function close() {
    if (!dialog.open || closing) return;
    closing = true;
    triggers.forEach(t => t.setAttribute('aria-expanded', 'false'));
    opts.onClose?.();
    const done = () => {
      closing = false;
      dialog.close();
      lockScroll(false);
      gsap.set([panel, scrim], { clearProps: 'all' });
      opener?.focus?.({ preventScroll: true });
    };
    if (reduce) return done();
    tl?.kill();
    // 離場 0.15 秒 power2.in：選好了就讓開，不用慢慢送
    tl = gsap.timeline({ onComplete: done })
      .to(panel, { opacity: 0, y: -4, scale: 0.98, duration: 0.15, ease: 'power2.in' })
      .to(scrim, { opacity: 0, duration: 0.15, ease: 'power1.in' }, 0);
  }
  const toggle = () => (dialog.open && !closing ? close() : open());

  // ── 事件 ──
  const onInput = () => filter();
  const onKey = e => {
    const n = visible.length;
    const go = i => { e.preventDefault(); if (n) setActive((i + n) % n); };
    if (e.key === 'ArrowDown') go(active + 1);
    else if (e.key === 'ArrowUp') go(active - 1);
    else if (e.key === 'Home' && e.ctrlKey) go(0);
    else if (e.key === 'End' && e.ctrlKey) go(n - 1);
    else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); choose(visible[active]); } // isComposing：注音選字的 Enter 不算
  };
  const onListClick = e => {
    const o = e.target.closest('[role="option"]');
    if (!o) return;
    e.preventDefault(); // 連結也交給 choose()：先關面板、焦點處理好再跳
    choose(o);
  };
  // 滑鼠移動才換高亮（只用 pointerover 的話，打字時列表在游標底下換內容也會亂跳）
  const onListMove = e => {
    const i = visible.indexOf(e.target.closest('[role="option"]'));
    if (i >= 0 && i !== active) setActive(i, { scroll: false });
  };
  const onDialogClick = e => { if (e.target.closest('[data-k-close]')) close(); };
  const onCancel = e => { e.preventDefault(); close(); }; // Esc：先攔下來，播完離場再關
  const onNativeClose = () => { lockScroll(false); if (closing) return; tl?.kill(); triggers.forEach(t => t.setAttribute('aria-expanded', 'false')); gsap.set([panel, scrim], { clearProps: 'all' }); };
  const onTrigger = e => open(e.currentTarget);
  const onHotkey = e => {
    if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) { e.preventDefault(); toggle(); }
  };

  input.addEventListener('input', onInput);
  input.addEventListener('keydown', onKey);
  list.addEventListener('click', onListClick);
  list.addEventListener('pointermove', onListMove);
  dialog.addEventListener('click', onDialogClick);
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('close', onNativeClose);
  triggers.forEach(t => t.addEventListener('click', onTrigger));
  if (opts.hotkey) document.addEventListener('keydown', onHotkey);
  prepare();

  return {
    open: () => open(),
    close,
    toggle,
    setItems,
    destroy() {
      tl?.kill();
      input.removeEventListener('input', onInput);
      input.removeEventListener('keydown', onKey);
      list.removeEventListener('click', onListClick);
      list.removeEventListener('pointermove', onListMove);
      dialog.removeEventListener('click', onDialogClick);
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('close', onNativeClose);
      triggers.forEach(t => { t.removeEventListener('click', onTrigger); t.removeAttribute('aria-expanded'); });
      document.removeEventListener('keydown', onHotkey);
      if (dialog.open) dialog.close();
      hl.remove();
      gsap.set([panel, scrim], { clearProps: 'all' });
    }
  };
}

// 示範：選「頁面」換掉下面卡片顯示的頁名（錨點連結 → hashchange）；選「動作」真的做事：
// 新增專案、邀請顯示結果，切換配色真的換亮暗色（實際使用時改用 onSelect，或監聽 k-select 事件）
document.querySelectorAll('[data-k-command]').forEach(el => {
  const demo = el.parentElement.querySelector('.k-cmd-demo');
  if (!demo) return;
  const page = demo.querySelector('.k-cmd-demo-page');
  const status = demo.querySelector('.k-cmd-status');
  const say = text => { status.textContent = text; if (!matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.fromTo(status, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'expo.out' }); };
  const showPage = () => {
    const link = el.querySelector(`a[role="option"][href="${location.hash}"]`);
    if (!link) return;
    page.textContent = link.querySelector('.k-cmd-label').textContent;
    say(`Opened ${page.textContent}`);
  };
  addEventListener('hashchange', showPage);
  el.addEventListener('k-select', e => {
    const v = e.detail.value;
    if (v === 'theme') {
      const html = document.documentElement;
      html.dataset.theme = html.dataset.theme === 'light' ? 'dark' : 'light';
      say(`Switched to ${html.dataset.theme} theme`);
    } else if (v === 'new') say('New project created');
    else if (v === 'invite') say('Invite link copied');
  });
});

document.querySelectorAll('[data-k-command]').forEach(el => initCommand(el));
