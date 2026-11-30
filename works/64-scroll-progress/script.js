gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

// ── 試著改這幾個數字 ──
const SMOOTH = 0.3;        // 進度條追上捲動位置要幾秒（0 = 完全同步，有一點延遲看起來比較順）
const SHOW_AFTER = 0.5;    // 捲過幾個畫面高之後才出現「回到頂部」
const BACK_EASE = 'power3.inOut'; // 回到頂部的捲動節奏

// 是否顯示 markers：由作品頁預覽上方的開關決定（首頁縮圖預設不顯示）
const SHOW_MARKERS = window.SHOW_MARKERS ?? new URLSearchParams(location.search).has('markers');

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const header = document.querySelector('.bar');
const pct = document.querySelector('.pct');
const bar = document.querySelector('.progress');
const btn = document.querySelector('.to-top');
const heading = document.querySelector('#top');

// ── 閱讀進度：文章頂端碰到頁首下緣 = 0%，文章底部碰到畫面底部 = 100% ──
// 頂部長條和按鈕的填滿放在同一條 timeline，跟著捲動一起走，兩邊永遠一致
let lastPct = -1;
gsap.timeline({
  defaults: { ease: 'none' },
  scrollTrigger: {
    trigger: '.article',
    start: () => `top ${header.offsetHeight}px`, // 寫成函式：視窗大小改變、refresh 時重新量頁首高度
    end: 'bottom bottom',
    scrub: reduce ? true : SMOOTH,
    markers: SHOW_MARKERS
  },
  onUpdate() {
    const p = Math.round(this.progress() * 100);
    if (p === lastPct) return; // 數字沒變就不碰 DOM
    lastPct = p;
    pct.textContent = p + '%';
    bar.setAttribute('aria-valuenow', p);
  }
})
  .fromTo('.progress-fill', { scaleX: 0 }, { scaleX: 1 }, 0)
  .fromTo('.to-top-fill', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }, 0);

// ── 回到頂部：捲過 SHOW_AFTER 個畫面高才浮出來，捲回上面就收起來 ──
function toggleButton(show) {
  gsap.to(btn, reduce
    ? { autoAlpha: show ? 1 : 0, duration: 0.2, overwrite: true }
    : { autoAlpha: show ? 1 : 0, y: show ? 0 : 16, duration: show ? 0.6 : 0.3, ease: show ? 'expo.out' : 'power2.in', overwrite: true });
}
gsap.set(btn, { autoAlpha: 0, y: reduce ? 0 : 16 });
ScrollTrigger.create({
  start: () => innerHeight * SHOW_AFTER,
  // 只聽「往下越過」和「往上退回」：用 onToggle 的話，捲到最底端會被當成離開範圍，按鈕反而收起來
  onEnter: () => toggleButton(true),
  onLeaveBack: () => toggleButton(false)
});

// 捲回頂端：距離越遠給越多時間（但有上下限），使用者自己再捲就交還控制（autoKill）
function backToTop(moveFocus = true) {
  const done = () => { if (moveFocus) heading.focus({ preventScroll: true }); }; // 讀屏和鍵盤從標題重新開始
  if (reduce) { window.scrollTo(0, 0); done(); return; }
  gsap.to(window, {
    scrollTo: { y: 0, autoKill: true },
    duration: gsap.utils.clamp(0.6, 1.4, scrollY / 2000),
    ease: BACK_EASE,
    overwrite: true,
    onComplete: done
  });
}
btn.addEventListener('click', () => backToTop());

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 往下捲一段 → 停一下看進度和按鈕 → 「按」回到頂部
  gsap.delayedCall(0.6, () => {
    gsap.to(window, { scrollTo: { y: ScrollTrigger.maxScroll(window) * 0.6, autoKill: true }, duration: 2.2, ease: 'power2.inOut' });
  });
  gsap.delayedCall(4.6, () => {
    gsap.fromTo(btn, { scale: 0.9 }, { scale: 1, duration: 0.5, ease: 'expo.out' }); // 假裝按下去
    backToTop(false); // 示範不搶焦點
  });
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
