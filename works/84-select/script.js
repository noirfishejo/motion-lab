// ── 試著改這幾個數字 ──
const OPEN = 0.35;    // 選單從選中的那一列往上下展開的秒數（expo.out）
const CLOSE = 0.15;   // 關閉的秒數（淡出，power2.in）
const FOLLOW = 0.25;  // 高亮底色追上目前這一項的秒數

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const status = document.getElementById('status');

// 自訂下拉選擇：包住原生 <select>（留著、藏起來，表單照常送出），展開時選中的那一項正好疊在按鈕上
// 按鈕是 role="combobox"：焦點留在按鈕上，目前這一項用 aria-activedescendant
let selectCount = 0;
function initSelect(root, options = {}) {
  const opts = { ...options };
    const uid = `select-${++selectCount}`;
  const native = root.querySelector('select');
  native.tabIndex = -1;
  native.setAttribute('aria-hidden', 'true');

  // 產生按鈕和選單（原生 select 的 label 移到按鈕上）
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'select-btn';
  btn.id = `${uid}-btn`;
  btn.setAttribute('role', 'combobox');
  btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', `${uid}-list`);
  btn.innerHTML = '<span class="select-value"></span><i class="ph-light ph-caret-up-down" aria-hidden="true"></i>';
  const label = native.id && document.querySelector(`label[for="${native.id}"]`);
  if (label) { label.id ||= `${uid}-label`; label.htmlFor = btn.id; btn.setAttribute('aria-labelledby', `${label.id} ${btn.id}`); }
  const list = document.createElement('ul');
  list.className = 'select-list';
  list.id = `${uid}-list`;
  list.setAttribute('role', 'listbox');
  list.setAttribute('data-lenis-prevent', '');
  if (label) list.setAttribute('aria-labelledby', label.id);
  list.hidden = true;
  const hl = document.createElement('span');
  hl.className = 'select-hl';
  hl.setAttribute('aria-hidden', 'true');
  list.append(hl);
  const items = [...native.options].map((o, i) => {
    const li = document.createElement('li');
    li.id = `${uid}-opt-${i}`;
    li.setAttribute('role', 'option');
    li.textContent = o.textContent;
    li.dataset.value = o.value;
    list.append(li);
    return li;
  });
  root.append(btn, list);
  const valueEl = btn.querySelector('.select-value');
  const moveY = gsap.quickTo(hl, 'y', { duration: reduce ? 0 : FOLLOW, ease: 'expo.out' });

  let isOpen = false, active = -1, typed = '', typedAt = 0;
  const current = () => native.selectedIndex;

  function paint() {
    valueEl.textContent = native.options[current()]?.textContent ?? '';
    items.forEach((li, i) => li.setAttribute('aria-selected', i === current()));
  }

  function setActive(i, instant = false) {
    active = i;
    items.forEach((li, n) => li.classList.toggle('is-active', n === i));
    const li = items[i];
    btn.setAttribute('aria-activedescendant', li.id);
    const y = li.offsetTop;
    if (instant) moveY(y, y); else moveY(y);
    const top = y - list.scrollTop;
    if (top < 0) list.scrollTop = y - 4;
    else if (top + li.offsetHeight > list.clientHeight) list.scrollTop = y + li.offsetHeight - list.clientHeight + 4;
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    btn.setAttribute('aria-expanded', 'true');
    gsap.killTweensOf(list);
    list.hidden = false;
    gsap.set(list, { clearProps: 'clipPath,opacity,top' });
    const i = Math.max(0, current());
    const li = items[i];
    // 選中的那一項捲進選單的可視範圍，再算 top：讓它的中線對齊按鈕的中線
    list.scrollTop = Math.max(0, li.offsetTop - (list.clientHeight - li.offsetHeight) / 2);
    let top = btn.offsetHeight / 2 - (li.offsetTop - list.scrollTop + li.offsetHeight / 2) - list.clientTop;
    // 放不下：整個往下或往上推，夾在畫面裡（離邊緣 8px）
    const r = btn.getBoundingClientRect(), h = list.offsetHeight;
    top = gsap.utils.clamp(8 - r.top, innerHeight - 8 - h - r.top, top);
    list.style.top = `${top}px`;
    setActive(i, true);
    if (reduce) return;
    // 從選中的那一列往上下展開：clip-path 的上下邊界一開始就貼在那一列上
    const rowTop = li.offsetTop - list.scrollTop + list.clientTop, rowBottom = h - rowTop - li.offsetHeight;
    gsap.fromTo(list, { clipPath: `inset(${rowTop}px 0 ${rowBottom}px 0)` }, { clipPath: 'inset(0px 0 0px 0)', duration: OPEN, ease: 'expo.out' });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    btn.setAttribute('aria-expanded', 'false');
    btn.removeAttribute('aria-activedescendant');
    const done = () => { list.hidden = true; };
    if (reduce) return done();
    gsap.to(list, { opacity: 0, duration: CLOSE, ease: 'power2.in', onComplete: done });
  }

  function choose(i, focus = true) {
    const changed = i !== current();
    native.selectedIndex = i;
    paint();
    close();
    if (focus) btn.focus({ preventScroll: true });
    if (!changed) return;
    native.dispatchEvent(new Event('change', { bubbles: true })); // 原生 select 也發 change：表單、框架照常收到
    opts.onChange?.(native.value);
    // 選定：按鈕上的字往上浮進來
    if (!reduce) gsap.fromTo(valueEl, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'expo.out' });
  }

  const onClick = () => (isOpen ? close() : open());
  const onKey = e => {
    const n = items.length;
    if (!isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(n - 1, active + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(0, active - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(n - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') { choose(active); }   // Tab：選定目前這一項，照常移到下一個
    else if (e.key.length === 1) {
      // 打字跳到同字首（0.5 秒內連打算同一個字串，例如「mo」跳到 Monthly）
      const now = performance.now();
      typed = now - typedAt < 500 ? typed + e.key.toLowerCase() : e.key.toLowerCase();
      typedAt = now;
      const hit = items.findIndex((li, k) => k > (typed.length > 1 ? active - 1 : active) && li.textContent.toLowerCase().startsWith(typed));
      const i = hit >= 0 ? hit : items.findIndex(li => li.textContent.toLowerCase().startsWith(typed));
      if (i >= 0) setActive(i);
    }
  };
  const onListDown = e => e.preventDefault(); // 按在選單上：焦點留在按鈕
  const onListClick = e => { const i = items.indexOf(e.target.closest('[role="option"]')); if (i >= 0) choose(i); };
  const onListMove = e => { const i = items.indexOf(e.target.closest('[role="option"]')); if (i >= 0 && i !== active) setActive(i); };
  const onOutside = e => { if (isOpen && !root.contains(e.target)) close(); };
  const onNativeChange = () => paint(); // 程式改了原生 select 的值：畫面跟著換

  btn.addEventListener('click', onClick);
  btn.addEventListener('keydown', onKey);
  btn.addEventListener('blur', close);
  list.addEventListener('pointerdown', onListDown);
  list.addEventListener('click', onListClick);
  list.addEventListener('pointermove', onListMove);
  document.addEventListener('pointerdown', onOutside);
  native.addEventListener('change', onNativeChange);
  paint();

  return {
    open, close,
    move: d => setActive(Math.max(0, Math.min(items.length - 1, active + d))),   // 示範用：移動高亮
    pick: () => choose(active, false),                                           // 示範用：選定（不搶焦點）
    select: value => { const i = items.findIndex(li => li.dataset.value === value); if (i >= 0) choose(i); },
    get: () => native.value,
    destroy() {
      btn.removeEventListener('click', onClick);
      btn.removeEventListener('keydown', onKey);
      btn.removeEventListener('blur', close);
      document.removeEventListener('pointerdown', onOutside);
      native.removeEventListener('change', onNativeChange);
      gsap.killTweensOf([list, hl, valueEl]);
      btn.remove(); list.remove();
      native.removeAttribute('aria-hidden'); native.removeAttribute('tabindex');
      if (label) label.htmlFor = native.id;
    }
  };
}


const selects = [...document.querySelectorAll('[data-select]')].map(el => initSelect(el));
// 選了之後寫在下面那行：聽原生 select 的 change（和真的表單一樣）
document.querySelectorAll('[data-select] select').forEach(sel => sel.addEventListener('change', () => {
  // label 的 for 已經改指向自訂按鈕，從同一列找名稱
  status.textContent = `${sel.closest('.row').querySelector('.row-label').textContent} → ${sel.options[sel.selectedIndex].textContent}`;
}));

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  const [digest] = selects;
  gsap.delayedCall(0.4, () => digest.open());           // 打開：Weekly 疊在按鈕上，選單往上下展開
  gsap.delayedCall(1.3, () => digest.move(1));           // ↓：高亮滑到 Monthly
  gsap.delayedCall(2.0, () => digest.pick());            // Enter：選定，按鈕上的字浮進來
  gsap.delayedCall(2.8, () => selects[1].open());       // 第二個：Chime 疊在按鈕上
  gsap.delayedCall(4.0, () => selects[1].close());
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
