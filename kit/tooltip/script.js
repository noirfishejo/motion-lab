// 提示框
// · 第一次要停 0.45 秒才出現（滑鼠只是經過時不會閃出來）
// · 剛看過提示的 0.4 秒內移到別的按鈕：不用再等，提示框直接滑過去（瀏覽工具列時很順）
// · 鍵盤聚焦立刻顯示；Esc 關閉；觸控不顯示（手指點下去就是要按它，提示只會擋住）
// · 預設在上方；上面放不下就翻到下方，左右不超出畫面
// Motion Lab 網站本身的提示框也是用這一份（js/interactions.js 載入這個檔案），規範只維護一份
//
// 用法：initTooltips(root, { delay, grace, gap, edge, side })；有 data-k-tooltips 的範圍會自動初始化
// side：'top'（預設）或 'bottom'，放不下時自動翻到另一邊
// root 裡每個有 data-tip 的元素共用一個提示框；回傳 { hide(), destroy() }
let kTipCount = 0;
function initTooltips(root, options = {}) {
  const opts = { delay: 0.45, grace: 0.4, gap: 8, edge: 8, side: 'top', ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 提示框 fixed 放在 body 最外層：不會被有 overflow 的容器切掉
  const tip = document.createElement('div');
  tip.className = 'k-tip';
  tip.id = `k-tip-${++kTipCount}`;
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.append(tip);
  let current = null, open = false, closedAt = -Infinity, wait;

  // 位置：照 side 放；那一邊放不下就翻到另一邊；左右夾在畫面裡（靠邊的按鈕提示框不會被切掉）
  function place(target, slide) {
    const r = target.getBoundingClientRect();
    tip.textContent = target.dataset.tip;
    const w = tip.offsetWidth, h = tip.offsetHeight, m = opts.edge;
    const above = r.top - opts.gap - h, below = r.bottom + opts.gap;
    const fitsAbove = above >= m, fitsBelow = below + h <= innerHeight - m;
    const down = opts.side === 'bottom' ? (fitsBelow || !fitsAbove) : (!fitsAbove && fitsBelow);
    const x = Math.round(gsap.utils.clamp(m, Math.max(m, innerWidth - w - m), r.left + r.width / 2 - w / 2));
    const y = Math.round(down ? below : above);
    tip.dataset.side = down ? 'bottom' : 'top';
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
      if (!target.isConnected || !target.dataset.tip) return;
      open = true; tip.hidden = false; place(target, false);
      // 從按鈕那一側 4px 浮到定位、淡入（在上方的往上浮，翻到下方的往下浮）
      const y = gsap.getProperty(tip, 'y');
      if (!reduce) gsap.fromTo(tip, { opacity: 0, y: y + (tip.dataset.side === 'top' ? 4 : -4) }, { opacity: 1, y, duration: 0.3, ease: 'expo.out', overwrite: 'auto' });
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
    pointerover: e => { if (e.pointerType !== 'mouse') return; const t = target(e); if (t && t !== current) show(t, false); },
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
