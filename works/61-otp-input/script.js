// ── 試著改這幾個數字 ──
const CODE = '246810';   // 正確的驗證碼（假資料）
const HOP = 6;           // 輸入時格子往上跳幾 px
const SHAKE = 10;        // 輸錯時左右搖幾 px
const EASE = 'expo.out';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const otp = document.querySelector('.otp');
const input = document.querySelector('.otp-input');
const cells = [...document.querySelectorAll('.cell')];
const digits = cells.map(c => c.querySelector('.digit'));
const msg = document.querySelector('.msg');
const resetBtn = document.querySelector('[data-reset]');
const LEN = cells.length;

let shown = '';      // 格子上目前顯示的數字（和 input.value 比對，找出哪幾格變了）
let busy = false;    // 驗證中、清空中：先不接受輸入

// ── 一格填入：數字從下面升上來，格子往上跳一下再落回 ──
function fillCell(i, ch) {
  digits[i].textContent = ch;
  cells[i].classList.add('is-filled');
  if (reduce) return;
  gsap.fromTo(digits[i], { yPercent: 80, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.4, ease: EASE, overwrite: true });
  gsap.fromTo(cells[i], { y: 0 }, { keyframes: { y: [-HOP, 0] }, duration: 0.35, ease: 'power2.out', overwrite: true });
}
// ── 一格刪掉：數字往下沉、淡出 ──
function clearCell(i) {
  cells[i].classList.remove('is-filled');
  if (reduce) { digits[i].textContent = ''; return; }
  gsap.to(digits[i], { yPercent: 80, autoAlpha: 0, duration: 0.2, ease: 'power2.in', overwrite: true,
    onComplete: () => { if (!cells[i].classList.contains('is-filled')) digits[i].textContent = ''; } });
}

// 游標在第幾格：已經填到哪裡的下一格（輸入框沒有焦點時不顯示）
function syncActive() {
  const focused = document.activeElement === input && !input.disabled;
  cells.forEach((c, i) => c.classList.toggle('is-active', focused && i === Math.min(shown.length, LEN - 1)));
}

// ── 輸入：只留數字，和畫面上的比對，變了的格子各自做動畫 ──
function onInput() {
  if (busy) { input.value = shown; return; }
  const value = input.value.replace(/\D/g, '').slice(0, LEN);
  input.value = value;
  if (otp.classList.contains('is-error')) setState('');   // 輸錯後重新打字：紅框先拿掉
  for (let i = 0; i < LEN; i++) {
    if (value[i] !== shown[i]) value[i] ? fillCell(i, value[i]) : clearCell(i);
  }
  shown = value;
  syncActive();
  if (value.length === LEN) verify(value);
}

function setState(kind, text = '') {
  otp.classList.toggle('is-error', kind === 'error');
  otp.classList.toggle('is-success', kind === 'success');
  msg.className = `msg${kind ? ` is-${kind}` : ''}`;
  msg.innerHTML = text ? `<i class="ph-light ${kind === 'success' ? 'ph-check-circle' : 'ph-warning-circle'}" aria-hidden="true"></i><span></span>` : '';
  if (text) msg.querySelector('span').textContent = text;
}

// ── 六格填滿就驗證 ──
function verify(value) {
  busy = true;
  const ok = value === CODE;
  // 狀態 class 當下就換好；動畫只負責「怎麼變過去」
  setState(ok ? 'success' : 'error', ok ? 'Verified. Redirecting…' : 'That code didn’t match. Try again.');
  if (ok) {
    input.disabled = true;
    syncActive();
    if (!reduce) {
      // 對了：六格由左到右波浪跳一下
      gsap.timeline()
        .to(cells, { keyframes: { y: [-HOP * 1.5, 0] }, duration: 0.5, ease: 'power2.out', stagger: 0.06 })
        .from(msg, { y: 6, autoAlpha: 0, duration: 0.4, ease: EASE }, 0.1);
    }
    busy = false;
    return;
  }
  // 錯了：整排左右搖（幅度越來越小），停一下，再從最後一格往前清空
  if (!reduce) {
    gsap.timeline()
      .to(otp, { keyframes: { x: [-SHAKE, SHAKE, -SHAKE * 0.8, SHAKE * 0.6, -SHAKE * 0.3, 0] }, duration: 0.45, ease: 'none' })
      .from(msg, { y: 6, autoAlpha: 0, duration: 0.4, ease: EASE }, 0);
  }
  // 清空用 delayedCall 排在 0.9 秒後（不放進 timeline 的 call：縮圖工具推進時間時 call 可能被跳過）
  gsap.delayedCall(reduce ? 0 : 0.9, () => {
    for (let i = LEN - 1; i >= 0; i--) gsap.delayedCall(reduce ? 0 : (LEN - 1 - i) * 0.05, () => clearCell(i));
    input.value = shown = '';
    busy = false;
    syncActive();
  });
}

function reset() {
  gsap.killTweensOf([...cells, ...digits, otp, msg]);
  busy = false;
  input.disabled = false;
  input.value = shown = '';
  cells.forEach(c => c.classList.remove('is-filled'));
  gsap.set(digits, { yPercent: 0, autoAlpha: 1 });
  gsap.set([...cells, otp], { x: 0, y: 0 });
  digits.forEach(d => { d.textContent = ''; });
  setState('');
  input.focus();
  syncActive();
}

input.addEventListener('input', onInput);
input.addEventListener('focus', syncActive);
input.addEventListener('blur', syncActive);
// 游標永遠放在最後：方向鍵、點中間的格子都不會跑到前面去改（避免跳號）
['keyup', 'click', 'select'].forEach(t => input.addEventListener(t, () => input.setSelectionRange(input.value.length, input.value.length)));
resetBtn.addEventListener('click', reset);

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 先打錯一組（搖、清空），再打對的那組；只改值、不搶焦點
  const typeCode = (code, start) => [...code].forEach((_, i) =>
    gsap.delayedCall(start + i * 0.16, () => { input.value = code.slice(0, i + 1); onInput(); }));
  typeCode('135790', 0.8);
  typeCode(CODE, 3.2);
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
