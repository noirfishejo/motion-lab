// 摺疊面板：高度從 0 補間到 'auto'（GSAP 會量出真正的內容高度），加號轉 45° 變成 ×
// 關閉時等動畫播完才設 hidden：讀屏和 Tab 鍵才不會走進收起來的內容
//
// 用法：initAccordion(root, { single, onToggle })；有 data-k-accordion 的會自動初始化（data-single＝一次只開一個）
// 回傳 { open(index), close(index), toggle(index), destroy() }
let kAccCount = 0;
function initAccordion(root, options = {}) {
  const opts = { single: root.hasAttribute('data-single'), ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const buttons = [...root.querySelectorAll(':scope > h3 > button[aria-expanded]')];
  const uid = `k-acc-${++kAccCount}`;
  const panels = buttons.map((btn, i) => {
    const panel = btn.parentElement.nextElementSibling;
    btn.id ||= `${uid}-btn-${i}`;
    panel.id ||= `${uid}-panel-${i}`;
    btn.setAttribute('aria-controls', panel.id);
    panel.setAttribute('aria-labelledby', btn.id);
    return panel;
  });

  function set(i, open, animate = true) {
    const btn = buttons[i], panel = panels[i], icon = btn.querySelector('i');
    btn.setAttribute('aria-expanded', open);
    if (!animate || reduce) { panel.hidden = !open; gsap.set(icon, { rotation: open ? 45 : 0 }); return; }
    gsap.to(icon, { rotation: open ? 45 : 0, duration: 0.5, ease: 'expo.out', overwrite: true });
    if (open) {
      panel.hidden = false;
      gsap.fromTo(panel, { height: 0 }, { height: 'auto', duration: 0.6, ease: 'expo.out', overwrite: true, clearProps: 'height' });
      gsap.fromTo(panel.firstElementChild, { y: -8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out', delay: 0.05 });
    } else {
      gsap.to(panel, { height: 0, duration: 0.45, ease: 'expo.out', overwrite: true, onComplete: () => { panel.hidden = true; gsap.set(panel, { clearProps: 'height' }); } });
    }
  }
  const isOpen = i => buttons[i].getAttribute('aria-expanded') === 'true';
  function toggle(i, open = !isOpen(i)) {
    if (open && opts.single) buttons.forEach((_, j) => j !== i && isOpen(j) && set(j, false));
    set(i, open);
    opts.onToggle?.(i, open);
  }

  buttons.forEach((_, i) => set(i, isOpen(i), false)); // 照 HTML 寫的 aria-expanded 放好起始狀態
  const onClick = e => { const i = buttons.indexOf(e.target.closest('button')); if (i >= 0) toggle(i); };
  root.addEventListener('click', onClick);
  return { open: i => toggle(i, true), close: i => toggle(i, false), toggle, destroy: () => root.removeEventListener('click', onClick) };
}

document.querySelectorAll('[data-k-accordion]').forEach(el => initAccordion(el));
