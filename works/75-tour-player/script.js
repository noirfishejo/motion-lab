// ── 試著改這幾個數字 ──
const JUMP = 0.8;              // 點章節時，快轉／倒轉過去要幾秒
const JUMP_EASE = 'expo.inOut'; // 快轉的節奏：慢起、中間飛快、到了慢慢停
const HOLD = 0.8;              // 每章做完停留幾秒，再進下一章

// 四個章節：label 是時間軸上的標籤名稱，字幕跟著目前的章節換
const CHAPTERS = [
  { label: 'create', title: 'Start a project', text: 'Name it and you are ready to go.' },
  { label: 'invite', title: 'Invite your team', text: 'Everyone works from the same board.' },
  { label: 'track', title: 'Track progress', text: 'Bars move as tasks get done.' },
  { label: 'share', title: 'Share a link', text: 'Send a read-only view to anyone.' }
];
const PROGRESS = [0.8, 0.45, 1]; // 三個工作的進度（平均 75%）

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const screen = $('.screen'), cursor = $('.cursor');
const btnNew = $('.btn-new'), btnInvite = $('.btn-invite'), btnShare = $('.btn-share');
const empty = $('.empty'), project = $('.project'), toast = $('.toast');
const avatars = gsap.utils.toArray('.avatars i'), fills = gsap.utils.toArray('.fill');
const count = $('.count b'), pct = $('.pct');
const playBtn = $('.play'), chapterBtns = gsap.utils.toArray('.chapters button');
const trackFills = chapterBtns.map(b => b.querySelector('.track-fill'));
const stepNo = $('.step-no'), capTitle = $('.caption-title'), capText = $('.caption-text');

let tl;          // 整段導覽的時間軸
let jump;        // 正在進行的 tweenTo（快轉／倒轉）
let target = null; // 正在快轉過去的那一章（連按 → 時從這裡往後算，不是從快轉途中的播放頭）
let wantPlay = false; // 使用者想不想讓它播（快轉、拖曳結束後依這個決定要不要接著播）
let current = -1;     // 目前在第幾章

// 游標要點的位置：元素在導覽畫面裡的座標（點在按鈕偏右下，像真的點上去）
function spot(el) {
  const s = screen.getBoundingClientRect(), r = el.getBoundingClientRect();
  return { x: r.left - s.left + r.width * 0.55, y: r.top - s.top + r.height * 0.55 };
}

// ── 重點：一條時間軸，每章開頭放一個標籤（addLabel）──
// 播放器的所有操作都只是在移動這條時間軸的播放頭：播放、暫停、跳章節（tweenTo）、拖進度（time）
function build() {
  // 先在「最終版面」量好游標要去的位置（這時還沒套任何位移）
  const P = { new: spot(btnNew), invite: spot(btnInvite), share: spot(btnShare), rest: { x: screen.clientWidth * 0.62, y: screen.clientHeight * 0.78 } };
  // 起點狀態：時間軸裡全部用 .to()，從這裡出發；倒回去時會回到這裡
  gsap.set(cursor, { x: P.rest.x, y: P.rest.y, opacity: 1 });
  gsap.set([project, toast], { opacity: 0, y: 16 });
  gsap.set(avatars, { opacity: 0, scale: 0 });
  gsap.set(fills, { scaleX: 0 });
  count.textContent = 0; pct.textContent = 0;

  const move = (p, d = 0.8) => ({ x: p.x, y: p.y, duration: d, ease: 'power3.inOut' }); // 游標移動
  const press = { scale: 0.9, duration: 0.1, ease: 'power1.out', yoyo: true, repeat: 1 }; // 按下去再彈回

  return gsap.timeline({ paused: true, defaults: { duration: 0.6, ease: 'expo.out' }, onUpdate: sync })
    // 01 建立專案：點「New project」，空狀態退掉、專案卡片浮上來
    .addLabel('create')
    .to(cursor, move(P.new, 0.9))
    .to(btnNew, press)
    .to(empty, { opacity: 0, y: -8, duration: 0.3 }, '<')
    .to(project, { opacity: 1, y: 0 })
    .to({}, { duration: HOLD })
    // 02 邀請成員：點邀請，三個頭像依序彈出，人數跟著數上去
    .addLabel('invite')
    .to(cursor, move(P.invite))
    .to(btnInvite, press)
    .to(avatars, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2.5)', stagger: 0.12 })
    .to(count, { textContent: 3, snap: { textContent: 1 }, duration: 0.5, ease: 'none' }, '<')
    .to({}, { duration: HOLD })
    // 03 追蹤進度：游標讓開，三條進度依序長出來，百分比一起數
    .addLabel('track')
    .to(cursor, move(P.rest, 0.6))
    .to(fills, { scaleX: i => PROGRESS[i], duration: 1.2, stagger: 0.15 }, '<0.2')
    .to(pct, { textContent: 75, snap: { textContent: 1 }, duration: 1.4 }, '<')
    .to({}, { duration: HOLD })
    // 04 分享：點 Share，「已複製連結」浮上來，游標淡出
    .addLabel('share')
    .to(cursor, move(P.share))
    .to(btnShare, press)
    .to(toast, { opacity: 1, y: 0 })
    .to(cursor, { opacity: 0, duration: 0.4 }, '+=0.3')
    .to({}, { duration: HOLD });
}

// 每章的起訖時間（從時間軸的標籤讀出來）
const bounds = () => CHAPTERS.map((c, i) => [tl.labels[c.label], i < CHAPTERS.length - 1 ? tl.labels[CHAPTERS[i + 1].label] : tl.duration()]);

// ── 播放頭每動一下：更新章節進度條、目前章節、字幕、播放鈕 ──
function sync() {
  const t = tl.time();
  bounds().forEach(([a, b], i) => gsap.set(trackFills[i], { scaleX: gsap.utils.clamp(0, 1, (t - a) / (b - a)) }));
  // currentLabel()：播放頭「目前或之前」最近的標籤，也就是現在在哪一章
  const idx = Math.max(0, CHAPTERS.findIndex(c => c.label === tl.currentLabel()));
  if (idx !== current) {
    current = idx;
    chapterBtns.forEach((b, i) => i === idx ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    stepNo.textContent = String(idx + 1).padStart(2, '0');
    capTitle.textContent = CHAPTERS[idx].title;
    capText.textContent = CHAPTERS[idx].text;
    if (!reduce) gsap.fromTo([capTitle, capText], { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4, ease: 'expo.out', stagger: 0.05, overwrite: true });
  }
  syncPlayBtn();
}
function syncPlayBtn() {
  const ended = tl.progress() === 1 && !(jump && jump.isActive());
  if (ended) wantPlay = false;
  const icon = wantPlay ? 'pause' : ended ? 'arrow-counter-clockwise' : 'play';
  playBtn.querySelector('i').className = `ph-light ph-${icon}`;
  playBtn.setAttribute('aria-label', wantPlay ? 'Pause' : ended ? 'Replay' : 'Play');
}

function stopJump() { if (jump) { jump.kill(); jump = null; } }
function play() {
  stopJump();
  if (tl.progress() === 1) tl.progress(0); // 播完了再按：從頭播
  wantPlay = true;
  tl.play();
  syncPlayBtn();
}
function pause() { stopJump(); wantPlay = false; tl.pause(); syncPlayBtn(); }

// ── 重點：跳到某一章 = tweenTo(標籤) ──
// tweenTo 會建立一個補間，把播放頭從現在的位置「快轉或倒轉」到標籤；中間每一格都會畫出來，
// 所以看得到畫面一路倒回去或快轉過去，比直接 seek 跳過去更能讓人知道發生了什麼
function goTo(label) {
  stopJump();
  tl.pause();
  wantPlay = true; // 點章節就是想看那一章：到了接著播
  target = label;
  if (reduce) { tl.seek(label).play(); syncPlayBtn(); return; } // 減少動態：直接跳過去
  jump = tl.tweenTo(label, { duration: JUMP, ease: JUMP_EASE, onComplete: () => { jump = null; if (wantPlay) tl.play(); } });
  syncPlayBtn();
}

playBtn.addEventListener('click', () => (wantPlay ? pause() : play()));

// ── 章節列：點一下跳章節；按住左右拖就是拖進度 ──
// 拖曳時把 x 換算成時間：每一段對應那一章的起訖，所以章節長短不同也對得上
const row = $('.chapters');
let drag = null; // { x, btn, resume, moved }
function timeAt(clientX) {
  const items = chapterBtns.map(b => b.getBoundingClientRect());
  const b = bounds();
  let i = items.findIndex(r => clientX < r.right + 2);
  if (i < 0) return tl.duration();
  const r = items[i];
  return b[i][0] + gsap.utils.clamp(0, 1, (clientX - r.left) / r.width) * (b[i][1] - b[i][0]);
}
row.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  drag = { x: e.clientX, btn: e.target.closest('button'), resume: wantPlay, moved: false };
});
row.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.moved && Math.abs(e.clientX - drag.x) < 4) return; // 移動不到 4px 當成點一下
  if (!drag.moved) {
    drag.moved = true; stopJump(); tl.pause();
    // 確定是拖曳才抓住游標（拖出章節列也跟得到）
    // 注意：一按下就抓的話，瀏覽器會把「點一下」的 click 也算在章節列上，按鈕自己收不到
    row.setPointerCapture(e.pointerId);
  }
  tl.time(timeAt(e.clientX)); // 直接設定播放頭：手指在哪、畫面就在哪
});
row.addEventListener('pointerup', () => {
  if (!drag) return;
  if (drag.moved) {
    wantPlay = drag.resume;
    if (wantPlay && tl.progress() < 1) tl.play();
    syncPlayBtn();
  } else if (drag.btn) {
    goTo(drag.btn.dataset.label); // 點一下：跳到按下去的那一章
  }
  drag = null;
});
row.addEventListener('pointercancel', () => (drag = null));
// 鍵盤（Tab 到章節按 Enter／空白鍵）：click 的 detail 是 0；滑鼠和觸控在上面的 pointerup 處理過了
chapterBtns.forEach(btn => btn.addEventListener('click', e => { if (e.detail === 0) goTo(btn.dataset.label); }));

// ── 鍵盤：←／→ 上一章、下一章，空白鍵播放／暫停 ──
// nextLabel()／previousLabel()：從某個時間往後／往前找最近的標籤
// 正在快轉時，從「要去的那一章」往後／往前算，連按 → 才會一章一章往後跳（不然快轉途中又找到同一章）
// 往前用「現在往前 0.5 秒」來找：章節才剛開始就回上一章，已經播了一段就回到這一章開頭（和影音播放器一樣）
addEventListener('keydown', e => {
  const jumping = !!jump; // 不用 isActive()：快轉剛建立、還沒畫第一格時它是 false，連按就會又找到同一章
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    const next = tl.nextLabel(jumping ? tl.labels[target] : tl.time());
    if (next) goTo(next);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    goTo(tl.previousLabel(jumping ? tl.labels[target] : tl.time() - 0.5) || 'create');
  } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); wantPlay ? pause() : play(); }
});

// ── 版面寬度變了：游標要去的位置跟著變，所以保留播放頭、重建時間軸 ──
function rebuild() {
  const t = tl ? tl.time() : 0;
  stopJump();
  if (tl) tl.revert(); // 還原所有元素，才能在最終版面重新量位置
  gsap.set([cursor, project, toast, empty, ...avatars, ...fills, btnNew, btnInvite, btnShare], { clearProps: 'all' });
  tl = build();
  tl.time(t);
  current = -1;
  sync();
  if (wantPlay && tl.progress() < 1) tl.play();
}
rebuild();
let lastW = innerWidth, timer;
addEventListener('resize', () => {
  if (innerWidth === lastW) return; // 只有寬度變了才重算（作品頁展開程式碼時只改高度）
  lastW = innerWidth;
  clearTimeout(timer);
  timer = setTimeout(rebuild, 200);
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 播放 → 播到第二章中間時，點「Track」快轉過去 → 之後按 ← 倒回第二章
  gsap.delayedCall(0.3, play);
  gsap.delayedCall(2.6, () => goTo('track'));
  gsap.delayedCall(6.4, () => goTo('invite'));
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
