// 拖曳輪播：拖曳整條卡片，放開後依甩動的速度繼續滑（慣性），停下時吸附到最近的一張；甩得快可以一次跳過好幾張
// 可選的無縫循環：最後一張後面接第一張（每一張各自繞回來，不複製卡片）；兩種模式可以隨時切換，畫面不跳
//
// 做法：Draggable 拖的是一個看不見的「代理」，它的 x 就是「捲到哪裡」（pos）；畫面由 render() 依模式畫出來
//   有頭有尾 → 整條 track 移動；循環 → track 不動，每一張用 wrap 算出自己的位置
//   兩種模式共用同一個 pos，切換時只是換一種畫法
//
// 用法：initCarousel(root, { loop, resistance, onChange })；有 data-k-carousel 的會自動初始化
//   data-loop：一開始就循環；root 裡放 .k-viewport > .k-track > .k-slide
//   可省略：data-k-prev／data-k-next（箭頭）、data-k-loop（role="switch" 的循環開關）、.k-dots（圓點由程式產生）
//   循環時卡片的總長要比「畫面寬＋一張」長，不然右邊會露出空隙（卡片太少就不要開循環）
// 回傳 { goTo(i), next(), prev(), setLoop(on), destroy() }；onChange(index) 在目前這張改變時呼叫
// 需要：GSAP 核心＋Draggable、InertiaPlugin 外掛＋Phosphor Light（箭頭）
let kCarouselCount = 0;
function initCarousel(root, options = {}) {
  gsap.registerPlugin(Draggable, InertiaPlugin);
  const opts = { loop: root.hasAttribute('data-loop'), resistance: 0.85, ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const uid = `k-carousel-${++kCarouselCount}`;
  const viewport = root.querySelector('.k-viewport');
  const track = root.querySelector('.k-track');
  const slides = [...track.children];
  const prevBtn = root.querySelector('[data-k-prev]');
  const nextBtn = root.querySelector('[data-k-next]');
  const loopBtn = root.querySelector('[data-k-loop]');
  const dotsWrap = root.querySelector('.k-dots');
  const n = slides.length;
  let loop = opts.loop;

  // 每一張：讀屏唸「2 of 5, slide」；ul 的清單語意交給 slide 群組表達（避免「清單 5 項」和「2 of 5」重複唸）
  track.id ||= `${uid}-track`;
  if (track.matches('ul, ol')) track.setAttribute('role', 'presentation');
  slides.forEach((s, i) => {
    s.id ||= `${uid}-slide-${i}`;
    s.setAttribute('role', 'group');
    s.setAttribute('aria-roledescription', 'slide');
    s.setAttribute('aria-label', `${i + 1} of ${n}`);
  });
  [prevBtn, nextBtn].forEach(b => b?.setAttribute('aria-controls', track.id));

  // 圓點：每張一顆（程式產生，張數改了不用改 HTML）
  const dots = slides.map((s, i) => {
    if (!dotsWrap) return null;
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'k-dot';
    d.setAttribute('aria-label', `Go to slide ${i + 1}`);
    d.setAttribute('aria-controls', s.id);
    dotsWrap.append(d);
    return d;
  }).filter(Boolean);

  const proxy = document.createElement('div');
  let stops = [];  // 有頭有尾：每一張對齊左邊時的 pos（最後幾張不能超過盡頭，不然右邊會空一塊）
  let boxes = [];  // 每一張的左邊位置和寬度（量一次存起來，拖曳時每一格都要用，不要每次重量）
  let step = 0;    // 循環：一張＋間距的距離
  let wrapX;       // 循環：把位置繞進 [-step, 總長 - step) 這一段
  const wrapIndex = gsap.utils.wrap(0, n); // -1 → 最後一張、n → 第一張

  function measure() {
    // offsetLeft 不受 transform 影響：循環時每張都被移動過，量到的仍是排版上的原位
    const first = slides[0].offsetLeft;
    boxes = slides.map(s => ({ left: s.offsetLeft - first, width: s.offsetWidth }));
    const last = boxes[n - 1];
    const end = Math.min(0, -(last.left + last.width - viewport.clientWidth));
    stops = boxes.map(b => Math.max(-b.left, end));
    step = n > 1 ? boxes[1].left : last.width;
    // 從左邊整張出去的那一張，直接接到最右邊
    wrapX = gsap.utils.wrap(-step, step * n - step);
  }
  measure();

  const bounds = () => loop ? { minX: -1e7, maxX: 1e7 } : { minX: stops[n - 1], maxX: 0 };
  const posOf = () => gsap.getProperty(proxy, 'x');
  // 目前最接近的是第幾張（用 pos 反推）
  const nearest = x => {
    if (loop) return wrapIndex(Math.round(-x / step));
    // 拉到盡頭時算最後一張（最後幾張可能共用同一個位置，不然最後一個圓點永遠亮不起來）
    if (Math.abs(x - stops[n - 1]) < 2) return n - 1;
    return stops.reduce((best, s, i) => Math.abs(s - x) < Math.abs(stops[best] - x) ? i : best, 0);
  };

  let index = -1;
  let ready = false;
  let targetX = null; // 按箭頭後 pos 正要去的位置：動畫還沒跑完時連按，要從「目的地」算下一張
  const setTrack = gsap.quickSetter(track, 'x', 'px');
  const setSlide = slides.map(s => gsap.quickSetter(s, 'x', 'px'));

  // 每一格把 pos 畫到畫面上，順便更新狀態（圓點、箭頭、畫面外的卡片）
  function render() {
    const x = posOf();
    if (loop) slides.forEach((s, i) => setSlide[i](wrapX(boxes[i].left + x) - boxes[i].left));
    else setTrack(x);

    const i = nearest(x);
    if (i !== index) {
      index = i;
      dots.forEach((d, k) => d.setAttribute('aria-current', k === index));
      if (ready) opts.onChange?.(index);
    }
    // 箭頭看「實際位置」：已經在最左邊／最右邊才停用；循環沒有盡頭，永遠能按
    if (prevBtn) prevBtn.disabled = !loop && x >= stops[0] - 1;
    if (nextBtn) nextBtn.disabled = !loop && x <= stops[n - 1] + 1;
    // 完全在畫面外的卡片：讀屏不唸（aria-hidden）、Tab 也跳過（inert，卡片裡有連結時才不會焦點跑到看不見的地方）
    const view = viewport.clientWidth;
    slides.forEach((s, k) => {
      const left = loop ? wrapX(boxes[k].left + x) : boxes[k].left + x;
      const hidden = left + boxes[k].width <= 1 || left >= view - 1;
      if (s.inert !== hidden) { s.inert = hidden; s.setAttribute('aria-hidden', hidden); } // 有變才寫
    });
  }

  const drag = Draggable.create(proxy, {
    trigger: track,           // 拖的是 track，動的是代理的 x
    type: 'x',
    inertia: !reduce,         // 放開後依速度繼續滑（InertiaPlugin）；減少動態時不滑行
    bounds: bounds(),
    edgeResistance: opts.resistance,
    // 慣性停下的位置吸到最近的一張；循環時每一格等距，直接四捨五入到 step 的倍數
    snap: x => loop ? Math.round(x / step) * step : gsap.utils.snap(stops, x),
    onPress: () => { targetX = null; },
    onDrag: render,
    onThrowUpdate: render,
    onThrowComplete: render,
    onDragEnd() { if (reduce) goTo(nearest(this.x)); }
  })[0];

  function goToX(x) {
    targetX = x;
    gsap.to(proxy, {
      x, duration: reduce ? 0 : 0.8, ease: 'expo.out', overwrite: true,
      // 讓 Draggable 知道代理被程式移動了，下次拖曳才從正確位置開始
      onUpdate: () => { render(); drag.update(); },
      onComplete: render
    });
  }

  function goTo(i) {
    if (!loop) return goToX(stops[gsap.utils.clamp(0, n - 1, i)]);
    // 循環：走比較近的那一邊（從第 5 張到第 1 張是往後一格，不是倒退四格）
    const from = Math.round(-(targetX ?? posOf()) / step);
    let d = wrapIndex(i - wrapIndex(from));
    if (d > n / 2) d -= n;
    goToX(-(from + d) * step);
  }

  // dir = 1 下一張、-1 上一張
  function stepBy(dir) {
    // 正在滑動時用終點來算（甩出去的慣性用 drag.endX，按箭頭的用 targetX）
    const x = drag.isThrowing ? drag.endX : targetX ?? posOf();
    if (loop) return goToX((Math.round(x / step) - dir) * step);
    // 有頭有尾：找下一個「真的會移動」的位置（最後幾張可能共用盡頭的位置，只用 index ± 1 會按了沒反應）
    const i = dir > 0 ? stops.findIndex(s => s < x - 1) : stops.findLastIndex(s => s > x + 1);
    if (i === -1) return;
    goTo(dir > 0 && stops[i] === stops[n - 1] ? n - 1 : i);
  }

  function setLoopSwitch(animate) {
    if (!loopBtn) return;
    loopBtn.setAttribute('aria-checked', loop);
    gsap.to(loopBtn.querySelector('.k-loop-thumb'), { x: loop ? 16 : 0, duration: animate && !reduce ? 0.45 : 0, ease: 'expo.out', overwrite: true });
  }

  function setLoop(on) {
    on = !!on;
    if (on === loop) return;
    loop = on;
    setLoopSwitch(true); // 開關的狀態當下就改
    gsap.killTweensOf(proxy);
    drag.applyBounds(bounds());
    if (on) {
      // 有頭有尾 → 循環：pos 不變，改由各張自己移動；原本盡頭右邊的空白，會被繞過來的第一張補上
      gsap.set(track, { x: 0 });
      render();
      goToX(Math.round(posOf() / step) * step);
    } else {
      // 循環 → 有頭有尾：pos 可能繞了好幾圈，先換成目前這張「對齊左邊」的位置，再滑到它真正的停點
      const i = index;
      gsap.set(slides, { x: 0 });
      gsap.set(proxy, { x: -boxes[i].left });
      drag.update();
      render();
      goToX(stops[i]);
    }
  }

  const onPrev = () => stepBy(-1);
  const onNext = () => stepBy(1);
  const onLoop = () => setLoop(!loop);
  const onDot = e => { const i = dots.indexOf(e.target.closest('.k-dot')); if (i >= 0) goTo(i); };
  const onKey = e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); stepBy(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stepBy(-1); }
  };
  prevBtn?.addEventListener('click', onPrev);
  nextBtn?.addEventListener('click', onNext);
  loopBtn?.addEventListener('click', onLoop);
  dotsWrap?.addEventListener('click', onDot);
  viewport.addEventListener('keydown', onKey);

  // 寬度改變：重新量位置、更新拖曳範圍，停在同一張
  // 只有寬度變了才重算（放在 iframe 或可收合的面板裡時，常常只改高度），並等 120ms 停下來再算
  let lastW = viewport.clientWidth, timer;
  const ro = new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const w = viewport.clientWidth;
      if (w === lastW) return;
      lastW = w;
      const i = Math.max(0, index);
      measure();
      drag.applyBounds(bounds());
      gsap.killTweensOf(proxy);
      targetX = null;
      gsap.set(proxy, { x: loop ? -boxes[i].left : stops[i] });
      drag.update();
      render();
    }, 120);
  });
  ro.observe(viewport);

  setLoopSwitch(false);
  render();
  ready = true;

  return {
    goTo, next: onNext, prev: onPrev, setLoop,
    destroy() {
      prevBtn?.removeEventListener('click', onPrev);
      nextBtn?.removeEventListener('click', onNext);
      loopBtn?.removeEventListener('click', onLoop);
      dotsWrap?.removeEventListener('click', onDot);
      viewport.removeEventListener('keydown', onKey);
      ro.disconnect(); clearTimeout(timer);
      drag.kill();
      gsap.killTweensOf(proxy);
      gsap.set([track, ...slides], { clearProps: 'transform' });
      slides.forEach(s => { s.inert = false; s.removeAttribute('aria-hidden'); });
      dots.forEach(d => d.remove());
    }
  };
}

document.querySelectorAll('[data-k-carousel]').forEach(el => initCarousel(el));
