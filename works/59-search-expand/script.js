gsap.registerPlugin(Flip);

// ── 試著改這幾個數字 ──
const OPEN = 0.7;      // 放大鏡長成搜尋框要幾秒
const CLOSE = 0.5;     // 收回去要幾秒
const STAGGER = 0.04;  // 建議清單每一項差幾秒出現
const EASE = 'expo.out';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const app = document.querySelector('.app');
const nav = document.querySelector('.nav');
const form = document.querySelector('.search');
const toggle = document.querySelector('.search-toggle');
const input = document.querySelector('.search-input');
const closeBtn = document.querySelector('.search-close');
const suggest = document.querySelector('.suggest');
const items = [...suggest.querySelectorAll('li')];
const empty = suggest.querySelector('.suggest-empty');
const status = document.querySelector('[role="status"]');
const NAMES = items.map(li => li.querySelector('span').textContent);

let isOpen = false;
let flipTl, listTl;

// 建議清單的左邊對齊搜尋框（搜尋框的位置由版面決定，所以打開時量一次）
function alignSuggest() {
  const a = app.getBoundingClientRect(), f = form.getBoundingClientRect();
  suggest.style.setProperty('--suggest-left', `${f.left - a.left - 1}px`);
}

// ── 打開／收起：同一個框換 class，Flip 補間位置和寬度 ──
function setOpen(open, { focus = false } = {}) {
  if (open === isOpen) return;
  isOpen = open;

  // 先記下現在的位置和尺寸（動畫做到一半也沒關係：記的是「畫面上看到的」樣子），再換 class
  const state = Flip.getState(form);
  flipTl?.kill();
  app.classList.toggle('is-open', open);           // 狀態 class 當下就換好（見 notes）
  toggle.setAttribute('aria-expanded', open);
  toggle.tabIndex = open ? -1 : 0;                  // 打開後放大鏡只是裝飾，Tab 直接進輸入框
  input.tabIndex = closeBtn.tabIndex = open ? 0 : -1;
  nav.inert = open;                                 // 被蓋住的導覽連結不能被 Tab 到
  if (open) alignSuggest();                         // 要在 Flip.from 之前量：Flip.from 會先把框放回動畫起點

  // scale: false → 補間真的 width，而不是用 scale 拉伸：框裡的圖示和文字才不會被壓扁
  flipTl = Flip.from(state, { duration: reduce ? 0 : open ? OPEN : CLOSE, ease: open ? EASE : 'expo.inOut', scale: false });
  // 導覽連結不做動畫：搜尋框的底色會蓋過它（展開時一路蓋過去、收回時一路露出來），比它自己飛進飛出自然
  // 輸入框和 ×：收回時先很快淡掉，不然會被縮小的框帶著往旁邊滑；展開到一半才淡入
  const inner = [input, closeBtn];
  if (open) gsap.fromTo(inner, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduce ? 0 : 0.3, delay: reduce ? 0 : OPEN * 0.35, overwrite: true });
  else gsap.to(inner, { autoAlpha: 0, duration: reduce ? 0 : 0.12, overwrite: true });

  listTl?.kill();
  if (open) {
    suggest.hidden = false;
    filter();
    listTl = gsap.timeline({ delay: reduce ? 0 : OPEN * 0.4 })
      .fromTo(suggest, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.5, ease: EASE })
      .fromTo(items, { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, ease: EASE, stagger: STAGGER }, 0.05);
    if (reduce) listTl.progress(1);
    if (focus) input.focus();
  } else {
    listTl = gsap.timeline({ onComplete: () => { suggest.hidden = true; } })
      .to(suggest, { clipPath: 'inset(0 0 100% 0)', duration: 0.25, ease: 'power2.in' });
    if (reduce) listTl.progress(1);
    input.value = '';
    status.textContent = '';
    if (focus) toggle.focus();                      // 收起後焦點回到放大鏡，鍵盤使用者不會迷路
  }
}

// ── 打字篩選：符合的字標成強調色，沒有結果時顯示 No matches ──
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function filter() {
  const q = input.value.trim().toLowerCase();
  let shown = 0;
  items.forEach((li, i) => {
    const name = NAMES[i], at = name.toLowerCase().indexOf(q);
    li.hidden = q !== '' && at < 0;
    if (!li.hidden) shown++;
    li.querySelector('span').innerHTML = q && at >= 0
      ? `${esc(name.slice(0, at))}<mark>${esc(name.slice(at, at + q.length))}</mark>${esc(name.slice(at + q.length))}`
      : esc(name);
  });
  empty.hidden = shown > 0;
  if (q) status.textContent = shown ? `${shown} result${shown > 1 ? 's' : ''}` : 'No matches';
}

toggle.addEventListener('click', () => setOpen(true, { focus: true }));
closeBtn.addEventListener('click', () => setOpen(false, { focus: true }));
input.addEventListener('input', filter);
form.addEventListener('submit', e => { e.preventDefault(); if (input.value.trim()) status.textContent = `Searching for ${input.value.trim()}`; });
suggest.addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault(); }); // 假連結

// 鍵盤：Esc 收起；↓／↑ 在輸入框和建議之間移動
app.addEventListener('keydown', e => {
  if (!isOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); setOpen(false, { focus: true }); return; }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const links = items.filter(li => !li.hidden).map(li => li.querySelector('a'));
  const stops = [input, ...links];
  const i = stops.indexOf(document.activeElement);
  if (i < 0) return;
  e.preventDefault();
  stops[(i + (e.key === 'ArrowDown' ? 1 : -1) + stops.length) % stops.length].focus();
});

// 點搜尋框和建議清單以外的地方就收起
document.addEventListener('pointerdown', e => {
  if (isOpen && !form.contains(e.target) && !suggest.contains(e.target)) setOpen(false);
});

// 寬度變了才重新對齊（作品頁展開程式碼時 iframe 只改高度，不用重算）
let lastW = innerWidth, resizeTimer;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    if (isOpen) alignSuggest();
  }, 150);
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 打開 → 打出 "lin"（只改值、不搶焦點）→ 收起
  const type = text => { input.value = text; filter(); };
  gsap.delayedCall(0.8, () => setOpen(true));
  ['l', 'li', 'lin'].forEach((t, i) => gsap.delayedCall(1.8 + i * 0.18, () => type(t)));
  gsap.delayedCall(4.2, () => setOpen(false));
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
