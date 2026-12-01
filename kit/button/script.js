// 非同步按鈕：按下 → Saving（轉圈）→ Saved（打勾）→ 回到原狀
// 舊的字往上捲走、新的字從下面捲上來，只動 yPercent 和透明度
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const btn = document.querySelector('.k-async');
const status = document.querySelector('.k-status');
const faces = { idle: btn.querySelector('.k-face-idle'), busy: btn.querySelector('.k-face-busy'), done: btn.querySelector('.k-face-done') };
let state = 'idle';
gsap.set([faces.busy, faces.done], { yPercent: 110, opacity: 0 });
const spin = gsap.to('.k-spin', { rotation: 360, duration: 0.8, ease: 'none', repeat: -1, paused: true });

function show(name) {
  const from = faces[state], to = faces[name];
  state = name;
  Object.values(faces).forEach(f => f.setAttribute('aria-hidden', f !== to));
  if (reduce) { gsap.set(from, { opacity: 0 }); gsap.set(to, { yPercent: 0, opacity: 1 }); return; }
  gsap.to(from, { yPercent: -110, opacity: 0, duration: 0.35, ease: 'expo.out', overwrite: true });
  gsap.fromTo(to, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'expo.out', overwrite: true });
}

btn.addEventListener('click', () => {
  if (state !== 'idle') return;
  btn.setAttribute('aria-busy', 'true');
  show('busy'); spin.play();
  // 這裡換成真的送出（fetch…）；成功後呼叫下面這段
  gsap.delayedCall(1.2, () => {
    spin.pause(); btn.removeAttribute('aria-busy');
    show('done'); status.textContent = 'Changes saved';
    gsap.delayedCall(1.6, () => { show('idle'); status.textContent = ''; });
  });
});
