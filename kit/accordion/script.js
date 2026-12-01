// 摺疊面板：高度從 0 補間到 'auto'（GSAP 會量出真正的內容高度），加號轉 45° 變成 ×
// 關閉時等動畫播完才設 hidden：讀屏和 Tab 鍵才不會走進收起來的內容
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ONLY_ONE = false; // true：打開一個時，其他自動收起

const buttons = [...document.querySelectorAll('.k-accordion button[aria-expanded]')];
const panelOf = b => document.getElementById(b.getAttribute('aria-controls'));

function set(btn, open) {
  const panel = panelOf(btn);
  const icon = btn.querySelector('i');
  btn.setAttribute('aria-expanded', open);
  if (reduce) { panel.hidden = !open; gsap.set(icon, { rotation: open ? 45 : 0 }); return; }
  gsap.to(icon, { rotation: open ? 45 : 0, duration: 0.5, ease: 'expo.out', overwrite: true });
  if (open) {
    panel.hidden = false;
    gsap.fromTo(panel, { height: 0 }, { height: 'auto', duration: 0.6, ease: 'expo.out', overwrite: true, clearProps: 'height' });
    gsap.fromTo(panel.firstElementChild, { y: -8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out', delay: 0.05 });
  } else {
    gsap.to(panel, { height: 0, duration: 0.45, ease: 'expo.out', overwrite: true, onComplete: () => { panel.hidden = true; gsap.set(panel, { clearProps: 'height' }); } });
  }
}

buttons.forEach(btn => {
  gsap.set(btn.querySelector('i'), { rotation: btn.getAttribute('aria-expanded') === 'true' ? 45 : 0 });
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    if (open && ONLY_ONE) buttons.forEach(b => b !== btn && b.getAttribute('aria-expanded') === 'true' && set(b, false));
    set(btn, open);
  });
});
