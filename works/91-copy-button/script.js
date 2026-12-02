// 複製按鈕：按下後圖示（和文字）往上捲，換成綠色的勾＋「Copied」，1.6 秒後再捲回來
// 被複製的那段文字上掃過一層淡底色，按鈕往外擴散一圈外框 → 一眼就知道「複製好了、複製的是這段」
// 剪貼簿被瀏覽器擋下時改成警告圖示＋「Failed」，按鈕左右搖一下

// ── 試著改這幾個數字 ──
const HOLD = 1.6;   // 成功（或失敗）的樣子停留幾秒才回到原本
const IN = 0.45;    // 新圖示／文字從下面進來的時間（expo.out）
const OUT = 0.2;    // 舊的往上離開的時間（power2.in：離場要快）

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const status = document.querySelector('.status');

// 寫進剪貼簿：先用 Clipboard API；不能用（不是 https、iframe 沒權限、舊瀏覽器）就退回 execCommand
async function writeClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const active = document.activeElement;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    active?.focus({ preventScroll: true }); // select() 會把焦點搬走，複製完還給按鈕
    return ok;
  }
}

function initCopy(btn) {
  const row = btn.closest('.row');
  const flash = row.querySelector('.flash');
  const part = (kind, state) => btn.querySelector(`.${kind}-${state}`);
  const ring = document.createElement('span');
  ring.className = 'ring';
  ring.setAttribute('aria-hidden', 'true');
  btn.append(ring);

  // 待命：非閒置的圖示和文字放在格子下面（yPercent 100），換狀態時才捲上來
  gsap.set([part('icon', 'done'), part('icon', 'fail'), part('face', 'done'), part('face', 'fail')].filter(Boolean), { yPercent: 100, opacity: 0 });

  let state = 'idle', timer;

  // 從目前的狀態換到 next：舊的往上離開、新的從下面進來（圖示和文字各一組）
  function swap(next) {
    const prev = state;
    state = next;
    btn.dataset.state = next;
    ['icon', 'face'].forEach(kind => {
      const a = part(kind, prev), b = part(kind, next);
      if (!a || !b) return;
      if (kind === 'face') { a.setAttribute('aria-hidden', 'true'); b.removeAttribute('aria-hidden'); }
      if (reduce) { gsap.set(a, { yPercent: 100, opacity: 0 }); gsap.set(b, { yPercent: 0, opacity: 1 }); return; }
      gsap.to(a, { yPercent: -100, opacity: 0, duration: OUT, ease: 'power2.in', overwrite: true });
      gsap.fromTo(b, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: IN, ease: 'expo.out', delay: OUT * 0.6, overwrite: true });
    });
  }

  // 顯示結果（ok = 成功或失敗）；示範也直接呼叫這個（程式按的 click 沒有使用者手勢，剪貼簿會被擋）
  function show(ok) {
    const next = ok ? 'done' : 'fail';
    status.textContent = ok ? 'Copied to clipboard' : 'Couldn’t copy — select the text and press ⌘C';
    clearTimeout(timer);
    if (state === next) {
      // 已經是成功的樣子又按一次：勾彈一下就好，不用整組重捲
      if (!reduce) gsap.fromTo(part('icon', next), { scale: 0.6 }, { scale: 1, duration: IN, ease: 'expo.out' });
    } else {
      swap(next);
    }
    if (!reduce) {
      gsap.fromTo(btn, { scale: 0.92 }, { scale: 1, duration: 0.5, ease: 'expo.out' }); // 按下去再彈回來
      if (ok) {
        gsap.fromTo(ring, { scale: 1, opacity: 0.9 }, { scale: 1.6, opacity: 0, duration: 0.7, ease: 'expo.out' });
        gsap.timeline()
          .fromTo(flash, { scaleX: 0, opacity: 0.16 }, { scaleX: 1, duration: 0.4, ease: 'expo.out' })
          .to(flash, { opacity: 0, duration: 0.6, ease: 'power1.out' }, '+=0.15');
      } else {
        gsap.fromTo(btn, { x: 0 }, { keyframes: { x: [0, -5, 5, -3, 3, 0] }, duration: 0.4, ease: 'power1.inOut' });
      }
    }
    // 停一下再回到原本（減少動態時也要停：這段是讓人看清楚，不是動畫）
    timer = setTimeout(() => { swap('idle'); }, HOLD * 1000);
  }

  btn.addEventListener('click', async () => show(await writeClipboard(btn.dataset.copy)));
  return { show };
}

const buttons = [...document.querySelectorAll('.copy')].map(initCopy);

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  gsap.delayedCall(0.6, () => buttons[0].show(true)); // 指令：圖示捲成勾
  gsap.delayedCall(1.4, () => buttons[1].show(true)); // 分享連結：Copy link → Copied
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
