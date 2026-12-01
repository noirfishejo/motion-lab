// 提示框
// · 第一次要停 0.45 秒才出現（滑鼠只是經過時不會閃出來）
// · 剛看過提示的 0.4 秒內移到別的按鈕：不用再等，提示框直接滑過去（瀏覽工具列時很順）
// · 鍵盤聚焦立刻顯示；Esc 關閉
//
// 用法：initTooltips(root, { delay, grace, gap })；有 data-k-tooltips 的範圍會自動初始化
// root 裡每個有 data-tip 的元素共用一個提示框；回傳 { hide(), destroy() }
let kTipCount = 0;
function initTooltips(root, options = {}) {
  const opts = { delay: 0.45, grace: 0.4, gap: 8, ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 提示框 fixed 放在 body 最外層：不會被有 overflow 的容器切掉
  const tip = document.createElement('div');
  tip.className = 'k-tip';
  tip.id = `k-tip-${++kTipCount}`;
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.append(tip);
  let current = null, open = false, closedAt = -Infinity, wait;

  function place(target, slide) {
    const r = target.getBoundingClientRect();
    tip.textContent = target.dataset.tip;
    const x = Math.round(r.left + r.width / 2 - tip.offsetWidth / 2);
    const y = Math.round(r.top - tip.offsetHeight - opts.gap);
    if (slide && !reduce) gsap.to(tip, { x, y, duration: 0.35, ease: 'expo.out', overwrite: 'auto' });
    else gsap.set(tip, { x, y });
  }
  function show(target, immediate) {
    wait?.kill();
    current?.removeAttribute('aria-describedby');
    current = target;
    target.setAttribute('aria-describedby', tip.id);
    if (open) return place(target, true);                       // 已經打開：滑過去
    const go = () => {
      open = true; tip.hidden = false; place(target, false);
      // 從下方 4px 往上浮到定位、淡入
      const y = gsap.getProperty(tip, 'y');
      if (!reduce) gsap.fromTo(tip, { opacity: 0, y: y + 4 }, { opacity: 1, y, duration: 0.3, ease: 'expo.out' });
    };
    const recent = gsap.ticker.time - closedAt < opts.grace;    // 剛關掉：不用再等
    if (immediate || recent) go(); else wait = gsap.delayedCall(opts.delay, go);
  }
  function hide() {
    wait?.kill();
    current?.removeAttribute('aria-describedby');
    current = null;
    if (!open) return;
    open = false; closedAt = gsap.ticker.time;
    if (reduce) { tip.hidden = true; return; }
    gsap.to(tip, { opacity: 0, duration: 0.15, ease: 'power1.out', overwrite: 'auto', onComplete: () => { if (!open) tip.hidden = true; } });
  }

  // 事件掛在 root 上（事件委派）：之後才加進來的按鈕也有提示
  const target = e => e.target.closest?.('[data-tip]');
  const on = {
    pointerover: e => { const t = target(e); if (t && t !== current) show(t, false); },
    pointerout: e => { const t = target(e); if (t && !t.contains(e.relatedTarget)) hide(); },
    focusin: e => { const t = target(e); if (t?.matches(':focus-visible')) show(t, true); },
    focusout: hide,
    pointerdown: hide // 點下去就是要用它了，提示不用再擋著
  };
  Object.entries(on).forEach(([type, fn]) => root.addEventListener(type, fn));
  const onKey = e => { if (e.key === 'Escape') hide(); };
  addEventListener('keydown', onKey);
  addEventListener('scroll', hide, { passive: true });

  return {
    hide,
    destroy() {
      Object.entries(on).forEach(([type, fn]) => root.removeEventListener(type, fn));
      removeEventListener('keydown', onKey); removeEventListener('scroll', hide);
      tip.remove();
    }
  };
}

document.querySelectorAll('[data-k-tooltips]').forEach(el => initTooltips(el));
