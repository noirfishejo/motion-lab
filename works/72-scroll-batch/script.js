gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

// ── 試著改這幾個數字 ──
const RISE = 40;        // 進場前往下偏移幾 px
const STAGGER = 0.08;   // 同一批裡一張接一張的間隔
const INTERVAL = 0.1;   // 這段時間內進入畫面的卡片，收成同一批（秒）

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── 產生卡片 ──
const COUNT = 30;   // 卡片數量
const TOPICS = [
  ['ph-wave-sine', 'Choosing an ease'], ['ph-timer', 'How long is too long'], ['ph-stack', 'Stagger without waiting'],
  ['ph-cursor-click', 'Press feedback'], ['ph-hand-swipe-right', 'Swipe thresholds'], ['ph-arrows-out', 'Growing from the trigger'],
  ['ph-path', 'Motion along a path'], ['ph-sparkle', 'Delight in small doses'], ['ph-ruler', 'Distances that read well'],
  ['ph-eye', 'Where the eye lands'], ['ph-keyboard', 'Motion and focus'], ['ph-device-mobile', 'Motion on slow phones']
];
const grid = document.querySelector('.grid');
grid.innerHTML = Array.from({ length: COUNT }, (_, i) => {
  const [icon, title] = TOPICS[i % TOPICS.length];
  return `<li class="card"><div class="card-media" aria-hidden="true"><i class="ph-light ${icon}"></i></div>
    <div class="card-body"><span class="card-num">Note ${String(i + 1).padStart(2, '0')}</span><span class="card-title">${title}</span></div></li>`;
}).join('');
const cards = gsap.utils.toArray('.card');

// 目前一排有幾欄（版面用 auto-fill，寬度變了欄數也會變）
const columns = () => getComputedStyle(grid).gridTemplateColumns.split(' ').length;

// ── 左下角：第幾批、這批幾張 ──
const hudNum = document.querySelector('.hud-num');
const hudCount = document.querySelector('.hud-count');
let batchNo = 0;
function report(batch) {
  batchNo++;
  hudNum.textContent = String(batchNo).padStart(2, '0');
  hudCount.textContent = `· ${batch.length} card${batch.length > 1 ? 's' : ''}`;
  if (!reduce) gsap.fromTo('.hud', { y: 6 }, { y: 0, duration: 0.4, ease: 'expo.out', overwrite: true });
}

if (reduce) {
  hudCount.textContent = '· reduced motion: all shown';
} else {
  // 一開始全部藏在進場的起點
  gsap.set(cards, { autoAlpha: 0, y: RISE });

  // ── 重點：ScrollTrigger.batch ──
  // 每張卡片還是各有一個觸發點，但「差不多同時」進入畫面的會被收成一批，一次交給 onEnter：
  // 一批裡的卡片一起依序浮上來，而不是每張各播各的（捲得快時會亂成一團）
  ScrollTrigger.batch(cards, {
    start: 'top 92%',
    interval: INTERVAL,
    batchMax: columns,          // 一批最多一排：一排一排出現；寫成函式，視窗變寬變窄時重新算
    onEnter: batch => {
      report(batch);
      gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.8, stagger: STAGGER, ease: 'expo.out', overwrite: true });
    },
    // 往回捲、卡片離開畫面下緣：收回起點，下次往下捲再進場一次
    onLeaveBack: batch => gsap.to(batch, { autoAlpha: 0, y: RISE, duration: 0.3, ease: 'power2.in', overwrite: true })
  });
  // 寬度變了欄數會變：重新計算 batchMax 和每張卡片的觸發位置
  let lastW = innerWidth, timer;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (innerWidth !== lastW) { lastW = innerWidth; ScrollTrigger.refresh(); } }, 200);
  });
}

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 慢慢往下捲到一半，讓你看卡片一排一排進來
  gsap.delayedCall(0.8, () => {
    gsap.to(window, { scrollTo: { y: ScrollTrigger.maxScroll(window) * 0.55, autoKill: true }, duration: 3, ease: 'power1.inOut' });
  });
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠、鍵盤、滾輪、觸控）就停掉示範，免得和你的操作互搶；示範的捲動有 autoKill，自己捲也會停
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true, passive: true }));
// #endregion demo
