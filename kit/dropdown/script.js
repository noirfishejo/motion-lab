// 下拉選單：從按鈕底下長出來（scaleY 0.96 → 1、往下 6px 淡入，選項依序出現），箭頭轉 180°
// 整個選單只有一塊高亮底色：滑鼠或方向鍵移到哪個選項，它就用 quickTo 滑過去；一打開就直接停在目前選中的那項
// 下面空間不夠時往上開
//
// 用法：initDropdown(root, { follow, onSelect })；有 data-k-dropdown 的會自動初始化（data-follow＝高亮追上的秒數）
//       root 裡要有 [aria-haspopup="menu"] 的按鈕和 [role="menu"]；單選用 menuitemradio，動作用 menuitem
//       選了之後呼叫 onSelect(item, index)，也會在 root 發出冒泡的 k-select 事件（detail: { item, index }）
// 回傳 { open(), close(), toggle(), destroy() }
let kDropdownCount = 0;
function initDropdown(root, options = {}) {
  const opts = { follow: Number(root.dataset.follow ?? 0.3), ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trigger = root.querySelector('[aria-haspopup="menu"]');
  const menu = root.querySelector('[role="menu"]');
  const items = [...menu.querySelectorAll('[role^="menuitem"]')];
  const valueEl = trigger.querySelector('.k-dropdown-value');
  const caret = trigger.querySelector('.k-dropdown-caret');
  const uid = `k-dropdown-${++kDropdownCount}`;

  // 補上 id 和互相連結的 aria（寫在 HTML 裡的就保留）
  trigger.id ||= `${uid}-trigger`;
  menu.id ||= `${uid}-menu`;
  trigger.setAttribute('aria-controls', menu.id);
  menu.setAttribute('aria-labelledby', trigger.id);
  menu.tabIndex = -1;
  items.forEach(it => { it.tabIndex = -1; }); // 選項不在 Tab 順序裡：打開後用方向鍵移動

  // 高亮底色：整個選單只有一塊，quickTo 讓連續移動時很順（每次只是改目標值，不會一直新建補間）
  const hl = document.createElement('span');
  hl.className = 'k-dropdown-hl';
  hl.setAttribute('aria-hidden', 'true');
  menu.prepend(hl);
  const moveY = gsap.quickTo(hl, 'y', { duration: reduce ? 0 : opts.follow, ease: 'expo.out' });

  let isOpen = false, active = -1, up = false;

  function setActive(i, { instant = false } = {}) {
    active = i;
    const item = items[i];
    const y = item.offsetTop; // offsetTop 不受選項進場時的 y 位移影響，量到的是最後的位置
    gsap.set(hl, { height: item.offsetHeight });
    if (instant) moveY(y, y); else moveY(y); // quickTo 第二個值是起點：起點＝終點就是直接出現在那裡
    gsap.set(hl, { opacity: 1 });
    items.forEach((it, n) => it.classList.toggle('is-active', n === i));
    item.focus({ preventScroll: true }); // 焦點真的移到選項上：讀屏唸得出來，Enter／空白鍵就是按它
  }

  function open(start = 'checked') {
    if (isOpen) return;
    isOpen = true;
    trigger.setAttribute('aria-expanded', 'true');
    gsap.killTweensOf([menu, ...items]); // 還在播的關閉動畫停掉，不然它播完會把選單又藏起來
    menu.hidden = false;
    // 下面放不下、上面放得下 → 往上開（先拿掉 .is-up 量「往下開」的位置）
    menu.classList.remove('is-up');
    gsap.set(menu, { clearProps: 'transform,opacity' });
    const r = menu.getBoundingClientRect();
    up = r.bottom > innerHeight - 8 && trigger.getBoundingClientRect().top - r.height - 6 > 8;
    menu.classList.toggle('is-up', up);

    const checked = items.findIndex(it => it.getAttribute('aria-checked') === 'true');
    setActive(start === 'last' ? items.length - 1 : start === 'first' ? 0 : Math.max(0, checked), { instant: true });
    if (reduce) { gsap.set(caret, { rotation: 180 }); return; }
    gsap.fromTo(menu, { opacity: 0, y: up ? 6 : -6, scaleY: 0.96 }, { opacity: 1, y: 0, scaleY: 1, duration: 0.35, ease: 'expo.out' });
    gsap.fromTo(items, { opacity: 0, y: up ? 4 : -4 }, { opacity: 1, y: 0, duration: 0.3, ease: 'expo.out', stagger: { each: 0.03, from: up ? 'end' : 'start' } });
    gsap.to(caret, { rotation: 180, duration: 0.35, ease: 'expo.out' });
  }

  function close(returnFocus = true) {
    if (!isOpen) return;
    isOpen = false;
    trigger.setAttribute('aria-expanded', 'false');
    items.forEach(it => it.classList.remove('is-active'));
    if (returnFocus) trigger.focus({ preventScroll: true });
    const done = () => { menu.hidden = true; gsap.set(hl, { opacity: 0 }); };
    if (reduce) { gsap.set(caret, { rotation: 0 }); return done(); }
    // 離場 0.15 秒 power2.in：比打開短很多，選完就該讓開
    gsap.to(menu, { opacity: 0, y: up ? 4 : -4, duration: 0.15, ease: 'power2.in', onComplete: done });
    gsap.to(caret, { rotation: 0, duration: 0.3, ease: 'expo.out' });
  }

  function choose(i) {
    const item = items[i];
    if (item.getAttribute('role') === 'menuitemradio') {
      items.forEach(it => it.getAttribute('role') === 'menuitemradio' && it.setAttribute('aria-checked', it === item));
      if (valueEl) valueEl.textContent = item.dataset.label ?? item.textContent.trim();
    }
    close();
    opts.onSelect?.(item, i);
    root.dispatchEvent(new CustomEvent('k-select', { bubbles: true, detail: { item, index: i } }));
  }

  const onTriggerClick = () => (isOpen ? close() : open());
  const onTriggerKey = e => {
    // ↓ 打開並停在選中的那項；↑ 打開並停在最後一項（Enter／空白鍵是按鈕的 click，走上面那條）
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(e.key === 'ArrowUp' ? 'last' : 'checked'); }
  };
  const onMenuKey = e => {
    const n = items.length;
    const go = i => { e.preventDefault(); setActive((i + n) % n); };
    if (e.key === 'ArrowDown') go(active + 1);
    else if (e.key === 'ArrowUp') go(active - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(n - 1);
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') close(false); // Tab 照常移到下一個元素，選單順手關掉
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      // 打字跳到第一個字相同的選項（從目前的下一項開始找）
      const k = e.key.toLowerCase();
      for (let s = 1; s <= n; s++) {
        const i = (active + s) % n;
        if (items[i].textContent.trim().toLowerCase().startsWith(k)) { go(i); break; }
      }
    }
  };
  const onMenuClick = e => { const i = items.indexOf(e.target.closest('[role^="menuitem"]')); if (i >= 0) choose(i); };
  const onMenuOver = e => { const i = items.indexOf(e.target.closest('[role^="menuitem"]')); if (isOpen && i >= 0 && i !== active) setActive(i); };
  const onOutside = e => { if (isOpen && !root.contains(e.target)) close(false); }; // 點外面：關掉，焦點留在使用者點的地方

  trigger.addEventListener('click', onTriggerClick);
  trigger.addEventListener('keydown', onTriggerKey);
  menu.addEventListener('keydown', onMenuKey);
  menu.addEventListener('click', onMenuClick);
  menu.addEventListener('pointerover', onMenuOver);
  document.addEventListener('pointerdown', onOutside);

  return {
    open: () => open(),
    close: () => close(),
    toggle: () => (isOpen ? close() : open()),
    destroy() {
      trigger.removeEventListener('click', onTriggerClick);
      trigger.removeEventListener('keydown', onTriggerKey);
      menu.removeEventListener('keydown', onMenuKey);
      menu.removeEventListener('click', onMenuClick);
      menu.removeEventListener('pointerover', onMenuOver);
      document.removeEventListener('pointerdown', onOutside);
      gsap.killTweensOf([menu, ...items, caret, hl]);
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      gsap.set([menu, ...items, caret], { clearProps: 'all' });
      hl.remove();
    }
  };
}

document.querySelectorAll('[data-k-dropdown]').forEach(el => initDropdown(el));
