// ── 試著改這幾個數字 ──
const MOVE = 0.4;         // 面板滑到新項目、寬高補間的秒數（expo.out）
const SWAP = 40;          // 內容交換時左右位移多少 px
const HOVER_OPEN = 0.12;  // 第一次滑過要停多久才開（開著時換項目立刻換）
const HOVER_CLOSE = 0.2;  // 離開整個選單多久才收

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 導覽選單：幾個項目共用「一個」下拉面板。換項目時面板不關掉重開，而是滑到新項目底下、寬高補間成新內容的大小，
// 內容依移動方向交換（往右：舊的往左出、新的從右進），眼睛知道「往哪邊走了」
function initNavMenu(root, options = {}) {
  const opts = { openDelay: HOVER_OPEN, closeDelay: HOVER_CLOSE, ...options };
    const triggers = [...root.querySelectorAll('[data-trigger]')];
  const viewport = root.querySelector('.nm-viewport');
  const contents = triggers.map(t => document.getElementById(t.getAttribute('aria-controls')));
  viewport.setAttribute('data-lenis-prevent', '');
  triggers.forEach(t => t.setAttribute('aria-expanded', 'false'));
  contents.forEach(c => { c.hidden = true; });

  let current = -1, timer = null;

  // 面板放在項目底下置中；寬高等於新內容的大小
  function target(i) {
    const c = contents[i];
    const w = c.offsetWidth, h = c.offsetHeight;
    const rr = root.getBoundingClientRect(), tr = triggers[i].getBoundingClientRect();
    // 夾在視窗裡（離邊緣 8px），不是夾在選單裡：選單很窄時，面板可以超出選單、但不會超出畫面
    const x = gsap.utils.clamp(8 - rr.left, Math.max(8 - rr.left, innerWidth - 8 - w - rr.left), tr.left + tr.width / 2 - w / 2 - rr.left);
    return { x, width: w, height: h };
  }

  function open(i, { focus = false } = {}) {
    clearTimeout(timer);
    if (i === current) { if (focus) contents[i].querySelector('a, button')?.focus(); return; }
    const prev = current;
    current = i;
    triggers.forEach((t, k) => t.setAttribute('aria-expanded', k === i)); // 狀態當下就改
    if (!reduce) triggers.forEach((t, k) => gsap.to(t.querySelector('i'), { rotation: k === i ? 180 : 0, duration: 0.3, ease: 'expo.out' }));
    const next = contents[i];
    next.hidden = false;
    viewport.hidden = false;
    const to = target(i);
    if (focus) next.querySelector('a, button')?.focus();
    if (reduce) {
      if (prev >= 0) contents[prev].hidden = true;
      gsap.set(viewport, { ...to, opacity: 1, y: 0 });
      return;
    }
    if (prev < 0) {
      // 第一次打開：面板直接放在位置上，往下 6px 淡入
      gsap.set(viewport, to);
      gsap.fromTo(viewport, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.3, ease: 'expo.out', overwrite: 'auto' });
      gsap.set(next, { x: 0, opacity: 1 });
      return;
    }
    // 換項目：面板滑過去、寬高補間；內容依方向交換
    const dir = i > prev ? 1 : -1;
    const old = contents[prev];
    gsap.to(viewport, { ...to, opacity: 1, y: 0, duration: MOVE, ease: 'expo.out', overwrite: 'auto' });
    gsap.to(old, { x: -SWAP * dir, opacity: 0, duration: 0.2, ease: 'power2.in', overwrite: true, onComplete: () => { if (contents[current] !== old) old.hidden = true; } });
    gsap.fromTo(next, { x: SWAP * dir, opacity: 0 }, { x: 0, opacity: 1, duration: MOVE, ease: 'expo.out', overwrite: true });
  }

  function close({ returnFocus = false } = {}) {
    clearTimeout(timer);
    if (current < 0) return;
    const i = current;
    current = -1;
    triggers.forEach(t => t.setAttribute('aria-expanded', 'false'));
    if (returnFocus) triggers[i].focus();
    gsap.to(triggers.map(t => t.querySelector('i')), { rotation: 0, duration: 0.3, ease: 'expo.out' });
    const done = () => { if (current < 0) { viewport.hidden = true; contents.forEach(c => { c.hidden = true; }); } };
    if (reduce) return done();
    gsap.to(viewport, { opacity: 0, y: -4, duration: 0.15, ease: 'power2.in', overwrite: 'auto', onComplete: done });
  }

  const later = (fn, s) => { clearTimeout(timer); timer = setTimeout(fn, s * 1000); };
  const onEnter = e => {
    if (e.pointerType !== 'mouse') return;
    const i = triggers.indexOf(e.currentTarget);
    if (current >= 0) open(i); else later(() => open(i), opts.openDelay); // 已經開著：立刻換
  };
  const onRootLeave = e => { if (e.pointerType === 'mouse') later(close, opts.closeDelay); };
  const onRootEnter = () => { if (current >= 0) clearTimeout(timer); };
  const onClick = e => {
    const i = triggers.indexOf(e.currentTarget);
    if (current === i) close(); else open(i, { focus: e.detail === 0 }); // 觸控、鍵盤：點擊開關
  };
  const onKey = e => {
    const i = triggers.indexOf(e.currentTarget), n = triggers.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); open(i, { focus: true }); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
      triggers[j].focus();
      if (current >= 0) open(j);
    }
  };
  const onDocKey = e => { if (e.key === 'Escape' && current >= 0) close({ returnFocus: true }); };
  const onFocusOut = e => { if (current >= 0 && !root.contains(e.relatedTarget)) close(); }; // Tab 離開整個選單：關掉
  const onOutside = e => { if (current >= 0 && !root.contains(e.target)) close(); };

  triggers.forEach(t => { t.addEventListener('pointerenter', onEnter); t.addEventListener('click', onClick); t.addEventListener('keydown', onKey); });
  root.addEventListener('pointerleave', onRootLeave);
  root.addEventListener('pointerenter', onRootEnter);
  root.addEventListener('focusout', onFocusOut);
  document.addEventListener('keydown', onDocKey);
  document.addEventListener('pointerdown', onOutside);

  return {
    open: i => open(i), close: () => close(),
    destroy() {
      clearTimeout(timer);
      triggers.forEach(t => { t.removeEventListener('pointerenter', onEnter); t.removeEventListener('click', onClick); t.removeEventListener('keydown', onKey); });
      root.removeEventListener('pointerleave', onRootLeave);
      root.removeEventListener('pointerenter', onRootEnter);
      root.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('keydown', onDocKey);
      document.removeEventListener('pointerdown', onOutside);
      gsap.killTweensOf([viewport, ...contents]);
      gsap.set([viewport, ...contents], { clearProps: 'all' });
      viewport.hidden = true;
      contents.forEach(c => { c.hidden = true; });
    }
  };
}


const nav = initNavMenu(document.querySelector('[data-nav]'));

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  gsap.delayedCall(0.4, () => nav.open(0));   // Products：寬的兩欄
  gsap.delayedCall(1.3, () => nav.open(1));   // Solutions：面板滑過去、縮小，內容從右邊進來
  gsap.delayedCall(2.2, () => nav.open(2));   // Resources：再往右、變窄
  gsap.delayedCall(3.1, () => nav.open(0));   // 回到 Products：方向反過來，內容從左邊進來
  gsap.delayedCall(4.2, () => nav.close());
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
