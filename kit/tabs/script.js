// 分頁：一條底線滑到選中的分頁（量位置和寬度，用 x、scaleX 移過去），內容淡入並往上 8px
// 鍵盤：整排只佔一個 Tab 位置，←／→、Home／End 在分頁之間移動
//
// 用法：initTabs(root, { inset, onChange })；有 data-k-tabs 的會自動初始化（data-inset 可設定內縮）
// 回傳 { select(index), destroy() }
let kTabsCount = 0;
function initTabs(root, options = {}) {
  const opts = { inset: Number(root.dataset.inset ?? 16), ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const list = root.querySelector('[role="tablist"]');
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const panels = [...root.querySelectorAll(':scope > [role="tabpanel"]')];
  const uid = `k-tabs-${++kTabsCount}`;

  // 底線：整排只有一條，本身寬 100px，用 scaleX 撐到分頁的寬度
  const ink = document.createElement('span');
  ink.className = 'k-ink';
  ink.setAttribute('aria-hidden', 'true');
  list.append(ink);

  // 補上 id 和互相連結的 aria（寫在 HTML 裡的就保留）
  tabs.forEach((tab, i) => {
    tab.id ||= `${uid}-tab-${i}`;
    panels[i].id ||= `${uid}-panel-${i}`;
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('aria-labelledby', tab.id);
    panels[i].tabIndex = 0;
  });

  let current = Math.max(0, tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'));
  function moveInk(animate = true) {
    const tab = tabs[current];
    const to = { x: tab.offsetLeft + opts.inset, scaleX: (tab.offsetWidth - opts.inset * 2) / 100 };
    if (!animate || reduce) gsap.set(ink, to);
    else gsap.to(ink, { ...to, duration: 0.5, ease: 'expo.out', overwrite: true });
  }
  function select(i, animate = true) {
    current = i;
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', j === i);
      t.tabIndex = j === i ? 0 : -1;
      panels[j].hidden = j !== i;
    });
    moveInk(animate);
    if (animate && !reduce) gsap.fromTo(panels[i], { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out' });
    if (animate) opts.onChange?.(i);
  }

  const onClick = e => { const i = tabs.indexOf(e.target.closest('[role="tab"]')); if (i >= 0) select(i); };
  const onKey = e => {
    const keys = { ArrowRight: 1, ArrowLeft: -1 };
    let i = current;
    if (e.key in keys) i = (i + keys[e.key] + tabs.length) % tabs.length;
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = tabs.length - 1;
    else return;
    e.preventDefault();
    tabs[i].focus(); select(i);
  };
  list.addEventListener('click', onClick);
  list.addEventListener('keydown', onKey);
  // 字體載入或寬度改變後，分頁的寬度會變：重新對準（不播動畫）
  const ro = new ResizeObserver(() => moveInk(false));
  ro.observe(list);
  document.fonts.ready.then(() => moveInk(false));
  select(current, false);

  return {
    select: i => select(i),
    destroy() { list.removeEventListener('click', onClick); list.removeEventListener('keydown', onKey); ro.disconnect(); ink.remove(); }
  };
}

document.querySelectorAll('[data-k-tabs]').forEach(el => initTabs(el));
