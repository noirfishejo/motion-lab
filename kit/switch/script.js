// 開關：滑塊滑到另一邊，出發時先往前伸長再縮回（像被拉過去），位置和伸縮交給 GSAP
// （滑塊的 transform 不寫 CSS transition：會和 GSAP 搶同一個屬性）
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TRAVEL = 20;

document.querySelectorAll('.k-switch').forEach(sw => {
  const thumb = sw.querySelector('.k-thumb');
  const place = animate => {
    const on = sw.getAttribute('aria-checked') === 'true';
    if (!animate || reduce) return gsap.set(thumb, { x: on ? TRAVEL : 0 });
    gsap.to(thumb, { x: on ? TRAVEL : 0, duration: 0.45, ease: 'expo.out', overwrite: true });
    // 伸長的那一邊朝著要去的方向（從後面那一邊撐開）
    gsap.fromTo(thumb, { scaleX: 1.5, transformOrigin: on ? '0% 50%' : '100% 50%' }, { scaleX: 1, duration: 0.4, ease: 'expo.out' });
  };
  place(false);
  sw.addEventListener('click', () => {
    sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') !== 'true');
    place(true);
  });
});
