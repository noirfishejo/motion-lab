// ── 試著改這幾個數字 ──
const BREAKPOINT = 600;  // 寬度幾 px 以上算「寬螢幕」（CSS 的 @media 用同一個數字）
const SLIDE = 60;        // 寬螢幕：從左邊滑進來的距離
const RISE = 32;         // 窄螢幕：從下面升起的距離（螢幕小，距離也短）

const cards = gsap.utils.toArray('.card');
const branches = [...document.querySelectorAll('.branches li')];
const statusName = document.querySelector('.status-name');
const NAMES = { desktop: `≥ ${BREAKPOINT}px · slide in`, mobile: `< ${BREAKPOINT}px · rise`, reduce: 'reduced motion · fade only' };

let forceReduce = false;  // 「預覽減少動態」開關（系統的設定沒辦法在網頁裡切換）
let intro = null;         // 目前這個版本的進場動畫（重播用）
let mm = null;

// ── 重點：gsap.matchMedia() ──
// 把「每種條件下要做的動畫」寫在 mm.add 裡。條件變了（視窗變寬變窄、系統開關減少動態），
// GSAP 會自動把上一個版本建立的動畫和樣式全部還原（revert），再執行符合新條件的那一段
function build() {
  mm?.revert(); // 切換「預覽減少動態」時手動重建；視窗大小改變時不用，GSAP 會自己處理
  mm = gsap.matchMedia();
  mm.add({
    isWide: `(min-width: ${BREAKPOINT}px)`,
    isNarrow: `(max-width: ${BREAKPOINT - 1}px)`,
    reduceMotion: '(prefers-reduced-motion: reduce)'
  }, ctx => {
    const { isWide, reduceMotion } = ctx.conditions;
    const branch = reduceMotion || forceReduce ? 'reduce' : isWide ? 'desktop' : 'mobile';
    // 狀態當下就設好（不放進動畫回呼）
    branches.forEach(li => li.classList.toggle('is-active', li.dataset.branch === branch));
    statusName.textContent = NAMES[branch];

    if (branch === 'reduce') {
      // 減少動態：不移動，只淡入
      intro = gsap.timeline().from(cards, { opacity: 0, duration: 0.4, stagger: 0.08, ease: 'power1.out' });
    } else if (branch === 'desktop') {
      // 寬螢幕：從左邊滑進來、帶一點轉角，一張接一張
      intro = gsap.timeline().from(cards, { x: -SLIDE, rotation: -4, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'expo.out', transformOrigin: '0% 100%' });
    } else {
      // 窄螢幕：卡片疊成一欄，從下面一張張升起，距離短一點
      intro = gsap.timeline().from(cards, { y: RISE, opacity: 0, duration: 0.7, stagger: 0.1, ease: 'expo.out' });
    }
    // 回傳的函式在「這個版本被換掉」時執行：可以在這裡移除事件監聽之類的東西（動畫 GSAP 會自己還原）
    return () => { intro = null; };
  });
}
build();

document.getElementById('replay').addEventListener('click', () => intro?.restart());
const toggle = document.getElementById('reduceToggle');

// 開關：狀態寫在 aria-checked（讀屏會唸「開關，開啟」），滑塊滑到另一邊
function setSwitch(sw, on) {
  sw.setAttribute('aria-checked', on);
  gsap.to(sw.querySelector('.switch-thumb'), { x: on ? 16 : 0, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.4, ease: 'expo.out', overwrite: true });
}
toggle.addEventListener('click', () => {
  forceReduce = !forceReduce;
  setSwitch(toggle, forceReduce);
  build(); // 重建：上一個版本的動畫和樣式先還原，再用新的條件跑一次
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // 系統已經開了減少動態：不用示範切換
  // 進場播完 → 打開「預覽減少動態」看只淡入的版本 → 關掉，回到原本的版本
  gsap.delayedCall(2.2, () => toggle.click());
  gsap.delayedCall(3.6, () => toggle.click());
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
