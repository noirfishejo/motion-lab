// 底部抽屜：從畫面底部滑上來，抓住頂端（把手＋標題）往下拖可以關閉
// · 拖曳用 pointer 事件自己寫（不用 Draggable 外掛）：setPointerCapture 讓手指滑出抽屜也繼續收到移動
// · 放開時看兩件事：拖得夠遠（超過高度的 closeDistance）或往下甩得夠快（超過 closeVelocity px/s）→ 關閉；否則彈回去
// · 甩下去關閉時，接著放手當下的速度往下滑，不會「放手後頓一下」
// · 用原生 <dialog> 的 showModal()：後面的內容自動 inert，Esc 觸發 cancel
//
// 用法：initDrawer(root, { closeDistance, closeVelocity, onOpen, onClose })；有 data-k-drawer 的會自動初始化
//       root 裡要有 <dialog class="k-drawer">；data-k-open 打開、data-k-close="值" 關閉
//       data-close-distance（0～1，預設 0.3）、data-close-velocity（px/s，預設 600）
// 回傳 { open(opener), close(value), destroy() }；onClose(value) 收到 data-k-close 的值（Esc＝'cancel'，拖曳＝'drag'）
let kDrawerCount = 0;
function initDrawer(root, options = {}) {
  const opts = {
    closeDistance: Number(root.dataset.closeDistance ?? 0.3),
    closeVelocity: Number(root.dataset.closeVelocity ?? 600),
    ...options
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dialog = root.querySelector('dialog');
  const panel = dialog.querySelector('.k-drawer-panel');
  const scrim = dialog.querySelector('.k-drawer-scrim');
  const head = dialog.querySelector('.k-drawer-head') || panel;
  const triggers = [...root.querySelectorAll('[data-k-open]')];
  const uid = `k-drawer-${++kDrawerCount}`;

  const title = dialog.querySelector('.k-drawer-title');
  if (title) { title.id ||= `${uid}-title`; dialog.setAttribute('aria-labelledby', title.id); }
  triggers.forEach(t => { t.setAttribute('aria-haspopup', 'dialog'); t.setAttribute('aria-expanded', 'false'); });
  dialog.setAttribute('data-lenis-prevent', ''); // 頁面用 Lenis 平滑捲動時，讓面板裡的內容照常能捲（Lenis 預設會攔下整頁的滾輪）

  let opener = null, closing = false, tl = null, drag = null;
  const height = () => panel.offsetHeight;

  function open(from = document.activeElement) {
    if (dialog.open && !closing) return;
    const wasClosing = closing;
    tl?.kill();
    closing = false;
    opener = from;
    if (!dialog.open) dialog.showModal();
    triggers.forEach(t => t.setAttribute('aria-expanded', 'true'));
    opts.onOpen?.();
    if (reduce) { gsap.set([panel, scrim], { clearProps: 'all' }); return; }
    // 用 px 的 y（不用 yPercent）：拖曳時也是 px，兩邊接得起來
    tl = gsap.timeline();
    if (wasClosing) tl.to(scrim, { opacity: 1, duration: 0.3, ease: 'power1.out' }).to(panel, { y: 0, duration: 0.6, ease: 'expo.out' }, 0);
    else tl.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' })
      .fromTo(panel, { y: height() }, { y: 0, duration: 0.6, ease: 'expo.out' }, 0);
  }

  // velocity：放手時往下的速度（px/s）；0＝按鈕或 Esc 關閉
  function close(value, velocity = 0) {
    if (!dialog.open || closing) return;
    closing = true;
    drag = null;
    triggers.forEach(t => t.setAttribute('aria-expanded', 'false'));
    opts.onClose?.(value);
    const done = () => {
      closing = false;
      dialog.close(value == null ? '' : String(value));
      gsap.set([panel, scrim], { clearProps: 'all' });
      opener?.focus?.({ preventScroll: true });
    };
    if (reduce) return done();
    tl?.kill();
    const h = height(), y = gsap.getProperty(panel, 'y');
    // 甩下去的：power2.out 一開始的速度＝2×距離÷時長，所以時長＝2×剩下距離÷放手速度，動畫才接得上手指的速度
    // 按鈕、Esc、慢慢拖過門檻的：0.3 秒 power2.in（離場越走越快）
    const flung = velocity > 200;
    const duration = flung ? gsap.utils.clamp(0.12, 0.3, (2 * (h - y)) / velocity) : 0.3;
    tl = gsap.timeline({ onComplete: done })
      .to(panel, { y: h, duration, ease: flung ? 'power2.out' : 'power2.in' })
      .to(scrim, { opacity: 0, duration, ease: 'power1.in' }, 0);
  }

  function snapBack() {
    if (reduce) { gsap.set(panel, { y: 0 }); gsap.set(scrim, { opacity: 1 }); return; }
    tl?.kill();
    tl = gsap.timeline()
      .to(panel, { y: 0, duration: 0.5, ease: 'expo.out' })
      .to(scrim, { opacity: 1, duration: 0.3, ease: 'power1.out' }, 0);
  }

  // ── 拖曳 ──
  const onDown = e => {
    if (!dialog.open || closing || e.button !== 0) return;
    if (e.target.closest('button, a, input, select, textarea')) return; // 頂端的關閉按鈕要能正常點
    tl?.kill(); // 打開動畫還沒播完就抓住：從目前的位置接手
    head.setPointerCapture(e.pointerId);
    const now = performance.now();
    drag = { id: e.pointerId, offset: e.clientY - gsap.getProperty(panel, 'y'), samples: [{ y: e.clientY, t: now }] };
  };
  const onMove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    let y = e.clientY - drag.offset;
    // 往上拉超過全開：只給一點點位移（像橡皮筋），讓手指知道「到頂了」
    if (y < 0) y = -Math.sqrt(-y) * 2;
    gsap.set(panel, { y });
    gsap.set(scrim, { opacity: 1 - Math.max(0, y) / height() }); // 拖越下面背景越亮：看得出「放手就會關」
    // 只留最近 100ms 的位置算速度：整段拖曳的平均速度會被前面慢慢拖的部分拉低
    const now = performance.now();
    drag.samples.push({ y: e.clientY, t: now });
    drag.samples = drag.samples.filter(s => now - s.t < 100);
  };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const s = drag.samples, a = s[0], b = s.at(-1);
    drag = null;
    if (head.hasPointerCapture(e.pointerId)) head.releasePointerCapture(e.pointerId);
    // 停住一下才放手（最後一筆超過 100ms 前）：不算甩
    const velocity = performance.now() - b.t > 100 || b.t === a.t ? 0 : ((b.y - a.y) / (b.t - a.t)) * 1000;
    const y = gsap.getProperty(panel, 'y');
    const far = y > height() * opts.closeDistance && velocity > -200;     // 拖得夠遠，而且不是正在往上甩
    const fast = velocity > opts.closeVelocity && y > 0;
    if (e.type !== 'pointercancel' && (far || fast)) close('drag', velocity);
    else snapBack();
  };

  const onTrigger = e => open(e.currentTarget);
  const onClick = e => {
    const el = e.target.closest('[data-k-close]');
    if (el && !closing) close(el.dataset.kClose || 'cancel');
  };
  const onCancel = e => { e.preventDefault(); close('cancel'); };
  // 瀏覽器自己關掉的（例如短時間內連按兩次 Esc，第二次攔不下來）：狀態跟著對齊
  const onNativeClose = () => {
    if (closing) return;
    tl?.kill();
    triggers.forEach(t => t.setAttribute('aria-expanded', 'false'));
    gsap.set([panel, scrim], { clearProps: 'all' });
  };
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const onKey = e => {
    if (e.key !== 'Tab') return;
    const list = [...panel.querySelectorAll(FOCUSABLE)].filter(el => el.getClientRects().length);
    if (!list.length) return;
    const first = list[0], last = list.at(-1);
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  triggers.forEach(t => t.addEventListener('click', onTrigger));
  dialog.addEventListener('click', onClick);
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('close', onNativeClose);
  dialog.addEventListener('keydown', onKey);
  head.addEventListener('pointerdown', onDown);
  head.addEventListener('pointermove', onMove);
  head.addEventListener('pointerup', onUp);
  head.addEventListener('pointercancel', onUp);

  return {
    open,
    close: value => close(value),
    destroy() {
      tl?.kill();
      triggers.forEach(t => { t.removeEventListener('click', onTrigger); t.removeAttribute('aria-expanded'); });
      dialog.removeEventListener('click', onClick);
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('close', onNativeClose);
      dialog.removeEventListener('keydown', onKey);
      head.removeEventListener('pointerdown', onDown);
      head.removeEventListener('pointermove', onMove);
      head.removeEventListener('pointerup', onUp);
      head.removeEventListener('pointercancel', onUp);
      if (dialog.open) dialog.close();
      gsap.set([panel, scrim], { clearProps: 'all' });
    }
  };
}

document.querySelectorAll('[data-k-drawer]').forEach(el => initDrawer(el));
