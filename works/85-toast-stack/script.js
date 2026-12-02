// ── 試著改這幾個數字 ──
const PEEK = 10;   // 收合時每往後一層往上露出多少 px
const GAP = 10;    // 展開時每則之間的距離
const MOVE = 0.4;  // 補間到新位置的秒數（expo.out）
const LIFE = 6;    // 每則停留幾秒（展開時暫停）

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 堆疊 Toast（Sonner 風格）：通知疊成一疊，新的在最前面，後面的往上露出 PEEK px、每層縮小 5%（最多看得到 3 層）
// 滑過（或鍵盤聚焦）整疊展開成一列、計時暫停；每則可以按 ✕ 或往右拖走
// 位置全部用 transform，每次有變化就呼叫 layout() 把每一則補間到新位置：新的進來、舊的離開、展開收合都是同一套
function createToastStack(list, options = {}) {
  const opts = { life: LIFE, max: 5, gap: GAP, peek: PEEK, visible: 3, closeLabel: 'Dismiss', ...options };
    const ICONS = { success: 'ph-check-circle', error: 'ph-warning-circle', info: 'ph-info' };
  let toasts = [];       // 新的在前面
  let expanded = false, seq = 0;

  // 把每一則放到該在的位置：收合＝疊起來，展開＝排成一列
  function layout(animate = true) {
    let offset = 0;
    toasts.forEach((t, k) => {
      const el = t.el;
      const h = el.offsetHeight;
      const to = expanded
        ? { y: -offset, scale: 1, opacity: 1 }
        : { y: -k * opts.peek, scale: 1 - k * 0.05, opacity: k < opts.visible ? 1 : 0 };
      offset += h + opts.gap;
      el.style.zIndex = toasts.length - k;
      el.inert = !expanded && k > 0;                 // 收合時後面那幾則看不清楚：Tab 跳過
      el.setAttribute('aria-hidden', !expanded && k >= opts.visible);
      if (!animate || reduce) gsap.set(el, to);
      else gsap.to(el, { ...to, duration: MOVE, ease: 'expo.out', overwrite: 'auto' });
    });
    // 容器高度：收合時＝最前面那則（加上露出的部分），展開時＝整列；滑鼠移動範圍才對
    const front = toasts[0]?.el.offsetHeight || 0;
    const shown = Math.min(toasts.length, opts.visible);
    list.style.height = `${expanded ? Math.max(0, offset - opts.gap) : front + Math.max(0, shown - 1) * opts.peek}px`;
  }

  function setExpanded(on) {
    if (on === expanded) return;
    expanded = on;
    toasts.forEach(t => (on ? t.timer.pause() : t.timer.resume())); // 展開時在看：暫停所有計時
    layout();
  }

  function dismiss(id) {
    const t = toasts.find(x => x.id === id);
    if (!t) return;
    toasts = toasts.filter(x => x !== t);
    t.timer.kill();
    const done = () => { t.el.remove(); };
    if (reduce) { done(); layout(false); return; }
    // 離開：往右滑出淡掉（拖走的已經在右邊，接著滑）；其他的同時補位
    gsap.to(t.el, { x: '+=60', opacity: 0, duration: 0.25, ease: 'power2.in', overwrite: true, onComplete: done });
    layout();
  }

  function show(message, type = 'info', extra = {}) {
    const id = ++seq;
    const el = document.createElement('li');
    el.className = 'toast';
    el.dataset.type = type;
    el.innerHTML = `<i class="ph-light ${ICONS[type] || ICONS.info} toast-icon" aria-hidden="true"></i><div class="toast-body"><p class="toast-title"></p>${extra.description ? '<p class="toast-desc"></p>' : ''}</div><button class="toast-close" type="button"><i class="ph-light ph-x" aria-hidden="true"></i></button>`;
    el.querySelector('.toast-title').textContent = message;
    if (extra.description) el.querySelector('.toast-desc').textContent = extra.description;
    el.querySelector('.toast-close').setAttribute('aria-label', opts.closeLabel);
    el.querySelector('.toast-close').addEventListener('click', () => dismiss(id));
    list.prepend(el);
    const t = { id, el, timer: gsap.delayedCall(extra.life ?? opts.life, () => dismiss(id)) };
    if (expanded) t.timer.pause();
    toasts.unshift(t);
    // 超過上限：最舊的先離開
    if (toasts.length > opts.max) dismiss(toasts.at(-1).id);
    enableDrag(t);
    // 新的：從下方 100% 滑上來淡入；其他的同時往後退一層
    if (!reduce) gsap.set(el, { y: el.offsetHeight + 16, opacity: 0, scale: 1 });
    layout();
    return id;
  }

  // 往右拖走：拖超過 80px 或甩得夠快就關掉，否則彈回去（用 pointer 事件自己寫，不需要 Draggable）
  function enableDrag(t) {
    let start = null;
    t.el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button')) return;
      start = { x: e.clientX, t: performance.now() };
      t.el.setPointerCapture(e.pointerId);
    });
    t.el.addEventListener('pointermove', e => {
      if (!start) return;
      const dx = Math.max(0, e.clientX - start.x);
      gsap.set(t.el, { x: dx, opacity: 1 - Math.min(0.6, dx / 200) });
    });
    const end = e => {
      if (!start) return;
      const dx = e.clientX - start.x, v = dx / Math.max(1, performance.now() - start.t);
      start = null;
      if (dx > 80 || v > 0.6) dismiss(t.id);
      else gsap.to(t.el, { x: 0, opacity: 1, duration: 0.4, ease: 'expo.out' });
    };
    t.el.addEventListener('pointerup', end);
    t.el.addEventListener('pointercancel', end);
  }

  const onEnter = () => setExpanded(true);
  const onLeave = () => setExpanded(false);
  const onFocusIn = () => setExpanded(true);
  const onFocusOut = e => { if (!list.contains(e.relatedTarget)) setExpanded(false); };
  list.addEventListener('pointerenter', onEnter);
  list.addEventListener('pointerleave', onLeave);
  list.addEventListener('focusin', onFocusIn);
  list.addEventListener('focusout', onFocusOut);
  list.style.height = '0px';

  return {
    show, dismiss, expand: setExpanded,   // expand：示範用（平常是滑過或聚焦時自己展開）
    clear: () => toasts.slice().forEach(t => dismiss(t.id)),
    destroy() {
      toasts.forEach(t => { t.timer.kill(); t.el.remove(); });
      toasts = [];
      list.removeEventListener('pointerenter', onEnter);
      list.removeEventListener('pointerleave', onLeave);
      list.removeEventListener('focusin', onFocusIn);
      list.removeEventListener('focusout', onFocusOut);
    }
  };
}


const stack = createToastStack(document.getElementById('toasts'));
const MESSAGES = {
  info: ['3 new comments', 'Maya replied on the hero banner'],
  error: ['Upload failed', 'hero-banner.png · check your connection']
};
const FILES = ['hero-banner.png', 'product-shot.jpg', 'brand-guide.pdf'];
const upload = () => FILES.forEach((f, i) => gsap.delayedCall(i * 0.35, () => stack.show('Uploaded', 'success', { description: f })));
document.getElementById('uploadBtn').addEventListener('click', upload);
document.querySelectorAll('[data-type]').forEach(b => b.addEventListener('click', () => {
  const [title, description] = MESSAGES[b.dataset.type];
  stack.show(title, b.dataset.type, { description });
}));

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  gsap.delayedCall(0.3, upload);                 // 連續三則：疊成一疊，後面的往後退一層
  gsap.delayedCall(2.2, () => stack.expand(true));  // 滑過：整疊展開成一列
  gsap.delayedCall(3.6, () => stack.expand(false)); // 離開：收回去
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
