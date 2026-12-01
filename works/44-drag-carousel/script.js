gsap.registerPlugin(Draggable, InertiaPlugin);

// ── 試著改這幾個數字 ──
const RESISTANCE = 0.85; // 有頭有尾時，拉到第一張或最後一張之外的阻力（0～1，越大越拉不動）
let LOOP = false;        // true：無縫循環（最後一張後面接第一張）；畫面上的 Loop 按鈕也能切換

const viewport = document.querySelector('.viewport');
const track = document.querySelector('.track');
const slides = [...document.querySelectorAll('.slide')];
const dots = [...document.querySelectorAll('.dot')];
const prev = document.getElementById('prev');
const next = document.getElementById('next');
const loopBtn = document.getElementById('loop');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const n = slides.length;

// 開關：狀態寫在 aria-checked（讀屏會唸「開關，開啟」），滑塊滑到另一邊
function setSwitch(sw, on) {
  sw.setAttribute('aria-checked', on);
  gsap.to(sw.querySelector('.switch-thumb'), { x: on ? 16 : 0, duration: reduce ? 0 : 0.4, ease: 'expo.out', overwrite: true });
}

// Draggable 拖的是一個看不見的「代理」：它的 x 就是「捲到哪裡」（pos）
// 畫面由 render() 依模式畫出來：有頭有尾 → 整條 track 移動；循環 → 每一張各自繞回來
// 兩種模式共用同一個 pos，切換時畫面不會跳
const proxy = document.createElement('div');

let stops = [];   // 有頭有尾：每一張對齊左邊時的 pos（最後幾張不能移超過盡頭，不然右邊會空一塊）
let boxes = [];   // 每一張的左邊位置和寬度（量一次存起來，拖曳時每一格都會用到，不要每次重量）
let step = 0;     // 一張＋間距：循環時每格的距離
let wrapX;        // 循環：把位置繞進 [-step, 總長 - step) 這一段
const wrapIndex = gsap.utils.wrap(0, n); // -1 → 最後一張、n → 第一張
function measure() {
  // offsetLeft 是相對外層容器量的（會包含頁面留白），所以要減掉第一張的位置，第一張才會剛好貼齊左邊
  // （offsetLeft 不受 transform 影響：循環時每張都被移動過，量到的仍是排版上的原位）
  const first = slides[0].offsetLeft;
  boxes = slides.map(s => ({ left: s.offsetLeft - first, width: s.offsetWidth }));
  const last = boxes[n - 1];
  const end = -(last.left + last.width - viewport.clientWidth);
  stops = boxes.map(b => Math.max(-b.left, end));
  step = boxes[1].left;
  // 從左邊整張出去的那一張，直接接到最右邊（總長要比「畫面寬＋一張」長，不然右邊會露出空隙）
  wrapX = gsap.utils.wrap(-step, step * n - step);
}
measure();

// 有頭有尾的拖曳範圍；循環時不設範圍（給一個很大的數字，Draggable 才不會擋住）
const bounds = () => LOOP ? { minX: -1e7, maxX: 1e7 } : { minX: stops[n - 1], maxX: 0 };
const posOf = () => gsap.getProperty(proxy, 'x');

// 目前最接近的是第幾張（用 pos 反推）
const nearest = x => {
  if (LOOP) return wrapIndex(Math.round(-x / step));
  // 拉到盡頭時算最後一張（最後幾張可能共用同一個位置，不然最後一個圓點永遠亮不起來）
  if (Math.abs(x - stops[n - 1]) < 2) return n - 1;
  return stops.reduce((best, s, i) => Math.abs(s - x) < Math.abs(stops[best] - x) ? i : best, 0);
};

let index = 0;
let targetX = null; // 按箭頭後 pos 正要去的位置（動畫還沒跑完時，連按要從「目的地」算下一張）
const setTrack = gsap.quickSetter(track, 'x', 'px');
const setSlide = slides.map(s => gsap.quickSetter(s, 'x', 'px'));

// 每一格把 pos 畫到畫面上
function render() {
  const x = posOf();
  // 循環：每一張的位置 = 繞過的位置 - 原本的位置（track 不動，只移動各張）
  if (LOOP) slides.forEach((s, i) => setSlide[i](wrapX(boxes[i].left + x) - boxes[i].left));
  else setTrack(x);

  index = nearest(x);
  dots.forEach((d, k) => d.setAttribute('aria-current', k === index));
  // 箭頭看「實際位置」決定能不能按：已經在最左邊／最右邊才停用；循環沒有盡頭，永遠能按
  prev.disabled = !LOOP && x >= stops[0] - 1;
  next.disabled = !LOOP && x <= stops[n - 1] + 1;
  // 讀屏軟體只唸畫面上看得到的卡片（完全在畫面外的先藏起來）
  const view = viewport.clientWidth;
  slides.forEach((s, k) => {
    const left = LOOP ? wrapX(boxes[k].left + x) : boxes[k].left + x;
    const hidden = left + boxes[k].width <= 1 || left >= view - 1;
    if (s.ariaHidden !== String(hidden)) s.setAttribute('aria-hidden', hidden); // 有變才寫
  });
}

const drag = Draggable.create(proxy, {
  trigger: track,            // 拖的是 track，動的是代理的 x
  type: 'x',
  inertia: !reduce,          // 放開後依照速度繼續滑（InertiaPlugin）
  bounds: bounds(),
  edgeResistance: RESISTANCE,
  // 慣性停下的位置會被吸到最近的一張：甩得快可以一次跳過好幾張
  // 循環時每一格等距，直接四捨五入到 step 的倍數就好（沒有盡頭，不用查表）
  snap: x => LOOP ? Math.round(x / step) * step : gsap.utils.snap(stops, x),
  onPress: () => { targetX = null; },
  onDrag: render,
  onThrowUpdate: render,
  onThrowComplete: render,
  onDragEnd() { if (reduce) goTo(nearest(this.x)); }
})[0];

function goToX(x) {
  targetX = x;
  gsap.to(proxy, {
    x, duration: reduce ? 0 : 0.8, ease: 'expo.out', overwrite: true,
    // 讓 Draggable 知道代理被程式移動了（下次拖曳才從正確位置開始）
    onUpdate: () => { render(); drag.update(); },
    onComplete: render
  });
}

function goTo(i) {
  if (!LOOP) return goToX(stops[gsap.utils.clamp(0, n - 1, i)]);
  // 循環：走比較近的那一邊（從第 5 張到第 1 張是往後一格，不是倒退四格）
  const from = Math.round(-(targetX ?? posOf()) / step);
  let d = wrapIndex(i - wrapIndex(from));
  if (d > n / 2) d -= n;
  goToX(-(from + d) * step);
}

// 箭頭：dir = 1 下一張、-1 上一張
function stepBy(dir) {
  // 正在滑動時，用滑動的終點來算（甩出去的慣性用 drag.endX，按箭頭的用 targetX）
  const x = drag.isThrowing ? drag.endX : targetX ?? posOf();
  if (LOOP) return goToX((Math.round(x / step) - dir) * step);
  // 有頭有尾：依「現在的位置」找下一個真的會移動的位置
  // 最後幾張可能共用同一個位置（都是盡頭），只用 index ± 1 的話，在盡頭按上一張會停在原地、看起來沒反應
  const i = dir > 0
    ? stops.findIndex(s => s < x - 1)                        // 往右：第一個在目前位置右邊的
    : stops.findLastIndex(s => s > x + 1);                   // 往左：最後一個在目前位置左邊的
  if (i === -1) return;
  goTo(dir > 0 && stops[i] === stops[n - 1] ? n - 1 : i);
}

// 切換模式
function setLoop(on) {
  LOOP = on;
  setSwitch(loopBtn, on);
  gsap.killTweensOf(proxy);
  drag.applyBounds(bounds());
  if (on) {
    // 有頭有尾 → 循環：pos 不變，只是改由各張自己移動；原本盡頭右邊的空白，會被繞過來的第一張補上
    gsap.set(track, { x: 0 });
    render();
    goToX(Math.round(posOf() / step) * step); // 對齊到最近的一格
  } else {
    // 循環 → 有頭有尾：pos 可能已經繞了好幾圈，先換成目前這張「對齊左邊」的位置，再滑到它真正的停點
    const i = index;
    gsap.set(slides, { x: 0 });
    gsap.set(proxy, { x: -boxes[i].left });
    drag.update();
    render();
    goToX(stops[i]);
  }
}
loopBtn.addEventListener('click', () => setLoop(!LOOP));

prev.addEventListener('click', () => stepBy(-1));
next.addEventListener('click', () => stepBy(1));
dots.forEach((d, i) => d.addEventListener('click', () => goTo(i)));
viewport.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') { e.preventDefault(); stepBy(1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); stepBy(-1); }
});

// 視窗大小改變：重新量位置、更新拖曳範圍，停在同一張
// （只有寬度變了才重算：放在作品頁預覽裡展開程式碼時，iframe 只改高度、每一格都會觸發 resize）
let lastW = innerWidth, timer;
window.addEventListener('resize', () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    const i = index;
    measure();
    drag.applyBounds(bounds());
    gsap.killTweensOf(proxy);
    targetX = null;
    gsap.set(proxy, { x: LOOP ? -boxes[i].left : stops[i] });
    drag.update();
    render();
  }, 120);
});

if (LOOP) setLoop(true);
render();

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  gsap.delayedCall(0.8, () => goTo(1));
  // 打開循環，再往前兩張：從第一張直接繞到最後一張
  gsap.delayedCall(1.9, () => setLoop(true));
  gsap.delayedCall(2.4, () => stepBy(-1));
  gsap.delayedCall(3.1, () => stepBy(-1));
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
