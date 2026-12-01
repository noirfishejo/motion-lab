// 浮動標籤本身只用 CSS（:focus、:placeholder-shown）；這段只處理「離開欄位才檢查」的錯誤提示
// 錯誤出現時輸入框輕輕左右晃一下（keyframes），提示文字從上面滑下來
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll('.k-field input[required]').forEach(input => {
  const field = input.closest('.k-field');
  const msg = field.querySelector('.k-msg');
  const check = () => {
    const bad = input.value !== '' && !input.checkValidity();
    if (bad === field.classList.contains('is-invalid')) return;
    field.classList.toggle('is-invalid', bad);
    input.toggleAttribute('aria-invalid', bad);
    msg.textContent = bad ? 'Enter an email like name@studio.com' : '';
    if (bad && !reduce) {
      gsap.fromTo(input, { x: 0 }, { keyframes: { x: [0, -5, 5, -3, 3, 0] }, duration: 0.4, ease: 'none' });
      gsap.from(msg, { y: -6, opacity: 0, duration: 0.4, ease: 'expo.out' });
    }
  };
  input.addEventListener('blur', check);
  // 改對了就馬上拿掉紅字（不用等離開）
  input.addEventListener('input', () => { if (field.classList.contains('is-invalid') && input.checkValidity()) check(); });
});
