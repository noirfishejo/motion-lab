// 數量增減：按＋舊數字往上滑出、新數字從下面進來，按－反過來（方向和數字變化一致）；0.45 秒 expo 快出
// 超過上限不把＋停用（按不下去又不知道為什麼），改成整組左右晃一下、顯示原因；輸入框可以直接打字
//
// 用法：initNumberStepper(root, { min, max, step, value, maxMessage, onChange })；有 data-k-number-stepper 的會自動初始化
// data-min、data-max、data-step、data-value、data-max-message 可以覆蓋預設值；裡面 data-k-dec／data-k-inc 的按鈕自動接上
// 回傳 { set(value), get(), increment(), decrement(), destroy() }；onChange(value) 在數字改變後呼叫
function initNumberStepper(root, options = {}) {
  const d = root.dataset;
  const num = (v, fallback) => (v === undefined || v === '' ? fallback : Number(v));
  const opts = {
    min: num(d.min, 0), max: num(d.max, Infinity), step: num(d.step, 1), value: num(d.value, undefined),
    maxMessage: d.maxMessage ?? 'Only {max} available', ...options
  };
  const { min, max, step } = opts;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const control = root.querySelector('.k-qty-control');
  const win = root.querySelector('.k-qty-window');
  const input = root.querySelector('.k-qty-input');
  const dec = root.querySelector('[data-k-dec]');
  const inc = root.querySelector('[data-k-inc]');
  const msg = root.querySelector('.k-qty-msg');

  const decimals = (String(step).split('.')[1] || '').length;
  const clean = v => Number(gsap.utils.clamp(min, max, Math.round((v - min) / step) * step + min).toFixed(decimals));
  let value = clean(opts.value ?? num(input.value, min));

  // 讀屏用的即時通知：按＋－時焦點在按鈕上，輸入框的數字換了讀屏不會知道，要另外唸
  const live = document.createElement('span');
  live.className = 'k-qty-live';
  live.setAttribute('aria-live', 'polite');
  root.append(live);

  // 輸入框當作 spinbutton：聚焦時 ↑／↓ 加減，讀屏會唸目前數值和範圍
  input.setAttribute('role', 'spinbutton');
  input.autocomplete = 'off';
  input.setAttribute('aria-valuemin', min);
  if (Number.isFinite(max)) input.setAttribute('aria-valuemax', max);

  function write() {
    input.value = value;
    input.setAttribute('aria-valuenow', value);
    dec?.setAttribute('aria-disabled', value <= min);
  }

  // 數字交換：舊數字複製成一個影子滑出去，輸入框本身從另一邊滑進來
  const ghosts = new Set();
  function roll(old, dir) {
    const ghost = document.createElement('span');
    ghost.className = 'k-qty-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.textContent = old;
    win.append(ghost);
    ghosts.add(ghost);
    gsap.to(ghost, { yPercent: -100 * dir, opacity: 0, duration: 0.45, ease: 'expo.out', onComplete: () => { ghost.remove(); ghosts.delete(ghost); } });
    gsap.fromTo(input, { yPercent: 100 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'expo.out', overwrite: true });
  }

  function say(text) { if (msg) msg.textContent = text; }
  // 到上限：整組左右晃（幅度越來越小，ease: 'none' 每段等速，像搖頭），說明從下面 6px 淡入
  function refuse(text) {
    say(text);
    if (reduce) return;
    gsap.fromTo(control, { x: 0 }, { keyframes: { x: [0, -6, 6, -4, 4, 0] }, duration: 0.4, ease: 'none', overwrite: true });
    if (msg) gsap.fromTo(msg, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'expo.out', overwrite: true });
  }

  // animate：按鈕、鍵盤、程式改的要捲動；自己打字的不捲（打的字已經在畫面上了）
  function set(v, animate = true) {
    v = clean(Number(v));
    if (Number.isNaN(v) || v === value) { write(); return value; }
    const dir = v > value ? 1 : -1;
    const old = value;
    value = v;
    write(); // 數值、aria 當下就換好
    say('');
    live.textContent = `${v}`;
    if (animate && !reduce) roll(old, dir);
    opts.onChange?.(v);
    return value;
  }
  function stepBy(n) {
    commitTyped();
    const next = value + n * step;
    // 一次跳好幾格（PageUp／PageDown）跳過頭：先停在上下限；已經在上限再按才拒絕
    if (next > max) return value < max && Math.abs(n) > 1 ? set(max) : refuse(opts.maxMessage.replace('{max}', max));
    if (next < min) return value > min && Math.abs(n) > 1 ? set(min) : undefined;
    set(next);
  }
  // 打字：只留數字（範圍可以是負的、step 有小數時才留 - 和 .），離開或按 Enter 才確認
  function commitTyped() {
    const typed = input.value.trim();
    if (typed === String(value)) return;
    const n = Number(typed);
    if (typed === '' || Number.isNaN(n)) return write(); // 打的不是數字：還原
    if (n > max) { set(max, false); refuse(opts.maxMessage.replace('{max}', max)); return; }
    set(n, false);
  }

  const onDec = () => stepBy(-1);
  const onInc = () => stepBy(1);
  const allowed = new RegExp(`[^\\d${min < 0 ? '-' : ''}${decimals ? '.' : ''}]`, 'g');
  const onInput = () => { input.value = input.value.replace(allowed, ''); };
  const onKey = e => {
    const map = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    if (e.key in map) { e.preventDefault(); stepBy(map[e.key]); }
    else if (e.key === 'Home') { e.preventDefault(); set(min); }
    else if (e.key === 'End' && Number.isFinite(max)) { e.preventDefault(); set(max); }
    else if (e.key === 'Enter') commitTyped();
  };
  dec?.addEventListener('click', onDec);
  inc?.addEventListener('click', onInc);
  input.addEventListener('input', onInput);
  input.addEventListener('change', commitTyped);
  input.addEventListener('keydown', onKey);
  write();

  return {
    set: v => set(v),
    get: () => value,
    increment: () => stepBy(1),
    decrement: () => stepBy(-1),
    destroy() {
      dec?.removeEventListener('click', onDec);
      inc?.removeEventListener('click', onInc);
      input.removeEventListener('input', onInput);
      input.removeEventListener('change', commitTyped);
      input.removeEventListener('keydown', onKey);
      gsap.killTweensOf([input, control, msg, ...ghosts].filter(Boolean));
      ghosts.forEach(g => g.remove());
      live.remove();
      gsap.set(input, { clearProps: 'transform,opacity' });
    }
  };
}

document.querySelectorAll('[data-k-number-stepper]').forEach(el => initNumberStepper(el));
