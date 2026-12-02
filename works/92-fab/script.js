// 浮動操作按鈕（FAB）：
// · 往下捲清單時收成只有圖示的方塊（讓出內容），往上捲再展開成「＋ New note」
// · 按下去：＋轉 45 度變成 ×、文字收起來，背後蓋一層遮罩，三個動作從 FAB 往上依序升起（離 FAB 最近的先出現）
// · Esc、點遮罩、選一個動作都會關閉；關閉時倒過來、比打開快

// ── 試著改這幾個數字 ──
const OPEN = 0.5;       // 每一項升起的時間（expo.out）
const STAGGER = 0.05;   // 每一項之間的間隔
const CLOSE = 0.16;     // 關閉時每一項的時間（power2.in：離場要快）
const COLLAPSE = 0.45;  // 收合／展開文字的時間

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = document.querySelector('.phone');
const list = phone.querySelector('.list');
const scrim = phone.querySelector('.scrim');
const fab = phone.querySelector('.fab');
const icon = fab.querySelector('.fab-icon');
const label = fab.querySelector('.fab-label');
const dial = phone.querySelector('.dial');
const items = [...dial.querySelectorAll('.dial-item')];
const status = document.querySelector('.status');

// ── 捲動時收合／展開 ──
// 寬度在「只有圖示」和「圖示＋文字」之間補間：兩個寬度先量好（字體載入後再量一次）
let wide = 0, compact = false, isOpen = false;
const narrow = 56;
const measure = () => { gsap.set(fab, { clearProps: 'width' }); wide = fab.offsetWidth; if (compact || isOpen) gsap.set(fab, { width: narrow }); };
document.fonts.ready.then(measure);
measure();

function setCompact(next) {
  if (next === compact) return;
  compact = next;
  if (isOpen) return; // 選單開著時本來就是收起來的樣子，關閉時再決定
  fitLabel();
}
// 依狀態收起或露出文字：收起時文字先淡掉、寬度再縮；展開時寬度先長、文字再出現
function fitLabel() {
  const hide = compact || isOpen;
  const to = { width: hide ? narrow : wide, paddingLeft: hide ? 17 : 18, paddingRight: hide ? 17 : 18 };
  if (reduce) { gsap.set(fab, to); gsap.set(label, { opacity: hide ? 0 : 1 }); return; }
  gsap.to(fab, { ...to, duration: COLLAPSE, ease: 'expo.out', overwrite: 'auto' });
  gsap.to(label, { opacity: hide ? 0 : 1, duration: hide ? 0.12 : 0.3, delay: hide ? 0 : 0.12, overwrite: 'auto' });
}

let lastY = 0;
list.addEventListener('scroll', () => {
  const y = list.scrollTop, dy = y - lastY;
  if (Math.abs(dy) < 4) return; // 很小的晃動不算（觸控板的慣性尾巴）
  setCompact(dy > 0 && y > 24);
  lastY = y;
}, { passive: true });

// ── 快速選單 ──
function open({ focus = true } = {}) {
  if (isOpen) return;
  isOpen = true;
  fab.setAttribute('aria-expanded', 'true');
  fab.setAttribute('aria-label', 'Close menu');
  dial.hidden = false;
  scrim.hidden = false;
  list.inert = true; // 被遮住的清單不能 Tab 進去
  fitLabel();
  // 從下往上：items 在 DOM 裡是上到下，所以倒過來排，離 FAB 最近的先出現
  const order = items.slice().reverse();
  if (reduce) {
    gsap.set(icon, { rotation: 45 });
    gsap.set(scrim, { opacity: 1 });
    gsap.set(order, { opacity: 1, y: 0, scale: 1 });
  } else {
    gsap.to(icon, { rotation: 45, duration: OPEN, ease: 'expo.out', overwrite: true });
    gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.3, overwrite: true });
    gsap.fromTo(order, { opacity: 0, y: 16, scale: 0.6, transformOrigin: '100% 100%' },
      { opacity: 1, y: 0, scale: 1, duration: OPEN, ease: 'expo.out', stagger: STAGGER, overwrite: true });
    gsap.fromTo(order.map(b => b.querySelector('.dial-label')), { x: 12 },
      { x: 0, duration: OPEN, ease: 'expo.out', stagger: STAGGER, delay: 0.04, overwrite: true });
  }
  if (focus) items[items.length - 1].focus(); // 鍵盤打開：焦點到最近的那一項
  document.addEventListener('keydown', onKey);
}

function close({ returnFocus = true } = {}) {
  if (!isOpen) return;
  isOpen = false;
  fab.setAttribute('aria-expanded', 'false');
  fab.setAttribute('aria-label', 'New note');
  list.inert = false;
  document.removeEventListener('keydown', onKey);
  const done = () => { if (!isOpen) { dial.hidden = true; scrim.hidden = true; } };
  if (reduce) { gsap.set(icon, { rotation: 0 }); done(); }
  else {
    gsap.to(icon, { rotation: 0, duration: 0.35, ease: 'expo.out', overwrite: true });
    gsap.to(scrim, { opacity: 0, duration: 0.2, overwrite: true });
    gsap.to(items, { opacity: 0, y: 8, scale: 0.8, duration: CLOSE, ease: 'power2.in', stagger: 0.03, overwrite: true, onComplete: done });
  }
  fitLabel();
  if (returnFocus && phone.contains(document.activeElement)) fab.focus();
}

function onKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); close(); return; }
  const i = items.indexOf(document.activeElement);
  if (i < 0) return;
  const to = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: items.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  if (to >= items.length) fab.focus();          // 最下面再往下：回到 FAB
  else items[(to + items.length) % items.length].focus();
}

fab.addEventListener('click', () => (isOpen ? close() : open({ focus: fab.matches(':focus-visible') })));
scrim.addEventListener('click', () => close());
items.forEach(b => b.addEventListener('click', () => {
  status.textContent = `${b.dataset.kind} note created`;
  close();
}));

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  gsap.delayedCall(0.5, () => gsap.to(list, { scrollTop: 180, duration: 0.9, ease: 'power2.inOut' })); // 往下捲：FAB 收成方塊
  gsap.delayedCall(1.7, () => open({ focus: false }));   // 打開快速選單
  gsap.delayedCall(3.4, () => close({ returnFocus: false }));
  gsap.delayedCall(4.0, () => gsap.to(list, { scrollTop: 0, duration: 0.9, ease: 'power2.inOut' }));   // 往上捲：展開回「New note」
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
