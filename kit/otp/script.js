// 驗證碼輸入：一格一個 input，打一個字跳到下一格（格子往上跳 6px 再落回）；貼上或簡訊自動填入整串會分到每一格
// 填滿就驗證：錯了整排左右晃、紅框，停 0.9 秒再從最後一格往前清空；對了一圈綠框由左到右依序出現
// 結果的 class、aria 在驗證當下就設好，動畫只負責「怎麼變過去」，被打斷也不會停在錯的狀態
//
// 用法：initOtp(root, { length, code, onComplete, onChange, errorText, successText })；有 data-k-otp 的會自動初始化
// data-length（格數，預設 6）、data-code（示範用的正確碼）、data-error、data-success 可以覆蓋預設值
// onComplete(code) 回傳 true／false（或回傳 true／false 的 Promise，例如去問伺服器）；沒給就和 code 比對
// 回傳 { get(), clear(), focus(), success(text), error(text), destroy() }；onChange(code) 每次格子內容改變時呼叫
let kOtpCount = 0;
function initOtp(root, options = {}) {
  const d = root.dataset;
  const opts = {
    length: Number(d.length || 6), code: d.code,
    errorText: d.error || 'That code didn’t match. Try again.', successText: d.success || 'Verified',
    ...options
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const uid = `k-otp-${++kOtpCount}`;
  const box = root.querySelector('.k-otp-cells');
  const msg = root.querySelector('.k-otp-msg');
  const resetBtn = root.querySelector('[data-k-reset]');

  // 格子：HTML 已經寫了 input 就沿用，沒有就依 length 產生（產生的在 destroy 時移除）
  const made = [];
  let inputs = [...box.querySelectorAll('input')];
  if (!inputs.length) {
    for (let i = 0; i < opts.length; i++) {
      const cell = document.createElement('span');
      cell.className = 'k-otp-cell';
      cell.append(document.createElement('input'));
      box.append(cell);
      made.push(cell);
    }
    inputs = [...box.querySelectorAll('input')];
  }
  const n = inputs.length;
  const cells = inputs.map(input => input.parentElement);
  box.style.setProperty('--k-otp-len', n);
  if (msg) msg.id ||= `${uid}-msg`;
  const rings = cells.map((cell, i) => {
    const input = inputs[i];
    input.type = 'text';
    input.inputMode = 'numeric';
    // 只有第一格標 one-time-code：手機的簡訊自動填入會把整串放進這一格，再由 onInput 分到每一格
    input.autocomplete = i === 0 ? 'one-time-code' : 'off';
    input.setAttribute('aria-label', input.getAttribute('aria-label') || `Digit ${i + 1} of ${n}`);
    if (msg) input.setAttribute('aria-describedby', msg.id);
    let ring = cell.querySelector('.k-otp-ring');
    if (!ring) { ring = document.createElement('span'); ring.className = 'k-otp-ring'; ring.setAttribute('aria-hidden', 'true'); ring.dataset.made = ''; cell.append(ring); }
    return ring;
  });

  const prev = Array(n).fill(''); // 每格上一次的值：判斷「打了新字」還是「貼上一整串」
  let locked = false;   // 驗證中、錯誤停留中、已通過：先不接受輸入
  let pending = null;   // 錯誤後排好的清空（delayedCall），destroy、clear 時要取消
  let destroyed = false;
  const get = () => inputs.map(i => i.value).join('');
  const lock = on => { locked = on; inputs.forEach(i => { i.readOnly = on; }); if (on) root.setAttribute('aria-busy', 'true'); else root.removeAttribute('aria-busy'); };
  const focusAt = i => { const el = inputs[Math.max(0, Math.min(n - 1, i))]; el.focus(); el.select(); };

  function hop(i, delay = 0) {
    if (reduce) return;
    gsap.fromTo(cells[i], { y: -6 }, { y: 0, duration: 0.45, ease: 'expo.out', delay, overwrite: true });
  }
  function put(i, ch, delay) {
    inputs[i].value = ch;
    prev[i] = ch;
    cells[i].classList.toggle('is-filled', ch !== '');
    if (ch) hop(i, delay);
  }
  function setMessage(kind, text) {
    if (!msg) return;
    msg.className = `k-otp-msg${kind ? ` is-${kind}` : ''}`;
    msg.textContent = '';
    if (!text) return;
    const icon = document.createElement('i');
    icon.className = `ph-light ${kind === 'success' ? 'ph-check-circle' : 'ph-warning-circle'}`;
    icon.setAttribute('aria-hidden', 'true');
    msg.append(icon, text);
    if (!reduce) gsap.fromTo(msg, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'expo.out', overwrite: true });
  }
  function resetState() {
    root.classList.remove('is-error', 'is-success');
    inputs.forEach(i => i.removeAttribute('aria-invalid'));
  }

  // 每次格子內容改變：錯誤樣子先拿掉、通知、填滿就驗證
  function changed() {
    if (root.classList.contains('is-error') || msg?.classList.contains('is-error')) { resetState(); setMessage('', ''); }
    const code = get();
    opts.onChange?.(code);
    if (code.length === n && /^\d+$/.test(code)) verify(code);
  }
  // 一次放進好幾個數字（貼上、自動填入）：從 start 那格開始分，依序跳一下，焦點停在下一個空格
  function spread(start, digits) {
    digits = digits.slice(0, n - start);
    [...digits].forEach((ch, k) => put(start + k, ch, k * 0.04));
    focusAt(Math.min(start + digits.length, n - 1));
    changed();
  }

  function verify(code) {
    let result;
    if (opts.onComplete) result = opts.onComplete(code);
    else if (opts.code != null) result = code === String(opts.code);
    if (result === undefined) return;
    lock(true);
    Promise.resolve(result).then(ok => {
      if (destroyed) return;
      if (ok === true) success();
      else if (ok === false) error();
      else lock(false);
    }, () => { if (!destroyed) error(); });
  }

  function success(text = opts.successText) {
    pending?.kill();
    resetState();
    root.classList.add('is-success');     // 狀態當下就設好：外框靠 CSS 顯示，動畫只是讓它依序出現
    lock(true);
    root.removeAttribute('aria-busy');
    setMessage('success', text);
    if (reduce) return;
    gsap.fromTo(rings, { opacity: 0, scale: 1.15 }, { opacity: 1, scale: 1, duration: 0.4, ease: 'expo.out', stagger: 0.06, clearProps: 'opacity,transform' });
    gsap.fromTo(cells, { y: 0 }, { keyframes: { y: [-9, 0] }, duration: 0.5, ease: 'expo.out', stagger: 0.06, overwrite: true });
  }

  function error(text = opts.errorText) {
    pending?.kill();
    root.classList.add('is-error');
    inputs.forEach(i => i.setAttribute('aria-invalid', 'true'));
    lock(true);
    root.removeAttribute('aria-busy');
    setMessage('error', text);
    // 整排一起晃（比每格各自晃更清楚是「這組碼」錯了）；ease: 'none' 每段等速，像搖頭不像彈簧
    if (!reduce) gsap.fromTo(box, { x: 0 }, { keyframes: { x: [-10, 10, -8, 6, -3, 0] }, duration: 0.45, ease: 'none', overwrite: true });
    // 停 0.9 秒讓人看清楚紅框，再清空；用 delayedCall 而不是 timeline 的 call，destroy 時取消得到
    pending = gsap.delayedCall(0.9, () => { // 減少動態也停：停留是給人看清楚結果，不是動畫
      pending = null;
      clearCells(true);
      root.classList.remove('is-error'); // 紅框拿掉，訊息留著：等使用者重新打字才消失
      inputs.forEach(i => i.removeAttribute('aria-invalid'));
      lock(false);
      focusAt(0);
    });
  }

  // 清空：值當下就清掉；畫面上從最後一格往前一格一格浮回來（和按刪除鍵的方向一致）
  function clearCells(animate) {
    inputs.forEach((_, i) => put(i, ''));
    if (animate && !reduce) gsap.fromTo([...cells].reverse(), { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'expo.out', stagger: 0.05, overwrite: true });
  }
  function clear() {
    pending?.kill();
    pending = null;
    gsap.killTweensOf([...cells, ...rings, box, msg].filter(Boolean));
    gsap.set([...cells, ...rings, box], { clearProps: 'transform,opacity' }); // 播到一半的外框透明度也要清掉，不然會蓋過 CSS
    resetState();
    setMessage('', '');
    clearCells(false);
    lock(false);
    focusAt(0);
  }

  // ── 事件：全部掛在格子外層（事件委派），一組只有幾個監聽 ──
  const indexOf = el => inputs.indexOf(el);
  const onFocus = e => { const i = indexOf(e.target); if (i >= 0) requestAnimationFrame(() => inputs[i].select()); }; // 全選：打字直接取代這一格
  const onInput = e => {
    const i = indexOf(e.target);
    if (i < 0) return;
    const el = inputs[i];
    const old = prev[i];
    const digits = el.value.replace(/\D/g, '');
    if (digits.length <= 1) {
      put(i, digits);
      if (digits) focusAt(i + 1);
      return changed();
    }
    // 兩個字：原本有字、全選沒成功時打了新字 → 留新打的那個
    if (digits.length === 2 && old && digits.includes(old)) {
      const ch = digits[0] === old ? digits[1] : digits[0];
      put(i, ch); focusAt(i + 1);
      return changed();
    }
    // 一整串（簡訊自動填入）：夠長就從第一格開始放，否則從這一格開始
    spread(digits.length >= n ? 0 : i, digits);
  };
  const onPaste = e => {
    const i = indexOf(e.target);
    if (i < 0 || locked) return;
    e.preventDefault(); // 自己分格；不然整串會擠進同一格
    const digits = (e.clipboardData?.getData('text') || '').replace(/\D/g, '');
    if (!digits) return;
    spread(digits.length >= n ? 0 : i, digits);
  };
  const onKey = e => {
    const i = indexOf(e.target);
    if (i < 0) return;
    if (e.key === 'Backspace' && !inputs[i].value && i > 0 && !locked) {
      // 這格已經空了：退回前一格並刪掉它（大家預期的「一路刪回去」）
      e.preventDefault();
      put(i - 1, '');
      focusAt(i - 1);
      changed();
    } else if (e.key === 'ArrowLeft') { e.preventDefault(); focusAt(i - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); focusAt(i + 1); }
    else if (e.key === 'Home') { e.preventDefault(); focusAt(0); }
    else if (e.key === 'End') { e.preventDefault(); focusAt(get().length); }
  };
  const onReset = () => clear();

  box.addEventListener('focusin', onFocus);
  box.addEventListener('input', onInput);
  box.addEventListener('paste', onPaste);
  box.addEventListener('keydown', onKey);
  resetBtn?.addEventListener('click', onReset);

  return {
    get,
    clear,
    focus: () => focusAt(Math.min(get().length, n - 1)),
    success,
    error,
    destroy() {
      destroyed = true;
      pending?.kill();
      box.removeEventListener('focusin', onFocus);
      box.removeEventListener('input', onInput);
      box.removeEventListener('paste', onPaste);
      box.removeEventListener('keydown', onKey);
      resetBtn?.removeEventListener('click', onReset);
      gsap.killTweensOf([...cells, ...rings, box, msg].filter(Boolean));
      rings.forEach(r => { if (r.hasAttribute('data-made')) r.remove(); });
      made.forEach(c => c.remove());
      box.style.removeProperty('--k-otp-len');
    }
  };
}

document.querySelectorAll('[data-k-otp]').forEach(el => initOtp(el));
