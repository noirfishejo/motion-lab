// ── 試著改這幾個數字 ──
const OPEN = 0.35;        // 面板打開的秒數（expo.out）
const CLOSE = 0.15;       // 關閉的秒數（power2.in：選好了就讓開）
const FOLLOW = 0.3;       // 高亮底色追上目前這一項的秒數（0 = 直接跳過去）
const STAGGER = 0.02;     // 第一次打開時，選項一個接一個出現的間隔
const DROP = 8;           // 面板從上方多少 px 浮下來

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const app = document.getElementById('app');
const openBtn = document.getElementById('openBtn');
const palette = document.getElementById('palette');
const panel = palette.querySelector('.panel');
const scrim = palette.querySelector('.scrim');
const input = document.getElementById('input');
const list = document.getElementById('list');
const hl = list.querySelector('.hl');
const empty = document.getElementById('empty');
const options = [...list.querySelectorAll('[role="option"]')];
const pageTitle = document.getElementById('pageTitle');
const status = document.getElementById('status');

// 搜尋用的文字：名稱＋看不到的關鍵字（「preferences」也找得到 Settings）
options.forEach(o => { o._search = `${o.textContent} ${o.dataset.keywords || ''}`.toLowerCase(); });

// 高亮底色：整個列表只有一塊。quickTo 每次只改目標值，連按方向鍵也不會一直新建補間
const moveY = gsap.quickTo(hl, 'y', { duration: reduce ? 0 : FOLLOW, ease: 'expo.out' });
const moveH = gsap.quickTo(hl, 'height', { duration: reduce ? 0 : FOLLOW, ease: 'expo.out' });

let visible = options.slice(), active = -1, isOpen = false, opener = null, tl = null, firstOpen = true;

function setActive(i, { instant = false } = {}) {
  options.forEach(o => o.setAttribute('aria-selected', 'false'));
  active = i;
  const o = visible[i];
  if (!o) { input.removeAttribute('aria-activedescendant'); gsap.set(hl, { opacity: 0 }); return; }
  o.setAttribute('aria-selected', 'true');
  input.setAttribute('aria-activedescendant', o.id); // 焦點留在輸入框，讀屏照樣知道目前是哪一項
  const y = o.offsetTop, h = o.offsetHeight;          // offsetTop：不受選項進場時的 y 位移影響
  if (instant) { moveY(y, y); moveH(h, h); } else { moveY(y); moveH(h); } // 第二個值＝起點：起點等於終點就是直接放在那裡
  gsap.set(hl, { opacity: 1 });
  // 方向鍵移到看不到的地方：把那一項捲進列表裡
  const top = y - list.scrollTop;
  if (top < 0) list.scrollTop = y - 4;
  else if (top + h > list.clientHeight) list.scrollTop = y + h - list.clientHeight + 4;
}

// 篩選：每個字都要出現（不分順序）；整組都沒有的整組藏起來；高亮直接跳到第一個結果（不滑：結果已經換了一批）
function filter() {
  const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  visible = options.filter(o => { const hit = words.every(w => o._search.includes(w)); o.hidden = !hit; return hit; });
  list.querySelectorAll('.group').forEach(g => { g.hidden = !g.querySelector('[role="option"]:not([hidden])'); });
  empty.hidden = visible.length > 0;
  empty.querySelector('span').textContent = input.value.trim();
  list.hidden = !visible.length;
  setActive(visible.length ? 0 : -1, { instant: true });
}

function open({ focus = true } = {}) {
  if (isOpen) return;
  isOpen = true;
  opener = document.activeElement;
  palette.hidden = false;
  app.inert = true; // 後面的 App：不能點、不能 Tab 到
  openBtn.setAttribute('aria-expanded', 'true');
  input.value = '';
  filter();
  if (focus) input.focus();
  tl?.kill();
  if (reduce) return;
  tl = gsap.timeline()
    .fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' })
    .fromTo(panel, { opacity: 0, y: -DROP, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: OPEN, ease: 'expo.out' }, 0);
  // 選項依序出現只在第一次：天天用的工具，每次都等一排動畫會變慢
  if (firstOpen) tl.fromTo(options, { opacity: 0, y: -4 }, { opacity: 1, y: 0, duration: 0.3, ease: 'expo.out', stagger: STAGGER, clearProps: 'opacity,transform' }, 0.05);
  firstOpen = false;
}

function close() {
  if (!isOpen) return;
  isOpen = false;
  openBtn.setAttribute('aria-expanded', 'false');
  app.inert = false;
  const done = () => { palette.hidden = true; gsap.set([panel, scrim], { clearProps: 'all' }); };
  if (opener && document.hasFocus()) opener.focus?.({ preventScroll: true }); // 焦點回到打開它的地方
  tl?.kill();
  if (reduce) return done();
  tl = gsap.timeline({ onComplete: done })
    .to(panel, { opacity: 0, y: -4, scale: 0.98, duration: CLOSE, ease: 'power2.in' })
    .to(scrim, { opacity: 0, duration: CLOSE, ease: 'power1.in' }, 0);
}

// 執行選到的那一項：換頁、或做動作；狀態當下就寫好，再讓文字淡入
function run(o) {
  if (!o) return;
  close();
  let text;
  if (o.dataset.page) { pageTitle.textContent = o.dataset.page; text = `Opened ${o.dataset.page}`; }
  else if (o.dataset.action === 'theme') {
    const html = document.documentElement;
    html.dataset.theme = html.dataset.theme === 'light' ? 'dark' : 'light';
    text = `Switched to ${html.dataset.theme} theme`;
  } else text = o.dataset.action === 'new' ? 'New project created' : 'Invite link copied';
  status.textContent = text;
  if (!reduce) gsap.fromTo([pageTitle, status], { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out', stagger: 0.05 });
}

// ── 事件 ──
openBtn.addEventListener('click', () => open());
document.addEventListener('keydown', e => {
  // ⌘K（Mac）／Ctrl+K：開關
  if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); isOpen ? close() : open(); return; }
  if (!isOpen) return;
  const n = visible.length;
  if (e.key === 'Escape') { e.preventDefault(); close(); }
  else if (e.key === 'ArrowDown' && n) { e.preventDefault(); setActive((active + 1) % n); }
  else if (e.key === 'ArrowUp' && n) { e.preventDefault(); setActive((active - 1 + n) % n); }
  else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); run(visible[active]); } // isComposing：注音選字的 Enter 不算
  else if (e.key === 'Tab') e.preventDefault(); // 焦點鎖在輸入框：要選項請用方向鍵
});
input.addEventListener('input', filter);
// 滑鼠「移動」才換高亮：打字時列表在游標底下換內容，只聽 pointerover 會亂跳
list.addEventListener('pointermove', e => { const i = visible.indexOf(e.target.closest('[role="option"]')); if (i >= 0 && i !== active) setActive(i); });
list.addEventListener('click', e => run(e.target.closest('[role="option"]')));
scrim.addEventListener('click', close);

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 不呼叫 focus()：示範時焦點留在作品頁；打字、方向鍵都直接呼叫上面的函式
  const type = (word, at) => [...word].forEach((ch, i) => gsap.delayedCall(at + i * 0.09, () => { input.value += ch; filter(); }));
  gsap.delayedCall(0.4, () => open({ focus: false }));
  gsap.delayedCall(1.0, () => setActive(1));             // ↓：高亮滑到 Projects
  gsap.delayedCall(1.35, () => setActive(2));            // ↓：再滑到 Settings
  type('set', 1.8);                                      // 打字篩選：只剩「Settings」，高亮直接跳到第一個結果
  gsap.delayedCall(3.3, () => run(visible[active]));     // Enter：換到 Settings 頁
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
