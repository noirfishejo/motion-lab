gsap.registerPlugin(MorphSVGPlugin);

// ── 試著改這幾個數字 ──
const MORPH = 0.55;         // 形狀變過去要幾秒
const EASE = 'expo.out';    // 變形的節奏：一開始就明顯在變，最後慢慢停好

// 另一個狀態的形狀：一樣是 Phosphor Icons 官方的路徑（@phosphor-icons/core 2.1.1；已收藏是 Fill 版，其他是 Light 版）
const SHAPES = {
  play: document.querySelector('#play .shape').getAttribute('d'),
  pause: 'M200,34H160a14,14,0,0,0-14,14V208a14,14,0,0,0,14,14h40a14,14,0,0,0,14-14V48A14,14,0,0,0,200,34Zm2,174a2,2,0,0,1-2,2H160a2,2,0,0,1-2-2V48a2,2,0,0,1,2-2h40a2,2,0,0,1,2,2ZM96,34H56A14,14,0,0,0,42,48V208a14,14,0,0,0,14,14H96a14,14,0,0,0,14-14V48A14,14,0,0,0,96,34Zm2,174a2,2,0,0,1-2,2H56a2,2,0,0,1-2-2V48a2,2,0,0,1,2-2H96a2,2,0,0,1,2,2Z',
  moon: 'M232.13,143.64a6,6,0,0,0-6-1.49A90.07,90.07,0,0,1,113.86,29.85a6,6,0,0,0-7.49-7.48A102.88,102.88,0,0,0,54.48,58.68,102,102,0,0,0,197.32,201.52a102.88,102.88,0,0,0,36.31-51.89A6,6,0,0,0,232.13,143.64Zm-42,48.29a90,90,0,0,1-126-126A90.9,90.9,0,0,1,99.65,37.66,102.06,102.06,0,0,0,218.34,156.35,90.9,90.9,0,0,1,190.1,191.93Z',
  plus: document.querySelector('#add .shape').getAttribute('d'),
  x: 'M204.24,195.76a6,6,0,1,1-8.48,8.48L128,136.49,60.24,204.24a6,6,0,0,1-8.48-8.48L119.51,128,51.76,60.24a6,6,0,0,1,8.48-8.48L128,119.51l67.76-67.75a6,6,0,0,1,8.48,8.48L136.49,128Z',
  bookmark: document.querySelector('#save .shape').getAttribute('d')
  // 已收藏的實心書籤（Fill 版）直接放在 index.html 裡（.save-fill）
};

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const live = document.querySelector('[aria-live]');
const dur = reduce ? 0 : MORPH;

// ── 從官方外框算出「中心線」──
// Phosphor 的 SVG 是用外框圍出來的填色形狀；直接變形時，外框和內框各自移動，線條會忽粗忽細。
// 所以沿著最外圈的輪廓取樣，每個點往內移半個線寬（Light 的線寬是 12 → 往內 6），得到中心線，
// 再用寬 12 的筆畫畫：和官方圖示重疊（差異在 1% 以內，只差邊緣的幾個像素），變形時只動中心線，粗細一直一樣
const HALF = 6;      // 半個線寬
const SAMPLES = 160; // 每圈取幾個點
function centerline(d) {
  const NS = 'http://www.w3.org/2000/svg';
  const tmp = document.createElementNS(NS, 'svg');
  tmp.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden';
  document.body.append(tmp);
  // 拆成一圈一圈；「不在別圈裡面」的才是外圈（內圈是洞，不需要）
  const rings = MorphSVGPlugin.stringToRawPath(d).map(seg => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', MorphSVGPlugin.rawPathToString([seg]));
    tmp.append(p);
    return p;
  });
  const box = rings.map(p => p.getBBox());
  const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.width <= b.x + b.width && a.y + a.height <= b.y + b.height && a.width * a.height < b.width * b.height;
  const outer = rings.filter((p, i) => !box.some((b, j) => j !== i && within(box[i], b)));
  const lines = outer.map(p => {
    const len = p.getTotalLength();
    const pts = [];
    for (let i = 0; i < SAMPLES; i++) {
      const t = (i / SAMPLES) * len;
      const a = p.getPointAtLength(t);
      const next = p.getPointAtLength((t + 0.5) % len), prev = p.getPointAtLength((t - 0.5 + len) % len);
      const tx = next.x - prev.x, ty = next.y - prev.y, l = Math.hypot(tx, ty) || 1;
      let nx = -ty / l, ny = tx / l;
      if (!p.isPointInFill(new DOMPoint(a.x + nx, a.y + ny))) { nx = -nx; ny = -ny; } // 法線朝向形狀內側
      pts.push(`${(a.x + nx * HALF).toFixed(2)},${(a.y + ny * HALF).toFixed(2)}`);
    }
    return `M${pts.join('L')}Z`;
  });
  tmp.remove();
  return lines.join('');
}

// 變形：從「現在的形狀」補間到目標（連點也沒關係，overwrite 讓新的目標接手，中途改方向很順）
function morph(path, d) {
  gsap.to(path, { morphSVG: { shape: d, shapeIndex: 'auto' }, duration: dur, ease: EASE, overwrite: true });
}

// 每個狀態的中心線（載入時算一次），按鈕上的圖示換成中心線版本
const LINES = {
  play: centerline(SHAPES.play), pause: centerline(SHAPES.pause),
  ring: centerline(document.querySelector('#theme .shape').getAttribute('d')), moon: centerline(SHAPES.moon),
  plus: centerline(SHAPES.plus), x: centerline(SHAPES.x),
  bookmark: centerline(SHAPES.bookmark)
};
document.querySelector('#play .shape').setAttribute('d', LINES.play);
document.querySelector('#theme .shape').setAttribute('d', LINES.ring);
document.querySelector('#add .shape').setAttribute('d', LINES.plus);
document.querySelector('#save .shape').setAttribute('d', LINES.bookmark);
// 每一顆按鈕：按一下切換狀態，形狀變過去
function toggle(id, onChange) {
  const btn = document.getElementById(id);
  let on = false;
  btn.addEventListener('click', () => {
    on = !on;
    const text = onChange(btn, on);
    btn.closest('.card').querySelector('.state').textContent = text; // 狀態文字當下就換（不放進動畫回呼）
    live.textContent = text;
  });
  return btn;
}

// ── 播放 ⇄ 暫停：三角形的中心線變成第一根長條，第二根從一個點長出來 ──
const play = toggle('play', (btn, on) => {
  morph(btn.querySelector('.shape'), on ? LINES.pause : LINES.play);
  btn.setAttribute('aria-label', on ? 'Pause' : 'Play'); // 按鈕名稱說「按下去會怎樣」
  return on ? 'Playing' : 'Paused';
});

// ── 亮色 ⇄ 暗色：圓環變成月亮，八根光芒各自沿著自己的方向往外滑出、淡出 ──
// 整段做成一條時間軸：變暗＝正著播，變亮＝倒著播，兩個方向是同一種效果（只是方向相反）
const RAY_OUT = 18;  // 光芒往外滑多遠（圖示座標，整個圖示是 256）
const themeBtn = document.getElementById('theme');
const themeSvg = themeBtn.querySelector('svg');
// 光芒原本是一段路徑（八根）：拆成八個 path，每根才能各自往外移
// （只是把官方路徑的子路徑分開，形狀沒有改）
const rayPaths = MorphSVGPlugin.stringToRawPath(themeBtn.querySelector('.rays').getAttribute('d')).map(seg => {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('class', 'ray');
  p.setAttribute('d', centerline(MorphSVGPlugin.rawPathToString([seg]))); // 光芒也用中心線筆畫，和圓環的粗細一致
  // 這根光芒的中心 → 從圖示中心 (128, 128) 指向它的方向
  let x = 0, y = 0;
  for (let i = 0; i < seg.length; i += 2) { x += seg[i]; y += seg[i + 1]; }
  x = x / (seg.length / 2) - 128; y = y / (seg.length / 2) - 128;
  const len = Math.hypot(x, y) || 1;
  p.dataset.dx = (x / len) * RAY_OUT;
  p.dataset.dy = (y / len) * RAY_OUT;
  p.dataset.angle = Math.atan2(y, x); // 依角度排序，才能順時針一根接一根
  return p;
}).sort((a, b) => a.dataset.angle - b.dataset.angle);
themeBtn.querySelector('.rays').replaceWith(...rayPaths);

const themeTl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } }) // 慢起慢停：倒著播時節奏也一樣
  .to(themeBtn.querySelector('.shape'), { morphSVG: { shape: LINES.moon, shapeIndex: 'auto' }, duration: MORPH }, 0)
  .to(rayPaths, { x: i => +rayPaths[i].dataset.dx, y: i => +rayPaths[i].dataset.dy, opacity: 0, duration: MORPH * 0.7, stagger: MORPH * 0.04 }, 0)
  .to(themeSvg, { rotation: -20, transformOrigin: '50% 50%', duration: MORPH / 2, yoyo: true, repeat: 1 }, 0); // 中途轉一下再回正，最後的月亮是官方的角度

const theme = toggle('theme', (btn, on) => {
  if (reduce) themeTl.progress(on ? 1 : 0); // 減少動態：直接換成另一個圖示
  else on ? themeTl.play() : themeTl.reverse(); // 中途再按，會從目前的位置倒回去
  btn.setAttribute('aria-label', on ? 'Switch to light' : 'Switch to dark');
  return on ? 'Dark' : 'Light';
});

// ── 新增 ⇄ 關閉：＋ 的中心線轉成 × ──
const add = toggle('add', (btn, on) => {
  morph(btn.querySelector('.shape'), on ? LINES.x : LINES.plus);
  btn.setAttribute('aria-expanded', on);
  btn.setAttribute('aria-label', on ? 'Close' : 'Open');
  return on ? 'Open' : 'Closed';
});

// ── 收藏 ⇄ 已收藏：外框維持同樣粗細，裡面的實心書籤（官方 Fill 版）由下往上露出來；顏色換成強調色（選中）──
const save = toggle('save', (btn, on) => {
  // 遮罩的矩形從底部往上移：y 256 → 0 是整個露出，反過來是收回
  gsap.to(btn.querySelector('.save-clip'), { attr: { y: on ? 0 : 256 }, duration: dur, ease: on ? EASE : 'power2.in', overwrite: true });
  btn.setAttribute('aria-pressed', on);
  if (on && !reduce) gsap.fromTo(btn.querySelector('svg'), { scale: 0.85 }, { scale: 1, transformOrigin: '50% 50%', duration: 0.6, ease: 'back.out(3)', overwrite: true });
  return on ? 'Saved' : 'Not saved';
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 依序按四顆，每顆停在「另一個狀態」
  [play, theme, add, save].forEach((btn, i) => gsap.delayedCall(0.5 + i * 0.45, () => btn.click()));
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
