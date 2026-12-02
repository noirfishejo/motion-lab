// 可搜尋的下拉選單（Combobox）：輸入即篩選，整個列表只有一塊高亮底色跟著 ↑／↓、滑鼠滑過去，選中的那一項有勾
// · 打開：從輸入框底下長出來（scaleY 0.96 → 1、往下 6px 淡入），下面放不下就往上開；箭頭轉 180°
// · 焦點一直留在輸入框（role="combobox"），目前這一項用 aria-activedescendant 告訴讀屏，打字不會被打斷（和指令面板同一套）
// · 打的字在選項裡標出來（<mark>），找不到時說「找不到什麼」
// · Esc：有打字先還原成已選的值，再按一次才關；離開輸入框時也還原（打一半不算數）
// · 頁面用 Lenis 平滑捲動時，選單有 data-lenis-prevent，列表照常能捲
//
// 用法：initCombobox(root, { match, onChange })；有 data-k-combobox 的會自動初始化
//       root 裡要有 .k-combo-input、.k-combo-menu > .k-combo-list（選項 [role="option"]），可省略 .k-combo-toggle、<input type="hidden">
//       match(text, query)：自訂比對（預設「每個字都要出現」）；onChange(value, option) 在選定後呼叫，root 也會發出冒泡的 k-change 事件
// 回傳 { open(), close(), select(value), get(), destroy() }
let kComboCount = 0;
function initCombobox(root, options = {}) {
  const opts = {
    match: (text, query) => query.toLowerCase().split(/\s+/).filter(Boolean).every(w => text.includes(w)),
    ...options
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const uid = `k-combo-${++kComboCount}`;
  const input = root.querySelector('.k-combo-input');
  const toggle = root.querySelector('.k-combo-toggle');
  const caret = toggle?.querySelector('i');
  const menu = root.querySelector('.k-combo-menu');
  const list = root.querySelector('.k-combo-list');
  const empty = root.querySelector('.k-combo-empty');
  const hidden = root.querySelector('input[type="hidden"]');
  const opts$ = [...list.querySelectorAll('[role="option"]')];

  // ── 語意：combobox ↔ listbox ──
  list.id ||= `${uid}-list`;
  list.setAttribute('role', 'listbox');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-autocomplete', 'list');
  menu.setAttribute('data-lenis-prevent', '');
  opts$.forEach((o, i) => {
    o.id ||= `${uid}-opt-${i}`;
    o.dataset.label = o.textContent.trim();
    o.dataset.value ??= o.dataset.label;
    o._search = `${o.dataset.label} ${o.dataset.keywords || ''}`.toLowerCase();
  });

  // 高亮底色：整個列表只有一塊，quickTo 讓連續移動時很順
  const hl = document.createElement('span');
  hl.className = 'k-combo-hl';
  hl.setAttribute('aria-hidden', 'true');
  list.prepend(hl);
  const moveY = gsap.quickTo(hl, 'y', { duration: reduce ? 0 : 0.3, ease: 'expo.out' });
  const moveH = gsap.quickTo(hl, 'height', { duration: reduce ? 0 : 0.3, ease: 'expo.out' });

  let isOpen = false, visible = opts$.slice(), active = -1, chosen = null, up = false;

  // 選中的勾：只有一個，跟著選中的那一項搬家
  const check = document.createElement('i');
  check.className = 'ph-light ph-check k-combo-check';
  check.setAttribute('aria-hidden', 'true');

  // 把打的字在選項文字裡標出來（只標第一個出現的地方；文字用 textContent 組，不會被當成 HTML）
  function paint(o, q) {
    const label = o.dataset.label, i = q ? label.toLowerCase().indexOf(q) : -1;
    // 文字包在一個 span 裡：選項是 flex，直接放 <mark> 和文字的話會變成不同的 flex 項目，中間被 gap 拆開
    const text = document.createElement('span');
    text.className = 'k-combo-text';
    if (i < 0) text.append(label);
    else {
      const mark = document.createElement('mark');
      mark.textContent = label.slice(i, i + q.length);
      text.append(label.slice(0, i), mark, label.slice(i + q.length));
    }
    o.replaceChildren(text);
    if (o === chosen) o.append(check);
  }

  function setActive(i, { instant = false, scroll = true } = {}) {
    opts$.forEach(o => o.setAttribute('aria-selected', 'false'));
    active = i;
    const o = visible[i];
    if (!o) { input.removeAttribute('aria-activedescendant'); gsap.set(hl, { opacity: 0 }); return; }
    o.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', o.id);
    const y = o.offsetTop, h = o.offsetHeight;
    if (instant) { moveY(y, y); moveH(h, h); } else { moveY(y); moveH(h); }
    gsap.set(hl, { opacity: 1 });
    if (scroll) {
      const top = y - list.scrollTop;
      if (top < 0) list.scrollTop = y - 4;
      else if (top + h > list.clientHeight) list.scrollTop = y + h - list.clientHeight + 4;
    }
  }

  // 篩選：輸入框的字和已選的值一樣時（剛打開、還沒打字）全部顯示，高亮停在已選的那一項
  function filter() {
    const raw = input.value.trim(), q = raw.toLowerCase();
    const showAll = !q || (chosen && raw === chosen.dataset.label);
    visible = opts$.filter(o => { const hit = showAll || opts.match(o._search, q); o.hidden = !hit; paint(o, showAll ? '' : q); return hit; });
    if (empty) { empty.hidden = visible.length > 0; empty.querySelector('span').textContent = raw; }
    list.hidden = !visible.length;
    const at = showAll && chosen ? visible.indexOf(chosen) : 0;
    setActive(visible.length ? Math.max(0, at) : -1, { instant: true });
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    input.setAttribute('aria-expanded', 'true');
    gsap.killTweensOf([menu, caret].filter(Boolean)); // 還在播的關閉動畫停掉，不然播完會把選單又藏起來
    menu.hidden = false;
    menu.classList.remove('is-up');
    gsap.set(menu, { clearProps: 'transform,opacity' });
    filter();
    // 下面放不下、上面放得下 → 往上開
    const r = menu.getBoundingClientRect(), field = input.getBoundingClientRect();
    up = r.bottom > innerHeight - 8 && field.top - r.height - 6 > 8;
    menu.classList.toggle('is-up', up);
    if (reduce) { if (caret) gsap.set(caret, { rotation: 180 }); return; }
    gsap.fromTo(menu, { opacity: 0, y: up ? 6 : -6, scaleY: 0.96 }, { opacity: 1, y: 0, scaleY: 1, duration: 0.35, ease: 'expo.out' });
    if (caret) gsap.to(caret, { rotation: 180, duration: 0.35, ease: 'expo.out' });
  }

  function close({ restore = true } = {}) {
    if (!isOpen) return;
    isOpen = false;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    if (restore) input.value = chosen?.dataset.label ?? ''; // 打一半沒選：還原成已選的值
    const done = () => { menu.hidden = true; gsap.set(hl, { opacity: 0 }); };
    if (reduce) { if (caret) gsap.set(caret, { rotation: 0 }); return done(); }
    // 離場 0.15 秒 power2.in：選好了就讓開
    gsap.to(menu, { opacity: 0, y: up ? 4 : -4, duration: 0.15, ease: 'power2.in', onComplete: done });
    if (caret) gsap.to(caret, { rotation: 0, duration: 0.3, ease: 'expo.out' });
  }

  function choose(o) {
    if (!o) return;
    chosen = o;
    input.value = o.dataset.label;
    if (hidden) hidden.value = o.dataset.value;
    opts$.forEach(x => paint(x, ''));
    close({ restore: false });
    // 選定：輸入框的字輕輕往上浮進來，像「填好了」
    if (!reduce) gsap.fromTo(input, { y: 4, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.35, ease: 'expo.out', clearProps: 'transform,opacity' });
    opts.onChange?.(o.dataset.value, o);
    root.dispatchEvent(new CustomEvent('k-change', { bubbles: true, detail: { value: o.dataset.value, option: o } }));
  }

  // ── 事件 ──
  const onInput = () => { if (!isOpen) open(); else filter(); };
  const onKey = e => {
    const n = visible.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) return open();
      if (n) setActive((active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
    } else if (e.key === 'Enter' && isOpen && !e.isComposing) { e.preventDefault(); choose(visible[active]); } // isComposing：注音選字的 Enter 不算
    else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      // 有打字：先還原成已選的值（選單留著）；本來就是已選的值：關掉
      const typed = input.value !== (chosen?.dataset.label ?? '');
      if (typed) { input.value = chosen?.dataset.label ?? ''; filter(); } else close();
    } else if (e.key === 'Tab' && isOpen) close();
  };
  const onFocus = () => requestAnimationFrame(() => input.select()); // 全選：直接打字就是重新搜尋
  const onClickInput = () => { if (!isOpen) open(); };
  const onToggle = () => { isOpen ? close() : (open(), input.focus()); };
  const onListDown = e => e.preventDefault(); // 按在選單上：不要讓輸入框失去焦點（不然 blur 會先把選單關掉）
  const onListClick = e => choose(e.target.closest('[role="option"]'));
  const onListMove = e => { const i = visible.indexOf(e.target.closest('[role="option"]')); if (i >= 0 && i !== active) setActive(i, { scroll: false }); };
  const onBlur = () => close();

  input.addEventListener('input', onInput);
  input.addEventListener('keydown', onKey);
  input.addEventListener('focus', onFocus);
  input.addEventListener('click', onClickInput);
  input.addEventListener('blur', onBlur);
  toggle?.addEventListener('click', onToggle);
  toggle?.addEventListener('pointerdown', onListDown);
  menu.addEventListener('pointerdown', onListDown);
  list.addEventListener('click', onListClick);
  list.addEventListener('pointermove', onListMove);

  // 起始值：hidden input 有值就先選好那一項（不播動畫）
  const initial = hidden?.value && opts$.find(o => o.dataset.value === hidden.value);
  if (initial) { chosen = initial; input.value = initial.dataset.label; }
  opts$.forEach(o => paint(o, ''));

  return {
    open, close: () => close(),
    select: value => { const o = opts$.find(x => x.dataset.value === value); if (o) choose(o); },
    get: () => chosen?.dataset.value ?? null,
    destroy() {
      input.removeEventListener('input', onInput);
      input.removeEventListener('keydown', onKey);
      input.removeEventListener('focus', onFocus);
      input.removeEventListener('click', onClickInput);
      input.removeEventListener('blur', onBlur);
      toggle?.removeEventListener('click', onToggle);
      toggle?.removeEventListener('pointerdown', onListDown);
      menu.removeEventListener('pointerdown', onListDown);
      list.removeEventListener('click', onListClick);
      list.removeEventListener('pointermove', onListMove);
      gsap.killTweensOf([menu, caret, hl, input].filter(Boolean));
      hl.remove(); check.remove();
      opts$.forEach(o => { o.textContent = o.dataset.label; o.hidden = false; });
      menu.hidden = true;
    }
  };
}

document.querySelectorAll('[data-k-combobox]').forEach(el => initCombobox(el));
