gsap.registerPlugin(ScrambleTextPlugin);

// ── 試著改這幾個數字 ──
const CHARS = 'upperCase';  // 亂碼用哪些字：'upperCase'、'lowerCase'、'01'，或自己給一串字
const DECODE = 1.4;         // 大標每一行解完要幾秒
const REVEAL = 0.25;        // 開始解之前先亂跳幾秒
const HOVER = 0.5;          // 滑過列表時，名稱重解一次要幾秒

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const lines = [...document.querySelectorAll('.line')];
const kicker = document.querySelector('[data-scramble]');
const rows = [...document.querySelectorAll('.cases a')];

// 解碼：scrambleText 把文字換成 text，換的過程中還沒解到的字用亂碼代替
// oldClass：還在亂跳的那段套 .scrambling（等寬字＋強調色），和已經解出來的字分得出來
const decode = (el, text, vars = {}) => gsap.to(el, {
  duration: DECODE,
  ease: 'none',   // 解碼速度均勻；快慢交給 revealDelay、speed
  scrambleText: { text, chars: CHARS, revealDelay: REVEAL, speed: 0.5, oldClass: 'scrambling', ...vars.scramble },
  ...vars
});

if (reduce) {
  // 減少動態：不亂跳，直接顯示
  lines.forEach(l => { l.textContent = l.dataset.text; });
} else {
  // ── 載入：小標先解，大標兩行錯開一點解出來 ──
  const intro = gsap.timeline({ delay: 0.3 });
  intro.add(decode(kicker, kicker.textContent, { duration: 0.8 }), 0);
  lines.forEach((l, i) => intro.add(decode(l, l.dataset.text), 0.15 + i * 0.35));
  gsap.from(rows, { autoAlpha: 0, y: 12, duration: 0.6, ease: 'expo.out', stagger: 0.06, delay: 0.9 });
}

// ── 列表：滑過或用鍵盤聚焦時，名稱重新解碼一次（同一列連續觸發時從頭再解，不會疊在一起） ──
function scrambleRow(a) {
  if (reduce) return;
  const name = a.querySelector('.name'), idx = a.querySelector('.idx');
  // 編號只用數字亂跳，比較短、先解完
  gsap.to(idx, { duration: HOVER * 0.6, ease: 'none', overwrite: true, scrambleText: { text: (idx.dataset.text ??= idx.textContent), chars: '0123456789', speed: 1 } }); // 原文先存起來：連續觸發時 textContent 可能還是亂碼
  gsap.to(name, {
    duration: HOVER, ease: 'none', overwrite: true,
    scrambleText: { text: name.dataset.text, chars: 'lowerCase', revealDelay: 0.1, speed: 0.8, oldClass: 'scrambling' }
  });
}
rows.forEach(a => {
  a.addEventListener('pointerenter', () => scrambleRow(a));
  a.addEventListener('focus', () => scrambleRow(a));
  a.addEventListener('click', e => e.preventDefault());   // 假連結
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 大標解完之後，像游標滑過一樣依序重解列表的名稱
  rows.forEach((a, i) => gsap.delayedCall(2.6 + i * 0.25, () => scrambleRow(a)));
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
