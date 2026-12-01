// 進度環：圓環補間 stroke-dashoffset 畫出百分比，中間的數字跟著跑；到 100% 時百分比淡出、勾彈出來，環和勾換成成功色
// 圓環用 pathLength="100"：圓周當成 100 單位，dashoffset＝100 − 百分比，不用量圓周、換大小也不用改程式
// 進度值補間在一個物件上（{ v }），每一格同時畫環和數字：兩者永遠對得上
//
// 用法：initProgressRing(el, { value, duration, onChange, onComplete })；有 data-k-progress-ring 的會自動初始化
//   data-value="40"：起始百分比；el 上寫 aria-label（例如 "Upload progress"），role 和 aria-value* 由程式補上
// 回傳 { set(value), get(), destroy() }；onChange(value) 在 set() 時呼叫，onComplete() 在跑到 100% 時呼叫
// 需要：GSAP 核心＋Phosphor Light（勾）
function initProgressRing(el, options = {}) {
  const opts = { value: Number(el.dataset.value ?? 0), duration: 0.6, ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 產生圓環（底圈＋進度）、百分比、完成的勾；整個元件是一個 progressbar，裡面的東西讀屏不用唸
  el.innerHTML = `
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle class="k-ring-track" cx="24" cy="24" r="20" pathLength="100"/>
      <circle class="k-ring-bar" cx="24" cy="24" r="20" pathLength="100"/>
    </svg>
    <span class="k-ring-pct" aria-hidden="true">0%</span>
    <i class="ph-light ph-check k-ring-check" aria-hidden="true"></i>`;
  const bar = el.querySelector('.k-ring-bar');
  const pct = el.querySelector('.k-ring-pct');
  const check = el.querySelector('.k-ring-check');
  el.setAttribute('role', 'progressbar');
  el.setAttribute('aria-valuemin', 0);
  el.setAttribute('aria-valuemax', 100);

  const state = { v: 0 };   // 畫面上的值（補間中）
  let value = 0;            // 目標值（狀態）
  let tl = null;
  const draw = () => {
    gsap.set(bar, { strokeDashoffset: 100 - state.v });
    pct.textContent = `${Math.round(state.v)}%`;
  };

  function set(to, animate = true) {
    to = Math.max(0, Math.min(100, Number(to) || 0));
    const wasDone = value === 100;
    value = to;
    const done = to === 100;
    // 狀態當下就設好：讀屏讀到的值、成功色的 class 不等動畫
    el.setAttribute('aria-valuenow', Math.round(to));
    el.classList.toggle('is-done', done);
    tl?.kill();

    if (!animate || reduce) {
      state.v = to; draw();
      gsap.set(pct, { opacity: done ? 0 : 1, scale: 1 });
      gsap.set(check, { opacity: done ? 1 : 0, scale: 1 });
    } else {
      tl = gsap.timeline();
      // 從完成回到進行中（例如再上傳一次）：勾先收掉、百分比回來
      if (wasDone && !done) tl.to(check, { opacity: 0, scale: 0.4, duration: 0.2 }).to(pct, { opacity: 1, scale: 1, duration: 0.2 }, 0);
      tl.to(state, { v: to, duration: opts.duration, ease: 'expo.out', onUpdate: draw }, 0);
      // 跑到 100%：百分比縮小淡出，勾彈出來（back.out 有一點點過頭，像「蓋章」）
      if (done) tl.to(pct, { opacity: 0, scale: 0.6, duration: 0.2 })
        .fromTo(check, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(3)' }, '-=0.05');
    }
    if (animate) opts.onChange?.(to);
    if (done && !wasDone) opts.onComplete?.();
  }

  set(opts.value, false);
  return { set: v => set(v), get: () => value, destroy() { tl?.kill(); el.replaceChildren(); } };
}

document.querySelectorAll('[data-k-progress-ring]').forEach(el => initProgressRing(el));

// 示範：按 Upload 跑一次假的上傳（每一段進度、間隔故意不等，比較像真實網路）
// 這個示範要接狀態文字，所以自己呼叫 initProgressRing() 拿到 set()（不用 data-k-progress-ring 自動初始化）
document.querySelectorAll('.k-upload').forEach(card => {
  const status = card.querySelector('.k-upload-status');
  const btn = card.querySelector('.k-upload-btn');
  const ring = initProgressRing(card.querySelector('.k-ring'), {
    onComplete: () => { status.textContent = 'Uploaded · 4.2 MB'; btn.disabled = false; }
  });
  let steps;
  btn.addEventListener('click', () => {
    btn.disabled = true;
    status.textContent = 'Uploading…';
    ring.set(0);
    steps?.kill();
    steps = gsap.timeline();
    [[18, 0.5], [42, 0.7], [47, 0.6], [80, 0.8], [100, 0.5]].forEach(([to, wait]) => steps.add(() => ring.set(to), `+=${wait}`));
  });
});
