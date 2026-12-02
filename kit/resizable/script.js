// 可拖曳分割面板（Resizable）：拖中間的分隔線調整左右兩欄的寬度
// · 拖曳：分隔線緊跟游標（不補間，手感才「黏」），放開時如果拖得比最小寬度還窄一半以上，就收合到 0
// · 鍵盤：分隔線是 role="separator"，←／→ 一次 5%、Home／End 到最小／最大、Enter 收合或展開；這些用 0.35 秒 expo 快出補間過去
// · 雙擊分隔線：補間回預設比例
// · 寬度用百分比存在一個物件上（{ p }），每一格寫進左欄的 flex-basis；拖曳和補間共用同一個值，兩邊接得起來
//
// 用法：initResizable(root, { min, max, initial, collapsible, onChange })；有 data-k-resizable 的會自動初始化
//       root 裡兩個 [data-k-pane]（左、右）和一個 [data-k-handle]（分隔線）
//       data-min／data-max（%，預設 15／85）、data-initial（%，預設 50）、data-collapsible（可以收合到 0）
// 回傳 { set(percent), collapse(), expand(), get(), destroy() }
function initResizable(root, options = {}) {
  const d = root.dataset;
  const opts = { min: Number(d.min ?? 15), max: Number(d.max ?? 85), initial: Number(d.initial ?? 50), collapsible: root.hasAttribute('data-collapsible'), ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [paneA] = root.querySelectorAll('[data-k-pane]');
  const handle = root.querySelector('[data-k-handle]');
  const st = { p: opts.initial };
  let last = opts.initial;    // 收合前的寬度：展開時回到這裡
  let dragging = false;

  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-orientation', 'vertical');
  handle.setAttribute('aria-valuemin', opts.collapsible ? 0 : opts.min);
  handle.setAttribute('aria-valuemax', opts.max);
  handle.tabIndex = 0;
  if (paneA.id) handle.setAttribute('aria-controls', paneA.id);

  function render() {
    paneA.style.flexBasis = `${st.p}%`;
    const v = Math.round(st.p);
    handle.setAttribute('aria-valuenow', v);
    root.classList.toggle('is-collapsed', v === 0);
  }
  // 值當下就決定好（夾在範圍裡），動畫只負責滑過去
  const clampP = p => (opts.collapsible && p <= 0 ? 0 : gsap.utils.clamp(opts.min, opts.max, p));
  function set(p, animate = true) {
    p = clampP(p);
    if (p > 0) last = p;
    gsap.killTweensOf(st);
    if (animate && !reduce) gsap.to(st, { p, duration: 0.35, ease: 'expo.out', onUpdate: render });
    else { st.p = p; render(); }
    opts.onChange?.(p);
  }
  const collapse = () => set(0);
  const expand = () => set(last || opts.initial);

  // ── 拖曳：游標在容器裡的位置換成百分比，分隔線緊跟著（不補間） ──
  const toP = x => { const r = root.getBoundingClientRect(); return ((x - r.left) / r.width) * 100; };
  const onDown = e => {
    if (e.button !== 0) return;
    dragging = true;
    handle.setPointerCapture(e.pointerId);
    root.classList.add('is-dragging');
    gsap.killTweensOf(st);
  };
  const onMove = e => {
    if (!dragging) return;
    // 拖得比最小寬度還窄：給一點阻力（像橡皮筋），讓人知道「再拖就會收起來」
    let p = toP(e.clientX);
    if (p < opts.min) p = opts.min - Math.sqrt(opts.min - p) * 2;
    st.p = gsap.utils.clamp(0, opts.max, p);
    render();
  };
  const onUp = e => {
    if (!dragging) return;
    dragging = false;
    root.classList.remove('is-dragging');
    if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
    // 放開：拖到比最小寬度的一半還窄就收合，否則彈回範圍裡
    if (opts.collapsible && toP(e.clientX) < opts.min / 2) collapse();
    else set(st.p);
  };
  const onKey = e => {
    const map = { ArrowLeft: st.p - 5, ArrowRight: st.p + 5, Home: opts.collapsible ? 0 : opts.min, End: opts.max };
    if (e.key in map) { e.preventDefault(); set(st.p === 0 && e.key === 'ArrowRight' ? opts.min : map[e.key]); }
    else if (e.key === 'Enter' && opts.collapsible) { e.preventDefault(); st.p === 0 ? expand() : collapse(); }
  };
  const onDbl = () => set(opts.initial);

  handle.addEventListener('pointerdown', onDown);
  handle.addEventListener('pointermove', onMove);
  handle.addEventListener('pointerup', onUp);
  handle.addEventListener('pointercancel', onUp);
  handle.addEventListener('keydown', onKey);
  handle.addEventListener('dblclick', onDbl);
  render();

  return {
    set, collapse, expand, get: () => st.p,
    destroy() {
      handle.removeEventListener('pointerdown', onDown);
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onUp);
      handle.removeEventListener('keydown', onKey);
      handle.removeEventListener('dblclick', onDbl);
      gsap.killTweensOf(st);
      paneA.style.flexBasis = '';
    }
  };
}

document.querySelectorAll('[data-k-resizable]').forEach(el => initResizable(el));
