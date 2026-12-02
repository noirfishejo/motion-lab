// ── 試著改這幾個數字 ──
const MIN = 20;       // 左欄最窄（%）；放手時比它的一半還窄就收合
const MAX = 70;       // 左欄最寬（%）
const START = 32;     // 預設比例（雙擊分隔線回到這裡）
const STEP = 5;       // 鍵盤 ← → 一次調整幾 %
const SETTLE = 0.35;  // 放手彈回、鍵盤、收合、雙擊的補間秒數（expo.out）；拖曳中不補間，分隔線緊跟游標

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const status = document.getElementById('status');

// 可拖曳分割面板：寬度用百分比存在一個物件上（{ p }），每一格寫進左欄的 flex-basis；拖曳和補間共用同一個值
function initResizable(root, options = {}) {
  const d = root.dataset;
  const opts = { min: Number(d.min ?? 15), max: Number(d.max ?? 85), initial: Number(d.initial ?? 50), collapsible: root.hasAttribute('data-collapsible'), ...options };
    const [paneA] = root.querySelectorAll('[data-pane]');
  const handle = root.querySelector('[data-handle]');
  const grip = handle.querySelector('.grip');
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
    if (animate && !reduce) gsap.to(st, { p, duration: SETTLE, ease: 'expo.out', onUpdate: render });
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
    if (!reduce) gsap.to(grip, { height: 44, marginTop: -22, duration: 0.3, ease: 'expo.out' }); // 抓起來：把手長出來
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
    if (!reduce) gsap.to(grip, { height: 24, marginTop: -12, duration: 0.4, ease: 'expo.out' });
    if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
    // 放開：拖到比最小寬度的一半還窄就收合，否則彈回範圍裡
    if (opts.collapsible && toP(e.clientX) < opts.min / 2) collapse();
    else set(st.p);
  };
  const onKey = e => {
    const map = { ArrowLeft: st.p - STEP, ArrowRight: st.p + STEP, Home: opts.collapsible ? 0 : opts.min, End: opts.max };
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


const split = initResizable(document.querySelector('[data-split]'), {
  min: MIN, max: MAX, initial: START, collapsible: true,
  onChange: p => { status.textContent = p === 0 ? 'Files: folded' : `Files: ${Math.round(p)}%`; }
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  gsap.delayedCall(0.5, () => split.set(52));   // 拉寬
  gsap.delayedCall(1.4, () => split.set(22));   // 拉窄
  gsap.delayedCall(2.3, () => split.collapse()); // 收合（Enter）
  gsap.delayedCall(3.2, () => split.expand());   // 展開回上一次的寬度
  gsap.delayedCall(4.1, () => split.set(START)); // 雙擊：回到預設
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
