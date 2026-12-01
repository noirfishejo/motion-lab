gsap.registerPlugin(CustomEase, CustomBounce);

// ── 試著改這幾個數字 ──
const DURATION = 1.6;   // 從放開到完全停下要幾秒
const STRENGTH = 0.6;   // 彈性（0～1）：越大彈越多下、越高
const SQUASH = 3;       // 落地壓扁的時間長短（越大壓得越久）
const SQUASH_X = 1.4;   // 壓扁時變多寬（scaleX）
const SQUASH_Y = 0.6;   // 壓扁時變多矮（scaleY）

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const lanes = [...document.querySelectorAll('.lane')];

// 一次產生兩條 ease：「drop」給位置用（彈跳），「drop-squash」給形變用
// drop-squash 平常是 0，每次碰到地板的那一瞬間衝到 1 再回 0；兩條出自同一組設定，所以撞地和壓扁的時間一定對得上
CustomBounce.create('drop', { strength: STRENGTH, squash: SQUASH, squashID: 'drop-squash' });

function drop(lane) {
  const block = lane.querySelector('.block');
  const shadow = lane.querySelector('.shadow');
  const kind = lane.dataset.kind;
  // 落下的高度：從跑道頂端（留 16px）到地板
  const height = lane.clientHeight - 57 - block.offsetHeight - 16;
  gsap.killTweensOf([block, shadow]);
  gsap.set(block, { scaleX: 1, scaleY: 1 });
  if (reduce) { gsap.set(block, { y: 0 }); return; } // 減少動態：直接在地板上，不做大位移

  const ease = kind === 'plain' ? 'bounce.out' : 'drop';
  const tl = gsap.timeline();
  // ① 位置：從高處落下、彈幾下停住（bounce.out 的彈性固定；CustomBounce 可以調 strength）
  tl.fromTo(block, { y: -height }, { y: 0, duration: DURATION, ease }, 0);
  // ② 影子：方塊越高越小越淡，用同一條 ease，影子和方塊才會同步
  tl.fromTo(shadow, { scaleX: 0.35, opacity: 0.06 }, { scaleX: 1, opacity: 0.25, duration: DURATION, ease }, 0);
  // ③ 只有第三條：同一段時間裡，用 drop-squash 把方塊壓扁（變寬變矮），平常的 ease 值是 0 → 維持原狀
  if (kind === 'squash') {
    tl.to(block, { scaleX: SQUASH_X, scaleY: SQUASH_Y, duration: DURATION, ease: 'drop-squash' }, 0);
  }
  return tl;
}

lanes.forEach(lane => lane.addEventListener('click', () => drop(lane)));
// 三個一起落下（稍微錯開一點，眼睛才來得及比較）
document.getElementById('dropAll').addEventListener('click', () => lanes.forEach((lane, i) => gsap.delayedCall(i * 0.12, () => drop(lane))));

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
// 一開始先停在高處（放在 context 外面：示範被取消時不會連它一起停在半空，而是下面一有操作就直接放開）
const held = reduce ? [] : lanes.map(lane => drop(lane).pause(0));
const release = () => held.forEach(tl => tl.paused() && tl.play());
['pointerdown', 'keydown'].forEach(type => addEventListener(type, release, { once: true, capture: true }));
const demo = gsap.context(() => {
  if (reduce) return;
  gsap.delayedCall(0.6, release); // 一起放開
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
