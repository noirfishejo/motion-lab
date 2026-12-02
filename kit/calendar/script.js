// 日期選擇器（Calendar）：換月份時整個月份往左或往右滑（0.45 秒 expo 快出），月份名稱跟著上下捲；高度不同（5 週、6 週）時補間
// · 選取範圍（data-range）：點第一天＝開始、第二天＝結束；開始和結束是實心方塊，中間的日子有一條淡色底，
//   範圍變長時新加進來的那幾格底色從開始那一側依序延伸過去；選了開始、還沒選結束時，滑過的地方先預覽
// · 單選（沒寫 data-range）：選中的那天是實心方塊，換一天時方塊直接移過去
// · 鍵盤（role="grid"）：←／→ 一天、↑／↓ 一週、Home／End 週頭週尾、PageUp／PageDown 換月、Enter／空白鍵選取；跨月時跟著滑過去
//
// 用法：initCalendar(root, { range, value, locale, weekStart, onChange })；有 data-k-calendar 的會自動初始化
//       data-range：選範圍；data-value="2026-12-08"（或 "2026-12-08/2026-12-12"）：起始值；data-week-start="1"：週一開頭
// 回傳 { set(start, end), get(), goTo(date), destroy() }；onChange({ start, end }) 在選定後呼叫，root 也會發出冒泡的 k-change
function initCalendar(root, options = {}) {
  const d = root.dataset;
  const opts = { range: root.hasAttribute('data-range'), value: d.value || '', locale: d.locale || 'en', weekStart: Number(d.weekStart ?? 0), ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = root.querySelector('.k-cal-month');
  const prevBtn = root.querySelector('[data-k-prev]');
  const nextBtn = root.querySelector('[data-k-next]');
  const viewport = root.querySelector('.k-cal-viewport');
  const weekdays = root.querySelector('.k-cal-weekdays');

  // ── 日期小工具：一律用當地時間的中午，避開夏令時間的跳點 ──
  const parse = s => { const [y, m, day] = s.split('-').map(Number); return new Date(y, m - 1, day, 12); };
  const key = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  const addDays = (dt, n) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n, 12);
  const sameMonth = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
  const fmtMonth = new Intl.DateTimeFormat(opts.locale, { month: 'long', year: 'numeric' });
  const fmtDay = new Intl.DateTimeFormat(opts.locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const fmtWeek = new Intl.DateTimeFormat(opts.locale, { weekday: 'narrow' });

  const today = new Date(); today.setHours(12, 0, 0, 0);
  const [v1, v2] = opts.value.split('/');
  let start = v1 ? parse(v1) : null, end = v2 ? parse(v2) : null;
  let view = new Date((start || today).getFullYear(), (start || today).getMonth(), 1, 12);
  let focusDate = start || today;
  let grid = null, cells = [], hover = null, prevRange = new Set();

  // 星期列（依 weekStart 排）
  weekdays.innerHTML = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(2026, 1, 1 + ((opts.weekStart + i) % 7), 12); // 2026-02-01 是星期日
    return `<span aria-hidden="true">${fmtWeek.format(dt)}</span>`;
  }).join('');

  // 一個月的格子：role="grid"，每週一個 row，每天一顆 button（只有焦點那天 tabindex 0）
  function build(month) {
    const g = document.createElement('div');
    g.className = 'k-cal-grid';
    g.setAttribute('role', 'grid');
    g.setAttribute('aria-label', fmtMonth.format(month));
    const first = new Date(month.getFullYear(), month.getMonth(), 1, 12);
    const lead = (first.getDay() - opts.weekStart + 7) % 7;
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const weeks = Math.ceil((lead + days) / 7);
    let html = '';
    for (let w = 0; w < weeks; w++) {
      html += '<div class="k-cal-row" role="row">';
      for (let i = 0; i < 7; i++) {
        const n = w * 7 + i - lead + 1;
        if (n < 1 || n > days) { html += '<span class="k-cal-cell" role="gridcell"></span>'; continue; }
        const dt = new Date(month.getFullYear(), month.getMonth(), n, 12);
        html += `<span class="k-cal-cell" role="gridcell"><span class="k-cal-band" aria-hidden="true"></span><button type="button" class="k-cal-day" data-date="${key(dt)}" tabindex="-1" aria-label="${fmtDay.format(dt)}">${n}</button></span>`;
      }
      html += '</div>';
    }
    g.innerHTML = html;
    return g;
  }

  // 依目前的 start／end／hover 標出每一格的狀態（class、aria 當下就設好）；新加進範圍的格子讓底色依序延伸
  function paint({ animateBand = true } = {}) {
    const lo = start, hi = end || (opts.range && start && hover ? hover : null);
    const a = lo && hi && hi < lo ? hi : lo, b = lo && hi && hi < lo ? lo : hi;
    const now = new Set();
    cells.forEach(btn => {
      const dt = parse(btn.dataset.date), k = btn.dataset.date;
      const isStart = start && k === key(start), isEnd = end && k === key(end);
      const inRange = opts.range && a && b && dt > a && dt < b;
      btn.classList.toggle('is-start', !!isStart);
      btn.classList.toggle('is-end', !!isEnd);
      btn.classList.toggle('is-today', k === key(today));
      btn.setAttribute('aria-selected', !!(isStart || isEnd || inRange));
      const cell = btn.parentElement;
      cell.classList.toggle('is-in', !!inRange);
      cell.classList.toggle('is-preview', !!inRange && !end);
      // 範圍的兩端也有半格底色：開始那天接右半、結束那天接左半，整條才連起來
      cell.classList.toggle('is-edge-start', !!(opts.range && a && b && k === key(a)));
      cell.classList.toggle('is-edge-end', !!(opts.range && a && b && k === key(b)));
      if (inRange) now.add(k);
    });
    // 新加進來的格子：底色從開始那一側依序延伸（只動 transform: scaleX）
    if (animateBand && !reduce) {
      const added = cells.filter(btn => now.has(btn.dataset.date) && !prevRange.has(btn.dataset.date)).map(btn => btn.previousElementSibling);
      const fromLeft = !(hover && start && hover < start && !end);
      if (added.length) gsap.fromTo(fromLeft ? added : added.reverse(), { scaleX: 0, transformOrigin: fromLeft ? '0% 50%' : '100% 50%' }, { scaleX: 1, duration: 0.3, ease: 'expo.out', stagger: 0.02, overwrite: true });
    }
    prevRange = now;
  }

  function setFocus(dt, { move = true } = {}) {
    focusDate = dt;
    cells.forEach(btn => { btn.tabIndex = btn.dataset.date === key(dt) ? 0 : -1; });
    if (move) cells.find(btn => btn.dataset.date === key(dt))?.focus({ preventScroll: true });
  }

  // 換到某個月：dir 1＝往後（新的月份從右邊進來）、-1＝往前；0＝第一次畫
  function show(month, dir = 0, focus = false) {
    const old = grid;
    const oldH = viewport.offsetHeight;
    view = new Date(month.getFullYear(), month.getMonth(), 1, 12);
    grid = build(view);
    viewport.append(grid);
    cells = [...grid.querySelectorAll('.k-cal-day')];
    prevRange = new Set();
    paint({ animateBand: false });
    setFocus(sameMonth(focusDate, view) ? focusDate : view, { move: focus });
    const newLabel = fmtMonth.format(view);
    if (!old || reduce || !dir) {
      old?.remove();
      label.textContent = newLabel;
      gsap.set(viewport, { height: 'auto' });
      return;
    }
    // 整個月份滑動：舊的往反方向滑出去，新的從移動方向滑進來；兩個都 absolute 疊在一起，外框高度補間
    gsap.set(old, { position: 'absolute', top: 0, left: 0, right: 0 });
    const newH = grid.offsetHeight;
    gsap.fromTo(viewport, { height: oldH }, { height: newH, duration: 0.45, ease: 'expo.out', clearProps: 'height' });
    gsap.to(old, { xPercent: -100 * dir, opacity: 0, duration: 0.45, ease: 'expo.out', onComplete: () => old.remove() });
    gsap.fromTo(grid, { xPercent: 100 * dir, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.45, ease: 'expo.out' });
    // 月份名稱：往後換的從下面捲上來，往前換的從上面捲下來
    gsap.timeline()
      .to(label, { yPercent: -60 * dir, opacity: 0, duration: 0.15, ease: 'power2.in' })
      .add(() => { label.textContent = newLabel; })
      .fromTo(label, { yPercent: 60 * dir }, { yPercent: 0, opacity: 1, duration: 0.35, ease: 'expo.out' });
  }

  function choose(dt) {
    if (!opts.range) { start = dt; end = null; }
    else if (!start || end) { start = dt; end = null; }        // 第一下（或重選）：開始
    else if (dt < start) { end = start; start = dt; }          // 點在開始之前：前後對調
    else { end = dt; }                                          // 第二下：結束
    hover = null;
    paint();
    // 選中的那天：實心方塊從 0.8 倍彈出來
    const btn = cells.find(b => b.dataset.date === key(dt));
    if (btn && !reduce) gsap.fromTo(btn, { scale: 0.8 }, { scale: 1, duration: 0.35, ease: 'expo.out' });
    if (!opts.range || end) {
      const value = { start: key(start), end: end ? key(end) : null };
      opts.onChange?.(value);
      root.dispatchEvent(new CustomEvent('k-change', { bubbles: true, detail: value }));
    }
  }

  // ── 事件 ──
  const onPrev = () => show(new Date(view.getFullYear(), view.getMonth() - 1, 1, 12), -1);
  const onNext = () => show(new Date(view.getFullYear(), view.getMonth() + 1, 1, 12), 1);
  const onClick = e => { const btn = e.target.closest('.k-cal-day'); if (btn) { setFocus(parse(btn.dataset.date), { move: false }); choose(parse(btn.dataset.date)); } };
  const onOver = e => {
    if (!opts.range || !start || end) return;
    const btn = e.target.closest('.k-cal-day');
    const dt = btn ? parse(btn.dataset.date) : null;
    if ((dt && hover && key(dt) === key(hover)) || (!dt && !hover)) return;
    hover = dt;
    paint();
  };
  const onLeave = () => { if (hover) { hover = null; paint(); } };
  const onKey = e => {
    const btn = e.target.closest('.k-cal-day');
    if (!btn) return;
    const dt = parse(btn.dataset.date);
    const dow = (dt.getDay() - opts.weekStart + 7) % 7;
    const moves = {
      ArrowLeft: addDays(dt, -1), ArrowRight: addDays(dt, 1), ArrowUp: addDays(dt, -7), ArrowDown: addDays(dt, 7),
      Home: addDays(dt, -dow), End: addDays(dt, 6 - dow),
      PageUp: new Date(dt.getFullYear(), dt.getMonth() - 1, Math.min(dt.getDate(), 28), 12),
      PageDown: new Date(dt.getFullYear(), dt.getMonth() + 1, Math.min(dt.getDate(), 28), 12)
    };
    if (e.key in moves) {
      e.preventDefault();
      const next = moves[e.key];
      if (sameMonth(next, view)) setFocus(next);
      else { focusDate = next; show(new Date(next.getFullYear(), next.getMonth(), 1, 12), next > dt ? 1 : -1, true); }
      if (opts.range && start && !end) { hover = next; paint(); }   // 鍵盤移動也預覽範圍
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(dt); }
  };

  prevBtn?.addEventListener('click', onPrev);
  nextBtn?.addEventListener('click', onNext);
  viewport.addEventListener('click', onClick);
  viewport.addEventListener('pointerover', onOver);
  viewport.addEventListener('pointerleave', onLeave);
  viewport.addEventListener('keydown', onKey);
  show(view);

  return {
    set(s, e2) { start = s ? parse(s) : null; end = e2 ? parse(e2) : null; if (start && !sameMonth(start, view)) show(start, start > view ? 1 : -1); else paint(); },
    get: () => ({ start: start ? key(start) : null, end: end ? key(end) : null }),
    goTo: s => { const dt = parse(s); if (!sameMonth(dt, view)) show(dt, dt > view ? 1 : -1); },
    preview: s => { hover = s ? parse(s) : null; paint(); },   // 示範、測試用：模擬滑過某一天
    pick: s => choose(parse(s)),
    next: onNext, prev: onPrev,
    destroy() {
      prevBtn?.removeEventListener('click', onPrev);
      nextBtn?.removeEventListener('click', onNext);
      viewport.removeEventListener('click', onClick);
      viewport.removeEventListener('pointerover', onOver);
      viewport.removeEventListener('pointerleave', onLeave);
      viewport.removeEventListener('keydown', onKey);
      gsap.killTweensOf([viewport, label, grid]);
      grid?.remove(); weekdays.innerHTML = '';
    }
  };
}

// 示範：選好的範圍寫在下面那行
document.querySelectorAll('[data-k-calendar]').forEach(el => el.addEventListener('k-change', e => {
  const status = el.querySelector('.k-cal-status');
  if (status) status.textContent = e.detail.end ? `${e.detail.start} → ${e.detail.end}` : e.detail.start;
}));

document.querySelectorAll('[data-k-calendar]').forEach(el => initCalendar(el));
