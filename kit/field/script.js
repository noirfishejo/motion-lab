// 浮動標籤本身只用 CSS（:focus、:placeholder-shown）；這段只處理「離開欄位才檢查」的錯誤提示
// 錯誤出現時輸入框輕輕左右晃一下（keyframes），提示文字從上面滑下來
//
// 用法：initField(fieldElement, { message, validate })；有 data-k-field 的會自動初始化
// validate(input) 回傳 true＝正確；沒給就用瀏覽器內建的檢查（type="email"、required…）
// 回傳 { check(), destroy() }
let kFieldCount = 0;
function initField(field, options = {}) {
  const opts = { message: field.dataset.error || 'Check this field', validate: input => input.checkValidity(), ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const input = field.querySelector('input, textarea');
  const msg = field.querySelector('.k-msg');
  msg.id ||= `k-field-msg-${++kFieldCount}`;
  input.setAttribute('aria-describedby', msg.id);

  function check() {
    const bad = input.value !== '' && !opts.validate(input); // 空的不算錯：還沒填，不要一離開就罵人
    if (bad === field.classList.contains('is-invalid')) return bad;
    field.classList.toggle('is-invalid', bad);
    input.toggleAttribute('aria-invalid', bad);
    msg.textContent = bad ? opts.message : '';
    if (bad && !reduce) {
      gsap.fromTo(input, { x: 0 }, { keyframes: { x: [0, -5, 5, -3, 3, 0] }, duration: 0.4, ease: 'none' });
      gsap.from(msg, { y: -6, opacity: 0, duration: 0.4, ease: 'expo.out' });
    }
    return bad;
  }
  // 改對了就馬上拿掉紅字（不用等離開）
  const onInput = () => { if (field.classList.contains('is-invalid') && opts.validate(input)) check(); };
  input.addEventListener('blur', check);
  input.addEventListener('input', onInput);
  return { check, destroy() { input.removeEventListener('blur', check); input.removeEventListener('input', onInput); } };
}

document.querySelectorAll('[data-k-field]').forEach(el => initField(el));
