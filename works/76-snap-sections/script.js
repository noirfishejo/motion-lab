gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; // 重新整理時從第一張開始，不停在兩張中間

// ── 試著改這幾個數字 ──
const PER_SLIDE = 1;            // 每換一張要捲多少（1 ＝ 一個螢幕高）
const SNAP_EASE = 'power3.inOut'; // 吸過去的節奏
const SNAP_MIN = 0.3, SNAP_MAX = 0.8; // 吸過去最快／最慢幾秒（離得近就快、離得遠就慢）
const GO_DUR = 0.9;             // 點分頁點捲過去要幾秒

const SHOW_MARKERS = window.SHOW_MARKERS ?? new URLSearchParams(location.search).has('markers');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const deck = document.querySelector('.deck');
const slides = gsap.utils.toArray('.slide');
const dots = gsap.utils.toArray('.dots button');
const anims = slides.map(s => s.querySelectorAll('.anim'));

// ── 換張的時間軸：每一張到位的地方放一個標籤（s0、s1…）──
const tl = gsap.timeline({ defaults: { ease: 'none' } }).addLabel('s0');
slides.forEach((slide, i) => {
  if (i === 0) return;
  if (reduce) {
    // 減少動態：不移動，只交叉淡入淡出
    tl.fromTo(slide, { opacity: 0 }, { opacity: 1, duration: 1 });
  } else {
    tl
      // 上一張的內容往上退、淡掉
      .to(anims[i - 1], { y: -40, opacity: 0, duration: 0.4, stagger: 0.03 })
      // 這一張從下緣用遮罩蓋上來（clip-path 只影響繪製，不會重新排版）
      .fromTo(slide, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' }, '<')
      // 內容晚一點、一行行升上來
      .from(anims[i], { y: 60, opacity: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out' }, '<0.35');
    // 每張自己的小動作也排在換張的時間裡
    if (slide.querySelector('.v-battery')) tl.from(slide.querySelectorAll('.cell'), { scaleY: 0, duration: 0.5, stagger: 0.04, ease: 'power3.out' }, '<0.1');
    if (slide.querySelector('.v-waves')) tl.from(slide.querySelectorAll('.ring, .core'), { scale: 0.4, opacity: 0, duration: 0.6, stagger: -0.08, ease: 'power3.out' }, '<0.1');
  }
  tl.addLabel(`s${i}`);
});

// ── 重點：ScrollTrigger 的 snap ──
// 整段固定（pin），捲動帶動時間軸（scrub）；放開後 snap 把捲動位置吸到最近的標籤
// labelsDirectional：只往「剛剛捲的方向」吸，輕輕往下捲一點就會到下一張，不會被拉回原本那張
const st = ScrollTrigger.create({
  trigger: deck,
  animation: tl,
  pin: true,
  start: 'top top',
  end: () => `+=${(slides.length - 1) * innerHeight * PER_SLIDE}`,
  scrub: reduce ? true : 0.4,
  snap: {
    snapTo: 'labelsDirectional',
    duration: reduce ? 0.2 : { min: SNAP_MIN, max: SNAP_MAX },
    delay: 0.08,     // 停下 0.08 秒才開始吸：還在捲的時候不搶
    ease: SNAP_EASE,
    inertia: false   // 不依照甩動的速度多跑，一次只換一張
  },
  // 目前第幾張：離播放頭最近的標籤（每段換張的長度不一樣，不能用 progress × 張數）
  onUpdate: () => setCurrent(nearest()),
  markers: SHOW_MARKERS
});

// ── 分頁點：目前是哪一張；點一下捲到那一張 ──
let current = -1;
const labelTimes = slides.map((s, i) => tl.labels[`s${i}`]);
function nearest() {
  const t = tl.time();
  return labelTimes.reduce((best, lt, i) => (Math.abs(lt - t) < Math.abs(labelTimes[best] - t) ? i : best), 0);
}
function setCurrent(i) {
  if (i === current) return;
  current = i;
  dots.forEach((d, j) => d.setAttribute('aria-current', j === i));
  slides.forEach((s, j) => (s.inert = j !== i)); // 被蓋住的張不能被 Tab 到（例如第四張的按鈕）
}
setCurrent(0);

function goTo(i) {
  // labelToScroll：標籤在時間軸上的位置 → 對應的捲動位置
  gsap.to(window, { scrollTo: st.labelToScroll(`s${i}`), duration: reduce ? 0 : GO_DUR, ease: SNAP_EASE, overwrite: true });
}
dots.forEach((d, i) => d.addEventListener('click', () => goTo(i)));
document.querySelector('.top').addEventListener('click', () => goTo(0));

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 自己捲到第二張，再到第三張
  gsap.delayedCall(0.6, () => goTo(1));
  gsap.delayedCall(2.2, () => goTo(2));
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true, passive: true }));
// #endregion demo
