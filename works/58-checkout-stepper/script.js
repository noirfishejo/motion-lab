gsap.registerPlugin(DrawSVGPlugin);

// ── 試著改這幾個數字 ──
const LINE = 0.5;        // 連接線畫到下一步要幾秒
const STEP_GAP = 0.35;   // 一次跳好幾步時，每一步之間差幾秒
const SHIFT = 24;        // 內容換頁時左右滑多遠（px）
const EASE = 'expo.out';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const steps = [...document.querySelectorAll('.step')];
const markers = steps.map(s => s.querySelector('.marker'));
const links = [...document.querySelectorAll('.link-line')];
const panes = [...document.querySelectorAll('.pane')];        // 最後一頁是「完成」
const backBtn = document.querySelector('[data-back]');
const nextBtn = document.querySelector('[data-next]');
const status = document.querySelector('[role="status"]');
const NAMES = markers.map(m => m.getAttribute('aria-label'));
const LAST = steps.length;   // step === LAST 代表訂單已送出

let step = 0;
let tl;

// ── 起點：線都收起來、只顯示第一頁 ──
gsap.set(links, { drawSVG: '0%' });
gsap.set(panes, { autoAlpha: 0 });
gsap.set(panes[0], { autoAlpha: 1 });
syncUi();

// ── 單一方塊的三種變化 ──
// 完成：數字往上離開 → 填色從左邊長出來 → 勾勾由左往右擦出來
function complete(i) {
  const m = markers[i];
  return gsap.timeline()
    .to(m.querySelector('.num'), { yPercent: -120, autoAlpha: 0, duration: 0.2, ease: 'power2.in' })
    .to(m.querySelector('.fill'), { scaleX: 1, transformOrigin: '0% 50%', duration: 0.4, ease: EASE }, 0.05)
    .to(m.querySelector('.check'), { clipPath: 'inset(0 0% 0 0)', duration: 0.35, ease: 'power2.out' }, 0.2);
}
// 取消完成（往回走）：反過來，填色往右收、數字在原位放大回來
function undo(i) {
  const m = markers[i];
  return gsap.timeline()
    .to(m.querySelector('.check'), { clipPath: 'inset(0 100% 0 0)', duration: 0.2, ease: 'power2.in' })
    .to(m.querySelector('.fill'), { scaleX: 0, transformOrigin: '100% 50%', duration: 0.35, ease: EASE }, 0.1)
    // 數字在原位放大出現（不從下面升上來）：和方塊的放大同時發生，一出現就在最終位置
    .fromTo(m.querySelector('.num'), { yPercent: 0, scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2.5)' }, 0.15);
}
// 變成目前這一步：方塊從 0.8 彈回原尺寸（外框顏色由 CSS 的 class 換）
function activate(i) {
  if (i >= LAST) return gsap.timeline();
  return gsap.timeline()
    // immediateRender: false：fromTo 放在 timeline 裡預設會「建立當下」就先縮成 0.8，
    // 方塊會縮著等線畫完才放大；關掉後輪到它才從 0.8 開始
    .fromTo(markers[i], { scale: 0.8 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', immediateRender: false });
}

// ── 內容換頁：往前走時舊的往左離開、新的從右邊進來；往回走方向相反 ──
function swapPane(from, to, dir) {
  return gsap.timeline()
    .to(panes[from], { x: -SHIFT * dir, autoAlpha: 0, duration: 0.2, ease: 'power2.in' })
    .fromTo(panes[to], { x: SHIFT * dir, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.6, ease: EASE }, 0.15);
}

// ── 換到第 next 步（可以一次跳好幾步：點已完成的方塊、或「重新開始」） ──
function goTo(next) {
  next = gsap.utils.clamp(0, LAST, next);
  if (next === step) return;
  tl?.progress(1);   // 上一次還沒播完就再按：先跳到結尾，狀態才不會亂
  const from = step, dir = Math.sign(next - from);
  step = next;
  syncUi();

  tl = gsap.timeline();
  tl.add(swapPane(from, next, dir), 0);

  if (dir > 0) {
    // 往前：每一步依序「完成 → 線畫過去」，最後點亮目的地
    for (let i = from; i < next; i++) {
      const t = (i - from) * STEP_GAP;
      tl.add(complete(i), t);
      if (links[i]) tl.to(links[i], { drawSVG: '100%', duration: LINE, ease: 'power2.inOut' }, t + 0.15);
    }
    tl.add(activate(next), next >= LAST ? '>' : '>-0.15');
  } else {
    // 往回：從後面開始，線先收回來、再把那一步取消完成
    for (let i = from - 1; i >= next; i--) {
      const t = (from - 1 - i) * STEP_GAP;
      if (links[i]) tl.to(links[i], { drawSVG: '0%', duration: LINE * 0.7, ease: 'power2.inOut' }, t);
      tl.add(undo(i), t + LINE * 0.4);
    }
    tl.add(activate(next), '>-0.2');
  }
  if (reduce) tl.progress(1);   // 減少動態：直接顯示結果
}

// ── 按鈕文字、能不能按、讀屏要唸的狀態 ──
// 狀態用的 class（外框、文字顏色）在換步驟的當下就換好，顏色交給 CSS transition 慢慢變；
// 不放進 timeline 的 .call()：timeline 被直接跳到某個時間點（例如截縮圖）時，call 可能不會執行
function syncUi() {
  const done = step >= LAST;
  steps.forEach((s, i) => {
    s.classList.toggle('is-done', i < step);
    s.classList.toggle('is-current', i === step);
  });
  backBtn.disabled = step === 0 || done;
  nextBtn.textContent = done ? 'Start over' : step === LAST - 1 ? 'Place order' : 'Continue';
  // 只有「已完成」的步驟可以點回去；送出訂單後全部鎖住
  markers.forEach((m, i) => {
    m.disabled = done || i >= step;
    if (i === step) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current');
  });
  panes.forEach((p, i) => { p.inert = i !== step; });
  status.textContent = done ? 'Order placed' : `Step ${step + 1} of ${LAST}: ${NAMES[step]}`;
}

nextBtn.addEventListener('click', () => goTo(step >= LAST ? 0 : step + 1));
backBtn.addEventListener('click', () => goTo(step - 1));
markers.forEach((m, i) => m.addEventListener('click', () => goTo(i)));

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 往前走兩步、退回一步（線收回來），再往前一步
  gsap.delayedCall(0.6, () => goTo(1));
  gsap.delayedCall(1.6, () => goTo(2));
  gsap.delayedCall(2.6, () => goTo(1));
  gsap.delayedCall(3.4, () => goTo(2));
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
