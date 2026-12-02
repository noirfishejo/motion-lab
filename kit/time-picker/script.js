// 時間選擇器（Time picker）：按欄位打開，三個滾輪（時、分、上午／下午）選時間
// · 滾輪用原生捲動＋scroll-snap 吸附：觸控板、滑鼠滾輪、手指滑都是瀏覽器內建的慣性，手感最自然；
//   每一格依離中線的距離變淡、縮小（捲動時每一格更新），中間那一格最清楚
// · 鍵盤：每個滾輪是 role="spinbutton"，↑↓ 一格、PageUp／PageDown 跳 5 格、Home／End；用 GSAP 補間 scrollTop 滑過去
// · 打開：從欄位底下長出來（0.3 秒 expo 快出），三個滾輪捲到目前的值；Done／Enter 確認、Esc 取消（還原）；欄位上的時間換字時往上捲
// · 頁面用 Lenis 平滑捲動時，面板有 data-lenis-prevent，滾輪照常能捲
//
// 用法：initTimePicker(root, { step, hour12, value, onChange })；有 data-k-time-picker 的會自動初始化
//       data-step="5"（分鐘一格幾分）、data-hour12（12 小時制）、data-value="09:30"（24 小時制寫法）；root 裡可以放 <input type="hidden">
// 回傳 { open(), close(), set('HH:MM'), get(), destroy() }
let kTpCount = 0;
function initTimePicker(root, options = {}) {
  const d = root.dataset;
  const opts = { step: Number(d.step || 5), hour12: root.hasAttribute('data-hour12'), value: d.value || '09:00', ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const uid = `k-tp-${++kTpCount}`;
  const field = root.querySelector('.k-tp-field');
  const valueEl = field.querySelector('.k-tp-value');
  const pop = root.querySelector('.k-tp-pop');
  const wheels = pop.querySelector('.k-tp-wheels');
  const hidden = root.querySelector('input[type="hidden"]');
  const ITEM = 36;                 // 每一格的高度（和 CSS 一致）

  pop.id ||= `${uid}-pop`;
  pop.setAttribute('data-lenis-prevent', '');
  field.setAttribute('aria-haspopup', 'dialog');
  field.setAttribute('aria-expanded', 'false');
  field.setAttribute('aria-controls', pop.id);

  // 三個滾輪的資料
  const pad = n => String(n).padStart(2, '0');
  const hours = opts.hour12 ? Array.from({ length: 12 }, (_, i) => i + 1) : Array.from({ length: 24 }, (_, i) => i);
  const minutes = Array.from({ length: Math.ceil(60 / opts.step) }, (_, i) => i * opts.step);
  const cols = [
    { name: 'Hours', items: hours.map(h => (opts.hour12 ? String(h) : pad(h))) },
    { name: 'Minutes', items: minutes.map(pad) },
    ...(opts.hour12 ? [{ name: 'AM or PM', items: ['AM', 'PM'] }] : [])
  ];
  wheels.innerHTML = cols.map(c => `<div class="k-tp-col" role="spinbutton" tabindex="0" aria-label="${c.name}">${c.items.map(t => `<span class="k-tp-item">${t}</span>`).join('')}</div>`).join('')
    + '<span class="k-tp-band" aria-hidden="true"></span>';
  const colEls = [...wheels.querySelectorAll('.k-tp-col')];
  cols.forEach((c, i) => { c.el = colEls[i]; c.itemEls = [...colEls[i].children]; c.index = -1; }); // -1：第一次 paintCol 一定會寫入 aria

  // 值 ↔ 每個滾輪的位置
  const parse = v => { const [h, m] = v.split(':').map(Number); return { h, m }; };
  let value = parse(opts.value);
  let saved = value;             // 打開時的值：Esc 取消時還原
  const toIdx = ({ h, m }) => {
    const mi = Math.round(m / opts.step) % minutes.length;
    if (!opts.hour12) return [h, mi];
    return [((h + 11) % 12), mi, h >= 12 ? 1 : 0];
  };
  const fromIdx = () => {
    const mi = cols[1].index, hi = cols[0].index;
    if (!opts.hour12) return { h: hi, m: minutes[mi] };
    const h12 = hours[hi] % 12, pm = cols[2].index === 1;
    return { h: h12 + (pm ? 12 : 0), m: minutes[mi] };
  };
  const label = ({ h, m }) => (opts.hour12 ? `${(h % 12) || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}` : `${pad(h)}:${pad(m)}`);
  const iso = ({ h, m }) => `${pad(h)}:${pad(m)}`;

  // 捲動時：每一格依離中線的距離變淡、縮小；中間那一格加 is-current
  function paintCol(c) {
    const center = c.el.scrollTop / ITEM;
    c.itemEls.forEach((el, i) => {
      const dist = Math.min(3, Math.abs(i - center));
      el.style.opacity = 1 - dist * 0.28;
      el.style.transform = `scale(${1 - dist * 0.08})`;
    });
    const i = Math.round(center);
    if (i !== c.index) {
      c.index = gsap.utils.clamp(0, c.items.length - 1, i);
      c.el.setAttribute('aria-valuenow', c.index);
      c.el.setAttribute('aria-valuetext', c.items[c.index]);
      c.itemEls.forEach((el, k) => el.classList.toggle('is-current', k === c.index));
    }
  }
  // 捲到某一格：鍵盤和程式用 GSAP 補間 scrollTop（補間時先關掉 snap，不然瀏覽器會和補間搶）
  function scrollToIdx(c, i, animate = true) {
    i = gsap.utils.clamp(0, c.items.length - 1, i);
    gsap.killTweensOf(c.el);
    if (!animate || reduce) { c.el.scrollTop = i * ITEM; paintCol(c); return; }
    c.el.style.scrollSnapType = 'none';
    c.target = i;
    gsap.to(c.el, { scrollTop: i * ITEM, duration: 0.4, ease: 'expo.out', onUpdate: () => paintCol(c), onComplete: () => { c.el.style.scrollSnapType = ''; c.target = null; } });
  }

  function writeField(animate) {
    field.setAttribute('aria-label', `Time, ${label(value)}`);
    if (hidden) hidden.value = iso(value);
    if (!animate || reduce) { valueEl.textContent = label(value); return; }
    // 欄位上的時間換字：舊的往上捲出、新的從下面進來
    gsap.timeline()
      .to(valueEl, { yPercent: -100, opacity: 0, duration: 0.15, ease: 'power2.in' })
      .add(() => { valueEl.textContent = label(value); })
      .fromTo(valueEl, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.35, ease: 'expo.out' });
  }

  let isOpen = false;
  function open() {
    if (isOpen) return;
    isOpen = true;
    saved = value;
    field.setAttribute('aria-expanded', 'true');
    pop.hidden = false;
    toIdx(value).forEach((i, k) => scrollToIdx(cols[k], i, false));
    colEls[0].focus({ preventScroll: true });
    if (reduce) return;
    gsap.fromTo(pop, { opacity: 0, y: -6, scaleY: 0.96 }, { opacity: 1, y: 0, scaleY: 1, duration: 0.3, ease: 'expo.out' });
  }
  function close(commit = true) {
    if (!isOpen) return;
    isOpen = false;
    field.setAttribute('aria-expanded', 'false');
    const next = commit ? fromIdx() : saved;
    const changed = iso(next) !== iso(value);
    value = next;
    if (changed) { writeField(true); opts.onChange?.(iso(value)); root.dispatchEvent(new CustomEvent('k-change', { bubbles: true, detail: { value: iso(value) } })); }
    field.focus({ preventScroll: true });
    const done = () => { pop.hidden = true; };
    if (reduce) return done();
    gsap.to(pop, { opacity: 0, y: -4, duration: 0.15, ease: 'power2.in', onComplete: done });
  }

  // ── 事件 ──
  const onField = () => (isOpen ? close() : open());
  const onScroll = e => { const c = cols.find(x => x.el === e.target); if (c) paintCol(c); };
  // 滑鼠滾輪、觸控板：攔下來自己捲，每一格都用補間滑過去（原生的滾輪一格跳很多、又被 snap 拉回來，看起來會頓）
  // 滑鼠滾輪一個刻度（deltaY 大）＝一格；觸控板的小幅連續捲動先累積，滿一格才走一格；手指滑照常用原生捲動
  const onWheel = e => {
    const c = cols.find(x => x.el.contains(e.target));
    if (!c) return;
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;   // 有些滑鼠回報「行」，換成 px
    c.target ??= c.index;
    if (Math.abs(dy) >= 50) c.target += Math.sign(dy) * Math.min(3, Math.max(1, Math.round(Math.abs(dy) / 100)));   // 轉得快（一次很大的量）可以一次走 2～3 格
    else {
      c.acc = (c.acc || 0) + dy;
      if (Math.abs(c.acc) < ITEM * 0.6) return;
      c.target += Math.sign(c.acc);
      c.acc = 0;
    }
    c.target = gsap.utils.clamp(0, c.items.length - 1, c.target);
    scrollToIdx(c, c.target);
  };
  const onColClick = e => {
    const item = e.target.closest('.k-tp-item');
    if (!item) return;
    const c = cols.find(x => x.el.contains(item));
    scrollToIdx(c, c.itemEls.indexOf(item));
  };
  const onKey = e => {
    const c = cols.find(x => x.el === e.target);
    if (c) {
      const map = { ArrowDown: c.index + 1, ArrowUp: c.index - 1, PageDown: c.index + 5, PageUp: c.index - 5, Home: 0, End: c.items.length - 1 };
      if (e.key in map) { e.preventDefault(); scrollToIdx(c, map[e.key]); return; }
    }
    if (e.key === 'Enter') { e.preventDefault(); close(true); }
    else if (e.key === 'Escape') { e.preventDefault(); close(false); }
  };
  const onPopClick = e => {
    if (e.target.closest('[data-k-done]')) close(true);
    else if (e.target.closest('[data-k-now]')) { const n = new Date(); toIdx({ h: n.getHours(), m: n.getMinutes() }).forEach((i, k) => scrollToIdx(cols[k], i)); }
  };
  const onOutside = e => { if (isOpen && !root.contains(e.target)) close(true); };

  field.addEventListener('click', onField);
  wheels.addEventListener('scroll', onScroll, { capture: true, passive: true });
  wheels.addEventListener('click', onColClick);
  wheels.addEventListener('wheel', onWheel, { passive: false });
  pop.addEventListener('keydown', onKey);
  pop.addEventListener('click', onPopClick);
  document.addEventListener('pointerdown', onOutside);
  writeField(false);

  return {
    open, close: () => close(true),
    set(v) { value = parse(v); writeField(true); if (isOpen) toIdx(value).forEach((i, k) => scrollToIdx(cols[k], i)); },
    get: () => iso(value),
    scrollTo: (col, i) => scrollToIdx(cols[col], i),   // 示範、測試用：把某個滾輪捲到第 i 格
    destroy() {
      field.removeEventListener('click', onField);
      wheels.removeEventListener('scroll', onScroll, { capture: true });
      wheels.removeEventListener('click', onColClick);
      wheels.removeEventListener('wheel', onWheel);
      pop.removeEventListener('keydown', onKey);
      pop.removeEventListener('click', onPopClick);
      document.removeEventListener('pointerdown', onOutside);
      gsap.killTweensOf([pop, valueEl, ...colEls]);
      wheels.innerHTML = '';
    }
  };
}

document.querySelectorAll('[data-k-time-picker]').forEach(el => initTimePicker(el));
