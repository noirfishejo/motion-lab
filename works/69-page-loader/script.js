// ── 試著改這幾個數字 ──
const CATCH_UP = 0.6;    // 數字追上實際進度要幾秒（資源一次到好幾個時，數字不會一下跳很多）
const MIN_SHOW = 1.2;    // 載入畫面至少停幾秒（太快載完也不會一閃而過）
const OPEN = 1.1;        // 布幕拉開要幾秒
// 假裝要載入的 8 個資源，各自在幾秒後載好（真實網站換成圖片的 img.decode()、document.fonts.ready 等 Promise）
const FAKE_ASSETS = [0.2, 0.35, 0.5, 0.65, 0.9, 1.1, 1.35, 1.6];

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = document.querySelector('.page');
const loader = document.querySelector('.loader');
const num = document.querySelector('.num');
const label = document.querySelector('.label');
const meter = document.querySelector('.meter i');
const lines = gsap.utils.toArray('.hero-title .line > span');
const rest = gsap.utils.toArray('.hero > .tag, .hero-sub, .replay, .nav');

const shown = { p: 0 };   // 畫面上顯示的進度（0～1），由 tween 慢慢追上實際進度
let lastPct = -1;
let run = null;           // 這一輪的計時器（假資源載好的時間點），重播時整批停掉
let revealTl = null;      // 拉開的動畫：獨立一條（run 在最後一個計時器就播完了，之後再加進去時間會對不上）

function render() {
  const pct = Math.round(shown.p * 100);
  gsap.set(meter, { scaleX: shown.p });
  if (pct === lastPct) return; // 整數沒變就不碰文字和 aria
  lastPct = pct;
  num.textContent = pct;
  loader.setAttribute('aria-valuenow', pct);
}

// 實際進度變了：數字用 CATCH_UP 秒追過去（overwrite 讓新的目標直接接手，不會排隊）
function progressTo(target, onDone) {
  gsap.to(shown, {
    p: target, duration: reduce ? 0 : CATCH_UP, ease: 'power2.out', overwrite: true,
    onUpdate: render,
    onComplete: target === 1 ? onDone : undefined
  });
}

// 到 100%：數字往上退出 → 布幕往兩側拉開 → 標題一行行升起
function reveal() {
  page.setAttribute('aria-busy', 'false');
  if (reduce) {
    revealTl = gsap.to(loader, { autoAlpha: 0, duration: 0.3 });
    gsap.set([lines, rest], { clearProps: 'all' });
    return;
  }
  revealTl = gsap.timeline()
    .to('.loader-inner > *', { yPercent: -60, opacity: 0, duration: 0.4, stagger: 0.05, ease: 'power2.in' })
    .to('.curtain-l', { xPercent: -101, duration: OPEN, ease: 'expo.inOut' }, '+=0.05')
    .to('.curtain-r', { xPercent: 101, duration: OPEN, ease: 'expo.inOut' }, '<')
    // 布幕拉開約四成，字就開始升：兩段疊在一起，比「拉完才出字」緊湊
    .to(lines, { yPercent: 0, duration: 0.9, stagger: 0.08, ease: 'expo.out' }, `-=${OPEN * 0.6}`)
    .to(rest, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out' }, '<0.15')
    .set(loader, { autoAlpha: 0 }); // 拉完就把整個載入畫面藏起來（visibility: hidden，不擋點擊、讀屏也不會讀到）
}

function start() {
  if (run) run.kill(); // 重播：上一輪還沒結束的計時器和動畫全部停掉
  if (revealTl) revealTl.kill();
  gsap.killTweensOf(shown); // 數字追趕的 tween 不在 run 裡，也要停，不然它跑完會觸發上一輪的拉開
  run = gsap.timeline();
  // 回到起點
  shown.p = 0; lastPct = -1; render();
  page.setAttribute('aria-busy', 'true');
  gsap.set(loader, { autoAlpha: 1 });
  gsap.set('.curtain', { xPercent: 0 });
  gsap.set('.loader-inner > *', { yPercent: 0, opacity: 1 });
  if (!reduce) {
    gsap.set(lines, { yPercent: 110 });
    gsap.set(rest, { y: 16, opacity: 0 });
  }

  // 每載好一個資源，實際進度就往前一格；全部載好、而且已經停滿 MIN_SHOW 秒，才拉開
  let loaded = 0;
  const total = FAKE_ASSETS.length;
  let minDone = false, allDone = false;
  const tryReveal = () => { if (minDone && allDone) reveal(); };
  label.textContent = `Loading assets 0 / ${total}`;
  FAKE_ASSETS.forEach(t => run.call(() => {
    loaded++;
    label.textContent = `Loading assets ${loaded} / ${total}`;
    progressTo(loaded / total, () => { allDone = true; tryReveal(); });
  }, null, t));
  run.call(() => { minDone = true; tryReveal(); }, null, MIN_SHOW);
}

document.querySelector('.replay').addEventListener('click', start);
start();
