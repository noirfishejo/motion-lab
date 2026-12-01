gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

// ── 試著改這幾個數字 ──
const SMOOTH = 1;        // 平滑的程度：捲動停下後，內容要花幾秒才「追上」捲軸（0 = 原生捲動）
const SMOOTH_TOUCH = 0;  // 觸控裝置的平滑（0 = 用手機原生的捲動；手指拖動時有延遲會覺得不跟手）

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const toggle = document.getElementById('toggle');

// 開關：狀態寫在 aria-checked（讀屏會唸「開關，開啟」），滑塊滑到另一邊
function setSwitch(sw, on) {
  sw.setAttribute('aria-checked', on);
  gsap.to(sw.querySelector('.switch-thumb'), { x: on ? 16 : 0, duration: reduce ? 0 : 0.4, ease: 'expo.out', overwrite: true });
}

// 整頁交給 ScrollSmoother：捲軸照常是原生的，#smooth-content 用 transform 慢慢追上捲動位置
// effects: true → HTML 裡的 data-speed、data-lag 自動生效，不用一個一個寫 ScrollTrigger
const smoother = ScrollSmoother.create({
  wrapper: '#smooth-wrapper',
  content: '#smooth-content',
  smooth: reduce ? 0 : SMOOTH,
  smoothTouch: SMOOTH_TOUCH,
  effects: !reduce, // 減少動態：不平滑、也不做視差，就是一般的頁面
});

// 開關：比較「平滑」和「原生」捲動的手感（視差仍然有，只是不再延遲追上）
if (reduce) toggle.hidden = true;
gsap.set(toggle.querySelector('.switch-thumb'), { x: 16 }); // 一開始是開著的：滑塊直接放在右邊
toggle.addEventListener('click', () => {
  const on = toggle.getAttribute('aria-checked') !== 'true';
  setSwitch(toggle, on);
  // 關掉時不能用 smooth(0)：建立之後才改成 0，內容就不再跟著捲軸移動（畫面卡住、捲不動）
  // 給一個極小的秒數：看起來就是原生捲動，內容仍然每一格對齊捲軸
  smoother.smooth(on ? SMOOTH : 0.001);
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 自己往下捲兩段：scrollTo 的第二個參數 true = 用平滑捲過去
  gsap.delayedCall(0.6, () => smoother.scrollTo('.cols', true, 'top 15%'));
  gsap.delayedCall(2.6, () => smoother.scrollTo('.feature', true, 'center center'));
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠、鍵盤、滾輪、觸控）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true, passive: true }));
// #endregion demo
