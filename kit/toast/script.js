// Toast：從下方滑入、新的把舊的往上推，停一下自動消失；滑過或聚焦時暫停計時（還在讀就不要收走）
// Motion Lab 網站本身的通知也是用這一份（js/interactions.js 載入這個檔案），規範只維護一份
//
// 用法：const toaster = createToaster(stackElement, { life, max, closeLabel })
//       toaster.show('Saved', 'success')   // type：success／error／info
//       toaster.show('Link copied', 'success', { image: 'og.jpg', alt: '', detail: 'example.com/…' })   // 附預覽圖的通知（停留時間多 2 秒）
// stackElement 建議是 <ol role="status" aria-live="polite">：讀屏唸出通知、不搶焦點；一頁通常只要一個
// 回傳 { show(message, type, extra), clear() }；extra 可以有 image、alt、detail、life（這一則停幾秒）
function createToaster(stack, options = {}) {
  const opts = { life: 3.2, max: 3, closeLabel: 'Dismiss', ...options }; // life：停留秒數；max：最多同時幾則，再多就先收掉最舊的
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

  // 附圖的通知：圖先佔好位置（1200×630 的比例、純色底），載入後才淡入；讀不到就整塊拿掉，只留文字
  function addMedia(card, { image, alt = '', detail }) {
    card.classList.add('k-toast-media');
    if (image) {
      const fig = document.createElement('figure');
      fig.className = 'k-toast-figure';
      const img = new Image();
      img.alt = alt;
      img.decoding = 'async';
      img.onload = () => { if (!reduce) gsap.fromTo(img, { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'expo.out' }); };
      img.onerror = () => fig.remove();
      img.src = image;
      fig.append(img);
      card.prepend(fig);
    }
    if (detail) {
      const small = document.createElement('small');
      small.className = 'k-toast-detail';
      small.textContent = detail;
      card.append(small);
    }
  }

  function show(message, type = 'info', extra = {}) {
    const wrap = document.createElement('li');
    wrap.className = 'k-toast-wrap';
    wrap.innerHTML = `<div class="k-toast" data-type="${type}"><i class="ph-light ${ICONS[type] || ICONS.info}" aria-hidden="true"></i><span></span><button class="k-toast-close" type="button"><i class="ph-light ph-x" aria-hidden="true"></i></button></div>`;
    wrap.querySelector('span').textContent = message;
    wrap.querySelector('.k-toast-close').setAttribute('aria-label', opts.closeLabel);
    const hasMedia = extra.image || extra.detail;
    if (hasMedia) addMedia(wrap.firstElementChild, extra);
    stack.append(wrap);
    const live = [...stack.children].filter(w => !w._leaving);
    if (live.length > opts.max) remove(live[0]);

    wrap._timer = gsap.delayedCall(extra.life ?? (hasMedia ? opts.life + 2 : opts.life), () => remove(wrap));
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

// 示範：兩顆按鈕各叫一種通知（頁面上沒有 data-k-toaster 時什麼都不做）
document.querySelectorAll('[data-k-toaster]').forEach(stack => {
  const toaster = createToaster(stack);
  const TEXT = { success: 'Draft saved to your library.', error: 'Couldn’t upload — check your connection.' };
  document.querySelectorAll('.k-trigger').forEach(b => b.addEventListener('click', () => toaster.show(TEXT[b.dataset.type], b.dataset.type)));
});
