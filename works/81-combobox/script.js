// ── 試著改這幾個數字 ──
const OPEN = 0.35;    // 選單打開的秒數（expo.out）
const CLOSE = 0.15;   // 關閉的秒數（power2.in：選好了就讓開）
const FOLLOW = 0.3;   // 高亮底色追上目前這一項的秒數（0 = 直接跳過去）
const DROP = 6;       // 選單從輸入框底下多少 px 浮出來

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const input = document.querySelector('.input');
const toggle = document.querySelector('.toggle');
const caret = toggle.querySelector('i');
const menu = document.querySelector('.menu');
const list = document.querySelector('.list');
const empty = document.querySelector('.empty');
const status = document.querySelector('.status');
const options = [...list.querySelectorAll('[role="option"]')];

// 每個選項：記住原本的名稱、搜尋用的文字（名稱＋看不到的關鍵字：打「台灣」也找得到 Taiwan）
options.forEach(o => { o.dataset.label = o.textContent.trim(); o._search = `${o.dataset.label} ${o.dataset.keywords || ''}`.toLowerCase(); });

// 高亮底色：整個列表只有一塊，放在會捲動的列表裡面（跟著選項一起捲）
const hl = document.createElement('span');
hl.className = 'hl';
hl.setAttribute('aria-hidden', 'true');
list.prepend(hl);
const moveY = gsap.quickTo(hl, 'y', { duration: reduce ? 0 : FOLLOW, ease: 'expo.out' });
const moveH = gsap.quickTo(hl, 'height', { duration: reduce ? 0 : FOLLOW, ease: 'expo.out' });

// 選中的勾：只有一個，跟著選中的那一項搬家
const check = Object.assign(document.createElement('i'), { className: 'ph-light ph-check check' });
check.setAttribute('aria-hidden', 'true');

let isOpen = false, visible = options.slice(), active = -1, chosen = null, up = false;

// 把打的字在選項裡標出來。文字包在一個 span 裡：選項是 flex，<mark> 直接放進去會被 gap 拆開
function paint(o, q) {
  const label = o.dataset.label, i = q ? label.toLowerCase().indexOf(q) : -1;
  const text = Object.assign(document.createElement('span'), { className: 'text' });
  if (i < 0) text.append(label);
  else {
    const mark = document.createElement('mark');
    mark.textContent = label.slice(i, i + q.length);
    text.append(label.slice(0, i), mark, label.slice(i + q.length));
  }
  o.replaceChildren(text);
  if (o === chosen) o.append(check);
}

function setActive(i, { instant = false, scroll = true } = {}) {
  options.forEach(o => o.setAttribute('aria-selected', 'false'));
  active = i;
  const o = visible[i];
  if (!o) { input.removeAttribute('aria-activedescendant'); gsap.set(hl, { opacity: 0 }); return; }
  o.setAttribute('aria-selected', 'true');
  input.setAttribute('aria-activedescendant', o.id); // 焦點留在輸入框，讀屏照樣知道目前是哪一項
  const y = o.offsetTop, h = o.offsetHeight;
  if (instant) { moveY(y, y); moveH(h, h); } else { moveY(y); moveH(h); } // 第二個值＝起點：起點等於終點就是直接放在那裡
  gsap.set(hl, { opacity: 1 });
  if (scroll) {
    const top = y - list.scrollTop;
    if (top < 0) list.scrollTop = y - 4;
    else if (top + h > list.clientHeight) list.scrollTop = y + h - list.clientHeight + 4;
  }
}

// 篩選：每個字都要出現；輸入框的字就是已選的值（剛打開還沒打字）時全部顯示，高亮停在已選的那一項
function filter() {
  const raw = input.value.trim(), q = raw.toLowerCase();
  const showAll = !q || (chosen && raw === chosen.dataset.label);
  const words = q.split(/\s+/).filter(Boolean);
  visible = options.filter(o => { const hit = showAll || words.every(w => o._search.includes(w)); o.hidden = !hit; paint(o, showAll ? '' : q); return hit; });
  empty.hidden = visible.length > 0;
  empty.querySelector('span').textContent = raw;
  list.hidden = !visible.length;
  const at = showAll && chosen ? visible.indexOf(chosen) : 0;
  setActive(visible.length ? Math.max(0, at) : -1, { instant: true }); // 結果換了一批：高亮直接跳，不滑
}

function open() {
  if (isOpen) return;
  isOpen = true;
  input.setAttribute('aria-expanded', 'true');
  gsap.killTweensOf([menu, caret]); // 還在播的關閉動畫停掉，不然播完會把選單又藏起來
  menu.hidden = false;
  menu.classList.remove('is-up');
  gsap.set(menu, { clearProps: 'transform,opacity' });
  filter();
  // 下面放不下、上面放得下 → 往上開
  const r = menu.getBoundingClientRect(), f = input.getBoundingClientRect();
  up = r.bottom > innerHeight - 8 && f.top - r.height - 6 > 8;
  menu.classList.toggle('is-up', up);
  if (reduce) { gsap.set(caret, { rotation: 180 }); return; }
  gsap.fromTo(menu, { opacity: 0, y: up ? DROP : -DROP, scaleY: 0.96 }, { opacity: 1, y: 0, scaleY: 1, duration: OPEN, ease: 'expo.out' });
  gsap.to(caret, { rotation: 180, duration: OPEN, ease: 'expo.out' });
}

function close({ restore = true } = {}) {
  if (!isOpen) return;
  isOpen = false;
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
  if (restore) input.value = chosen?.dataset.label ?? ''; // 打一半沒選：還原成已選的值，不讓半個字變成答案
  const done = () => { menu.hidden = true; gsap.set(hl, { opacity: 0 }); };
  if (reduce) { gsap.set(caret, { rotation: 0 }); return done(); }
  gsap.to(menu, { opacity: 0, y: up ? 4 : -4, duration: CLOSE, ease: 'power2.in', onComplete: done });
  gsap.to(caret, { rotation: 0, duration: 0.3, ease: 'expo.out' });
}

function choose(o) {
  if (!o) return;
  chosen = o;
  input.value = o.dataset.label;
  options.forEach(x => paint(x, ''));
  close({ restore: false });
  status.textContent = `Shipping to ${o.dataset.label} (${o.dataset.value})`; // 狀態當下就寫好
  // 選定：輸入框的字輕輕往上浮進來，像「填好了」
  if (!reduce) gsap.fromTo([input, status], { y: 4, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.35, ease: 'expo.out', stagger: 0.05, clearProps: 'transform,opacity' });
}

// ── 事件 ──
input.addEventListener('input', () => (isOpen ? filter() : open()));
input.addEventListener('keydown', e => {
  const n = visible.length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!isOpen) return open();
    if (n) setActive((active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
  } else if (e.key === 'Enter' && isOpen && !e.isComposing) { e.preventDefault(); choose(visible[active]); } // isComposing：注音選字的 Enter 不算
  else if (e.key === 'Escape' && isOpen) {
    e.preventDefault();
    // 有打字：先還原成已選的值（選單留著）；本來就是已選的值：關掉
    if (input.value !== (chosen?.dataset.label ?? '')) { input.value = chosen?.dataset.label ?? ''; filter(); } else close();
  } else if (e.key === 'Tab' && isOpen) close();
});
input.addEventListener('focus', () => requestAnimationFrame(() => input.select())); // 全選：直接打字就是重新搜尋
input.addEventListener('click', () => { if (!isOpen) open(); });
input.addEventListener('blur', () => close());
toggle.addEventListener('click', () => { if (isOpen) close(); else { open(); input.focus(); } });
// 按在選單或箭頭上：不要讓輸入框失去焦點（不然 blur 會先把選單關掉，click 收不到）
[menu, toggle].forEach(el => el.addEventListener('pointerdown', e => e.preventDefault()));
list.addEventListener('click', e => choose(e.target.closest('[role="option"]')));
// 滑鼠「移動」才換高亮：打字時列表在游標底下換內容，只聽 pointerover 會亂跳
list.addEventListener('pointermove', e => { const i = visible.indexOf(e.target.closest('[role="option"]')); if (i >= 0 && i !== active) setActive(i, { scroll: false }); });
options.forEach(o => paint(o, ''));

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 不呼叫 focus()：示範時焦點留在作品頁；打字、方向鍵都直接呼叫上面的函式
  const type = (word, at) => [...word].forEach((ch, i) => gsap.delayedCall(at + i * 0.12, () => { input.value += ch; isOpen ? filter() : open(); }));
  gsap.delayedCall(0.4, () => open());
  gsap.delayedCall(0.9, () => setActive(2));          // ↓↓：高亮滑到 France
  type('an', 1.3);                                    // 打「an」：剩下有 an 的國家，打的字標出來
  gsap.delayedCall(2.3, () => setActive(3));          // ↓：滑到 Japan（Canada、France、Germany 之後）
  gsap.delayedCall(3.0, () => choose(visible[active])); // Enter：選定，勾出現在 Japan 旁邊
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
