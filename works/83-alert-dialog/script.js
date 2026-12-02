// ── 試著改這幾個數字 ──
const OPEN = 0.4;          // 對話框打開的秒數（expo.out）
const CLOSE = 0.2;         // 關閉的秒數（power2.in）
const RISE = 16;           // 對話框從下方多少 px 浮上來
const NUDGE = 1.03;        // 點背景時面板彈一下的大小（提示「請選一個」）
const WORD = 'DELETE';     // 要打這個字才能刪除

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const app = document.getElementById('app');
const openBtn = document.getElementById('deleteBtn');
const alertEl = document.getElementById('alert');
const scrim = alertEl.querySelector('.scrim');
const panel = alertEl.querySelector('.panel');
const input = document.getElementById('confirmInput');
const cancelBtn = document.getElementById('cancelBtn');
const confirmBtn = document.getElementById('confirmBtn');
const status = document.getElementById('status');

let isOpen = false, opener = null, tl = null;

// 打對字才能按刪除：用 aria-disabled（不用 disabled）——停用的按鈕拿不到焦點，鍵盤使用者會不知道它在那裡
function sync() {
  const ok = input.value.trim().toUpperCase() === WORD;
  confirmBtn.setAttribute('aria-disabled', !ok);
  return ok;
}

function open({ focus = true } = {}) {
  if (isOpen) return;
  isOpen = true;
  opener = document.activeElement;
  input.value = '';
  sync();
  alertEl.hidden = false;
  app.inert = true; // 後面的頁面：不能點、不能 Tab 到
  // 焦點預設放在「取消」：會刪東西的對話框，按 Enter 不應該直接刪掉
  if (focus) cancelBtn.focus();
  tl?.kill();
  if (reduce) return;
  tl = gsap.timeline()
    .fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' })
    .fromTo(panel, { opacity: 0, y: RISE, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: OPEN, ease: 'expo.out' }, 0);
}

function close(result) {
  if (!isOpen) return;
  isOpen = false;
  app.inert = false;
  if (opener && document.hasFocus()) opener.focus?.({ preventScroll: true });
  const done = () => { alertEl.hidden = true; confirmBtn.classList.remove('is-busy'); gsap.set([panel, scrim], { clearProps: 'all' }); };
  tl?.kill();
  if (reduce) return done();
  tl = gsap.timeline({ onComplete: done })
    .to(panel, { opacity: 0, y: RISE / 2, scale: 0.98, duration: CLOSE, ease: 'power2.in' })
    .to(scrim, { opacity: 0, duration: CLOSE, ease: 'power1.in' }, 0);
}

// 點背景：不關（一定要選一個），面板彈一下、焦點回到「取消」，讓人知道「這裡要先決定」
function nudge() {
  cancelBtn.focus({ preventScroll: true });
  if (reduce) return;
  gsap.fromTo(panel, { scale: NUDGE }, { scale: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' });
}

// 按下刪除：沒打對字就晃一下輸入框並說明；打對了顯示轉圈，「伺服器」回來才關
function confirm() {
  if (!sync()) {
    input.focus();
    if (!reduce) gsap.fromTo(input, { x: 0 }, { keyframes: { x: [-6, 6, -4, 4, 0] }, duration: 0.35, ease: 'none' });
    return;
  }
  confirmBtn.classList.add('is-busy');
  confirmBtn.setAttribute('aria-busy', 'true');
  if (!reduce) gsap.to(confirmBtn.querySelector('.spinner'), { rotation: 360, duration: 0.8, ease: 'none', repeat: -1 });
  gsap.delayedCall(0.7, () => {
    confirmBtn.removeAttribute('aria-busy');
    gsap.killTweensOf(confirmBtn.querySelector('.spinner'));
    close('delete');
    // 結果當下寫好；給一個「復原」，刪錯了還有後路
    status.innerHTML = 'Project deleted. <button type="button">Undo</button>';
    status.querySelector('button').addEventListener('click', () => { status.textContent = 'Restored “Spring campaign”.'; });
    if (!reduce) gsap.fromTo(status, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'expo.out' });
  });
}

// ── 事件 ──
openBtn.addEventListener('click', () => open());
cancelBtn.addEventListener('click', () => close('cancel'));
confirmBtn.addEventListener('click', confirm);
scrim.addEventListener('click', nudge);
input.addEventListener('input', sync);
input.addEventListener('keydown', e => { if (e.key === 'Enter') confirm(); });
document.addEventListener('keydown', e => {
  if (!isOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); close('cancel'); }   // Esc＝取消（不是確認）
  // Tab 鎖在對話框裡：最後一個往後跳回第一個，第一個往前跳到最後一個
  if (e.key === 'Tab') {
    const list = [input, cancelBtn, confirmBtn];
    const i = list.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); list.at(-1).focus(); }
    else if (!e.shiftKey && i === list.length - 1) { e.preventDefault(); list[0].focus(); }
  }
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 不呼叫 focus()：示範時焦點留在作品頁
  gsap.delayedCall(0.4, () => open({ focus: false }));
  gsap.delayedCall(1.1, () => { if (!reduce) gsap.fromTo(panel, { scale: NUDGE }, { scale: 1, duration: 0.5, ease: 'expo.out' }); }); // 點背景：彈一下
  [...WORD].forEach((ch, i) => gsap.delayedCall(1.6 + i * 0.08, () => { input.value += ch; sync(); })); // 打 DELETE：刪除按鈕亮起來
  gsap.delayedCall(2.9, confirm);                                                                     // 按刪除：轉圈 → 關閉
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
