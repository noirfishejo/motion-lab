// 步驟條：進度線長到目前這一步，完成的圓點填色、數字換成勾，新的一步彈一下
// 狀態（is-done、aria-current）在按下的當下就設好，不放進動畫的回呼裡：動畫被打斷時狀態也不會錯
//
// 用法：initStepper(root, { start, finishLabel, onChange })；有 data-k-stepper 的會自動初始化
// 裡面 data-k-back／data-k-next 的按鈕會自動接上；回傳 { go(index), next(), back(), destroy() }
function initStepper(root, options = {}) {
  const opts = { start: 0, finishLabel: root.dataset.finish, ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const steps = [...root.querySelectorAll('.k-step')];
  const fill = root.querySelector('.k-fill');
  const backBtn = root.querySelector('[data-k-back]');
  const nextBtn = root.querySelector('[data-k-next]');
  const nextLabel = nextBtn?.textContent;
  let index = -1;

  function go(to, animate = true) {
    to = Math.max(0, Math.min(steps.length - 1, to));
    const forward = to > index;
    index = to;
    steps.forEach((s, i) => {
      const done = i < index;
      s.classList.toggle('is-done', done);
      s.querySelector('.k-sr').textContent = done ? ', completed' : '';
      if (i === index) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
      // 數字和勾疊在同一格：完成時勾出現、數字淡掉
      const d = animate && !reduce ? 0.2 : 0;
      gsap.to(s.querySelector('.k-num'), { opacity: done ? 0 : 1, duration: d, overwrite: true });
      gsap.to(s.querySelector('.k-dot i'), { opacity: done ? 1 : 0, duration: d, overwrite: true });
    });
    if (backBtn) backBtn.disabled = index === 0;
    if (nextBtn) {
      nextBtn.disabled = index === steps.length - 1;
      if (opts.finishLabel) nextBtn.textContent = index === steps.length - 2 ? opts.finishLabel : nextLabel;
    }
    const progress = index / (steps.length - 1);
    if (!animate || reduce) gsap.set(fill, { scaleX: progress });
    else {
      gsap.to(fill, { scaleX: progress, duration: 0.7, ease: 'expo.out', overwrite: true });
      // 往前走：新的圓點等線快到時彈一下（immediateRender: false → 輪到它才從 0.6 開始，不會一按就先縮小）
      if (forward) gsap.fromTo(steps[index].querySelector('.k-dot'), { scale: 0.6 }, { scale: 1, duration: 0.6, ease: 'back.out(3)', delay: 0.2, immediateRender: false });
    }
    if (animate) opts.onChange?.(index);
  }

  const next = () => go(index + 1), back = () => go(index - 1);
  nextBtn?.addEventListener('click', next);
  backBtn?.addEventListener('click', back);
  go(opts.start, false);
  return { go, next, back, destroy() { nextBtn?.removeEventListener('click', next); backBtn?.removeEventListener('click', back); } };
}

document.querySelectorAll('[data-k-stepper]').forEach(el => initStepper(el));
