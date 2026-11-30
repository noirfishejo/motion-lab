gsap.registerPlugin(TextPlugin);

// ── 試著改這幾個數字 ──
const WORDS = ['interfaces.', 'motion.', 'systems.', 'details.'];
const TYPE = 0.07;     // 打一個字幾秒
const ERASE = 0.03;    // 刪一個字幾秒（比打字快，像按住刪除鍵）
const HOLD = 1.6;      // 打完停幾秒（游標在這段時間閃爍）
const BLINK = 0.5;     // 游標亮／暗各幾秒

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const typed = document.querySelector('.typed');
const sel = document.querySelector('.sel');
const caret = document.querySelector('.caret');
const pauseBtn = document.querySelector('.pause');

// 停頓時的閃爍：用「亮、暗」交替的 tween 填滿停頓的時間，打字的時候游標一直亮著（真的打字機游標也是這樣）
// steps(1)：一下子亮、一下子暗，不是淡入淡出
function blink(seconds) {
  const times = Math.max(1, Math.floor(seconds / BLINK));
  return gsap.timeline()
    .to(caret, { opacity: 0, duration: BLINK, ease: 'steps(1)', repeat: times - 1, yoyo: true })
    .set(caret, { opacity: 1 });
}

// 兩種刪除方式輪流用：按住刪除鍵（一個字一個字退）、反白選取整個字再一次換掉（像在編輯器裡改字）
const eraseByBackspace = word => gsap.timeline()
  // TextPlugin 換成空字串；power1.in 讓刪除越來越快，像按住刪除鍵
  .to(typed, { text: { value: '' }, duration: word.length * ERASE * 1.6, ease: 'power1.in' });

const eraseBySelect = () => gsap.timeline()
  .set(caret, { opacity: 0 })   // 選取時游標變成選取範圍，先藏起來
  // 反白從字尾往字首長（像 Shift + ←），字變成白色疊在藍色上
  .fromTo(sel, { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 0.35, ease: 'power2.out' })
  .set(typed, { color: 'var(--accent-ink)' })   // 選取範圍長滿之後字才變白，免得白字先跑到深色底上
  .to({}, { duration: 0.35 })     // 選好停一下，讓人看清楚
  .set(typed, { text: '', color: '' })
  .set(sel, { clipPath: 'inset(0 0 0 100%)' })
  .set(caret, { opacity: 1 });

const tl = gsap.timeline({ repeat: -1, paused: reduce });
WORDS.forEach((word, i) => {
  tl.set(caret, { opacity: 1 })
    // TextPlugin：把文字從目前的內容一個字一個字換成 value；ease: 'none' 讓每個字間隔一樣
    .to(typed, { text: { value: word }, duration: word.length * TYPE, ease: 'none' })
    .add(blink(HOLD))
    .add(i % 2 ? eraseByBackspace(word) : eraseBySelect())
    .add(blink(BLINK * 2));
});

// 減少動態：不打字、不閃，直接顯示第一個字詞
if (reduce) {
  typed.textContent = WORDS[0];
  pauseBtn.hidden = true;
}

// ── 暫停／繼續（會一直動的內容要能停下來） ──
pauseBtn.addEventListener('click', () => {
  const paused = !tl.paused();
  tl.paused(paused);
  if (paused) gsap.set(caret, { opacity: 1 });   // 停住時游標保持亮著，不要剛好停在暗的那一格
  pauseBtn.setAttribute('aria-pressed', paused);
  pauseBtn.querySelector('i').className = `ph-light ${paused ? 'ph-play' : 'ph-pause'}`;
  pauseBtn.querySelector('span').textContent = paused ? 'Play animation' : 'Pause animation';
});

// 看不到的時候（切到別的分頁）不用一直跑：瀏覽器本來就會暫停 requestAnimationFrame，GSAP 會跟著停，不用另外處理
