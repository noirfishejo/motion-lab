gsap.registerPlugin(MorphSVGPlugin);

// ── 試著改這幾個數字 ──
const MORPH = 0.55;         // 形狀變過去要幾秒
const EASE = 'expo.out';    // 變形的節奏：一開始就明顯在變，最後慢慢停好

// 另一個狀態的形狀：一樣是 Phosphor Icons 官方的路徑（@phosphor-icons/core 2.1.1；已收藏是 Fill 版，其他是 Light 版）
const SHAPES = {
  play: document.querySelector('#play .shape').getAttribute('d'),
  pause: 'M200,34H160a14,14,0,0,0-14,14V208a14,14,0,0,0,14,14h40a14,14,0,0,0,14-14V48A14,14,0,0,0,200,34Zm2,174a2,2,0,0,1-2,2H160a2,2,0,0,1-2-2V48a2,2,0,0,1,2-2h40a2,2,0,0,1,2,2ZM96,34H56A14,14,0,0,0,42,48V208a14,14,0,0,0,14,14H96a14,14,0,0,0,14-14V48A14,14,0,0,0,96,34Zm2,174a2,2,0,0,1-2,2H56a2,2,0,0,1-2-2V48a2,2,0,0,1,2-2H96a2,2,0,0,1,2,2Z',
  sunRing: document.querySelector('#theme .shape').getAttribute('d'),
  moon: 'M232.13,143.64a6,6,0,0,0-6-1.49A90.07,90.07,0,0,1,113.86,29.85a6,6,0,0,0-7.49-7.48A102.88,102.88,0,0,0,54.48,58.68,102,102,0,0,0,197.32,201.52a102.88,102.88,0,0,0,36.31-51.89A6,6,0,0,0,232.13,143.64Zm-42,48.29a90,90,0,0,1-126-126A90.9,90.9,0,0,1,99.65,37.66,102.06,102.06,0,0,0,218.34,156.35,90.9,90.9,0,0,1,190.1,191.93Z',
  plus: document.querySelector('#add .shape').getAttribute('d'),
  x: 'M204.24,195.76a6,6,0,1,1-8.48,8.48L128,136.49,60.24,204.24a6,6,0,0,1-8.48-8.48L119.51,128,51.76,60.24a6,6,0,0,1,8.48-8.48L128,119.51l67.76-67.75a6,6,0,0,1,8.48,8.48L136.49,128Z',
  bookmark: document.querySelector('#save .shape').getAttribute('d'),
  bookmarkFill: 'M184,32H72A16,16,0,0,0,56,48V224a8,8,0,0,0,12.24,6.78L128,193.43l59.77,37.35A8,8,0,0,0,200,224V48A16,16,0,0,0,184,32Z'
};

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const live = document.querySelector('[aria-live]');
const dur = reduce ? 0 : MORPH;

// 變形：從「現在的形狀」補間到目標（連點也沒關係，overwrite 讓新的目標接手，中途改方向很順）
// map 決定兩個圖示的子路徑怎麼配對；鏤空的圖示（外框＋內框）配錯時，洞會暫時被填滿
function morph(path, d, map = 'size') {
  gsap.to(path, { morphSVG: { shape: d, shapeIndex: 'auto', map }, duration: dur, ease: EASE, overwrite: true });
}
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

// ── 播放 ⇄ 暫停：用 complexity 配對，三角形的外框縮小、同時長出兩根長條，全程維持鏤空 ──
const play = toggle('play', (btn, on) => {
  morph(btn.querySelector('.shape'), on ? SHAPES.pause : SHAPES.play, 'complexity');
  btn.setAttribute('aria-label', on ? 'Pause' : 'Play'); // 按鈕名稱說「按下去會怎樣」
  return on ? 'Playing' : 'Paused';
});

// ── 亮色 ⇄ 暗色：圓環變成月亮、光芒從中心往外散開淡出，整個圖示轉一點角度，像太陽落下 ──
const theme = toggle('theme', (btn, on) => {
  morph(btn.querySelector('.shape'), on ? SHAPES.moon : SHAPES.sunRing);
  // 光芒都是「從中心往外」：變暗時往外擴散、一邊淡出；變亮時從中心長出來到原本的位置
  const rays = btn.querySelector('.rays');
  if (on) gsap.to(rays, { scale: 1.4, opacity: 0, svgOrigin: '128 128', duration: dur, ease: 'power2.out', overwrite: true });
  else gsap.fromTo(rays, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, svgOrigin: '128 128', duration: dur, ease: EASE, overwrite: true });
  gsap.fromTo(btn.querySelector('svg'), { rotation: on ? 40 : -40 }, { rotation: 0, transformOrigin: '50% 50%', duration: reduce ? 0 : 0.8, ease: EASE, overwrite: true });
  btn.setAttribute('aria-label', on ? 'Switch to light' : 'Switch to dark');
  return on ? 'Dark' : 'Light';
});

// ── 新增 ⇄ 關閉：＋ 的四根臂轉成 × （兩個都是一段實心形狀，直接變就很乾淨）──
const add = toggle('add', (btn, on) => {
  morph(btn.querySelector('.shape'), on ? SHAPES.x : SHAPES.plus);
  btn.setAttribute('aria-expanded', on);
  btn.setAttribute('aria-label', on ? 'Close' : 'Open');
  return on ? 'Open' : 'Closed';
});

// ── 收藏 ⇄ 已收藏：外框的洞由下往上收起來，看起來像被填滿；顏色換成強調色（選中）──
const save = toggle('save', (btn, on) => {
  morph(btn.querySelector('.shape'), on ? SHAPES.bookmarkFill : SHAPES.bookmark);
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
