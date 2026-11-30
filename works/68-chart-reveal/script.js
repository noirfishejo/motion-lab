gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin);

// ── 試著改這幾個數字 ──
const GROW = 0.9;        // 每根長條長出來要幾秒
const STAGGER = 0.05;    // 長條一根接一根的間隔
const DRAW = 1.2;        // 折線描完要幾秒
const SWITCH = 0.7;      // 切換資料組時長到新高度要幾秒

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 假資料：同一組裡兩條用同一個單位、同一個軸（不做雙軸）
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SETS = {
  revenue: { title: 'Monthly revenue', max: 100, step: 25, fmt: v => `$${v}k`,
    now: [42, 48, 45, 56, 61, 58, 67, 72, 69, 78, 84, 91],
    prev: [38, 40, 43, 44, 50, 49, 53, 55, 57, 60, 63, 70] },
  orders: { title: 'Monthly orders', max: 600, step: 150, fmt: v => `${v}`,
    now: [310, 342, 330, 388, 402, 395, 441, 470, 452, 501, 530, 566],
    prev: [280, 300, 305, 320, 345, 350, 368, 380, 390, 405, 420, 455] }
};
let set = SETS.revenue;

const plot = document.querySelector('.plot');
const grid = document.querySelector('.grid');
const barsBox = document.querySelector('.bars');
const svg = document.querySelector('.line');
const path = document.querySelector('.line-path');
const dotsBox = document.querySelector('.dots');
const tip = document.querySelector('.tip');
const live = document.getElementById('plot-live');
const heroNum = document.querySelector('.hero-num');
const deltaNum = document.querySelector('.delta-num');

// ── 建立 DOM：12 欄長條、12 個點、月份 ──
barsBox.innerHTML = MONTHS.map(() => '<div class="col"><span class="bar"></span></div>').join('');
dotsBox.innerHTML = MONTHS.map(() => '<circle class="dot" r="4"/>').join('');
document.querySelector('.x-axis').innerHTML = MONTHS.map(m => `<span><span class="m-long">${m}</span><span class="m-short">${m[0]}</span></span>`).join('');
const bars = [...document.querySelectorAll('.bar')];
const dots = [...document.querySelectorAll('.dot')];

// 格線和刻度：0、step、2×step … max
function drawGrid() {
  const rows = [];
  for (let v = set.max; v >= 0; v -= set.step) rows.push(`<div class="grid-row" style="top:${(1 - v / set.max) * 100}%"><span class="grid-label">${set.fmt(v)}</span></div>`);
  grid.innerHTML = rows.join('');
}

// 折線的每個點：x 在每一欄的正中間，y 依數值換算成像素
// SVG 不用 viewBox 拉伸，而是直接用量到的像素畫，線粗和 DrawSVG 量的長度才準
function points(values) {
  const w = plot.clientWidth, h = plot.clientHeight, colW = w / values.length;
  return values.map((v, i) => [(i + 0.5) * colW, h - v / set.max * h]);
}
const toD = pts => 'M' + pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' L');

// 把目前資料直接畫上去（不動畫）：載入時、改視窗寬度時用
function layoutLine() {
  const pts = points(set.prev);
  path.setAttribute('d', toD(pts));
  dots.forEach((d, i) => { d.setAttribute('cx', pts[i][0]); d.setAttribute('cy', pts[i][1]); });
}

const total = arr => arr.reduce((a, b) => a + b, 0);
// 總數和成長率從 0（或舊的值）跑到新的值
const hero = { v: 0, d: 0 };
function countTo(duration) {
  const v = total(set.now), d = Math.round((total(set.now) / total(set.prev) - 1) * 100);
  gsap.to(hero, {
    v, d, duration, ease: 'expo.out', overwrite: true,
    onUpdate: () => {
      heroNum.textContent = set === SETS.revenue ? `$${Math.round(hero.v)}k` : Math.round(hero.v).toLocaleString('en');
      deltaNum.textContent = `+${Math.round(hero.d)}%`;
    }
  });
}

function fillTable() {
  document.querySelector('tbody').innerHTML = MONTHS.map((m, i) => `<tr><th scope="row">${m}</th><td>${set.fmt(set.now[i])}</td><td>${set.fmt(set.prev[i])}</td></tr>`).join('');
  document.querySelector('caption').textContent = `${set.title}, 2026 and 2025`;
}

drawGrid();
layoutLine();
fillTable();

// ── 進場：捲到圖表時，長條一根接一根長出來 → 折線從左描到右 → 點一個個出現 ──
const intro = gsap.timeline({ paused: true })
  .to(bars, { scaleY: i => set.now[i] / set.max, duration: GROW, stagger: STAGGER, ease: 'expo.out' }, 0)
  .fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%', duration: DRAW, ease: 'power2.inOut' }, 0.3)
  // 點跟著線走：每個點在線畫到它的時候才出現（等間隔，和描線的時間對齊）
  .fromTo(dots, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.4, ease: 'back.out(2)', stagger: DRAW / dots.length }, 0.3)
  .add(() => countTo(1.4), 0)
  // 描完就清掉 DrawSVG 留下的虛線設定：它記的是「現在這條線」的長度，切換資料後線變長，尾巴會被切掉
  .set(path, { clearProps: 'strokeDasharray,strokeDashoffset' });

if (reduce) {
  intro.progress(1);
  countTo(0);
} else {
  ScrollTrigger.create({ trigger: '.chart', start: 'top 85%', once: true, onEnter: () => intro.play() });
}

// ── 切換資料組：不重播進場，長條直接長到新高度、折線變形到新位置 ──
function switchTo(key) {
  if (SETS[key] === set) return;
  set = SETS[key];
  document.querySelectorAll('.switch button').forEach(b => b.setAttribute('aria-checked', b.dataset.set === key));
  document.querySelector('.chart-title').textContent = set.title;
  drawGrid();
  fillTable();
  intro.progress(1); // 進場還沒播完就切換：先讓它到結尾，再從那裡長到新的高度
  const d = reduce ? 0 : SWITCH;
  gsap.to(bars, { scaleY: i => set.now[i] / set.max, duration: d, stagger: d ? 0.02 : 0, ease: 'expo.out', overwrite: true });
  const pts = points(set.prev);
  // 點的數量和 path 的結構都一樣，GSAP 會把 d 字串裡的數字一個個補間，折線就平順地變形
  gsap.to(path, { attr: { d: toD(pts) }, duration: d, ease: 'expo.out', overwrite: true });
  dots.forEach((dot, i) => gsap.to(dot, { attr: { cx: pts[i][0], cy: pts[i][1] }, duration: d, ease: 'expo.out', overwrite: true }));
  countTo(d ? 1 : 0);
  if (active >= 0) showTip(active);
}
document.querySelectorAll('.switch button').forEach(b => b.addEventListener('click', () => switchTo(b.dataset.set)));
// 單選群組的方向鍵
document.querySelector('.switch').addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  const next = document.querySelector(`.switch button:not([aria-checked="true"])`);
  next.focus(); switchTo(next.dataset.set);
});

// ── 滑過、鍵盤：一次看一欄，其他長條變淡 ──
let active = -1;
function showTip(i) {
  active = i;
  const pts = points(set.prev);
  const colW = plot.clientWidth / MONTHS.length;
  tip.innerHTML = `<b>${MONTHS[i]} 2026</b>
    <span class="row"><span class="key key-bar"></span>2026<strong>${set.fmt(set.now[i])}</strong></span>
    <span class="row"><span class="key key-line" style="margin-left:0"></span>2025<strong>${set.fmt(set.prev[i])}</strong></span>`;
  // 提示放在這一欄的旁邊：前半年放右邊、後半年放左邊，不會超出圖表
  const x = i < MONTHS.length / 2 ? (i + 1) * colW + 6 : i * colW - tip.offsetWidth - 6;
  const barTop = plot.clientHeight * (1 - Math.max(set.now[i], set.prev[i]) / set.max);
  gsap.set(tip, { visibility: 'visible', x, y: Math.max(0, Math.min(barTop, plot.clientHeight - tip.offsetHeight)) });
  gsap.to(bars, { opacity: n => (n === i ? 1 : 0.35), duration: 0.25, overwrite: 'auto' });
  gsap.to(dots, { attr: { r: n => (n === i ? 6 : 4) }, duration: 0.25, overwrite: 'auto' });
  live.textContent = `${MONTHS[i]}: 2026 ${set.fmt(set.now[i])}, 2025 ${set.fmt(set.prev[i])}`;
}
function hideTip() {
  active = -1;
  gsap.set(tip, { visibility: 'hidden' });
  gsap.to(bars, { opacity: 1, duration: 0.25, overwrite: 'auto' });
  gsap.to(dots, { attr: { r: 4 }, duration: 0.25, overwrite: 'auto' });
}
// 整欄都是感應範圍（比長條本身大），矮的長條也好指
plot.addEventListener('pointermove', e => {
  const r = plot.getBoundingClientRect();
  const i = gsap.utils.clamp(0, MONTHS.length - 1, Math.floor((e.clientX - r.left) / r.width * MONTHS.length));
  if (i !== active) showTip(i);
});
plot.addEventListener('pointerleave', hideTip);
plot.addEventListener('keydown', e => {
  const map = { ArrowRight: 1, ArrowLeft: -1 };
  if (e.key in map) { e.preventDefault(); showTip(gsap.utils.wrap(0, MONTHS.length, (active < 0 ? (map[e.key] > 0 ? -1 : 0) : active) + map[e.key])); }
  else if (e.key === 'Home') { e.preventDefault(); showTip(0); }
  else if (e.key === 'End') { e.preventDefault(); showTip(MONTHS.length - 1); }
  else if (e.key === 'Escape') hideTip();
});
plot.addEventListener('blur', hideTip);

// 寬度變了：折線、點、提示重新排（只看寬度，作品頁展開程式碼時預覽只會變高）
let lastW = innerWidth, resizeTimer;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    gsap.killTweensOf([path, ...dots]);
    layoutLine();
    if (active >= 0) showTip(active);
  }, 150);
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 進場播完 → 停在八月看數值 → 切到 Orders，長條長到新的高度
  gsap.delayedCall(2.1, () => showTip(7));
  gsap.delayedCall(3.3, () => switchTo('orders'));
  gsap.delayedCall(4.6, hideTip);
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
