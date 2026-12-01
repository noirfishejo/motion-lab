// 範圍滑桿：拖曳把手、點軌道或用鍵盤；數值標籤掛在把手上一起移動，拖得越快往反方向傾斜越多，放開時對齊到最近的一格
// 拖曳用 pointer 事件自己寫（setPointerCapture：手指或滑鼠移出滑桿也繼續收到 move），不需要 Draggable 外掛
//
// 用法：initSlider(root, { min, max, step, pageStep, value, prefix, suffix, format, tilt, onChange })
// 有 data-k-slider 的會自動初始化；data-min、data-max、data-step、data-page-step、data-value、data-prefix、data-suffix 可以覆蓋預設值
// format(value) 回傳顯示和讀屏用的文字（預設 prefix + value + suffix）；tilt: false 關掉傾斜
// 回傳 { set(value), get(), destroy() }；onChange(value) 在數值改變時呼叫（拖曳中也會，只在跨過一格時）
function initSlider(root, options = {}) {
  const d = root.dataset;
  const num = (v, fallback) => (v === undefined || v === '' ? fallback : Number(v));
  const opts = {
    min: num(d.min, 0), max: num(d.max, 100), step: num(d.step, 1), pageStep: num(d.pageStep, undefined),
    value: num(d.value, undefined), prefix: d.prefix ?? '', suffix: d.suffix ?? '', tilt: true, ...options
  };
  opts.pageStep ??= opts.step * 10;
  const { min, max, step } = opts;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const thumb = root.querySelector('.k-slider-thumb');
  const fill = root.querySelector('.k-slider-fill');
  const bubble = root.querySelector('.k-slider-bubble');
  const format = opts.format || (v => `${opts.prefix}${v}${opts.suffix}`);

  // 對齊到每一格（從 min 起算）；toFixed 去掉 0.1 + 0.2 這種浮點誤差
  const decimals = (String(step).split('.')[1] || '').length;
  const snap = v => Number(gsap.utils.clamp(min, max, min + Math.round((v - min) / step) * step).toFixed(decimals));
  const ratio = v => (v - min) / (max - min);

  // 把手位置用 0～1 的比例存（st.p），寬度改變時重新換算成 px 就好
  let value = snap(opts.value ?? num(thumb.getAttribute('aria-valuenow'), min));
  const st = { p: ratio(value) };
  function render() {
    gsap.set(thumb, { x: st.p * root.clientWidth });
    gsap.set(fill, { scaleX: st.p });
  }
  function writeValue(v) {
    value = v;
    thumb.setAttribute('aria-valuenow', v);
    thumb.setAttribute('aria-valuetext', format(v)); // 讀屏唸「$200」，不是只唸「200」
    if (bubble) bubble.textContent = format(v);
  }
  // 數值在事件當下就寫好；動畫只負責把手怎麼滑過去
  function commit(v) {
    if (v === value) return;
    writeValue(v);
    opts.onChange?.(v);
  }
  function moveTo(p, animate) {
    gsap.killTweensOf(st);
    if (animate && !reduce) gsap.to(st, { p, duration: 0.4, ease: 'expo.out', onUpdate: render });
    else { st.p = p; render(); }
  }
  function set(v, animate = true) {
    v = snap(v);
    moveTo(ratio(v), animate);
    commit(v);
  }

  thumb.setAttribute('role', 'slider');
  thumb.tabIndex = 0;
  thumb.setAttribute('aria-valuemin', min);
  thumb.setAttribute('aria-valuemax', max);
  thumb.setAttribute('aria-orientation', 'horizontal');
  writeValue(value);
  if (bubble) gsap.set(bubble, { xPercent: -50 }); // 標籤置中在把手上：文字變長變短都對得準
  render();

  // ── 拖曳 ──
  // 傾斜：quickTo 讓角度平順地追上目標；停下來 0.1 秒就回正
  const tiltTo = bubble && opts.tilt && !reduce ? gsap.quickTo(bubble, 'rotation', { duration: 0.4, ease: 'expo.out' }) : null;
  let dragging = false, grabDx = 0, lastX = 0, idle = null;
  const pointToP = clientX => {
    const r = root.getBoundingClientRect();
    return gsap.utils.clamp(0, 1, (clientX - grabDx - r.left) / r.width);
  };
  const pToValue = p => snap(min + p * (max - min));

  const onDown = e => {
    if (e.button !== 0) return;
    e.preventDefault(); // 不要選到文字；焦點自己給把手
    dragging = true;
    root.setPointerCapture(e.pointerId);
    root.classList.add('is-dragging');
    thumb.focus({ preventScroll: true });
    if (e.target.closest('.k-slider-thumb')) {
      // 抓把手：記住手指和把手中心的距離，拖的時候把手才不會跳到手指底下
      const r = root.getBoundingClientRect();
      grabDx = e.clientX - (r.left + st.p * r.width);
    } else {
      // 點軌道：把手滑到點的位置（之後繼續拖也可以）
      grabDx = 0;
      const v = pToValue(pointToP(e.clientX));
      moveTo(ratio(v), true);
      commit(v);
    }
    lastX = e.clientX;
    if (bubble && !reduce) gsap.to(bubble, { scale: 1.15, duration: 0.2, ease: 'expo.out', overwrite: 'auto' }); // 拿起來：標籤放大
  };
  const onMove = e => {
    if (!dragging) return;
    const p = pointToP(e.clientX);
    gsap.killTweensOf(st);
    st.p = p; // 拖的時候把手緊跟手指（不對齊），放開才對齊到格子
    render();
    commit(pToValue(p));
    if (tiltTo) {
      // 拖得越快傾斜越多，方向和拖的方向相反（像被甩在後面），最多 18 度
      tiltTo(gsap.utils.clamp(-18, 18, -(e.clientX - lastX) * 0.6));
      idle?.kill();
      idle = gsap.delayedCall(0.1, () => tiltTo(0));
    }
    lastX = e.clientX;
  };
  const onUp = e => {
    if (!dragging) return;
    dragging = false;
    if (root.hasPointerCapture(e.pointerId)) root.releasePointerCapture(e.pointerId);
    root.classList.remove('is-dragging');
    idle?.kill();
    tiltTo?.(0);
    if (bubble && !reduce) gsap.to(bubble, { scale: 1, duration: 0.4, ease: 'expo.out', overwrite: 'auto' });
    moveTo(ratio(value), true); // 放開：滑到最近的一格
  };

  // ── 鍵盤：方向鍵 ±1 格、PageUp／PageDown ±pageStep、Home／End 到頭尾 ──
  const onKey = e => {
    const next = {
      ArrowRight: value + step, ArrowUp: value + step, ArrowLeft: value - step, ArrowDown: value - step,
      PageUp: value + opts.pageStep, PageDown: value - opts.pageStep, Home: min, End: max
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    set(next);
  };

  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerup', onUp);
  root.addEventListener('pointercancel', onUp);
  thumb.addEventListener('keydown', onKey);
  // 寬度改變（視窗縮放、字體載入）：用同一個比例重新換算位置
  const ro = new ResizeObserver(render);
  ro.observe(root);

  return {
    set,
    get: () => value,
    destroy() {
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onUp);
      thumb.removeEventListener('keydown', onKey);
      ro.disconnect();
      idle?.kill();
      gsap.killTweensOf([st, thumb, fill, bubble].filter(Boolean));
    }
  };
}

document.querySelectorAll('[data-k-slider]').forEach(el => initSlider(el));
