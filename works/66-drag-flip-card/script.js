gsap.registerPlugin(Draggable);

// ── 試著改這幾個數字 ──
const DEG_PER_PX = 0.6;            // 拖 1px 轉幾度：0.6 → 拖 150px 轉到側面（90°）
const FLICK = 500;                 // 放開時的速度超過這個（px/秒），就算沒拖到一半也翻過去
const SETTLE = 0.8;                // 放開後轉到定位要幾秒
const SETTLE_EASE = 'back.out(1.4)'; // 一點點回彈，像真的紙卡停下來

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const card = document.querySelector('.card');
const inner = document.querySelector('.card-inner');
const shadow = document.querySelector('.shadow');
const front = document.querySelector('.front');
const back = document.querySelector('.back');
const live = document.querySelector('[aria-live]');

// 角度存在一個普通物件裡：拖曳時直接改、放開後用 tween 補間，畫面都由 render() 畫
const state = { a: 0 };
let base = 0;       // 目前停在哪一面（0、±180、±360…）
let dragFrom = 0;   // 開始拖的那一刻是幾度
const setRot = gsap.quickSetter(inner, 'rotationY', 'deg');
const setShadow = gsap.quickSetter(shadow, 'scaleX');

function render(a) {
  state.a = a;
  setRot(a);
  // 卡片轉到側面時，影子跟著變窄（cos 在 0° 是 1、90° 是 0）
  setShadow(0.2 + 0.8 * Math.abs(Math.cos(a * Math.PI / 180)));
}

// 拿起來：稍微放大一點，表示「抓到了」
function lift(on) {
  gsap.to(card, { scale: on && !reduce ? 1.03 : 1, duration: 0.4, ease: 'expo.out', overwrite: 'auto' });
}

function startDrag() {
  gsap.killTweensOf(state); // 還在轉的時候抓住，就從目前角度接手
  dragFrom = state.a;
  lift(true);
}

function moveDrag(dx) {
  // 一次最多翻一面：角度限制在目前這面的 ±180° 之內
  render(gsap.utils.clamp(base - 180, base + 180, dragFrom + dx * DEG_PER_PX));
}

// 放開：拖過一半（90°）就翻過去；沒過一半但甩得夠快、方向一致，也翻過去；否則彈回原來那面
function endDrag(velocity) {
  const delta = state.a - base;
  let dir = 0;
  if (Math.abs(velocity) > FLICK) dir = Math.sign(velocity) === Math.sign(delta) || Math.abs(delta) < 1 ? Math.sign(velocity) : 0;
  else if (Math.abs(delta) > 90) dir = Math.sign(delta);
  settle(base + dir * 180);
  lift(false);
}

function settle(target) {
  base = target;
  // 哪一面朝外：轉了奇數個半圈就是背面。狀態當下就設好，讀屏只讀看得到的那面
  const showingBack = Math.abs(Math.round(target / 180)) % 2 === 1;
  front.setAttribute('aria-hidden', showingBack);
  back.setAttribute('aria-hidden', !showingBack);
  live.textContent = showingBack ? 'Showing details' : 'Showing front';
  gsap.to(state, { a: target, duration: reduce ? 0 : SETTLE, ease: SETTLE_EASE, overwrite: true, onUpdate: () => render(state.a) });
}

const flipBy = dir => settle(base + dir * 180);

// ── 拖曳：Draggable 拖的是一個看不見的 proxy，只拿它的位移來換算角度，卡片本身不會被拖走 ──
const proxy = document.createElement('div');
let samples = [];
const now = () => performance.now();
// 速度：拿最近 100ms 內最早的一筆和最後一筆算（只看最後兩格會被手指停頓前的小抖動騙到）
// 手指停住超過 100ms 才放開，就不算甩（onDrag 只在移動時記錄，停住時最後一筆會留著舊的速度）
function velocity() {
  const last = samples[samples.length - 1];
  if (now() - last.t > 100) return 0;
  const first = samples.find(s => last.t - s.t <= 100) || last;
  return last.t === first.t ? 0 : (last.x - first.x) / (last.t - first.t) * 1000;
}

Draggable.create(proxy, {
  trigger: card,
  type: 'x',
  dragClickables: true,   // 卡片是 <button>，Draggable 預設不拖可點的元素，要打開
  minimumMovement: 4,     // 移動不到 4px 算「點一下」
  onPress() { startDrag(); samples = [{ x: this.x, t: now() }]; },
  onDrag() {
    moveDrag(this.x - this.startX);
    samples.push({ x: this.x, t: now() });
    if (samples.length > 20) samples.shift();
  },
  onDragEnd() { endDrag(velocity()); },
  // 點一下：點在右半邊，右緣往後倒（往右翻）；左半邊往左翻
  onClick(e) {
    const r = card.getBoundingClientRect();
    const x = e.clientX ?? (e.changedTouches && e.changedTouches[0].clientX) ?? r.left + r.width;
    flipBy(x < r.left + r.width / 2 ? -1 : 1);
    lift(false);
  }
});

// ── 鍵盤：Enter／空白鍵往右翻，← → 決定方向 ──
// 滑鼠點擊已經由 Draggable 的 onClick 處理；鍵盤觸發的 click 沒有點擊次數（detail = 0），只處理這種
card.addEventListener('click', e => { if (e.detail === 0) flipBy(1); });
card.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    flipBy(e.key === 'ArrowRight' ? 1 : -1);
  }
});

render(0);
settle(0);

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
let demoOn = true;
const demo = gsap.context(() => {
  if (reduce) return;
  const ghost = document.querySelector('.ghost');
  const p = { dx: 0 };
  // 假游標拖一段距離：和真的拖曳走同一套 moveDrag
  const drag = (to, duration, ease) => gsap.to(p, {
    dx: to, duration, ease,
    onUpdate: () => { if (!demoOn) return; moveDrag(p.dx); gsap.set(ghost, { x: p.dx }); }
  });
  // 第一次：慢慢拖到 66°（沒過一半）→ 放開 → 彈回正面
  gsap.delayedCall(0.4, () => {
    gsap.fromTo(ghost, { autoAlpha: 0, x: 0, scale: 1.2 }, { autoAlpha: 1, scale: 1, duration: 0.3 });
    p.dx = 0; startDrag(); drag(110, 1, 'power2.inOut');
  });
  gsap.delayedCall(1.7, () => endDrag(0));
  // 第二次：拖得不遠但甩得快 → 翻到背面
  gsap.delayedCall(2.5, () => {
    gsap.set(ghost, { x: 0 });
    p.dx = 0; startDrag(); drag(100, 0.22, 'power2.in');
  });
  gsap.delayedCall(2.72, () => {
    endDrag(900);
    gsap.to(ghost, { autoAlpha: 0, duration: 0.3, delay: 0.1 });
  });
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
// 這個練習的示範會「假裝拖曳」，正在跑的假拖曳也要停（demoOn），不然會和你的手指搶卡片
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => {
  demoOn = false;
  demoSteps.forEach(a => a.kill());
  gsap.to('.ghost', { autoAlpha: 0, duration: 0.2 });
}, { once: true, capture: true }));
// #endregion demo
