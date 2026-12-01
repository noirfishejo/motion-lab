// 非同步按鈕：按下 → 處理中（轉圈）→ 完成（打勾）→ 回到原狀
// 舊的字往上捲走、新的字從下面捲上來，只動 yPercent 和透明度
//
// 用法：initAsyncButton(button, { action, doneMessage, hold })
// action：按下時要做的事，回傳 Promise（例如 fetch）；成功顯示完成、失敗回到原狀
// 回傳 { run(), destroy() }
function initAsyncButton(btn, options = {}) {
  const opts = { action: () => new Promise(r => setTimeout(r, 1200)), doneMessage: 'Changes saved', hold: 1.6, ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const faces = { idle: btn.querySelector('.k-face-idle'), busy: btn.querySelector('.k-face-busy'), done: btn.querySelector('.k-face-done') };
  // 讀屏用的狀態文字：找按鈕後面的 role="status"，沒有就自己加一個
  let status = btn.parentElement.parentElement.querySelector('.k-status');
  if (!status) { status = document.createElement('p'); status.className = 'k-status'; status.setAttribute('role', 'status'); btn.after(status); }
  const spin = gsap.to(btn.querySelector('.k-spin'), { rotation: 360, duration: 0.8, ease: 'none', repeat: -1, paused: true });
  let state = 'idle';
  gsap.set([faces.busy, faces.done], { yPercent: 110, opacity: 0 });

  function show(name) {
    const from = faces[state], to = faces[name];
    state = name;
    Object.values(faces).forEach(f => f.setAttribute('aria-hidden', f !== to));
    if (reduce) { gsap.set(from, { opacity: 0 }); gsap.set(to, { yPercent: 0, opacity: 1 }); return; }
    gsap.to(from, { yPercent: -110, opacity: 0, duration: 0.35, ease: 'expo.out', overwrite: true });
    gsap.fromTo(to, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'expo.out', overwrite: true });
  }

  async function run() {
    if (state !== 'idle') return;
    btn.setAttribute('aria-busy', 'true');
    show('busy'); spin.play();
    try {
      await opts.action();
      show('done'); status.textContent = opts.doneMessage;
      gsap.delayedCall(opts.hold, () => { show('idle'); status.textContent = ''; });
    } catch {
      show('idle'); // 失敗：回到原狀，錯誤訊息交給表單或 Toast
    } finally {
      spin.pause(); btn.removeAttribute('aria-busy');
    }
  }
  btn.addEventListener('click', run);
  return { run, destroy() { btn.removeEventListener('click', run); spin.kill(); } };
}

document.querySelectorAll('[data-k-async]').forEach(el => initAsyncButton(el));
