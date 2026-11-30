// ── 試著改這幾個數字 ──
const MARGIN = 8;         // 選單離視窗邊緣至少留幾 px（放不下就翻到另一側）
const OPEN = 0.35;        // 長出來要幾秒
const SLIDE = 0.4;        // 選單開著時換位置，滑過去要幾秒
const LONG_PRESS = 450;   // 觸控長按多久（毫秒）算右鍵

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const menu = document.querySelector('.menu');
const items = [...menu.querySelectorAll('.item')];
const statusLine = document.querySelector('.status');
const list = document.querySelector('.files');

let isOpen = false;
let target = null;   // 選單屬於哪一列
let openerEl = null;   // 關掉後焦點要回到哪裡

// ── 位置：放在 (px, py)；右邊或下面放不下，就翻到點的左邊或上面 ──
// 回傳選單的左上角，以及「觸發點在選單上的哪裡」（拿來當 transform-origin，選單才會從那一點長出來）
function place(px, py, alignRight = false) {
  const w = menu.offsetWidth, h = menu.offsetHeight;
  let x = alignRight ? px - w : px;
  let y = py;
  if (x + w > innerWidth - MARGIN) x = px - w;   // 右邊放不下 → 翻到左邊
  if (x < MARGIN) x = alignRight ? px : x;       // 往左對齊也放不下 → 改回往右
  if (y + h > innerHeight - MARGIN) y = py - h;  // 下面放不下 → 翻到上面
  x = gsap.utils.clamp(MARGIN, innerWidth - w - MARGIN, x);
  y = gsap.utils.clamp(MARGIN, innerHeight - h - MARGIN, y);
  return { x, y, ox: gsap.utils.clamp(0, w, px - x), oy: gsap.utils.clamp(0, h, py - y), up: y < py };
}

function setTarget(row) {
  target = row;
  document.querySelectorAll('.file').forEach(f => {
    f.classList.toggle('is-target', f === row);
    f.querySelector('.more').setAttribute('aria-expanded', f === row);
  });
}

function openAt(px, py, { row, from, alignRight = false, focus = 'none' } = {}) {
  const p = place(px, py, alignRight);
  setTarget(row);
  openerEl = from;
  const d = reduce ? 0 : 1;
  if (isOpen) {
    // 已經開著：不重新長一次，直接滑到新位置（換一列時比「關掉再開」穩定，眼睛跟得上）
    gsap.set(menu, { transformOrigin: `${p.ox}px ${p.oy}px` });
    gsap.to(menu, { x: p.x, y: p.y, duration: SLIDE * d, ease: 'expo.out', overwrite: 'auto' });
  } else {
    isOpen = true;
    gsap.set(menu, { x: p.x, y: p.y, transformOrigin: `${p.ox}px ${p.oy}px` });
    // visibility 當下就打開（不用 autoAlpha 從 0 開始）：藏著的元素不能聚焦，鍵盤打開時焦點才放得進去
    gsap.killTweensOf(menu); // 還在播的關閉動畫停掉，不然它播完會把 visibility 又設回 hidden
    gsap.set(menu, { visibility: 'visible' });
    gsap.fromTo(menu, { opacity: 0, scale: reduce ? 1 : 0.85 }, { opacity: 1, scale: 1, duration: OPEN * d, ease: 'expo.out' });
    // 選項從觸發點那一側稍微滑進來：往下開的從上面、翻到上面開的從下面
    if (!reduce) gsap.fromTo(items, { y: p.up ? 6 : -6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, stagger: p.up ? -0.025 : 0.025, ease: 'expo.out', delay: 0.04, overwrite: true });
  }
  // 鍵盤打開：焦點到第一個選項；滑鼠打開：焦點到選單本身（方向鍵還是能用，但不會亮出選項的焦點框）
  if (focus === 'first') items[0].focus();
  else if (focus === 'menu') menu.focus({ preventScroll: true });
}

function closeMenu(returnFocus = false) {
  if (!isOpen) return;
  isOpen = false;
  gsap.to(menu, { autoAlpha: 0, scale: reduce ? 1 : 0.96, duration: reduce ? 0 : 0.15, ease: 'power2.in', overwrite: true });
  setTarget(null);
  if (returnFocus && openerEl) openerEl.focus();
}

const nameOf = row => row.querySelector('.name').textContent;
const rowRect = row => row.querySelector('.file-main').getBoundingClientRect();

// ── 右鍵（滑鼠、Shift+F10、鍵盤的選單鍵、Android 長按都會觸發 contextmenu）──
list.addEventListener('contextmenu', e => {
  const row = e.target.closest('.file');
  if (!row) return;
  e.preventDefault();
  const keyboard = e.clientX === 0 && e.clientY === 0; // 鍵盤觸發的沒有座標 → 開在這一列的左下
  const r = rowRect(row);
  openAt(keyboard ? r.left + 16 : e.clientX, keyboard ? r.bottom : e.clientY, {
    row, from: row.querySelector('.file-main'), focus: keyboard ? 'first' : 'menu'
  });
});

// ── 觸控長按（iOS 不會發 contextmenu，自己計時）──
let pressTimer = 0, pressStart = null;
list.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') return;
  const row = e.target.closest('.file');
  if (!row || e.target.closest('.more')) return;
  pressStart = { x: e.clientX, y: e.clientY };
  pressTimer = setTimeout(() => openAt(pressStart.x, pressStart.y, { row, from: row.querySelector('.file-main'), focus: 'menu' }), LONG_PRESS);
});
const cancelPress = () => clearTimeout(pressTimer);
list.addEventListener('pointerup', cancelPress);
list.addEventListener('pointercancel', cancelPress);
list.addEventListener('pointermove', e => {
  if (pressStart && Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y) > 10) cancelPress(); // 手指在捲動，不是長按
});

// ── ⋯ 按鈕：選單的右上角對齊按鈕的右下角，從那個角長出來；再按一次關掉 ──
list.addEventListener('click', e => {
  const btn = e.target.closest('.more');
  if (!btn) return;
  const row = btn.closest('.file');
  if (isOpen && target === row) { closeMenu(true); return; }
  const r = btn.getBoundingClientRect();
  openAt(r.right, r.bottom + 4, { row, from: btn, alignRight: true, focus: e.detail === 0 ? 'first' : 'menu' });
});

// ── 點外面關掉（右鍵按下不算：接著的 contextmenu 會把選單滑到新位置）──
document.addEventListener('pointerdown', e => {
  if (!isOpen || e.button === 2 || menu.contains(e.target) || e.target.closest('.more')) return;
  closeMenu();
});

// ── 選單裡的鍵盤：上下鍵、Home／End 移動，Esc 關掉並把焦點還回去，Tab 直接關掉 ──
menu.addEventListener('keydown', e => {
  const i = items.indexOf(document.activeElement);
  const go = n => { e.preventDefault(); items[(n + items.length) % items.length].focus(); };
  if (e.key === 'ArrowDown') go(i + 1);
  else if (e.key === 'ArrowUp') go(i < 0 ? items.length - 1 : i - 1);
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(items.length - 1);
  else if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); }
  else if (e.key === 'Tab') closeMenu();
});

menu.addEventListener('click', e => {
  const item = e.target.closest('.item');
  if (!item || !target) return;
  statusLine.textContent = `${item.dataset.action} · ${nameOf(target)}`;
  closeMenu(true);
});

// 視窗寬度變了，位置就不對了，直接關掉（只改高度不算：作品頁展開程式碼時預覽只變高）
let lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; closeMenu(); } });

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
let demoOn = true;
const demo = gsap.context(() => {
  if (reduce) return;
  const ghost = document.querySelector('.ghost');
  const rows = [...document.querySelectorAll('.file')];
  // 假游標移到某一列的某個位置，按一下右鍵
  const rightClickAt = (row, fx) => {
    const r = rowRect(row);
    const x = r.left + r.width * fx, y = r.top + r.height / 2;
    gsap.to(ghost, { x, y, duration: 0.55, ease: 'power2.inOut', onComplete: () => {
      if (!demoOn) return;
      gsap.fromTo(ghost, { scale: 0.8 }, { scale: 1, duration: 0.3, ease: 'expo.out' });
      openAt(x, y, { row });
    } });
  };
  gsap.delayedCall(0.3, () => {
    const r = rowRect(rows[1]);
    gsap.set(ghost, { x: r.left + r.width * 0.2, y: r.bottom + 40 });
    gsap.to(ghost, { autoAlpha: 1, duration: 0.2 });
    rightClickAt(rows[1], 0.3);                   // 第二列偏左：往右下長出來
  });
  gsap.delayedCall(1.7, () => rightClickAt(rows[rows.length - 1], 0.9)); // 最後一列靠右：放不下 → 翻到左上，選單直接滑過去
  gsap.delayedCall(3.8, () => { closeMenu(); gsap.to(ghost, { autoAlpha: 0, duration: 0.3 }); });
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶；假游標正在移動的那一步也不要再開選單（demoOn）
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => {
  demoOn = false;
  demoSteps.forEach(a => a.kill());
  gsap.to('.ghost', { autoAlpha: 0, duration: 0.2 });
}, { once: true, capture: true }));
// #endregion demo
