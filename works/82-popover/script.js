// ── 試著改這幾個數字 ──
const OPEN = 0.3;          // 打開的秒數（expo.out）
const CLOSE = 0.15;        // 關閉的秒數（power2.in：收起來要快）
const DRIFT = 6;           // 從觸發元素那一側位移多少 px 浮出來
const HOVER_OPEN = 0.5;    // 名片：滑過要停多久才出現（只是經過不會閃出來）
const HOVER_CLOSE = 0.25;  // 名片：離開等多久才收（滑到名片上的那段空隙不會先關掉）
const GAP = 8;             // 浮層和觸發元素的距離
const MARGIN = 8;          // 離視窗邊緣至少多遠

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 每一組 [data-popover]：觸發元素 [data-trigger]＋浮層 .pop；data-hover＝名片模式
function setupPopover(root) {
  const hover = root.hasAttribute('data-hover');
  const align = root.dataset.align || 'center';
  const trigger = root.querySelector('[data-trigger]');
  const pop = root.querySelector('.pop');
  // 搬到 body 最外層：fixed 定位不會被有 overflow 或 transform 的祖先切掉、帶跑
  document.body.append(pop);

  let isOpen = false, timer = null, side = 'bottom';

  // 先放下面，放不下翻到上面；左右照 align 對齊，再夾在視窗裡
  function place() {
    const r = trigger.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    const below = r.bottom + GAP, above = r.top - GAP - h;
    side = below + h <= innerHeight - MARGIN || above < MARGIN ? 'bottom' : 'top';
    let x = align === 'start' ? r.left : align === 'end' ? r.right - w : r.left + r.width / 2 - w / 2;
    x = gsap.utils.clamp(MARGIN, Math.max(MARGIN, innerWidth - w - MARGIN), x);
    // transform-origin 對準觸發元素的中線：浮層像是從按鈕「長」出來，翻到上面時就從下緣長出來
    const ox = gsap.utils.clamp(0, w, r.left + r.width / 2 - x);
    gsap.set(pop, { x: Math.round(x), y: Math.round(side === 'bottom' ? below : above), transformOrigin: `${ox}px ${side === 'bottom' ? 0 : h}px` });
  }

  function open({ focus = false } = {}) {
    clearTimeout(timer);
    if (isOpen) return;
    isOpen = true;
    pop.classList.add('is-open');
    if (!hover) trigger.setAttribute('aria-expanded', 'true'); // 狀態當下就改
    gsap.killTweensOf(pop);
    gsap.set(pop, { clearProps: 'opacity,scale' });
    place();
    if (focus) (pop.querySelector('input, button') || pop).focus({ preventScroll: true }); // 鍵盤打開：焦點進到浮層裡
    if (reduce) return;
    const y = gsap.getProperty(pop, 'y');
    gsap.fromTo(pop, { opacity: 0, scale: 0.96, y: y + (side === 'bottom' ? -DRIFT : DRIFT) }, { opacity: 1, scale: 1, y, duration: OPEN, ease: 'expo.out' });
  }

  function close({ returnFocus = false } = {}) {
    clearTimeout(timer);
    if (!isOpen) return;
    isOpen = false;
    if (!hover) trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus) trigger.focus({ preventScroll: true });
    const done = () => pop.classList.remove('is-open');
    if (reduce) return done();
    gsap.to(pop, { opacity: 0, scale: 0.98, duration: CLOSE, ease: 'power2.in', overwrite: true, onComplete: done });
  }
  const later = (fn, s) => { clearTimeout(timer); timer = setTimeout(fn, s * 1000); };

  if (hover) {
    // 名片：觸發元素和名片本身都算「還在」，離開兩者之一才開始倒數；只認滑鼠（觸控沒有「滑過」）
    [trigger, pop].forEach(el => {
      el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') (isOpen ? clearTimeout(timer) : later(open, HOVER_OPEN)); });
      el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') later(close, HOVER_CLOSE); });
    });
    trigger.addEventListener('focus', () => { if (trigger.matches(':focus-visible')) open(); }); // 鍵盤聚焦：立刻顯示
    trigger.addEventListener('blur', () => close());
  } else {
    // 浮層：點擊開關；鍵盤按的（detail 0）打開時焦點進到浮層裡
    trigger.addEventListener('click', e => (isOpen ? close() : open({ focus: e.detail === 0 })));
    document.addEventListener('pointerdown', e => { if (isOpen && !pop.contains(e.target) && !trigger.contains(e.target)) close(); });
    pop.addEventListener('click', e => { if (e.target.closest('[data-close]')) close({ returnFocus: true }); });
    // 焦點離開浮層（Tab 出去）：順手關掉；浮層在頁面最後面，不關的話它會一直開著、焦點也找不到回來的路
    pop.addEventListener('focusout', e => { if (isOpen && !pop.contains(e.relatedTarget) && e.relatedTarget !== trigger) close(); });
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen) close({ returnFocus: !hover }); });
  // 捲動、改視窗大小：重新對準（不關掉：正在看的東西不該突然不見）
  addEventListener('scroll', () => { if (isOpen) place(); }, { capture: true, passive: true });
  addEventListener('resize', () => { if (isOpen) place(); });

  return { open, close };
}

const pops = [...document.querySelectorAll('[data-popover]')].map(setupPopover);

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  const [share, maya, leo] = pops;
  gsap.delayedCall(0.4, () => maya.open());     // 名片：從人名底下長出來
  gsap.delayedCall(1.6, () => maya.close());
  gsap.delayedCall(1.9, () => leo.open());      // 換下一個人
  gsap.delayedCall(3.1, () => leo.close());
  gsap.delayedCall(3.4, () => share.open());    // 浮層：對齊 Share 按鈕右緣，從按鈕的中線長出來
  gsap.delayedCall(5.2, () => share.close());
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
