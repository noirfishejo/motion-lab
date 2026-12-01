// 勾選框：勾選時方塊縮一下再彈回、填色從中間放大、勾從左邊擦出來，（待辦清單）文字劃上刪除線；取消時 0.2 秒快速收回
// 底下是真的 <input type="checkbox">，這段只負責「畫面怎麼變過去」；勾不勾得起來完全交給瀏覽器
//
// 用法：initCheckbox(label, { strike, onChange })；有 data-k-checkbox 的會自動初始化
// data-strike：勾選後文字劃刪除線（預設不劃）
// 回傳 { set(checked), get(), destroy() }：可以從程式勾選，onChange(checked) 在使用者或程式改變後呼叫
function initCheckbox(root, options = {}) {
  const opts = { strike: root.hasAttribute('data-strike'), ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const input = root.querySelector('input[type="checkbox"]');
  const box = root.querySelector('.k-check-box');
  const fill = root.querySelector('.k-check-fill');
  const tick = root.querySelector('.k-check-box i');
  const text = root.querySelector('.k-check-text');
  const targets = [box, fill, tick, text].filter(Boolean);
  const get = () => input.checked;

  function paint(animate) {
    const on = get();
    root.classList.toggle('is-checked', on); // 狀態當下就換好，不等動畫
    const end = { scale: on ? 1 : 0, clip: on ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)', strike: on && opts.strike ? 1 : 0 };
    gsap.killTweensOf(targets); // 連續快點：從目前的樣子接著變，不會跳回起點
    if (!animate || reduce) {
      gsap.set(fill, { scale: end.scale });
      gsap.set(tick, { clipPath: end.clip });
      if (text) gsap.set(text, { '--k-strike': end.strike });
      return;
    }
    if (on) {
      // 方塊先縮到 0.85 再回來，像被按下去；填色、勾、刪除線依序錯開一點點
      gsap.fromTo(box, { scale: 0.85 }, { scale: 1, duration: 0.45, ease: 'expo.out' });
      gsap.to(fill, { scale: 1, duration: 0.35, ease: 'expo.out' });
      gsap.to(tick, { clipPath: end.clip, duration: 0.3, ease: 'expo.out', delay: 0.08 });
      if (text) gsap.to(text, { '--k-strike': end.strike, duration: 0.45, ease: 'expo.out', delay: 0.12 });
    } else {
      // 取消不需要儀式感：全部一起 0.2 秒收回
      gsap.set(box, { scale: 1 });
      gsap.to(fill, { scale: 0, duration: 0.2, ease: 'power2.in' });
      gsap.to(tick, { clipPath: end.clip, duration: 0.2, ease: 'power2.in' });
      if (text) gsap.to(text, { '--k-strike': 0, duration: 0.2, ease: 'power2.in' });
    }
  }
  function set(on, animate = true) {
    if (on === get()) return;
    input.checked = on; // 程式改 checked 不會觸發 change 事件，所以這裡自己畫、自己通知
    paint(animate);
    opts.onChange?.(on);
  }
  const onChange = () => { paint(true); opts.onChange?.(get()); };
  input.addEventListener('change', onChange);
  paint(false); // 照 HTML 寫的 checked 放好起始樣子

  return { set, get, destroy() { input.removeEventListener('change', onChange); gsap.killTweensOf(targets); } };
}

document.querySelectorAll('[data-k-checkbox]').forEach(el => initCheckbox(el));
