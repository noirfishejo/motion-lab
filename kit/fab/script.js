// 浮動操作按鈕（FAB）＋快速選單：
// · 往下捲時收成只有圖示的方塊、往上捲再展開（寬度在兩個量好的值之間補間，文字先淡掉再收）
// · 按下去：＋轉 45 度變 ×、背後蓋遮罩，選單項目從按鈕往上依序升起（離按鈕最近的先出現，0.5 秒 expo 快出）
// · Esc、點遮罩、選一項都會關閉；關閉倒過來、比打開快（0.16 秒 power2.in），焦點回到主按鈕
//
// 用法：initFab(root, { collapse, inert, onSelect })；有 data-k-fab 的會自動初始化
// data-collapse：捲動哪個容器時收合（選擇器、"window"、"none"，預設 window）；data-inert：選單打開時設成 inert 的內容
// 回傳 { open(), close(), toggle(), setCompact(bool), destroy() }；選了一項會發出 k-fab-select 事件（detail.value）並呼叫 onSelect(value)
let kFabCount = 0;
function initFab(root, options = {}) {
  const opts = { collapse: root.dataset.collapse || 'window', inert: root.dataset.inert, ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const btn = root.querySelector('.k-fab-btn');
  const icon = btn.querySelector('i');
  const label = btn.querySelector('.k-fab-label');
  const menu = root.querySelector('.k-fab-menu');
  const items = menu ? [...menu.querySelectorAll('button')] : [];
  const baseLabel = btn.getAttribute('aria-label') || label?.textContent || '';
  const id = `k-fab-${++kFabCount}`;
  let scrim = null;

  if (menu) {
    menu.id ||= `${id}-menu`;
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    items.forEach(b => { b.setAttribute('role', 'menuitem'); b.parentElement.setAttribute('role', 'none'); });
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', menu.id);
    scrim = document.createElement('div');
    scrim.className = 'k-fab-scrim';
    scrim.hidden = true;
    root.before(scrim);
  }

  // ── 收合 ──
  const NARROW = 56;
  let wide = 0, compact = false, isOpen = false;
  const measure = () => { gsap.set(btn, { clearProps: 'width,paddingLeft,paddingRight' }); wide = btn.offsetWidth; fit(false); };
  function fit(animate = true) {
    if (!label) return;
    const hide = compact || isOpen;
    const pad = hide ? (NARROW - icon.offsetWidth) / 2 : 18;
    const to = { width: hide ? NARROW : wide, paddingLeft: pad, paddingRight: pad };
    if (!animate || reduce) { gsap.set(btn, to); gsap.set(label, { opacity: hide ? 0 : 1 }); return; }
    gsap.to(btn, { ...to, duration: 0.45, ease: 'expo.out', overwrite: 'auto' });
    gsap.to(label, { opacity: hide ? 0 : 1, duration: hide ? 0.12 : 0.3, delay: hide ? 0 : 0.12, overwrite: 'auto' });
  }
  function setCompact(next) { if (next === compact) return; compact = next; if (!isOpen) fit(); }

  const scroller = opts.collapse === 'none' ? null : opts.collapse === 'window' ? window : document.querySelector(opts.collapse);
  const posOf = () => (scroller === window ? scrollY : scroller.scrollTop);
  let lastY = scroller ? posOf() : 0;
  const onScroll = () => {
    const y = posOf(), dy = y - lastY;
    if (Math.abs(dy) < 4) return; // 很小的晃動不算（觸控板慣性的尾巴）
    setCompact(dy > 0 && y > 24);
    lastY = y;
  };
  scroller?.addEventListener('scroll', onScroll, { passive: true });
  document.fonts.ready.then(measure);
  measure();

  // ── 快速選單 ──
  const inertEl = () => opts.inert && document.querySelector(opts.inert);
  function open({ focus = true } = {}) {
    if (!menu || isOpen) return;
    isOpen = true;
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Close menu');
    menu.hidden = false;
    scrim.hidden = false;
    const el = inertEl(); if (el) el.inert = true;
    fit();
    const order = items.slice().reverse(); // 從按鈕往上長：離按鈕最近的先出現
    if (reduce) { gsap.set(icon, { rotation: 45 }); gsap.set(scrim, { opacity: 1 }); gsap.set(order, { opacity: 1, y: 0, scale: 1 }); }
    else {
      gsap.to(icon, { rotation: 45, duration: 0.5, ease: 'expo.out', overwrite: true });
      gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.3, overwrite: true });
      gsap.fromTo(order, { opacity: 0, y: 16, scale: 0.6, transformOrigin: '100% 100%' }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'expo.out', stagger: 0.05, overwrite: true });
      gsap.fromTo(order.map(b => b.querySelector('span')), { x: 12 }, { x: 0, duration: 0.5, ease: 'expo.out', stagger: 0.05, delay: 0.04, overwrite: true });
    }
    if (focus) items[items.length - 1].focus();
    document.addEventListener('keydown', onKey);
  }
  function close({ returnFocus = true } = {}) {
    if (!isOpen) return;
    isOpen = false;
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', baseLabel);
    const el = inertEl(); if (el) el.inert = false;
    document.removeEventListener('keydown', onKey);
    const done = () => { if (!isOpen) { menu.hidden = true; scrim.hidden = true; } };
    if (reduce) { gsap.set(icon, { rotation: 0 }); done(); }
    else {
      gsap.to(icon, { rotation: 0, duration: 0.35, ease: 'expo.out', overwrite: true });
      gsap.to(scrim, { opacity: 0, duration: 0.2, overwrite: true });
      gsap.to(items, { opacity: 0, y: 8, scale: 0.8, duration: 0.16, ease: 'power2.in', stagger: 0.03, overwrite: true, onComplete: done });
    }
    fit();
    if (returnFocus && root.contains(document.activeElement)) btn.focus();
  }
  const toggle = () => (isOpen ? close() : open());
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    const to = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (to >= items.length) btn.focus();
    else items[(to + items.length) % items.length].focus();
  }

  const onBtn = () => { if (menu) (isOpen ? close() : open({ focus: btn.matches(':focus-visible') })); };
  const onItem = e => {
    const b = e.target.closest('button');
    if (!b) return;
    root.dispatchEvent(new CustomEvent('k-fab-select', { bubbles: true, detail: { value: b.value } }));
    opts.onSelect?.(b.value);
    close();
  };
  const onScrim = () => close();
  btn.addEventListener('click', onBtn);
  menu?.addEventListener('click', onItem);
  scrim?.addEventListener('click', onScrim);

  return {
    open, close, toggle, setCompact,
    destroy() {
      close({ returnFocus: false });
      btn.removeEventListener('click', onBtn);
      menu?.removeEventListener('click', onItem);
      scroller?.removeEventListener('scroll', onScroll);
      document.removeEventListener('keydown', onKey);
      gsap.killTweensOf([btn, icon, label, scrim, ...items].filter(Boolean));
      gsap.set([btn, icon, label, ...items].filter(Boolean), { clearProps: 'all' });
      scrim?.remove();
      if (menu) { menu.hidden = false; ['aria-haspopup', 'aria-expanded', 'aria-controls'].forEach(a => btn.removeAttribute(a)); }
    }
  };
}

document.querySelectorAll('[data-k-fab]').forEach(el => initFab(el));
