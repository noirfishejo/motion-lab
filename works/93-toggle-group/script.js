// 切換按鈕組（toggle group）：
// · 多選（data-type="multiple"）：每顆各自開關，藍色底色從中線往上下打開（clip-path）；相鄰兩顆都選中時，中間的縫也塗滿，連成一塊
//   底色裡放一份白色的圖示，跟著同一個 clip-path 露出來 → 圖示「被底色蓋到哪、就反白到哪」，不是一下子換色
// · 單選（data-type="single"）：一定有一顆選中；預覽的標題用 Flip 滑到新的對齊位置
// · 整排工具列只佔一個 Tab 位置，←／→ 在按鈕之間移動；⌘／Ctrl＋B、I、U 也能切換

// ── 試著改這幾個數字 ──
const GROW = 0.4;    // 底色長出來的時間（expo.out）
const SHRINK = 0.15; // 底色收起來的時間（power2.in：離場要快）
const MOVE = 0.6;    // 標題換對齊時滑過去的時間

gsap.registerPlugin(Flip);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const doc = document.getElementById('doc');
const title = doc.querySelector('.doc-title span');
const text = doc.querySelector('.doc-text');

function initToggleGroup(group, onChange) {
  const single = group.dataset.type === 'single';
  const items = [...group.querySelectorAll('.tg-item')];
  items.forEach((b, i) => {
    const fill = document.createElement('span');
    fill.className = 'tg-fill';
    fill.setAttribute('aria-hidden', 'true');
    fill.append(b.querySelector('i').cloneNode(true)); // 底色裡的白色那份
    b.prepend(fill);
    if (i > 0) { const bridge = document.createElement('span'); bridge.className = 'tg-bridge'; b.prepend(bridge); }
  });
  const on = b => b.getAttribute('aria-pressed') === 'true';

  // 依目前每顆的狀態畫底色：只動有變的那幾顆
  function paint(animate = true) {
    items.forEach((b, i) => {
      const fill = b.querySelector('.tg-fill');
      const bridge = b.querySelector('.tg-bridge');
      const show = on(b), join = i > 0 && show && on(items[i - 1]);
      [[fill, show], [bridge, join]].forEach(([el, yes]) => {
        if (!el || el._on === yes) return;
        el._on = yes;
        // 從中線往上下打開：用 clip-path 而不是 scaleY，裡面的白色圖示才不會被壓扁，只是「露出來的範圍」在變
        // 補間的是 CSS 變數 --o（0 → 1），clip-path 在 CSS 用 calc 算：直接補間 clip-path 字串時，瀏覽器會把起點簡寫成兩個值，GSAP 對不上
        if (!animate || reduce) return gsap.set(el, { '--o': yes ? 1 : 0 });
        gsap.to(el, yes
          ? { '--o': 1, duration: GROW, ease: 'expo.out', overwrite: true }
          : { '--o': 0, duration: SHRINK, ease: 'power2.in', overwrite: true });
      });
    });
  }

  function toggle(b) {
    if (single) {
      if (on(b)) return; // 單選：已經選中的再按一次不取消（一定有一種對齊）
      items.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    } else {
      b.setAttribute('aria-pressed', String(!on(b)));
    }
    paint();
    if (!reduce && on(b)) gsap.fromTo(b.querySelectorAll('i'), { scale: 0.8 }, { scale: 1, duration: 0.4, ease: 'expo.out' }); // 按下去圖示彈一下（底下和底色裡的一起）
    onChange(single ? items.find(on).value : items.filter(on).map(x => x.value));
  }

  items.forEach(b => b.addEventListener('click', () => toggle(b)));
  paint(false);
  return { items, toggle: value => toggle(items.find(b => b.value === value)) };
}

// 預覽：套用粗體、斜體、底線、刪除線
const style = initToggleGroup(document.querySelector('[data-type="multiple"]'), values => {
  doc.classList.toggle('is-bold', values.includes('bold'));
  doc.classList.toggle('is-italic', values.includes('italic'));
  const deco = [values.includes('underline') && 'underline', values.includes('strike') && 'line-through'].filter(Boolean).join(' ') || 'none';
  [...doc.children].forEach(el => { el.style.textDecoration = deco; });
});
// 對齊：標題用 Flip 從舊位置滑到新位置；內文多行沒辦法滑，淡入一下就好
const align = initToggleGroup(document.querySelector('[data-type="single"]'), value => {
  const state = Flip.getState(title);
  doc.dataset.align = value;
  if (reduce) return;
  Flip.from(state, { duration: MOVE, ease: 'expo.out' });
  gsap.fromTo(text, { opacity: 0.3 }, { opacity: 1, duration: 0.4, ease: 'power1.out' });
});

// ── 工具列鍵盤：整排一個 Tab 位置（roving tabindex），←／→、Home／End 移動 ──
const toolbar = document.querySelector('.toolbar');
const all = [...toolbar.querySelectorAll('.tg-item')];
const setStop = b => all.forEach(x => { x.tabIndex = x === b ? 0 : -1; });
setStop(all[0]);
toolbar.addEventListener('focusin', e => { if (all.includes(e.target)) setStop(e.target); });
toolbar.addEventListener('keydown', e => {
  const i = all.indexOf(document.activeElement);
  const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key];
  if (i < 0 || to === undefined) return;
  e.preventDefault();
  all[(to + all.length) % all.length].focus();
});
// 快捷鍵：⌘／Ctrl＋B、I、U
addEventListener('keydown', e => {
  if (!(e.metaKey || e.ctrlKey)) return;
  const v = { b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase()];
  if (!v) return;
  e.preventDefault();
  style.toggle(v);
});

// #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
const demo = gsap.context(() => {
  if (reduce) return;
  gsap.delayedCall(0.6, () => style.toggle('bold'));
  gsap.delayedCall(1.0, () => style.toggle('italic'));     // 和 Bold 相鄰：底色連成一塊
  gsap.delayedCall(1.6, () => align.toggle('center'));     // 標題滑到中間
  gsap.delayedCall(2.3, () => style.toggle('underline'));  // 三顆連在一起
  gsap.delayedCall(3.6, () => style.toggle('italic'));     // 拿掉中間那顆：分成兩塊
});
// 只取消示範「排好的步驟」（一開始建立的 delayedCall）；步驟裡已經開始播的動畫讓它播完，
// 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
const demoSteps = demo.data.slice();
// 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
// #endregion demo
