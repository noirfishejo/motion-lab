// ── 試著改這幾個數字 ──
const SLIDE = 0.45;          // 換月時整個月份滑動、高度補間的秒數（expo.out）
const BAND = 0.4;            // 範圍底色延伸過去的秒數（expo.out）；兩端用同一個數值補間，跨週也是一條線連續畫過去

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 日期選擇器（選範圍）：換月份時整個月份往移動方向滑、月份名稱上下捲；
// 點第一天＝入住、第二天＝退房，中間的底色從入住那一側一路畫過去（每週一條、跨週接著畫）；還沒選退房時，滑過（或用方向鍵移過）的地方先預覽
// 鍵盤：role="grid"，←→ 一天、↑↓ 一週、Home／End 週頭週尾、PageUp／PageDown 換月、Enter 選取（roving tabindex）
function initCalendar(root, options = {}) {
  const d = root.dataset;
  const opts = { range: root.hasAttribute('data-range'), value: d.value || '', locale: d.locale || 'en', weekStart: Number(d.weekStart ?? 0), ...options };
    const label = root.querySelector('.cal-month');
  const prevBtn = root.querySelector('[data-prev]');
  const nextBtn = root.querySelector('[data-next]');
  const viewport = root.querySelector('.cal-viewport');
  const weekdays = root.querySelector('.cal-weekdays');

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
  let grid = null, cells = [], hover = null;
  const band = { a: 0, b: 0 };
  let bandStart = '';             // 底色是從哪一天開始的：換了起點就直接重設，不從舊的位置滑過去   // 範圍底色的兩端（單位＝格，0＝這個月第一列的最左邊）

  // 星期列（依 weekStart 排）
  weekdays.innerHTML = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(2026, 1, 1 + ((opts.weekStart + i) % 7), 12); // 2026-02-01 是星期日
    return `<span aria-hidden="true">${fmtWeek.format(dt)}</span>`;
  }).join('');

  // 一個月的格子：role="grid"，每週一個 row，每天一顆 button（只有焦點那天 tabindex 0）
  function build(month) {
    const g = document.createElement('div');
    g.className = 'cal-grid';
    g.setAttribute('role', 'grid');
    g.setAttribute('aria-label', fmtMonth.format(month));
    const first = new Date(month.getFullYear(), month.getMonth(), 1, 12);
    const lead = (first.getDay() - opts.weekStart + 7) % 7;
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const weeks = Math.ceil((lead + days) / 7);
    let html = '';
    for (let w = 0; w < weeks; w++) {
      html += '<div class="cal-row" role="row">';
      for (let i = 0; i < 7; i++) {
        const n = w * 7 + i - lead + 1;
        if (n < 1 || n > days) { html += '<span class="cal-cell" role="gridcell"></span>'; continue; }
        const dt = new Date(month.getFullYear(), month.getMonth(), n, 12);
        html += `<span class="cal-cell" role="gridcell"><button type="button" class="cal-day" data-date="${key(dt)}" tabindex="-1" aria-label="${fmtDay.format(dt)}">${n}</button></span>`;
      }
      html += '</div>';
    }
    // 範圍底色：每一週一條（最多 6 條），疊在日期按鈕底下
    g.innerHTML = `<div class="cal-bands" aria-hidden="true">${'<span></span>'.repeat(weeks)}</div>${html}`;
    g._lead = lead; g._days = days; g._weeks = weeks;
    return g;
  }

  // 依目前的 start／end／hover 標出每一格的狀態（class、aria 當下就設好）；新加進範圍的格子讓底色依序延伸
  function paint({ animate = true } = {}) {
    const lo = start, hi = end || (opts.range && start && hover ? hover : null);
    const a = lo && hi && hi < lo ? hi : lo, b = lo && hi && hi < lo ? lo : hi;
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
    });
    moveBand(a, b, animate);
  }

  // 日期 → 這個月格子裡的位置（單位＝格）；不在這個月的夾到頭尾
  function unit(dt, edge) {
    if (dt < new Date(view.getFullYear(), view.getMonth(), 1, 12)) return 0;
    if (dt > new Date(view.getFullYear(), view.getMonth(), grid._days, 12)) return grid._weeks * 7;
    return grid._lead + dt.getDate() - 1 + edge;
  }
  // 底色的兩端補間到新的位置（從方塊中間到方塊中間）；沒有範圍時縮成一個點、直接放在開始那天
  function moveBand(a, b, animate) {
    const has = opts.range && a && b;
    const to = has ? { a: unit(a, 0.5), b: unit(b, 0.5) } : (() => { const u = start ? unit(start, 0.5) : 0; return { a: u, b: u }; })();
    grid.querySelector('.cal-bands').classList.toggle('is-preview', !end);
    gsap.killTweensOf(band);
    // 換了新的起點（或還沒有底色）：直接放好；其他情況都從目前畫到的位置補間過去，不會從頭來
    const startKey = start ? key(start) : '';
    const jump = startKey !== bandStart || (band.a === band.b && to.a === to.b);
    bandStart = startKey;
    if (!animate || reduce || jump) { Object.assign(band, to); drawBand(); }
    else gsap.to(band, { ...to, duration: BAND, ease: 'expo.out', onUpdate: drawBand });
  }
  // 把 band.a～band.b 畫成每一週一段：同一個數值跨週也連續，所以看起來是一條線一路畫過去
  function drawBand() {
    const rows = grid.querySelectorAll('.cal-row');
    const spans = grid.querySelectorAll('.cal-bands span');
    const w = grid.clientWidth / 7;
    rows.forEach((row, r) => {
      const lo = Math.max(band.a, r * 7), hi = Math.min(band.b, r * 7 + 7), sp = spans[r];
      if (hi - lo <= 0.001) { sp.style.width = '0px'; return; }
      sp.style.transform = `translate(${(lo - r * 7) * w}px, ${row.offsetTop + 4}px)`;   // 上下各留 4px，和方塊同高
      sp.style.width = `${(hi - lo) * w}px`;
      sp.style.height = `${row.offsetHeight - 8}px`;
    });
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
    cells = [...grid.querySelectorAll('.cal-day')];
    paint({ animate: false });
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
    gsap.fromTo(viewport, { height: oldH }, { height: newH, duration: SLIDE, ease: 'expo.out', clearProps: 'height' });
    gsap.to(old, { xPercent: -100 * dir, opacity: 0, duration: SLIDE, ease: 'expo.out', onComplete: () => old.remove() });
    gsap.fromTo(grid, { xPercent: 100 * dir, opacity: 0 }, { xPercent: 0, opacity: 1, duration: SLIDE, ease: 'expo.out' });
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
  const onClick = e => { const btn = e.target.closest('.cal-day'); if (btn) { setFocus(parse(btn.dataset.date), { move: false }); choose(parse(btn.dataset.date)); } };
  const onOver = e => {
    if (!opts.range || !start || end) return;
    // 滑到日期之間的空隙（不在任何一天上）：不算離開，保留目前的預覽；只有滑出整個日曆才清掉（onLeave）
    // 不然每經過一次空隙，底色就縮回起點、下一格又從頭長一次
    const btn = e.target.closest('.cal-day');
    if (!btn) return;
    const dt = parse(btn.dataset.date);
    if (hover && key(dt) === key(hover)) return;
    hover = dt;
    paint();   // 底色從「目前已經延伸到的位置」補間到新的一天，不會從頭來
  };
  const onLeave = () => { if (hover) { hover = null; paint(); } };
  const onKey = e => {
    const btn = e.target.closest('.cal-day');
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

const fmt = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' });
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const cal = initCalendar(document.querySelector('[data-calendar]'), {
  range: true,
  onChange: ({ start, end }) => {
    document.getElementById('checkIn').textContent = fmt.format(toDate(start));
    document.getElementById('checkOut').textContent = end ? fmt.format(toDate(end)) : '—';
    document.getElementById('nights').textContent = end ? Math.round((toDate(end) - toDate(start)) / 864e5) : '—';
  }
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 示範用下個月的日期：不管今天是幾號，畫面都一樣
  const now = new Date(), y = now.getFullYear(), m = now.getMonth() + 1;
  const day = n => { const dt = new Date(y, m, n, 12); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`; };
  gsap.delayedCall(0.4, () => cal.next());                         // 換到下個月：整個月份從右邊滑進來
  gsap.delayedCall(1.2, () => cal.pick(day(9)));                   // 入住
  [11, 13, 15].forEach((n, i) => gsap.delayedCall(1.6 + i * 0.3, () => cal.preview(day(n)))); // 滑過：範圍預覽一格一格延伸
  gsap.delayedCall(2.7, () => cal.pick(day(15)));                  // 退房
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
