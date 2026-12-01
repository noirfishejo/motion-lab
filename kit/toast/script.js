// Toast：從下方滑入、新的把舊的往上推，停一下自動消失；滑過時暫停計時（還在讀就不要收走）
//
// 用法：const toaster = createToaster(stackElement, { life, max })
//       toaster.show('Saved', 'success')   // type：success／error／info
// 回傳 { show(message, type), clear() }
function createToaster(stack, options = {}) {
  const opts = { life: 3.2, max: 3, ...options }; // life：停留秒數；max：最多同時幾則，再多就先收掉最舊的
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICONS = { success: 'ph-check-circle', error: 'ph-warning-circle', info: 'ph-info' };

  function remove(wrap) {
    if (!wrap || wrap._leaving) return;
    wrap._leaving = true;
    wrap._timer?.kill();
    if (reduce) return wrap.remove();
    gsap.timeline({ onComplete: () => wrap.remove() })
      .to(wrap.firstElementChild, { x: 40, opacity: 0, duration: 0.25, ease: 'power2.in' }) // 離開用 in：越走越快，乾脆
      .to(wrap, { height: 0, duration: 0.3, ease: 'expo.inOut' });
  }

  function show(message, type = 'info') {
    const wrap = document.createElement('li');
    wrap.className = 'k-toast-wrap';
    wrap.innerHTML = `<div class="k-toast" data-type="${type}"><i class="ph-light ${ICONS[type] || ICONS.info}" aria-hidden="true"></i><span></span><button class="k-toast-close" type="button" aria-label="Dismiss"><i class="ph-light ph-x"></i></button></div>`;
    wrap.querySelector('span').textContent = message;
    stack.append(wrap);
    const live = [...stack.children].filter(w => !w._leaving);
    if (live.length > opts.max) remove(live[0]);

    wrap._timer = gsap.delayedCall(opts.life, () => remove(wrap));
    wrap.addEventListener('pointerenter', () => wrap._timer.pause());
    wrap.addEventListener('pointerleave', () => wrap._timer.resume());
    wrap.addEventListener('focusin', () => wrap._timer.pause());
    wrap.addEventListener('focusout', () => wrap._timer.resume());
    wrap.querySelector('.k-toast-close').addEventListener('click', () => remove(wrap));

    if (reduce) return;
    // 外層長高（把舊的往上推），裡面的卡片往上滑入；分兩層，高度動畫才不會擠壓卡片的內容
    gsap.timeline()
      .from(wrap, { height: 0, duration: 0.4, ease: 'expo.out' })
      .from(wrap.firstElementChild, { y: 20, opacity: 0, duration: 0.45, ease: 'expo.out' }, 0);
  }

  return { show, clear: () => [...stack.children].forEach(remove) };
}

// 示範：兩顆按鈕各叫一種通知
const toaster = createToaster(document.querySelector('[data-k-toaster]'));
const TEXT = { success: 'Draft saved to your library.', error: 'Couldn’t upload — check your connection.' };
document.querySelectorAll('.k-trigger').forEach(b => b.addEventListener('click', () => toaster.show(TEXT[b.dataset.type], b.dataset.type)));
