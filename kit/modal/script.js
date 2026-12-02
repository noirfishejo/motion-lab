// 彈窗：背景淡入變暗；寬螢幕從下方 24px、0.96 倍浮上來，窄螢幕整個從底部滑上來（同一個元件依寬度切換）
// 用原生 <dialog> 的 showModal()：後面的內容自動變成 inert（不能點、不能聚焦、讀屏讀不到），Esc 會觸發 cancel
// 關閉：先播完離場動畫才真的 close()，焦點回到打開它的按鈕
//
// 用法：initModal(root, { sheet, scrimClose, onOpen, onClose })；有 data-k-modal 的會自動初始化
//       root 裡要有一個 <dialog class="k-modal">；data-k-open 的按鈕打開，data-k-close="值" 的元素關閉
//       data-sheet：小於這個寬度（px）變成底部抽屜，0＝不變；data-static：點背景不關閉
// 回傳 { open(opener), close(value), destroy() }；onClose(value) 收到 data-k-close 的值（Esc＝'cancel'）
let kModalCount = 0;
function initModal(root, options = {}) {
  const opts = { sheet: Number(root.dataset.sheet ?? 600), scrimClose: !root.hasAttribute('data-static'), ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dialog = root.querySelector('dialog');
  const panel = dialog.querySelector('.k-modal-panel');
  const scrim = dialog.querySelector('.k-modal-scrim');
  const triggers = [...root.querySelectorAll('[data-k-open]')];
  const uid = `k-modal-${++kModalCount}`;

  // 標題、說明連到 dialog（寫在 HTML 裡的 id 就保留）
  const title = dialog.querySelector('.k-modal-title');
  const text = dialog.querySelector('.k-modal-text');
  if (title) { title.id ||= `${uid}-title`; dialog.setAttribute('aria-labelledby', title.id); }
  if (text) { text.id ||= `${uid}-text`; dialog.setAttribute('aria-describedby', text.id); }
  triggers.forEach(t => { t.setAttribute('aria-haspopup', 'dialog'); t.setAttribute('aria-expanded', 'false'); });
  dialog.setAttribute('data-lenis-prevent', ''); // 頁面用 Lenis 平滑捲動時，讓面板裡的內容照常能捲（Lenis 預設會攔下整頁的滾輪）

  // 斷點只在這裡決定，CSS 看 .is-sheet：兩邊不會對不上
  const narrow = opts.sheet > 0 ? matchMedia(`(max-width: ${opts.sheet - 0.02}px)`) : null;
  const isSheet = () => !!narrow?.matches;
  const onBreakpoint = () => dialog.classList.toggle('is-sheet', isSheet());
  narrow?.addEventListener('change', onBreakpoint);

  // 「藏起來」的樣子：寬螢幕＝稍微下面、稍微小、透明；抽屜＝整個在畫面下面（不淡出，像實體的板子）
  const hiddenState = () => (isSheet()
    ? { yPercent: 100, y: 0, scale: 1, opacity: 1 }
    : { yPercent: 0, y: 24, scale: 0.96, opacity: 0 });
  const shown = { yPercent: 0, y: 0, scale: 1, opacity: 1 };

  let opener = null, closing = false, tl = null;

  function open(from = document.activeElement) {
    if (dialog.open && !closing) return;
    const wasClosing = closing;
    tl?.kill();
    closing = false;
    opener = from;
    onBreakpoint();
    if (!dialog.open) dialog.showModal(); // 焦點自動移到 [autofocus] 或第一個可聚焦的元素
    triggers.forEach(t => t.setAttribute('aria-expanded', 'true'));
    opts.onOpen?.();
    if (reduce) { gsap.set([panel, scrim], { clearProps: 'all' }); return; }
    tl = gsap.timeline();
    // 關到一半又打開：從目前的位置接回去，不要先跳回起點
    if (wasClosing) tl.to(scrim, { opacity: 1, duration: 0.3, ease: 'power1.out' }).to(panel, { ...shown, duration: 0.5, ease: 'expo.out' }, 0);
    else tl.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' })
      .fromTo(panel, hiddenState(), { ...shown, duration: 0.5, ease: 'expo.out' }, 0);
  }

  function close(value) {
    if (!dialog.open || closing) return;
    closing = true;
    triggers.forEach(t => t.setAttribute('aria-expanded', 'false')); // 狀態當下就改，不等動畫
    opts.onClose?.(value);
    const done = () => {
      closing = false;
      dialog.close(value == null ? '' : String(value));
      gsap.set([panel, scrim], { clearProps: 'all' });
      opener?.focus?.({ preventScroll: true });
    };
    if (reduce) return done();
    tl?.kill();
    // 離場比進場短、用 power2.in（越走越快）：使用者已經決定了，不用慢慢送它走
    tl = gsap.timeline({ onComplete: done })
      .to(panel, { ...hiddenState(), duration: 0.3, ease: 'power2.in' })
      .to(scrim, { opacity: 0, duration: 0.3, ease: 'power1.in' }, 0);
  }

  const onTrigger = e => open(e.currentTarget);
  const onClick = e => {
    const el = e.target.closest('[data-k-close]');
    if (!el || closing) return;
    if (el === scrim && !opts.scrimClose) return;
    close(el.dataset.kClose || 'cancel');
  };
  // Esc：瀏覽器預設會「立刻」關掉，看不到離場動畫；先攔下來，播完再關
  const onCancel = e => { e.preventDefault(); close('cancel'); };
  // 瀏覽器自己關掉的（例如短時間內連按兩次 Esc，第二次攔不下來）：狀態跟著對齊
  const onNativeClose = () => {
    if (closing) return;
    tl?.kill();
    triggers.forEach(t => t.setAttribute('aria-expanded', 'false'));
    gsap.set([panel, scrim], { clearProps: 'all' });
  };
  // Tab 鎖在彈窗裡：showModal 已經擋住後面的內容，這裡再讓焦點在最後一個和第一個之間繞回來（不會跑到網址列）
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const onKey = e => {
    if (e.key !== 'Tab') return;
    const list = [...panel.querySelectorAll(FOCUSABLE)].filter(el => el.getClientRects().length);
    if (!list.length) return;
    const first = list[0], last = list.at(-1);
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  triggers.forEach(t => t.addEventListener('click', onTrigger));
  dialog.addEventListener('click', onClick);
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('close', onNativeClose);
  dialog.addEventListener('keydown', onKey);

  return {
    open,
    close,
    destroy() {
      tl?.kill();
      triggers.forEach(t => { t.removeEventListener('click', onTrigger); t.removeAttribute('aria-expanded'); });
      dialog.removeEventListener('click', onClick);
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('close', onNativeClose);
      dialog.removeEventListener('keydown', onKey);
      narrow?.removeEventListener('change', onBreakpoint);
      if (dialog.open) dialog.close();
      gsap.set([panel, scrim], { clearProps: 'all' });
    }
  };
}

document.querySelectorAll('[data-k-modal]').forEach(el => initModal(el));
