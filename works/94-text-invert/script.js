// 文字隨底色局部反白：底色移動時，文字顏色跟著「底色的邊界」一起換，不是整個字一下子變白
// 做法：同樣的內容放兩層。底層一般顏色；上層藍底白字，用 clip-path 只露出底色該在的範圍
// 底色的位置用 CSS 變數表示（--p、--l、--r…），GSAP 補間這些變數，clip-path 由 CSS 的 calc 算出來

// ── 試著改這幾個數字 ──
const UPLOAD = 2.6;   // 進度條從 0% 到 100% 的秒數
const SLIDE = 0.5;    // 分段控制的底色滑過去的時間（expo.out）
const WIPE = 0.45;    // 按鈕滑過時擦進來／擦出去的時間

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── 1. 進度條：--p 從 0 到 1；百分比文字兩層一起更新 ──
const bar = document.querySelector('.bar');
const ink = bar.querySelector('.bar-ink');
const pcts = bar.querySelectorAll('.pct');
const progress = { p: 0 };
function renderBar() {
  const n = Math.round(progress.p * 100);
  ink.style.setProperty('--p', progress.p);
  pcts.forEach(el => { el.textContent = `${n}%`; });
  bar.setAttribute('aria-valuenow', n);
}
function upload() {
  gsap.killTweensOf(progress);
  progress.p = 0;
  renderBar();
  // 進度本身是資訊，減少動態時也要往前走，只是改成一格一格跳（steps），不做連續的滑動
  gsap.to(progress, { p: 1, duration: UPLOAD, ease: reduce ? 'steps(10)' : 'power1.inOut', onUpdate: renderBar });
}
document.getElementById('restart').addEventListener('click', upload);
renderBar();

// ── 2. 分段控制：量出選中那一格的左右邊（px），補間 --l、--r ──
const seg = document.querySelector('.seg');
const segInk = seg.querySelector('.seg-ink');
const labels = [...seg.querySelectorAll('label')];
const radios = labels.map(l => l.querySelector('input'));
function moveSeg(animate = true) {
  const label = labels[radios.findIndex(r => r.checked)];
  const pad = 3; // .seg 的內距：上層從內距裡面開始算
  const to = { '--l': label.offsetLeft - pad, '--r': label.offsetLeft - pad + label.offsetWidth };
  if (!animate || reduce) gsap.set(segInk, to);
  else gsap.to(segInk, { ...to, duration: SLIDE, ease: 'expo.out', overwrite: true });
}
seg.addEventListener('change', () => moveSeg());
new ResizeObserver(() => moveSeg(false)).observe(seg);
document.fonts.ready.then(() => moveSeg(false));
moveSeg(false);

// ── 3. 按鈕滑過：進來從左擦進來，離開往右擦出去（方向一致，像一道光掃過去） ──
const wipe = document.querySelector('.wipe');
const wipeInk = wipe.querySelector('.wipe-ink');
function wipeIn() {
  if (reduce) return gsap.set(wipeInk, { '--a': 0, '--b': 1 });
  // 上一次正在往右擦出去（左邊已經離開 0）：從頭開始；不然從目前的位置接著擦
  if (parseFloat(gsap.getProperty(wipeInk, '--a')) > 0) gsap.set(wipeInk, { '--a': 0, '--b': 0 });
  gsap.to(wipeInk, { '--b': 1, duration: WIPE, ease: 'expo.out', overwrite: true });
}
function wipeOut() {
  if (reduce) return gsap.set(wipeInk, { '--a': 0, '--b': 0 });
  gsap.to(wipeInk, { '--a': 1, duration: WIPE * 0.8, ease: 'power2.in', overwrite: true });
}
wipe.addEventListener('pointerenter', wipeIn);
wipe.addEventListener('pointerleave', wipeOut);
wipe.addEventListener('focus', () => { if (wipe.matches(':focus-visible')) wipeIn(); });
wipe.addEventListener('blur', wipeOut);

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  gsap.delayedCall(0.3, upload);                                              // 進度條：藍色經過文字時，字一段一段變白
  gsap.delayedCall(0.9, () => { radios[2].checked = true; moveSeg(); });       // 分段：滑到 Month，經過 Week 時它也半邊反白
  gsap.delayedCall(1.9, () => { radios[1].checked = true; moveSeg(); });
  gsap.delayedCall(2.4, wipeIn);                                               // 按鈕：從左擦進來
  gsap.delayedCall(3.8, wipeOut);                                              // 往右擦出去
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
