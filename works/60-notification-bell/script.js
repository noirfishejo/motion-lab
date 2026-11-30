gsap.registerPlugin(CustomEase, CustomWiggle);

// ── 試著改這幾個數字 ──
const SWING = 16;      // 鈴鐺最大搖幾度
const WIGGLES = 6;     // 來回搖幾次
const RING = 0.9;      // 搖完要幾秒
const EASE = 'expo.out';

// CustomWiggle：一個從 0 出發、來回擺動、最後回到 0 的 ease；easeOut 讓擺幅越來越小，像真的鈴鐺停下來
CustomWiggle.create('bellRing', { wiggles: WIGGLES, type: 'easeOut' });

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const bell = document.querySelector('.bell');
const icon = document.querySelector('.bell-icon');
const badge = document.querySelector('.badge');
const inbox = document.querySelector('.inbox');
const list = document.querySelector('.inbox-list');
const markRead = document.querySelector('.mark-read');
const notifyBtn = document.querySelector('[data-notify]');
const status = document.querySelector('[role="status"]');

// 假資料：按「Simulate notification」時依序送出
const MESSAGES = [
  'Your refund of $48 was approved',
  'New reply in “Fabric care” thread',
  'Linen shirt is back in stock',
  'Weekly digest is ready',
  'Your order #ML-2048 is out for delivery'
];
let sent = 0;
let unread = 0;
let isOpen = false;
let listTl;

gsap.set(icon, { transformOrigin: '50% 10%' });   // 掛點在鈴鐺頂端，搖起來才像鈴鐺不是螺旋槳

// ── 鈴鐺搖一下：rotation 用 wiggle ease，數值是「最大擺幅」 ──
function ring() {
  if (reduce) return;
  gsap.fromTo(icon, { rotation: 0 }, { rotation: SWING, duration: RING, ease: 'bellRing', overwrite: true });
}

// ── 未讀數：0 → 1 時方塊彈出來；之後換數字時舊的往上離開、新的從下面翻上來 ──
function setCount(next) {
  const prev = unread;
  unread = next;
  bell.setAttribute('aria-label', next ? `Notifications, ${next} unread` : 'Notifications');
  markRead.disabled = next === 0;
  if (reduce) {
    badge.querySelector('.badge-num').textContent = next;
    gsap.set(badge, { scale: next ? 1 : 0 });
    return;
  }
  if (next === 0) {
    gsap.to(badge, { scale: 0, duration: 0.3, ease: 'back.in(2)', overwrite: true });
    return;
  }
  if (prev === 0) {
    badge.querySelector('.badge-num').textContent = next;
    gsap.fromTo(badge, { scale: 0 }, { scale: 1, duration: 0.6, ease: 'back.out(3)', overwrite: true });
    return;
  }
  // 換數字：新數字先放好（狀態當下就對），舊的另外複製一份往上離開
  const old = badge.querySelectorAll('.badge-num');
  old.forEach((el, i) => { if (i < old.length - 1) el.remove(); });   // 連續很快進來時，清掉還在離開的
  const cur = old[old.length - 1];
  const leaving = cur.cloneNode(true);
  badge.append(leaving);
  cur.textContent = next;
  badge.append(cur);   // 新數字放最後，下一次才找得到它
  gsap.to(leaving, { yPercent: -100, autoAlpha: 0, duration: 0.25, ease: 'power2.in', onComplete: () => leaving.remove() });
  gsap.fromTo(cur, { yPercent: 100 }, { yPercent: 0, duration: 0.45, ease: EASE });
}

// ── 收到一則通知 ──
function notify() {
  const text = MESSAGES[sent++ % MESSAGES.length];
  const li = document.createElement('li');
  li.className = 'note is-unread';
  li.innerHTML = '<span class="dot"></span><div><p></p><time>Just now</time></div>';
  li.querySelector('p').textContent = text;
  list.prepend(li);
  gsap.set(li.querySelector('.dot'), { scale: 1 });
  // 清單開著時，新的那一則從上面滑進來
  if (isOpen && !reduce) gsap.from(li, { y: -12, autoAlpha: 0, duration: 0.5, ease: EASE });
  setCount(unread + 1);
  ring();
  status.textContent = `New notification: ${text}`;
}

// ── 全部標為已讀：未讀的點依序縮掉，數字方塊縮回去 ──
function markAllRead() {
  const notes = [...list.querySelectorAll('.note.is-unread')];
  notes.forEach(n => n.classList.remove('is-unread'));
  gsap.to(notes.map(n => n.querySelector('.dot')), { scale: 0, duration: reduce ? 0 : 0.3, ease: 'back.in(2)', stagger: 0.05 });
  setCount(0);
  status.textContent = 'All notifications marked as read';
}

// ── 打開／關上通知清單 ──
function setOpen(open, { focus = false } = {}) {
  if (open === isOpen) return;
  isOpen = open;
  bell.setAttribute('aria-expanded', open);
  listTl?.kill();
  if (open) {
    inbox.hidden = false;
    listTl = gsap.timeline()
      .fromTo(inbox, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.5, ease: EASE })
      .fromTo(list.children, { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, ease: EASE, stagger: 0.04 }, 0.05);
  } else {
    listTl = gsap.timeline({ onComplete: () => { inbox.hidden = true; } })
      .to(inbox, { clipPath: 'inset(0 0 100% 0)', duration: 0.25, ease: 'power2.in' });
    if (focus) bell.focus();
  }
  if (reduce) listTl.progress(1);
}

bell.addEventListener('click', () => setOpen(!isOpen));
markRead.addEventListener('click', markAllRead);
notifyBtn.addEventListener('click', notify);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen) setOpen(false, { focus: true }); });
document.addEventListener('pointerdown', e => { if (isOpen && !e.target.closest('.bell-wrap')) setOpen(false); });
markRead.disabled = true;

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  // 收到兩則 → 打開清單 → 開著的時候再收到一則 → 關上
  gsap.delayedCall(0.6, notify);
  gsap.delayedCall(1.6, notify);
  gsap.delayedCall(2.6, () => setOpen(true));
  gsap.delayedCall(3.5, notify);
  gsap.delayedCall(5.6, () => setOpen(false));
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
