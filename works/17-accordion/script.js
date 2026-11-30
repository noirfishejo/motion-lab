// ── 試著改這幾個數字 ──
const DURATION = 0.5;    // 展開／收合要幾秒
const ONLY_ONE = true;   // true：一次只開一個（打開新的，舊的自動收起）；false：可以同時開好幾個

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const triggers = [...document.querySelectorAll('.trigger')];

function setOpen(trigger, open) {
  const answer = document.getElementById(trigger.getAttribute('aria-controls'));
  if ((trigger.getAttribute('aria-expanded') === 'true') === open) return;
  trigger.setAttribute('aria-expanded', open); // 「＋」變「－」和顏色交給 CSS

  if (reduce) { answer.hidden = !open; return; }

  if (open) {
    answer.hidden = false;
    // height: 'auto'：GSAP 會先量出內容實際的高度再動畫過去，答案多長都不用自己算
    gsap.fromTo(answer, { height: 0 }, { height: 'auto', duration: DURATION, ease: 'expo.out', overwrite: true });
    gsap.fromTo(answer.firstElementChild, { y: -8, opacity: 0 }, { y: 0, opacity: 1, duration: DURATION, delay: 0.08, ease: 'expo.out' });
  } else {
    gsap.to(answer, {
      height: 0, duration: DURATION * 0.7, ease: 'expo.inOut', overwrite: true,
      onComplete: () => { answer.hidden = true; gsap.set(answer, { clearProps: 'height' }); } // 收好後藏起來（讀屏軟體也不會唸到）
    });
  }
}

triggers.forEach(trigger => trigger.addEventListener('click', () => {
  const open = trigger.getAttribute('aria-expanded') !== 'true';
  if (open && ONLY_ONE) triggers.forEach(t => t !== trigger && setOpen(t, false));
  setOpen(trigger, open);
}));

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
// ── 自動示範一次（首頁縮圖也看得到動態） ──
const demo = gsap.context(() => {
  if (!reduce) gsap.delayedCall(0.8, () => triggers[0].click());
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true }));
// #endregion demo
