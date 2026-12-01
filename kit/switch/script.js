// 開關：滑塊滑到另一邊，出發時先往前伸長再縮回（像被拉過去），位置和伸縮交給 GSAP
// （滑塊的 transform 不寫 CSS transition：會和 GSAP 搶同一個屬性）
//
// 用法：initSwitch(button, { onChange })；有 data-k-switch 的會自動初始化
// 回傳 { set(on), get(), destroy() }：可以從程式切換，onChange(on) 在使用者或程式切換後呼叫
function initSwitch(sw, options = {}) {
  const opts = { travel: 20, ...options }; // travel：滑塊移動距離（軌道寬 − 邊框 − 左右留白 − 滑塊寬）
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const thumb = sw.querySelector('.k-thumb');
  const get = () => sw.getAttribute('aria-checked') === 'true';

  function place(animate) {
    const on = get();
    if (!animate || reduce) return gsap.set(thumb, { x: on ? opts.travel : 0 });
    gsap.to(thumb, { x: on ? opts.travel : 0, duration: 0.45, ease: 'expo.out', overwrite: true });
    // 伸長的那一邊朝著要去的方向（從後面那一邊撐開）
    gsap.fromTo(thumb, { scaleX: 1.5, transformOrigin: on ? '0% 50%' : '100% 50%' }, { scaleX: 1, duration: 0.4, ease: 'expo.out' });
  }
  function set(on, animate = true) {
    if (on === get()) return;
    sw.setAttribute('aria-checked', on);
    place(animate);
    opts.onChange?.(on);
  }
  const onClick = () => set(!get());
  sw.addEventListener('click', onClick);
  place(false);
  return { set, get, destroy: () => { sw.removeEventListener('click', onClick); gsap.killTweensOf(thumb); } };
}

document.querySelectorAll('[data-k-switch]').forEach(el => initSwitch(el));
