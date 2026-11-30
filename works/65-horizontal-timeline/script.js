gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

// ── 試著改這幾個數字 ──
const SPEED = 1.2;   // 捲動距離的倍數：越大要捲越遠才走完（感覺越慢）
const SCRUB = 0.6;   // 時間軸追上捲動位置要幾秒；改成 true 會完全貼著捲動
const JUMP = 1;      // 點年份時捲過去要幾秒

// 是否顯示 markers：由作品頁預覽上方的開關決定（首頁縮圖預設不顯示）
const SHOW_MARKERS = window.SHOW_MARKERS ?? new URLSearchParams(location.search).has('markers');

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const track = document.querySelector('.track');
const axis = document.querySelector('.axis');
const items = gsap.utils.toArray('.ms');
const bodies = items.map(m => m.querySelector('.ms-body'));
const years = gsap.utils.toArray('.year');
const ind = document.querySelector('.ruler-ind');

// 點在每個年份的左緣，offsetLeft 就是點在軌道上的位置
// 軌道左邊留了一段空白，第一個點一開始就在讀取線上；走到最後一個點對準讀取線就停
const first = () => items[0].offsetLeft;
const distance = () => items[items.length - 1].offsetLeft - first();

// 軸線只畫在第一個點和最後一個點之間，這樣「走過的比例」剛好等於捲動進度
const layoutAxis = () => gsap.set(axis, { left: first(), width: distance() });
layoutAxis();
ScrollTrigger.addEventListener('refreshInit', layoutAxis); // 視窗大小改變時，ScrollTrigger 量位置之前先重排軸線

let current = -1; // 目前是第幾年（放在主動畫前面：建立時 onUpdate 就可能被呼叫）

// ── 主動畫：整段固定在畫面上，往下捲 → 軌道往左走、軸線填滿 ──
// 兩個都是 ease: 'none'，捲動和位置才會一比一對應
const move = gsap.timeline({
  defaults: { ease: 'none' },
  scrollTrigger: {
    trigger: '.timeline',
    start: 'top top',
    end: () => `+=${distance() * SPEED}`,
    pin: true,
    scrub: reduce ? true : SCRUB,
    invalidateOnRefresh: true,   // 重新量 distance()
    markers: SHOW_MARKERS
  },
  // ── 哪一年是「現在」：離讀取線最近的那個點 ──
  // 點的間距都一樣，所以「進度 × 間隔數」四捨五入就是第幾年
  // 用動畫自己的進度（有 scrub 延遲、和畫面同步），高亮才不會比點先到
  onUpdate() {
    setActive(Math.round(this.progress() * (items.length - 1)));
  }
})
  .fromTo(track, { x: 0 }, { x: () => -distance() }, 0)
  .fromTo('.axis-fill', { scaleX: 0 }, { scaleX: 1 }, 0);


function setActive(i, instant = false) {
  if (i === current) return;
  current = i;
  // 狀態 class 當下就設好（不放進動畫的回呼），點的顏色直接換
  items.forEach((m, n) => {
    m.classList.toggle('is-active', n === i);
    m.classList.toggle('is-past', n < i);
  });
  years.forEach((y, n) => {
    y.classList.toggle('is-active', n === i);
    if (n === i) y.setAttribute('aria-current', 'step'); else y.removeAttribute('aria-current');
  });
  const d = instant || reduce ? 0 : 0.5;
  gsap.to(bodies, { opacity: n => (n === i ? 1 : 0.35), duration: d, ease: 'power2.out', overwrite: 'auto' });
  moveIndicator(instant);
}

// 尺規的亮線滑到目前年份底下（位置、寬度都跟著按鈕）
function moveIndicator(instant = false) {
  const y = years[current];
  gsap.to(ind, { x: y.offsetLeft, width: y.offsetWidth, duration: instant || reduce ? 0 : 0.6, ease: 'expo.out', overwrite: true });
}
setActive(0, true);
ScrollTrigger.addEventListener('refresh', () => moveIndicator(true)); // 尺規變寬變窄時亮線跟著對齊

// ── 點年份：把「橫向位置」換算成「要捲到哪裡」 ──
// 第 i 個點走到讀取線，等於橫向走了 (offsetLeft − 第一個點)，佔全程的比例 p；
// 再把 p 套回主動畫的捲動範圍 start～end，就是要捲到的位置
function jumpTo(i) {
  const st = move.scrollTrigger;
  const p = (items[i].offsetLeft - first()) / distance();
  const y = Math.round(st.start + p * (st.end - st.start));
  if (reduce) { window.scrollTo(0, y); return; }
  gsap.to(window, { scrollTo: { y, autoKill: true }, duration: JUMP, ease: 'power3.inOut', overwrite: true });
}
years.forEach((y, i) => y.addEventListener('click', () => jumpTo(i)));

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 往下捲到第 4 年（剛好對準讀取線）→ 停一下 → 點尺規上的最後一年，直接跳過去
  gsap.delayedCall(0.6, () => {
    const st = move.scrollTrigger;
    gsap.to(window, { scrollTo: { y: st.start + (st.end - st.start) * 3 / (items.length - 1), autoKill: true }, duration: 2.4, ease: 'power2.inOut' });
  });
  gsap.delayedCall(4.4, () => {
    const last = years.length - 1;
    gsap.fromTo(years[last], { scale: 0.85 }, { scale: 1, duration: 0.5, ease: 'expo.out' }); // 假裝按下去
    jumpTo(last);
  });
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
