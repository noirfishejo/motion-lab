// 提示框
// · 第一次要停 0.45 秒才出現（滑鼠只是經過時不會閃出來）
// · 剛看過提示的 0.4 秒內移到別的按鈕：不用再等，提示框直接滑過去（瀏覽工具列時很順）
// · 鍵盤聚焦立刻顯示；Esc 關閉
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DELAY = 0.45, GRACE = 0.4, GAP = 8;
const tip = document.getElementById('k-tip');
let current = null, open = false, closedAt = -Infinity, wait;

function place(target, slide) {
  const r = target.getBoundingClientRect();
  tip.textContent = target.dataset.tip;
  const x = Math.round(r.left + r.width / 2 - tip.offsetWidth / 2);
  const y = Math.round(r.top - tip.offsetHeight - GAP);
  if (slide && !reduce) gsap.to(tip, { x, y, duration: 0.35, ease: 'expo.out', overwrite: 'auto' });
  else gsap.set(tip, { x, y });
}

function show(target, immediate) {
  wait?.kill();
  current = target;
  target.setAttribute('aria-describedby', 'k-tip');
  if (open) return place(target, true);                       // 已經打開：滑過去
  const go = () => {
    open = true; tip.hidden = false; place(target, false);
    // 從下方 4px 往上浮到定位、淡入（提示框在按鈕上方，往上像是從按鈕冒出來）
    const y = gsap.getProperty(tip, 'y');
    if (!reduce) gsap.fromTo(tip, { opacity: 0, y: y + 4 }, { opacity: 1, y, duration: 0.3, ease: 'expo.out' });
  };
  const recent = gsap.ticker.time - closedAt < GRACE;          // 剛關掉：不用再等
  if (immediate || recent) go(); else wait = gsap.delayedCall(DELAY, go);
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

document.querySelectorAll('[data-tip]').forEach(el => {
  el.addEventListener('pointerenter', () => show(el, false));
  el.addEventListener('pointerleave', hide);
  el.addEventListener('focus', () => { if (el.matches(':focus-visible')) show(el, true); });
  el.addEventListener('blur', hide);
  el.addEventListener('pointerdown', hide); // 點下去就是要用它了，提示不用再擋著
});
addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
addEventListener('scroll', hide, { passive: true });
