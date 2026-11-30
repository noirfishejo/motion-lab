gsap.registerPlugin(Observer);

// ── 試著改這幾個數字 ──
const SPACING = 2000;   // 兩站之間的距離（3D 空間裡的 px）
const FOG = 4600;       // 多遠以外完全看不到（像霧）
const BEHIND = 600;     // 經過鏡頭後還保留多遠，之後繞到走廊最遠處
const DRAG = 2.2;       // 滾輪／滑動 1px 推動鏡頭幾 px
const FOLLOW = 2.6;     // 鏡頭追上目標的速度（越大越快；每秒縮短這麼多倍的距離）
const TURN = 16;        // 飛行時鏡頭往旁邊轉幾度
const TILT = 6;         // 飛行時鏡頭上下傾幾度
const ROLL = 3;         // 飛行時鏡頭側滾幾度

const WORDS = ['ease', 'stagger', 'timeline', 'scrub', 'yoyo', 'overwrite', 'quickTo', 'expo.out', 'pin', 'snap',
  'duration', 'delay', 'repeat', 'Flip', 'morph', 'mask', 'clip-path', 'transform', 'opacity', 'perspective',
  'rotateY', 'onUpdate', 'ticker', 'inertia'];

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const stations = [...document.querySelectorAll('.station')];
const N = stations.length;
const L = N * SPACING;  // 走廊總長：超過就取餘數，繞回最遠處

if (!reduce) init3d();

function init3d() {
  const root = document.documentElement;
  root.classList.add('is-3d');
  const camera = document.querySelector('.camera');
  const wordsBox = document.querySelector('.words');
  const hudIndex = document.querySelector('.hud-index');
  const hudName = document.querySelector('.hud-name');

  // 固定的亂數：每次打開，字的位置都一樣
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  wordsBox.innerHTML = [...WORDS, ...WORDS].map(w => `<span class="word">${w}</span>`).join('');
  const wordEls = [...wordsBox.children];
  const wordSeeds = wordEls.map(() => ({ z: rand(), side: rand() < 0.5 ? -1 : 1, x: rand(), y: rand(), size: rand(), ry: rand(), rz: rand(), accent: rand() < 0.12 }));

  // 每個東西在走廊裡的位置（寬度變了要重算）
  let items = [], textBox = { w: 300, h: 200 }, persp = 900;
  function layout() {
    const W = innerWidth, H = innerHeight;
    persp = parseFloat(getComputedStyle(root).getPropertyValue('--persp')) || 900;
    const sx = Math.min(W * 0.28, 420), sy = H * 0.12;
    const SX = [0, -1, 1, -0.6, 0.9], SY = [0, -0.6, 0.8, -0.9, 0.5]; // 每站左右上下錯開，鏡頭飛過去才需要轉向
    const scale = Math.min(1, W / 1200) * 0.6 + 0.4;
    items = [
      ...stations.map((el, i) => ({ el, station: true, z: i * SPACING, x: SX[i] * sx, y: SY[i] * sy, ry: 0, rz: 0, base: 1 })),
      ...wordEls.map((el, i) => {
        const s = wordSeeds[i];
        const size = Math.round((14 + s.size * 48) * scale);
        el.style.fontSize = `${size}px`;
        el.classList.toggle('is-accent', s.accent);
        return {
          el, station: false, z: s.z * L,
          x: s.side * (W * 0.18 + s.x * W * 0.5), y: (s.y - 0.5) * H * 1.3,   // 放在兩側和上下，不擋中間的文字
          ry: [0, 0, 35, -35, 60, -60][Math.floor(s.ry * 6)], rz: (s.rz - 0.5) * 24,
          base: s.accent ? 0.9 : 0.4, w: el.textContent.length * size * 0.6
        };
      })
    ];
    textBox = { w: Math.min(560, W * 0.84) / 2 + 16, h: Math.min(H * 0.32, 260) };
    dirty = true;
  }

  // ── 鏡頭：target 是要去的位置，cam 每一格往 target 靠近一點（越遠走越快、快到時慢下來）──
  const state = { cam: 0, target: 0 };
  let dirty = true, current = -1;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const smoother = v => v * v * v * (v * (v * 6 - 15) + 10); // 起步和停下都很柔（smootherstep）
  const mod = (a, b) => ((a % b) + b) % b;

  function tick(time, deltaTime) {
    const dt = Math.min(deltaTime, 50) / 1000;
    const gap = state.target - state.cam;
    if (Math.abs(gap) > 0.05) {
      // 和幀率無關的平滑：1 − e^(−速度 × 時間)，60fps 和 120fps 走的距離一樣
      state.cam += gap * (1 - Math.exp(-FOLLOW * dt));
      dirty = true;
    } else if (gap) { state.cam = state.target; dirty = true; }
    if (dirty) render();
  }

  function render() {
    dirty = false;
    // 鏡頭在第幾段、這段走了多少 → 位置在兩站之間平滑內插，飛到一半時轉向、傾斜最多
    const t = state.cam / SPACING;
    const seg = Math.floor(t), f = t - seg, e = smoother(f);
    const A = items[mod(seg, N)], B = items[mod(seg + 1, N)];
    const camX = A.x + (B.x - A.x) * e, camY = A.y + (B.y - A.y) * e;
    const arc = Math.sin(Math.PI * f);
    const dir = Math.sign(B.x - A.x) || 1;
    const yaw = dir * TURN * arc, pitch = (mod(seg, 2) ? 1 : -1) * TILT * arc, roll = -dir * ROLL * arc;
    // 旋轉的中心放在「眼睛」的位置（往前 perspective 的距離），轉起來才像轉頭，而不是整個世界繞著畫面轉
    camera.style.transform = `translateZ(${persp}px) rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${roll}deg) translateZ(${-persp}px)`;

    const camZ = state.cam;
    for (const it of items) {
      // 在鏡頭前面多遠（負的＝已經經過）。取餘數：剛經過的東西繞到走廊最遠處，所以永遠走不完
      const rel = mod(it.z - camZ + BEHIND, L) - BEHIND;
      let o = it.base * (1 - clamp01((rel - FOG * 0.4) / (FOG * 0.6)));   // 遠處像霧一樣淡掉
      if (rel < 0) o *= clamp01(1 + rel / (BEHIND * 0.7));                // 經過鏡頭時淡掉
      if (!it.station) {
        // 字投影到畫面上時，如果落在站點文字的範圍裡就幾乎透明，不干擾閱讀
        const k = persp / (persp + Math.max(rel, -persp * 0.9));
        const px = (it.x - camX) * k, py = (it.y - camY) * k, half = it.w * k / 2;
        if (Math.abs(px) - half < textBox.w && Math.abs(py) < textBox.h) o *= 0.06;
      } else if (rel > 120) {
        o *= 1 - clamp01((rel - SPACING * 0.3) / (SPACING * 0.4)); // 下一站：停在前一站時看不到，飛過去的路上才浮現
      }
      if (o < 0.01 || rel > FOG) { if (it.el.style.visibility !== 'hidden') it.el.style.visibility = 'hidden'; continue; }
      if (it.el.style.visibility) it.el.style.visibility = '';
      it.el.style.opacity = o.toFixed(3);
      it.el.style.transform = `translate3d(${(it.x - camX).toFixed(1)}px, ${(it.y - camY).toFixed(1)}px, ${(-rel).toFixed(1)}px) translate(-50%, -50%) rotateY(${it.ry}deg) rotateZ(${it.rz}deg)`;
    }

    // 目前在哪一站：過了一半就算下一站
    const idx = mod(f < 0.5 ? seg : seg + 1, N);
    if (idx !== current) {
      current = idx;
      stations.forEach((el, i) => el.toggleAttribute('inert', i !== idx)); // 只有眼前這一站讀得到
      hudIndex.textContent = String(idx + 1).padStart(2, '0');
      hudName.textContent = stations[idx].querySelector('.kicker').lastChild.textContent;
    }
  }

  // 跳到前後一站：目標對齊到站點的位置（SPACING 的整數倍）
  const step = d => { state.target = (Math.round(state.target / SPACING) + d) * SPACING; };

  // ── 滾輪、觸控滑動：Observer 統一成 deltaY，頁面本身不捲動 ──
  // wheelSpeed: -1 讓滾輪往下和手指往上的方向一致（都是往前飛）
  Observer.create({
    target: window,
    type: 'wheel,touch',
    wheelSpeed: -1,
    tolerance: 4,
    preventDefault: true,
    onChange: self => { state.target += -self.deltaY * DRAG; },
    // 停手後對齊最近的一站，讓人停在站前面讀完（不會停在兩站中間）
    onStop: () => { state.target = Math.round(state.target / SPACING) * SPACING; },
    onStopDelay: 0.18
  });
  addEventListener('keydown', e => {
    if (['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.target.closest?.('button')) { e.preventDefault(); step(1); }
    else if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
  });
  document.querySelector('.next').addEventListener('click', () => step(1));
  document.querySelector('.prev').addEventListener('click', () => step(-1));

  layout();
  render();
  gsap.ticker.add(tick);
  let lastW = innerWidth, timer;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (innerWidth !== lastW) { lastW = innerWidth; layout(); } }, 150);
  });

  // #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
  const demo = gsap.context(() => {
    // 自己往前飛兩站給你看，再停在第三站
    gsap.delayedCall(0.6, () => step(1));
    gsap.delayedCall(2.6, () => step(1));
  });
  // 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
  // 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
  const demoSteps = demo.data.slice();
  // 自己動手（按滑鼠、鍵盤、滾輪、觸控）就停掉示範，免得和你的操作互搶
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true, passive: true }));
  // #endregion demo
}
