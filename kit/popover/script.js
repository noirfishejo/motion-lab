// 浮層（Popover）與名片（Hover card）：從觸發元素那一側長出來（scale 0.96 → 1、位移 6px 淡入），放不下就翻到另一邊
// · Popover：點擊打開；鍵盤打開時焦點移到浮層裡第一個可聚焦的元素，Esc、點外面關閉，焦點回到按鈕
// · Hover card：滑過停 0.5 秒才出現（只是經過不會閃出來），離開 0.25 秒才收（移到名片上面時不會先關掉）；鍵盤聚焦立刻顯示
// · 靠邊：上下放不下就翻面，左右夾在畫面裡；長出的方向（transform-origin）跟著翻
// · 浮層搬到 body 最外層、fixed 定位：不會被有 overflow 的容器切掉；捲動、改視窗大小時重新對準
//
// 用法：initPopover(root, { hover, side, align, offset, openDelay, closeDelay, onOpen, onClose })；有 data-k-popover 的會自動初始化
//       root 裡放 [data-k-trigger]（觸發元素）和 .k-pop（浮層）；浮層裡 data-k-close 的元素會關閉它
//       data-hover：名片模式；data-side="bottom|top"；data-align="start|center|end"
// 回傳 { open(), close(), toggle(), update(), destroy() }
let kPopCount = 0;
function initPopover(root, options = {}) {
  const d = root.dataset;
  const opts = {
    hover: root.hasAttribute('data-hover'), side: d.side || 'bottom', align: d.align || 'center',
    offset: 8, margin: 8, openDelay: 0.5, closeDelay: 0.25, ...options
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trigger = root.querySelector('[data-k-trigger]');
  const pop = root.querySelector('.k-pop');
  const uid = `k-pop-${++kPopCount}`;
  pop.id ||= uid;
  if (opts.hover) {
    // 名片是補充說明：觸發元素用 aria-describedby 指向它（讀屏會在名稱後面唸出來），不搶焦點
    trigger.setAttribute('aria-describedby', pop.id);
  } else {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', pop.id);
    pop.tabIndex = -1;
  }
  // 搬到 body 最外層：祖先有 transform 或 overflow: hidden 時，fixed 會跑掉或被切掉（destroy 時放回去）
  const home = { parent: pop.parentNode, next: pop.nextSibling };
  document.body.append(pop);

  let isOpen = false, timer = null, side = opts.side;

  // 放在觸發元素旁邊：先照 side 放，放不下翻面；左右照 align 對齊，再夾在畫面裡
  function place() {
    const r = trigger.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, m = opts.margin;
    const below = r.bottom + opts.offset, above = r.top - opts.offset - h;
    const fitsBelow = below + h <= innerHeight - m, fitsAbove = above >= m;
    side = opts.side === 'top' ? (fitsAbove || !fitsBelow ? 'top' : 'bottom') : (fitsBelow || !fitsAbove ? 'bottom' : 'top');
    let x = opts.align === 'start' ? r.left : opts.align === 'end' ? r.right - w : r.left + r.width / 2 - w / 2;
    x = gsap.utils.clamp(m, Math.max(m, innerWidth - w - m), x);
    const y = side === 'bottom' ? below : above;
    // 長出的位置：觸發元素中線落在浮層上的哪裡（夾在浮層裡），上下看翻到哪一邊
    const ox = gsap.utils.clamp(0, w, r.left + r.width / 2 - x);
    gsap.set(pop, { x: Math.round(x), y: Math.round(y), transformOrigin: `${ox}px ${side === 'bottom' ? 0 : h}px` });
  }

  function open({ focus = false } = {}) {
    clearTimeout(timer);
    if (isOpen) return;
    isOpen = true;
    pop.classList.add('is-open');
    if (!opts.hover) trigger.setAttribute('aria-expanded', 'true');
    gsap.killTweensOf(pop);
    gsap.set(pop, { clearProps: 'opacity,scale' });
    place();
    opts.onOpen?.();
    if (focus) (pop.querySelector('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])') || pop).focus({ preventScroll: true });
    if (reduce) return;
    const y = gsap.getProperty(pop, 'y');
    gsap.fromTo(pop, { opacity: 0, scale: 0.96, y: y + (side === 'bottom' ? -6 : 6) }, { opacity: 1, scale: 1, y, duration: 0.3, ease: 'expo.out' });
  }

  function close({ returnFocus = false } = {}) {
    clearTimeout(timer);
    if (!isOpen) return;
    isOpen = false;
    if (!opts.hover) trigger.setAttribute('aria-expanded', 'false'); // 狀態當下就改，不等動畫
    if (returnFocus) trigger.focus({ preventScroll: true });
    opts.onClose?.();
    const done = () => pop.classList.remove('is-open');
    if (reduce) return done();
    // 離場 0.15 秒 power2.in，只縮到 0.98：收起來要快
    gsap.to(pop, { opacity: 0, scale: 0.98, duration: 0.15, ease: 'power2.in', overwrite: true, onComplete: done });
  }
  const toggle = () => (isOpen ? close() : open());
  const later = (fn, s) => { clearTimeout(timer); timer = setTimeout(fn, s * 1000); };

  // ── 名片：滑過停一下才開、離開等一下才收；滑到名片上面也算「還在」 ──
  const onEnter = e => { if (e.pointerType === 'mouse') (isOpen ? clearTimeout(timer) : later(open, opts.openDelay)); };
  const onLeave = e => { if (e.pointerType === 'mouse') later(close, opts.closeDelay); };
  const onFocusIn = () => { if (trigger.matches(':focus-visible')) open(); };
  const onFocusOut = () => close();
  // ── 浮層：點擊開關；鍵盤按的（detail 0）打開時焦點進到浮層裡 ──
  const onClick = e => { if (isOpen) close(); else open({ focus: e.detail === 0 }); };
  const onOutside = e => { if (isOpen && !pop.contains(e.target) && !trigger.contains(e.target)) close(); };
  const onPopClick = e => { if (e.target.closest('[data-k-close]')) close({ returnFocus: true }); };
  // 焦點離開浮層（Tab 出去）：順手關掉；浮層在 body 最後面，不關的話會一直開著
  const onPopOut = e => { if (isOpen && !pop.contains(e.relatedTarget) && e.relatedTarget !== trigger) close(); };
  const onKey = e => { if (e.key === 'Escape' && isOpen) { e.preventDefault(); close({ returnFocus: !opts.hover }); } };
  // 捲動、改視窗大小：浮層是 fixed 的，重新對準觸發元素（不關掉：正在看的東西不應該突然不見）
  const onReflow = () => { if (isOpen) place(); };

  if (opts.hover) {
    [trigger, pop].forEach(el => { el.addEventListener('pointerenter', onEnter); el.addEventListener('pointerleave', onLeave); });
    trigger.addEventListener('focusin', onFocusIn);
    trigger.addEventListener('focusout', onFocusOut);
  } else {
    trigger.addEventListener('click', onClick);
    document.addEventListener('pointerdown', onOutside);
    pop.addEventListener('click', onPopClick);
    pop.addEventListener('focusout', onPopOut);
  }
  document.addEventListener('keydown', onKey);
  addEventListener('scroll', onReflow, { capture: true, passive: true });
  addEventListener('resize', onReflow);

  return {
    open: () => open(), close: () => close(), toggle, update: place,
    destroy() {
      clearTimeout(timer);
      [trigger, pop].forEach(el => { el.removeEventListener('pointerenter', onEnter); el.removeEventListener('pointerleave', onLeave); });
      trigger.removeEventListener('focusin', onFocusIn);
      trigger.removeEventListener('focusout', onFocusOut);
      trigger.removeEventListener('click', onClick);
      document.removeEventListener('pointerdown', onOutside);
      pop.removeEventListener('click', onPopClick);
      pop.removeEventListener('focusout', onPopOut);
      document.removeEventListener('keydown', onKey);
      removeEventListener('scroll', onReflow, { capture: true });
      removeEventListener('resize', onReflow);
      gsap.killTweensOf(pop);
      gsap.set(pop, { clearProps: 'all' });
      pop.classList.remove('is-open');
      home.parent.insertBefore(pop, home.next); // 放回原本的位置
    }
  };
}

document.querySelectorAll('[data-k-popover]').forEach(el => initPopover(el));
