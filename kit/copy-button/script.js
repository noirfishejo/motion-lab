// 複製按鈕：按下後圖示（和文字）往上捲成綠色的勾＋「Copied」，停 1.6 秒再捲回來
// 成功時按鈕往外擴散一圈外框；放在 .k-copy-row 裡時，那一列掃過一層淡底色（告訴使用者「複製的是這一段」）
// 剪貼簿被擋下（不是 https、iframe 沒權限）時改成警告圖示＋「Failed」並左右搖一下，不假裝成功
//
// 用法：initCopyButton(button, { text, target, getText, label, doneLabel, failLabel, icon, hold, onCopy })；有 data-k-copy-button 的會自動初始化
// data-copy-text、data-copy-target、data-label、data-done-label、data-fail-label、data-icon、data-hold 對應上面的選項
// getText：要複製的內容由函式決定（可以回傳 Promise，例如要先讀檔、或複製「目前分頁」的程式碼）
// doneMessage／failMessage：讀屏唸的結果（字串或函式；預設「Copied to clipboard」）
// 回傳 { copy(), show(ok), setLabel(text), destroy() }；onCopy(ok, text) 在每次複製後呼叫
let kCopyLive = null;
function initCopyButton(root, options = {}) {
  const d = root.dataset;
  const opts = {
    text: d.copyText, target: d.copyTarget, label: d.label,
    doneLabel: d.doneLabel || 'Copied', failLabel: d.failLabel || 'Failed',
    icon: d.icon || 'copy', hold: d.hold ? +d.hold : 1.6, ...options
  };
  // 讀屏唸的結果（可以是字串或函式）
  opts.doneMessage ??= `${opts.doneLabel} to clipboard`;
  opts.failMessage ??= 'Couldn’t copy — select the text and copy it manually';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const original = root.innerHTML;

  // 圖示：閒置、成功、失敗三個疊在同一格；有文字時也做三種文字
  const icons = { idle: opts.icon, done: 'check', fail: 'warning' };
  root.innerHTML = `<span class="k-copy-icons" aria-hidden="true">${Object.entries(icons).map(([s, i]) => `<i class="ph-light ph-${i}" data-k-state="${s}"></i>`).join('')}</span>`
    + (opts.label ? `<span class="k-copy-faces">${[['idle', opts.label], ['done', opts.doneLabel], ['fail', opts.failLabel]].map(([s, l]) => `<span data-k-state="${s}"${s === 'idle' ? '' : ' aria-hidden="true"'}>${l}</span>`).join('')}</span>` : '')
    + '<span class="k-copy-ring" aria-hidden="true"></span>';
  root.classList.toggle('has-label', !!opts.label);
  const ring = root.querySelector('.k-copy-ring');
  const parts = s => [...root.querySelectorAll(`[data-k-state="${s}"]`)];
  gsap.set([...parts('done'), ...parts('fail')], { yPercent: 100, opacity: 0 });

  const row = root.closest('.k-copy-row');
  let flash = null;
  if (row) { flash = document.createElement('span'); flash.className = 'k-copy-flash'; flash.setAttribute('aria-hidden', 'true'); row.prepend(flash); }

  // 讀屏用的結果：整頁共用一個 role="status"
  if (!kCopyLive) { kCopyLive = document.createElement('p'); kCopyLive.className = 'k-copy-live'; kCopyLive.setAttribute('role', 'status'); document.body.append(kCopyLive); }

  let state = 'idle', timer;
  function swap(next) {
    const prev = state;
    state = next;
    root.dataset.kCopy = next;
    parts(prev).forEach((a, i) => {
      const b = parts(next)[i];
      if (a.tagName === 'SPAN') { a.setAttribute('aria-hidden', 'true'); b.removeAttribute('aria-hidden'); }
      if (reduce) { gsap.set(a, { yPercent: 100, opacity: 0 }); gsap.set(b, { yPercent: 0, opacity: 1 }); return; }
      gsap.to(a, { yPercent: -100, opacity: 0, duration: 0.2, ease: 'power2.in', overwrite: true });
      gsap.fromTo(b, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'expo.out', delay: 0.12, overwrite: true });
    });
  }

  function show(ok) {
    const next = ok ? 'done' : 'fail';
    kCopyLive.textContent = '';
    const msg = ok ? opts.doneMessage : opts.failMessage;
    kCopyLive.textContent = typeof msg === 'function' ? msg() : msg;
    clearTimeout(timer);
    if (state === next) { if (!reduce) gsap.fromTo(parts(next)[0], { scale: 0.6 }, { scale: 1, duration: 0.45, ease: 'expo.out' }); }
    else swap(next);
    if (!reduce) {
      gsap.fromTo(root, { scale: 0.92 }, { scale: 1, duration: 0.5, ease: 'expo.out' });
      if (ok) {
        gsap.fromTo(ring, { scale: 1, opacity: 0.9 }, { scale: 1.6, opacity: 0, duration: 0.7, ease: 'expo.out' });
        if (flash) gsap.timeline()
          .fromTo(flash, { scaleX: 0, opacity: 0.16 }, { scaleX: 1, duration: 0.4, ease: 'expo.out' })
          .to(flash, { opacity: 0, duration: 0.6, ease: 'power1.out' }, '+=0.15');
      } else {
        gsap.fromTo(root, { x: 0 }, { keyframes: { x: [0, -5, 5, -3, 3, 0] }, duration: 0.4, ease: 'power1.inOut' });
      }
    }
    timer = setTimeout(() => swap('idle'), opts.hold * 1000); // 減少動態也要停：讓人看清楚，不是動畫
  }

  const textOf = async () => {
    if (opts.getText) return String((await opts.getText()) ?? '');
    if (opts.text != null) return String(opts.text);
    const el = opts.target && document.querySelector(opts.target);
    return el ? ('value' in el && el.value !== undefined && el.tagName !== 'BUTTON' ? el.value : el.textContent).trim() : '';
  };
  async function write(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      // 退回 execCommand：select() 會搬走焦點，複製完還給按鈕
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;opacity:0';
      document.body.append(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      ta.remove(); root.focus({ preventScroll: true });
      return ok;
    }
  }
  async function copy() {
    let text = '';
    try { text = await textOf(); } catch {}
    const ok = !!text.trim() && await write(text); // 沒讀到內容時不要假裝複製成功
    show(ok);
    opts.onCopy?.(ok, text);
    return ok;
  }

  root.addEventListener('click', copy);
  // 換閒置時的文字（例如「複製 JS」跟著分頁變成「複製 CSS」）
  const setLabel = text => { const face = root.querySelector('.k-copy-faces [data-k-state="idle"]'); if (face) face.textContent = text; };

  return {
    copy, show, setLabel,
    destroy() {
      root.removeEventListener('click', copy);
      clearTimeout(timer);
      gsap.killTweensOf([root, ring, flash, ...root.querySelectorAll('[data-k-state]')].filter(Boolean));
      flash?.remove();
      root.innerHTML = original;
      root.classList.remove('has-label');
      delete root.dataset.kCopy;
    }
  };
}

document.querySelectorAll('[data-k-copy-button]').forEach(el => initCopyButton(el));
