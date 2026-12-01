gsap.registerPlugin(Physics2DPlugin);

// ── 試著改這幾個數字 ──
const PIECES = 56;          // 彩帶幾片
const SPEED = [420, 820];   // 噴出的初速（px／秒），每片在這個範圍裡隨機
const SPREAD = 38;          // 往上噴的扇形，左右各幾度（0 = 全部筆直往上）
const GRAVITY = 1100;       // 重力（px／秒²）：越大落得越快
const FRICTION = 0.04;      // 空氣阻力（0～1）：紙片很輕，沒有阻力的話會像石頭一樣飛很遠
const BUSY = 0.7;           // 假裝送出要幾秒

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const form = document.querySelector('.card');
const input = document.getElementById('email');
const btn = form.querySelector('.submit');
const faces = { idle: btn.querySelector('.face-idle'), busy: btn.querySelector('.face-busy'), done: btn.querySelector('.face-done') };
const status = document.getElementById('status');
const again = form.querySelector('.again');
const layer = document.querySelector('.confetti');
let state = 'idle';

// 按鈕上的字換狀態：舊的往上捲走、新的從下面捲上來（只動 yPercent 和透明度）
gsap.set([faces.busy, faces.done], { yPercent: 100, opacity: 0 });
function showFace(name) {
  const from = faces[state], to = faces[name];
  Object.values(faces).forEach(f => f.setAttribute('aria-hidden', f !== to));
  if (reduce) { gsap.set(from, { opacity: 0 }); gsap.set(to, { yPercent: 0, opacity: 1 }); return; }
  gsap.to(from, { yPercent: -100, opacity: 0, duration: 0.4, ease: 'expo.out', overwrite: true });
  gsap.fromTo(to, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'expo.out', overwrite: true });
}

form.addEventListener('submit', e => {
  e.preventDefault();
  if (state !== 'idle') return;
  // 格式不對：不噴彩帶，搖一下輸入框、寫出原因（慶祝只留給真的成功）
  if (!input.checkValidity()) {
    input.setAttribute('aria-invalid', 'true');
    status.className = 'status is-error';
    status.textContent = input.value ? 'That email looks incomplete.' : 'Enter your email first.';
    if (!reduce) gsap.fromTo(input, { x: 0 }, { keyframes: { x: [0, -6, 6, -4, 4, 0] }, duration: 0.4, ease: 'none' });
    return;
  }
  input.removeAttribute('aria-invalid');
  status.className = 'status';
  status.textContent = '';
  showFace('busy');
  state = 'busy';
  btn.setAttribute('aria-busy', 'true');
  // 用 delayedCall 而不是 setTimeout：跟著 GSAP 的時間走（縮圖工具推進時間時也會一起前進）
  gsap.delayedCall(BUSY, succeed);
});

function succeed() {
  showFace('done');
  // 狀態在事件當下就設好，不放進動畫的回呼裡
  state = 'done';
  btn.removeAttribute('aria-busy');
  form.classList.add('is-done');
  input.readOnly = true;
  status.className = 'status is-ok';
  status.textContent = 'You’re in. Check your inbox to confirm.';
  again.hidden = false;
  burst();
}

again.addEventListener('click', () => {
  showFace('idle');
  state = 'idle';
  form.classList.remove('is-done');
  input.readOnly = false;
  input.value = '';
  status.textContent = '';
  again.hidden = true;
});
input.addEventListener('input', () => {
  if (input.getAttribute('aria-invalid')) { input.removeAttribute('aria-invalid'); status.textContent = ''; }
});

// ── 彩帶 ──
// 每一片只給「初速、角度、重力、阻力」，軌跡交給 Physics2D 算：先往上衝、慢下來、再被拉下去（拋物線）
// 和「按讚愛心」的粒子不同：那邊是從 A 補間到 B，終點是自己算的，看起來像往外「擴散」；這裡有重量感
function burst() {
  if (reduce) return; // 減少動態：只顯示成功的文字，不噴
  const css = getComputedStyle(document.documentElement);
  const colors = ['--accent', '--accent-fg', '--text', '--success', '--warning'].map(v => css.getPropertyValue(v).trim());
  const r = btn.getBoundingClientRect();
  const ox = r.left + r.width / 2, oy = r.top + r.height / 2;
  const rand = gsap.utils.random;

  for (let i = 0; i < PIECES; i++) {
    const p = document.createElement('i');
    p.className = 'piece';
    const w = rand(5, 9), h = rand(8, 14);
    p.style.cssText = `width:${w}px;height:${h}px;background:${colors[i % colors.length]}`;
    layer.append(p);
    const life = rand(1.6, 2.4);
    // 起點：按鈕中間，左右散開一點（不然全部從同一個點冒出來）
    gsap.set(p, { x: ox - w / 2 + rand(-r.width / 3, r.width / 3), y: oy - h / 2, rotation: rand(0, 360) });
    gsap.to(p, {
      duration: life,
      // angle：0 是往右、-90 是往上
      physics2D: { velocity: rand(SPEED[0], SPEED[1]), angle: rand(-90 - SPREAD, -90 + SPREAD), gravity: GRAVITY, friction: FRICTION },
      rotation: `+=${rand(-720, 720)}`,
      ease: 'none', // 物理已經決定快慢，再加 ease 會把時間扭曲、看起來不像真的
      onComplete: () => { flip.kill(); p.remove(); }
    });
    // 紙片在空中翻面：scaleY 來回壓扁（不用 3D，便宜很多）
    const flip = gsap.to(p, { scaleY: -1, duration: rand(0.18, 0.4), repeat: -1, yoyo: true, ease: 'sine.inOut' });
    // 最後一段才淡出（落到畫面下面以前就消失的話，不會覺得被切掉）
    gsap.to(p, { opacity: 0, duration: 0.4, delay: life - 0.4, ease: 'power1.in' });
  }
}

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 填好信箱，按下送出（不呼叫 focus，焦點不會被搶走）
  gsap.delayedCall(0.6, () => { input.value = 'you@studio.com'; });
  gsap.delayedCall(1.0, () => form.requestSubmit());
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
