// 星等評分：滑過時從左到右依序亮起（預覽），選定那顆彈一下、前面的星星跟著小跳；熄掉時從右到左依序縮小
// 本質是一組 radio：方向鍵換分數、讀屏唸「3 of 5 stars, Good」都是瀏覽器內建的，星星只是外觀
//
// 用法：initRating(fieldset, { value, labels, placeholder, onChange })；有 data-k-rating 的會自動初始化
//   data-labels="Poor|Fair|Good|Great|Loved it"（個數＝星星數）、data-value="0"（起始分數，0＝還沒選）
//   fieldset 裡放 .k-stars（星星產生在這裡）和可省略的 .k-rating-word（文字回饋）
// 回傳 { set(value), get(), destroy() }；onChange(value) 在使用者或程式選定分數後呼叫
// 需要：GSAP 核心＋Phosphor Light 與 Fill（選中的實心星星）
let kRatingCount = 0;
function initRating(root, options = {}) {
  const labels = root.dataset.labels ? root.dataset.labels.split('|') : ['Poor', 'Fair', 'Good', 'Great', 'Excellent'];
  const opts = { value: Number(root.dataset.value ?? 0), labels, placeholder: root.querySelector('.k-rating-word > span')?.textContent ?? '', ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const max = opts.labels.length;
  const uid = `k-rating-${++kRatingCount}`;
  const wrap = root.querySelector('.k-stars');
  const word = root.querySelector('.k-rating-word');
  const wordIn = word?.firstElementChild;

  // 產生星星：每顆是「藏起來的 radio＋label」；同一組共用一個 name（計數器產生，一頁放好幾組也不會互相干擾）
  wrap.innerHTML = opts.labels.map((label, i) => `
    <input type="radio" class="k-sr" name="${uid}" id="${uid}-${i + 1}" value="${i + 1}">
    <label class="k-star" for="${uid}-${i + 1}">
      <i class="ph-light ph-star" aria-hidden="true"></i><i class="ph-fill ph-star k-star-fill" aria-hidden="true"></i>
      <span class="k-sr">${i + 1} of ${max} stars, ${label}</span>
    </label>`).join('');
  const radios = [...wrap.querySelectorAll('input')];
  const stars = [...wrap.querySelectorAll('.k-star')];
  const fills = stars.map(s => s.querySelector('.k-star-fill'));

  let value = 0; // 選定的分數
  let shown = 0; // 畫面上亮到第幾顆（滑過預覽時會和 value 不同）

  // 亮到第 n 顆：要亮的從左到右放大、要熄的從右到左縮小（方向跟著手移動的方向）
  function show(n, animate = true) {
    if (n === shown && animate) return;
    shown = n;
    const on = fills.slice(0, n), off = fills.slice(n);
    if (!animate || reduce) { gsap.set(on, { scale: 1 }); gsap.set(off, { scale: 0 }); }
    else {
      gsap.to(on, { scale: 1, duration: 0.35, ease: 'back.out(2.5)', stagger: 0.04, overwrite: 'auto' });
      gsap.to(off, { scale: 0, duration: 0.2, ease: 'power2.in', stagger: { each: 0.02, from: 'end' }, overwrite: 'auto' });
    }
    setWord(n, animate);
  }

  // 文字回饋：舊字往上滑出、新字從下面進來（一行高的窗口把超出的部分切掉）
  let currentWord = null;
  function setWord(n, animate) {
    if (!wordIn) return;
    const text = n ? opts.labels[n - 1] : opts.placeholder;
    if (text === currentWord) return;
    currentWord = text;
    const swap = () => { wordIn.textContent = text; word.classList.toggle('is-set', n > 0); };
    if (!animate || reduce) return swap();
    gsap.timeline()
      .to(wordIn, { yPercent: -100, duration: 0.15, ease: 'power2.in', overwrite: true })
      .add(swap)
      .fromTo(wordIn, { yPercent: 100 }, { yPercent: 0, duration: 0.3, ease: 'expo.out' });
  }

  // 選定：狀態（radio 的 checked、value）當下就設好；動畫只負責「彈一下」
  function choose(n, animate = true) {
    value = n;
    radios.forEach((r, i) => { r.checked = i === n - 1; });
    show(n, animate);
    if (!n || !animate || reduce) return;
    // 選中的那顆：放大＋轉一點再回正；前面亮著的星星依序小跳一下
    gsap.fromTo(fills[n - 1], { scale: 1.35, rotation: -18 }, { scale: 1, rotation: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)', overwrite: true });
    gsap.fromTo(stars.slice(0, n - 1), { y: 0 }, { keyframes: [{ y: -6, duration: 0.12, ease: 'power2.out' }, { y: 0, duration: 0.3, ease: 'bounce.out' }], stagger: 0.04 });
  }
  function set(n) {
    n = Math.max(0, Math.min(max, Math.round(n)));
    if (n === value) return;
    choose(n);
    opts.onChange?.(n);
  }

  // 滑鼠滑過才預覽（觸控沒有「滑過」，pointerenter 會在點下時觸發，預覽反而干擾）
  const onEnter = e => { const i = stars.indexOf(e.target.closest('.k-star')); if (e.pointerType === 'mouse' && i >= 0) show(i + 1); };
  const onLeave = () => show(value);
  // 點擊、鍵盤方向鍵都會觸發 radio 的 change
  const onChange = e => set(radios.indexOf(e.target) + 1);
  wrap.addEventListener('pointerover', onEnter);
  wrap.addEventListener('pointerleave', onLeave);
  wrap.addEventListener('change', onChange);
  choose(opts.value, false);

  return {
    set, get: () => value,
    destroy() {
      wrap.removeEventListener('pointerover', onEnter);
      wrap.removeEventListener('pointerleave', onLeave);
      wrap.removeEventListener('change', onChange);
      gsap.killTweensOf([...fills, ...stars, wordIn].filter(Boolean));
      wrap.replaceChildren(); // 拿掉自己產生的星星
    }
  };
}

document.querySelectorAll('[data-k-rating]').forEach(el => initRating(el));
