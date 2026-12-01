// 步驟條：進度線長到目前這一步，完成的圓點填色、數字換成勾，新的這一步彈一下
// 狀態（is-done、aria-current）在按下的當下就設好，不放進動畫的回呼裡：動畫被打斷時狀態也不會錯
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const steps = [...document.querySelectorAll('.k-step')];
const fill = document.querySelector('.k-fill');
const back = document.querySelector('.k-back');
const next = document.querySelector('.k-next');
let index = 0;

function go(to) {
  const dir = Math.sign(to - index);
  index = to;
  steps.forEach((s, i) => {
    const done = i < index;
    s.classList.toggle('is-done', done);
    s.querySelector('.k-sr').textContent = done ? ', completed' : '';
    if (i === index) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
    // 數字和勾疊在同一格：完成時勾出現、數字淡掉
    gsap.to(s.querySelector('.k-num'), { opacity: done ? 0 : 1, duration: reduce ? 0 : 0.2, overwrite: true });
    gsap.to(s.querySelector('.k-dot i'), { opacity: done ? 1 : 0, duration: reduce ? 0 : 0.2, overwrite: true });
  });
  back.disabled = index === 0;
  next.disabled = index === steps.length - 1;
  next.textContent = index === steps.length - 2 ? 'Place order' : 'Continue';

  const progress = index / (steps.length - 1);
  if (reduce) return gsap.set(fill, { scaleX: progress });
  gsap.to(fill, { scaleX: progress, duration: 0.7, ease: 'expo.out', overwrite: true });
  // 往前走：新的圓點等線快到時彈一下（immediateRender: false → 輪到它才從 0.6 開始，不會一按就先縮小）
  if (dir > 0) gsap.fromTo(steps[index].querySelector('.k-dot'), { scale: 0.6 }, { scale: 1, duration: 0.6, ease: 'back.out(3)', delay: 0.2, immediateRender: false });
}

next.addEventListener('click', () => index < steps.length - 1 && go(index + 1));
back.addEventListener('click', () => index > 0 && go(index - 1));
