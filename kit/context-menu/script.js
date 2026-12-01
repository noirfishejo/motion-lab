// 右鍵選單：從游標那一點長出來（scale 0.85 → 1，transform-origin 設在觸發點上）
// · 靠右邊或下面放不下：翻到游標的左邊／上面，長出的方向也跟著翻，選單永遠像是從你按的那一點冒出來
// · 選單開著時在別處再按右鍵：不關掉重開，直接滑到新位置
// · 觸控長按（iOS 不會發 contextmenu，自己計時）、Shift+F10／選單鍵（自己聽 keydown，macOS 不會發 contextmenu；開在聚焦的元素上）
// · data-k-menu-button 的按鈕（例如 ⋯）：選單的右上角對齊按鈕的右下角
//
// 用法：initContextMenu(root, { menu, longPress, margin, onSelect })；有 data-k-context-menu 的會自動初始化
//       menu：選單元素或選擇器（預設 root 裡的 [role="menu"]）；data-long-press：長按幾毫秒（預設 450）
//       選了之後呼叫 onSelect(item, target)（target＝按右鍵時游標下的元素），也會在 root 發出冒泡的 k-select 事件
// 回傳 { openAt(x, y), close(), destroy() }
let kCmCount = 0;
function initContextMenu(root, options = {}) {
  const opts = { longPress: Number(root.dataset.longPress ?? 450), margin: 8, menu: root.querySelector('[role="menu"]'), ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const menu = typeof opts.menu === 'string' ? document.querySelector(opts.menu) : opts.menu;
  const items = [...menu.querySelectorAll('[role="menuitem"]')];
  const buttons = [...root.querySelectorAll('[data-k-menu-button]')];
  menu.id ||= `k-cm-${++kCmCount}`;
  menu.tabIndex = -1;
  items.forEach(it => { it.tabIndex = -1; });
  buttons.forEach(b => { b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', menu.id); });

  // 把選單搬到 body 最外層：祖先有 transform 或 overflow: hidden 時，position: fixed 會跑掉或被切掉（destroy 時放回去）
  const home = { parent: menu.parentNode, next: menu.nextSibling };
  document.body.append(menu);

  let isOpen = false, opener = null, target = null, pressTimer = 0, pressStart = null;

  // 放在 (px, py)；右邊放不下翻到左邊、下面放不下翻到上面，最後夾在視窗裡
  // 回傳左上角位置，以及「觸發點在選單上的哪裡」（當 transform-origin，選單才會從那一點長出來）
  function place(px, py, alignRight) {
    const m = opts.margin, w = menu.offsetWidth, h = menu.offsetHeight;
    let x = alignRight ? px - w : px, y = py;
    if (x + w > innerWidth - m) x = px - w;
    if (x < m && alignRight) x = px;
    if (y + h > innerHeight - m) y = py - h;
    x = gsap.utils.clamp(m, Math.max(m, innerWidth - w - m), x);
    y = gsap.utils.clamp(m, Math.max(m, innerHeight - h - m), y);
    return { x, y, ox: gsap.utils.clamp(0, w, px - x), oy: gsap.utils.clamp(0, h, py - y), up: y < py };
  }

  // focus：'first'＝鍵盤打開，焦點到第一個選項；'menu'＝滑鼠打開，焦點放在選單本身（方向鍵能用，但不會一打開就亮出焦點框）
  function openAt(px, py, { from = root, on = root, alignRight = false, focus = 'menu' } = {}) {
    opener = from; target = on;
    root.classList.add('is-open');
    buttons.forEach(b => b.setAttribute('aria-expanded', b === from));
    if (!isOpen) { gsap.killTweensOf([menu, ...items]); menu.hidden = false; } // 先顯示才量得到尺寸（同一個畫格內放好位置，不會閃）
    const p = place(px, py, alignRight);
    const origin = `${p.ox}px ${p.oy}px`;
    if (isOpen) {
      // 已經開著：不重新長一次，直接滑過去；眼睛跟得上「同一個選單換了位置」
      gsap.set(menu, { transformOrigin: origin });
      if (reduce) gsap.set(menu, { x: p.x, y: p.y });
      else gsap.to(menu, { x: p.x, y: p.y, duration: 0.4, ease: 'expo.out', overwrite: 'auto' });
    } else {
      isOpen = true;
      gsap.set(menu, { x: p.x, y: p.y, transformOrigin: origin });
      if (reduce) gsap.set(menu, { opacity: 1, scale: 1 });
      else {
        gsap.fromTo(menu, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'expo.out' });
        // 選項從觸發點那一側稍微滑進來：往下開的從上面、翻到上面的從下面（依序的方向也跟著反過來）
        gsap.fromTo(items, { y: p.up ? 6 : -6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'expo.out', delay: 0.04, stagger: { each: 0.025, from: p.up ? 'end' : 'start' } });
      }
    }
    if (focus === 'first') items[0]?.focus({ preventScroll: true });
    else menu.focus({ preventScroll: true });
  }

  function close(returnFocus = false) {
    if (!isOpen) return;
    isOpen = false;
    root.classList.remove('is-open');
    buttons.forEach(b => b.setAttribute('aria-expanded', 'false'));
    if (returnFocus) opener?.focus({ preventScroll: true });
    const done = () => { menu.hidden = true; };
    if (reduce) return done();
    // 離場 0.15 秒 power2.in，只縮到 0.96：收起來要快，不用整個縮回那一點
    gsap.to(menu, { opacity: 0, scale: 0.96, duration: 0.15, ease: 'power2.in', overwrite: true, onComplete: done });
  }

  function select(item) {
    const on = target;
    close(true);
    opts.onSelect?.(item, on);
    root.dispatchEvent(new CustomEvent('k-select', { bubbles: true, detail: { item, target: on } }));
  }

  // ── 右鍵（滑鼠、Shift+F10、鍵盤的選單鍵、Android 長按都會發 contextmenu）──
  // 鍵盤打開：沒有游標座標 → 開在聚焦的元素上，焦點直接到第一個選項
  let keyOpened = 0;
  const openFromKeyboard = () => {
    const el = root.contains(document.activeElement) ? document.activeElement : root;
    const r = el.getBoundingClientRect();
    keyOpened = performance.now();
    openAt(r.left + Math.min(16, r.width / 2), r.top + Math.min(24, r.height / 2), { from: el, on: el, focus: 'first' });
  };
  const onContext = e => {
    if (menu.contains(e.target)) return;
    e.preventDefault();
    clearTimeout(pressTimer);
    if (performance.now() - keyOpened < 300) return; // 剛用 Shift+F10 開過（Windows 接著還會發 contextmenu）：不要重開、不要搶走焦點
    const keyboard = e.clientX === 0 && e.clientY === 0; // 鍵盤觸發的沒有座標
    if (keyboard) openFromKeyboard();
    else openAt(e.clientX, e.clientY, { from: root, on: e.target });
  };
  // Shift+F10、選單鍵：macOS 的瀏覽器按了不會發 contextmenu，自己接
  const onRootKey = e => {
    if (e.key !== 'ContextMenu' && !(e.shiftKey && e.key === 'F10')) return;
    e.preventDefault();
    clearTimeout(pressTimer);
    openFromKeyboard();
  };

  // ── 觸控長按：iOS 不會發 contextmenu，自己計時；手指移動超過 10px 就是在捲動，取消 ──
  const cancelPress = () => { clearTimeout(pressTimer); pressStart = null; };
  const onDown = e => {
    if (e.pointerType !== 'touch' || e.target.closest('[data-k-menu-button]')) return;
    pressStart = { x: e.clientX, y: e.clientY, on: e.target };
    pressTimer = setTimeout(() => openAt(pressStart.x, pressStart.y, { from: root, on: pressStart.on }), opts.longPress);
  };
  const onMove = e => { if (pressStart && Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y) > 10) cancelPress(); };

  // ── ⋯ 按鈕：從按鈕的右下角長出來；再按一次關掉 ──
  const onButton = e => {
    const btn = e.target.closest('[data-k-menu-button]');
    if (!btn) return;
    if (isOpen && opener === btn) return close(true);
    const r = btn.getBoundingClientRect();
    openAt(r.right, r.bottom + 4, { from: btn, on: btn, alignRight: true, focus: e.detail === 0 ? 'first' : 'menu' }); // detail 0＝鍵盤按的
  };

  // ── 點外面關掉（右鍵按下不算：接著的 contextmenu 會把選單滑到新位置）──
  const onOutside = e => {
    if (!isOpen || e.button === 2 || menu.contains(e.target) || e.target.closest?.('[data-k-menu-button]')) return;
    close();
  };

  // ── 選單裡的鍵盤：上下鍵、Home／End 移動；Esc 關掉並把焦點還回去；Tab 先還焦點再讓瀏覽器移到下一個 ──
  const onKey = e => {
    const i = items.indexOf(document.activeElement), n = items.length;
    const go = k => { e.preventDefault(); items[(k + n) % n].focus(); };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i < 0 ? n - 1 : i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(n - 1);
    else if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'Tab') close(true);
  };
  const onMenuClick = e => { const item = e.target.closest('[role="menuitem"]'); if (item) select(item); };
  const onMenuContext = e => e.preventDefault(); // 在選單上按右鍵：不要跳出瀏覽器的選單

  // 視窗寬度變了或頁面捲動：選單是 fixed 的，位置已經對不上了，直接關掉（只改高度不算）
  let lastW = innerWidth;
  const onResize = () => { if (innerWidth !== lastW) { lastW = innerWidth; close(); } };
  const onScroll = e => { if (!menu.contains(e.target)) close(); };

  root.addEventListener('contextmenu', onContext);
  root.addEventListener('keydown', onRootKey);
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerup', cancelPress);
  root.addEventListener('pointercancel', cancelPress);
  root.addEventListener('click', onButton);
  menu.addEventListener('keydown', onKey);
  menu.addEventListener('click', onMenuClick);
  menu.addEventListener('contextmenu', onMenuContext);
  document.addEventListener('pointerdown', onOutside);
  addEventListener('resize', onResize);
  addEventListener('scroll', onScroll, { capture: true, passive: true });

  return {
    openAt: (x, y) => openAt(x, y, { focus: 'first' }),
    close: () => close(true),
    destroy() {
      cancelPress();
      root.removeEventListener('contextmenu', onContext);
      root.removeEventListener('keydown', onRootKey);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', cancelPress);
      root.removeEventListener('pointercancel', cancelPress);
      root.removeEventListener('click', onButton);
      menu.removeEventListener('keydown', onKey);
      menu.removeEventListener('click', onMenuClick);
      menu.removeEventListener('contextmenu', onMenuContext);
      document.removeEventListener('pointerdown', onOutside);
      removeEventListener('resize', onResize);
      removeEventListener('scroll', onScroll, { capture: true });
      gsap.killTweensOf([menu, ...items]);
      gsap.set([menu, ...items], { clearProps: 'all' });
      menu.hidden = true;
      isOpen = false;
      root.classList.remove('is-open');
      buttons.forEach(b => b.removeAttribute('aria-expanded'));
      home.parent.insertBefore(menu, home.next); // 選單放回原本的位置
    }
  };
}

// 示範：選了哪一項顯示在下面那行（實際使用時改用 onSelect，或監聽 k-select 事件）
document.querySelectorAll('[data-k-context-menu]').forEach(el => el.addEventListener('k-select', e => {
  const status = el.parentElement.querySelector('.k-cm-status');
  if (status) status.textContent = `${e.detail.item.textContent.trim()} · done`;
}));

document.querySelectorAll('[data-k-context-menu]').forEach(el => initContextMenu(el));
