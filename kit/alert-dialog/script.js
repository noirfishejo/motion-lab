// 警示對話框（Alert dialog）：要使用者確認的破壞性動作
// · 打開：背景淡入，面板從下方 16px、0.96 倍浮上來（0.4 秒 expo 快出）；關閉 0.2 秒 power2.in
// · 一定要選一個：點背景不會關，面板從 1.03 倍「彈一下」、焦點回到取消
// · 焦點預設在「取消」（連按 Enter 不會誤刪）；Esc＝取消；Tab 鎖在對話框裡
// · data-confirm-text：要打對字才能確認；確認鈕用 aria-disabled（不用 disabled，鍵盤才找得到它），沒打對就晃一下輸入框
// · onConfirm 可以回傳 Promise：等待時確認鈕轉圈，完成才關
// · 用原生 <dialog> 的 showModal()：後面的內容自動 inert；data-lenis-prevent 讓平滑捲動的頁面也正常
//
// 用法：initAlertDialog(root, { confirmText, onConfirm, onCancel })；有 data-k-alert-dialog 的會自動初始化
//       root 裡要有 <dialog class="k-ad">；data-k-open 打開、data-k-cancel 取消、data-k-confirm 確認
// 回傳 { open(opener), close(), destroy() }；root 也會發出冒泡的 k-confirm／k-cancel 事件
let kAdCount = 0;
function initAlertDialog(root, options = {}) {
  const opts = { confirmText: root.dataset.confirmText || '', ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const uid = `k-ad-${++kAdCount}`;
  const dialog = root.querySelector('dialog');
  const panel = dialog.querySelector('.k-ad-panel');
  const scrim = dialog.querySelector('.k-ad-scrim');
  const input = dialog.querySelector('.k-ad-input');
  const cancelBtn = dialog.querySelector('[data-k-cancel]');
  const confirmBtn = dialog.querySelector('[data-k-confirm]');
  const spinner = confirmBtn.querySelector('.k-ad-spinner');
  const triggers = [...root.querySelectorAll('[data-k-open]')];

  // role="alertdialog"，標題、說明連過去（寫在 HTML 裡的 id 就保留）
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('data-lenis-prevent', '');
  const title = dialog.querySelector('.k-ad-title'), text = dialog.querySelector('.k-ad-text');
  if (title) { title.id ||= `${uid}-title`; dialog.setAttribute('aria-labelledby', title.id); }
  if (text) { text.id ||= `${uid}-text`; dialog.setAttribute('aria-describedby', text.id); }
  triggers.forEach(t => t.setAttribute('aria-haspopup', 'dialog'));
  if (input && !opts.confirmText) input.hidden = true;

  let opener = null, closing = false, busy = false, tl = null;
  const ok = () => !opts.confirmText || input.value.trim().toUpperCase() === opts.confirmText.toUpperCase();
  const sync = () => confirmBtn.setAttribute('aria-disabled', !ok());

  function open(from = document.activeElement) {
    if (dialog.open) return;
    opener = from;
    if (input) input.value = '';
    sync();
    dialog.showModal();               // 焦點自動移到 autofocus 的「取消」
    cancelBtn.focus();
    tl?.kill();
    if (reduce) return;
    tl = gsap.timeline()
      .fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' })
      .fromTo(panel, { opacity: 0, y: 16, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'expo.out' }, 0);
  }

  function close() {
    if (!dialog.open || closing) return;
    closing = true;
    const done = () => {
      closing = false; busy = false;
      confirmBtn.classList.remove('is-busy');
      confirmBtn.removeAttribute('aria-busy');
      gsap.killTweensOf(spinner);
      dialog.close();
      gsap.set([panel, scrim], { clearProps: 'all' });
      opener?.focus?.({ preventScroll: true });
    };
    tl?.kill();
    if (reduce) return done();
    tl = gsap.timeline({ onComplete: done })
      .to(panel, { opacity: 0, y: 8, scale: 0.98, duration: 0.2, ease: 'power2.in' })
      .to(scrim, { opacity: 0, duration: 0.2, ease: 'power1.in' }, 0);
  }

  function cancel() {
    if (busy) return;
    close();
    opts.onCancel?.();
    root.dispatchEvent(new CustomEvent('k-cancel', { bubbles: true }));
  }

  async function confirm() {
    if (busy) return;
    if (!ok()) {
      input.focus();
      if (!reduce) gsap.fromTo(input, { x: 0 }, { keyframes: { x: [-6, 6, -4, 4, 0] }, duration: 0.35, ease: 'none' });
      return;
    }
    busy = true;
    confirmBtn.classList.add('is-busy');
    confirmBtn.setAttribute('aria-busy', 'true');
    if (!reduce) gsap.to(spinner, { rotation: 360, duration: 0.8, ease: 'none', repeat: -1 });
    try { await opts.onConfirm?.(); } catch { busy = false; confirmBtn.classList.remove('is-busy'); return; }
    close();
    root.dispatchEvent(new CustomEvent('k-confirm', { bubbles: true }));
  }

  // 點背景：不關，彈一下、焦點回到取消
  const onScrim = () => {
    cancelBtn.focus({ preventScroll: true });
    if (!reduce) gsap.fromTo(panel, { scale: 1.03 }, { scale: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' });
  };
  const onCancel = e => { e.preventDefault(); cancel(); };   // Esc：攔下來播完離場再關；Esc＝取消
  const onTrigger = e => open(e.currentTarget);
  const onInputKey = e => { if (e.key === 'Enter') confirm(); };
  const FOCUSABLE = 'button:not([disabled]), input:not([hidden]):not([disabled]), [href], [tabindex]:not([tabindex="-1"])';
  const onKey = e => {
    if (e.key !== 'Tab') return;
    const list = [...panel.querySelectorAll(FOCUSABLE)].filter(el => el.getClientRects().length);
    const first = list[0], last = list.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  triggers.forEach(t => t.addEventListener('click', onTrigger));
  scrim.addEventListener('click', onScrim);
  cancelBtn.addEventListener('click', cancel);
  confirmBtn.addEventListener('click', confirm);
  input?.addEventListener('input', sync);
  input?.addEventListener('keydown', onInputKey);
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('keydown', onKey);

  return {
    open, close: cancel,
    destroy() {
      tl?.kill();
      triggers.forEach(t => t.removeEventListener('click', onTrigger));
      scrim.removeEventListener('click', onScrim);
      cancelBtn.removeEventListener('click', cancel);
      confirmBtn.removeEventListener('click', confirm);
      input?.removeEventListener('input', sync);
      input?.removeEventListener('keydown', onInputKey);
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('keydown', onKey);
      if (dialog.open) dialog.close();
      gsap.set([panel, scrim], { clearProps: 'all' });
    }
  };
}

// 示範：結果寫在下面那行（實際使用時傳 onConfirm 去問伺服器，回傳 Promise 時確認鈕會轉圈等它）
document.querySelectorAll('[data-k-alert-dialog]').forEach(el => {
  const status = el.querySelector('.k-ad-status');
  el.addEventListener('k-confirm', () => { if (status) status.textContent = 'Project deleted.'; });
  el.addEventListener('k-cancel', () => { if (status) status.textContent = 'Kept the project.'; });
});

document.querySelectorAll('[data-k-alert-dialog]').forEach(el => initAlertDialog(el));
