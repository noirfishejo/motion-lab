gsap.registerPlugin(MotionPathPlugin);

// ── 試著改這幾個數字 ──
const COINS = 6;        // 一次飛幾枚金幣
const FLIGHT = 0.8;     // 每枚飛行的秒數
const SPREAD = 0.07;    // 每枚之間錯開幾秒
const ARC = 0.9;        // 弧線的彎度（MotionPath 的 curviness）
const TODAY = 3;        // 今天是第幾格（從 0 數）：前面的都領過了
const REWARD = 20;      // 今天的獎勵
const START = 120;      // 起始餘額

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const days = [...document.querySelectorAll('.day')];
const btn = document.getElementById('checkIn');
const resetBtn = document.getElementById('reset');
const balanceEl = document.getElementById('balance');
const balanceBox = document.querySelector('.balance');
const fill = document.getElementById('streakFill');
const streakText = document.getElementById('streakText');
const flyers = document.querySelector('.flyers');

let claimed = false;
const balance = { v: START };
const showBalance = () => { balanceEl.textContent = Math.round(balance.v); };

// 簽到：狀態（is-claimed、按鈕停用、文字）當下就設好；動畫只負責「怎麼變過去」
function checkIn() {
  if (claimed) return;
  claimed = true;
  const day = days[TODAY];
  day.classList.remove('is-today');
  day.classList.add('is-claimed');
  day.removeAttribute('aria-current');
  btn.setAttribute('aria-disabled', 'true');
  btn.querySelector('span').textContent = 'Checked in · see you tomorrow';
  streakText.textContent = `${TODAY + 1}-day streak`;
  const target = START + REWARD;

  if (reduce) {
    balance.v = target; showBalance();
    gsap.set(fill, { scaleX: (TODAY + 1) / 7 });
    return;
  }

  const tl = gsap.timeline();
  // 1. 金幣換成勾：金幣縮掉，勾從 1.6 倍蓋下來（back.out 有一點點過頭，像真的蓋章），格子縮一下再彈回
  tl.fromTo(day.querySelector('.day-coin'), { scale: 1, opacity: 1 }, { scale: 0.4, opacity: 0, duration: 0.2, ease: 'power2.in' })
    .fromTo(day.querySelector('.day-check'), { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2.5)' }, 0.12)
    .fromTo(day, { scale: 0.94 }, { scale: 1, duration: 0.5, ease: 'expo.out' }, 0)
    // 2. 進度條補上一格
    .to(fill, { scaleX: (TODAY + 1) / 7, duration: 0.6, ease: 'expo.out' }, 0.1);

  // 3. 金幣從那一格沿著弧線飛到右上角的餘額：起點、終點都量畫面上的位置
  const from = day.querySelector('.day-icon').getBoundingClientRect();
  const to = balanceBox.querySelector('i').getBoundingClientRect();
  const fx = from.left + from.width / 2, fy = from.top + from.height / 2;
  const tx = to.left + to.width / 2, ty = to.top + to.height / 2;
  for (let i = 0; i < COINS; i++) {
    const coin = document.createElement('i');
    coin.className = 'ph-light ph-coin coin';
    flyers.append(coin);
    // 每枚的弧線中間點都稍微不一樣（往上拱、左右散開），一群飛起來才不會疊成一枚
    // 弧線頂點不超出畫面上緣（餘額在頁首，往上拱太多會飛出畫面）
    const mid = { x: fx + (tx - fx) * 0.35 + gsap.utils.random(-50, 50), y: Math.max(16, Math.min(fy, ty) - gsap.utils.random(40, 110)) };
    const t0 = 0.15 + i * SPREAD;
    tl.fromTo(coin, { x: fx, y: fy, scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.15, ease: 'power1.out' }, t0)
      .to(coin, {
        motionPath: { path: [{ x: fx, y: fy }, mid, { x: tx, y: ty }], curviness: ARC },
        duration: FLIGHT, ease: 'power2.in',   // 越飛越快：像被「吸」進餘額
        onComplete: () => {
          coin.remove();
          // 每枚落地：餘額框輕輕彈一下
          gsap.fromTo(balanceBox, { scale: 1.08 }, { scale: 1, duration: 0.35, ease: 'expo.out', overwrite: 'auto' });
        }
      }, t0);
  }
  // 4. 第一枚落地開始數：數到 +20（snap 成整數，數字寬度不跳因為用等寬數字）
  const land = 0.15 + FLIGHT;
  tl.to(balance, { v: target, duration: 0.25 + COINS * SPREAD, ease: 'power1.out', onUpdate: showBalance }, land);
}

function reset() {
  gsap.killTweensOf([balance, fill, balanceBox]);
  flyers.replaceChildren();
  claimed = false;
  const day = days[TODAY];
  day.classList.add('is-today');
  day.classList.remove('is-claimed');
  day.setAttribute('aria-current', 'date');
  gsap.set([day, day.querySelector('.day-coin'), day.querySelector('.day-check')], { clearProps: 'all' });
  btn.removeAttribute('aria-disabled');
  btn.querySelector('span').textContent = `Check in · +${REWARD}`;
  streakText.textContent = `${TODAY}-day streak`;
  balance.v = START; showBalance();
  gsap.set(fill, { scaleX: TODAY / 7 });
}

btn.addEventListener('click', checkIn);
resetBtn.addEventListener('click', reset);
showBalance();

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  gsap.delayedCall(0.6, checkIn);   // 按「Check in」：蓋章、金幣飛進餘額、數字往上數
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
