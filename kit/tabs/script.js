// 分頁：一條底線滑到選中的分頁（量位置和寬度，用 x、scaleX 移過去），內容淡入並往上 8px
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const list = document.querySelector('.k-tablist');
const tabs = [...list.querySelectorAll('[role="tab"]')];
const ink = list.querySelector('.k-ink');
const INSET = 16; // 底線對齊文字，不是整顆按鈕：左右各內縮 16px

function moveInk(tab, animate = true) {
  const to = { x: tab.offsetLeft + INSET, scaleX: (tab.offsetWidth - INSET * 2) / 100 };
  if (!animate || reduce) gsap.set(ink, to);
  else gsap.to(ink, { ...to, duration: 0.5, ease: 'expo.out', overwrite: true });
}

function select(tab) {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  moveInk(tab);
  const panel = document.getElementById(tab.getAttribute('aria-controls'));
  if (!reduce) gsap.fromTo(panel, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out' });
}

tabs.forEach(t => t.addEventListener('click', () => select(t)));
list.addEventListener('keydown', e => {
  const keys = { ArrowRight: 1, ArrowLeft: -1 };
  let i = tabs.indexOf(document.activeElement);
  if (e.key in keys) i = (i + keys[e.key] + tabs.length) % tabs.length;
  else if (e.key === 'Home') i = 0;
  else if (e.key === 'End') i = tabs.length - 1;
  else return;
  e.preventDefault();
  tabs[i].focus(); select(tabs[i]);
});

moveInk(tabs.find(t => t.getAttribute('aria-selected') === 'true'), false);
// 字體載入或寬度改變後，分頁的寬度會變：重新對準（不播動畫）
document.fonts.ready.then(() => moveInk(tabs.find(t => t.tabIndex === 0), false));
new ResizeObserver(() => moveInk(tabs.find(t => t.tabIndex === 0), false)).observe(list);
