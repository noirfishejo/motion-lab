// ── 試著改這兩組 token：四個元件的動態都跟著變 ──
const SETS = {
  crisp:  { fast: 0.2,  base: 0.35, slow: 0.6, ease: 'expo.out' },    // 俐落：短、快出
  gentle: { fast: 0.35, base: 0.6,  slow: 1,   ease: 'power2.out' }   // 柔和：長、慢慢停
};
let tokens = SETS.crisp; // 目前用哪一組（效果每次執行時才讀，所以換組會立刻生效）

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── 重點：gsap.registerEffect ──
// 把常用的動態註冊成有名字的「效果」，所有元件都用名字呼叫：時長、ease、減少動態的處理都集中在這裡，
// 要調整時改一個地方，用到它的每個元件都跟著變。extendTimeline: true 讓時間軸也能直接 .enter()、.shake()
gsap.registerEffect({
  name: 'enter',   // 進場：從下面浮上來
  effect: (targets, config) => reduce
    ? gsap.fromTo(targets, { opacity: 0 }, { opacity: 1, duration: tokens.fast })
    : gsap.fromTo(targets, { y: config.y, opacity: 0 }, { y: 0, opacity: 1, duration: tokens.base, ease: tokens.ease }),
  defaults: { y: 16 },
  extendTimeline: true
});
gsap.registerEffect({
  name: 'shake',   // 錯誤：左右搖幾下，幅度越來越小
  effect: (targets, config) => reduce
    ? gsap.fromTo(targets, { opacity: 0.4 }, { opacity: 1, duration: tokens.fast }) // 不移動，只閃一下提示
    : gsap.fromTo(targets, { x: 0 }, { keyframes: { x: [0, -config.distance, config.distance, -config.distance * 0.6, config.distance * 0.6, 0] }, duration: tokens.base * 1.4, ease: 'none' }),
  defaults: { distance: 8 },
  extendTimeline: true
});
gsap.registerEffect({
  name: 'pop',     // 回饋：放大再回來
  effect: (targets, config) => reduce
    ? gsap.timeline()
    : gsap.fromTo(targets, { scale: 1 }, { keyframes: { scale: [1, config.scale, 1] }, duration: tokens.base, ease: tokens.ease }),
  defaults: { scale: 1.2 },
  extendTimeline: true
});
gsap.registerEffect({
  name: 'flash',   // 確認：一層淡色底亮一下再退掉（只動透明度）
  effect: targets => gsap.fromTo(targets, { opacity: 1 }, { opacity: 0, duration: tokens.slow, ease: tokens.ease }),
  extendTimeline: true
});

// ── 元件：各自用一個效果 ──
const toast = document.getElementById('toast');
const field = document.getElementById('field');
const like = document.getElementById('like');
const flash = document.querySelector('#saved .flash');
const PLAY = {
  enter: () => gsap.effects.enter(toast),
  shake: () => gsap.effects.shake(field),
  pop: () => {
    const on = like.getAttribute('aria-pressed') !== 'true';
    like.setAttribute('aria-pressed', on); // 狀態當下就換
    like.querySelector('span').textContent = on ? 129 : 128;
    return gsap.effects.pop(like.querySelector('i'));
  },
  flash: () => gsap.effects.flash(flash)
};
document.querySelectorAll('[data-play]').forEach(btn => btn.addEventListener('click', () => PLAY[btn.dataset.play]()));
like.addEventListener('click', () => PLAY.pop());

// 全部播放：時間軸直接串效果（extendTimeline），每個晚 0.15 秒開始
document.getElementById('playAll').addEventListener('click', () => {
  gsap.timeline()
    .enter(toast)
    .shake(field, {}, '<0.15')
    .pop(like.querySelector('i'), {}, '<0.15') // 只播動畫，不切換按讚狀態
    .flash(flash, {}, '<0.15');
});

// ── 切換整組 token ──
const tokDur = document.querySelector('.tok-dur'), tokEase = document.querySelector('.tok-ease');
function showTokens() { tokDur.textContent = `${tokens.base}s`; tokEase.textContent = tokens.ease; }
showTokens();
document.querySelectorAll('.set button').forEach(btn => btn.addEventListener('click', () => {
  tokens = SETS[btn.dataset.set];
  document.querySelectorAll('.set button').forEach(b => b.setAttribute('aria-checked', b === btn));
  showTokens();
}));
// 單選群組的方向鍵
document.querySelector('.set').addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  const next = document.querySelector('.set button[aria-checked="false"]');
  next.focus(); next.click();
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 用俐落那組全部播一次 → 換成柔和 → 再播一次，比較兩組的差別
  gsap.delayedCall(0.4, () => document.getElementById('playAll').click());
  gsap.delayedCall(2.2, () => document.querySelector('.set [data-set="gentle"]').click());
  gsap.delayedCall(2.5, () => document.getElementById('playAll').click());
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
