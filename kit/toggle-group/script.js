// 切換按鈕組（toggle group）：一排可以按下／放開的按鈕
// · multiple：每顆各自開關；藍色底色從中線往上下打開（clip-path，0.4 秒 expo 快出），收起 0.15 秒 power2.in
//   底色裡放一份白色的文字／圖示，跟著同一個 clip-path 露出來 → 文字顏色「被底色蓋到哪、就反白到哪」，不是一下子換色
//   相鄰兩顆都選中時，中間的縫也塗滿 → 連成一塊，縫的位置留一條淡淡的分隔線，還分得出是哪幾顆
// · single：一次只選一顆（例如對齊方式）；預設不能全部取消
// · 只補間「狀態有變」的那幾顆；整組只佔一個 Tab 位置（roving tabindex）
//
// 用法：initToggleGroup(root, { type, allowEmpty, onChange })；有 data-k-toggle-group 的會自動初始化
// data-type="multiple|single"、data-allow-empty 對應上面的選項；按鈕用 value 和 aria-pressed 表示狀態
// 回傳 { get(), set(valueOrValues), toggle(value), destroy() }；值改變時發出 k-toggle-change 事件（detail.value）並呼叫 onChange(value)
function initToggleGroup(root, options = {}) {
  const opts = { type: root.dataset.type || 'multiple', allowEmpty: 'allowEmpty' in root.dataset, ...options };
  const single = opts.type === 'single';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = [...root.querySelectorAll('button')];
  const made = [];
  const originals = items.map(b => b.innerHTML);
  items.forEach((b, i) => {
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'true' : 'false');
    // 內容包一層（文字節點沒辦法縮放），底色裡放一份一樣的內容（白色、讀屏看不到）
    const label = document.createElement('span');
    label.className = 'k-tg-label';
    label.append(...b.childNodes);
    b.append(label);
    const fill = document.createElement('span');
    fill.className = 'k-tg-fill';
    fill.setAttribute('aria-hidden', 'true');
    fill.append(label.cloneNode(true));
    b.prepend(fill); made.push(fill);
    if (i > 0) { const bridge = document.createElement('span'); bridge.className = 'k-tg-bridge'; b.prepend(bridge); made.push(bridge); }
  });
  const on = b => b.getAttribute('aria-pressed') === 'true';
  const get = () => (single ? items.find(on)?.value ?? null : items.filter(on).map(b => b.value));

  // 依每顆的狀態畫底色和橋：只動有變的
  const shown = new Map();
  function paint(animate = true) {
    items.forEach((b, i) => {
      const pairs = [[b.querySelector('.k-tg-fill'), on(b)], [b.querySelector('.k-tg-bridge'), i > 0 && on(b) && on(items[i - 1])]];
      pairs.forEach(([el, yes]) => {
        if (!el || shown.get(el) === yes) return;
        shown.set(el, yes);
        // 從中線往上下打開：補間 CSS 變數 --o（0 → 1），clip-path 由 CSS 用 calc 算（直接補間 clip-path 字串時，瀏覽器會把起點簡寫成兩個值，GSAP 對不上）
        if (!animate || reduce) return gsap.set(el, { '--o': yes ? 1 : 0 });
        gsap.to(el, yes ? { '--o': 1, duration: 0.4, ease: 'expo.out', overwrite: true } : { '--o': 0, duration: 0.15, ease: 'power2.in', overwrite: true });
      });
    });
  }
  function emit() {
    const value = get();
    root.dispatchEvent(new CustomEvent('k-toggle-change', { bubbles: true, detail: { value } }));
    opts.onChange?.(value);
  }

  function press(b) {
    if (!b || b.disabled) return;
    if (single) {
      if (on(b) && !opts.allowEmpty) return;
      const next = !on(b);
      items.forEach(x => x.setAttribute('aria-pressed', String(x === b && next)));
    } else {
      b.setAttribute('aria-pressed', String(!on(b)));
    }
    paint();
    if (!reduce && on(b)) gsap.fromTo(b.querySelectorAll('.k-tg-label'), { scale: 0.8 }, { scale: 1, duration: 0.4, ease: 'expo.out' }); // 底下和底色裡的內容一起彈一下
    emit();
  }
  function set(value) {
    const want = [].concat(value ?? []);
    items.forEach(b => b.setAttribute('aria-pressed', String(want.includes(b.value) && (!single || b.value === want[0]))));
    paint();
    emit();
  }

  // roving tabindex：整組一個 Tab 位置，停在選中的（沒有就第一顆）
  const setStop = b => items.forEach(x => { x.tabIndex = x === b ? 0 : -1; });
  setStop(items.find(on) || items[0]);
  const onClick = e => { const b = e.target.closest('button'); if (items.includes(b)) press(b); };
  const onFocus = e => { if (items.includes(e.target)) setStop(e.target); };
  const onKey = e => {
    const enabled = items.filter(b => !b.disabled);
    const i = enabled.indexOf(document.activeElement);
    if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: enabled.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    enabled[(to + enabled.length) % enabled.length].focus();
  };
  root.addEventListener('click', onClick);
  root.addEventListener('focusin', onFocus);
  root.addEventListener('keydown', onKey);
  paint(false);

  return {
    get, set,
    toggle: value => press(items.find(b => b.value === value)),
    destroy() {
      root.removeEventListener('click', onClick);
      root.removeEventListener('focusin', onFocus);
      root.removeEventListener('keydown', onKey);
      gsap.killTweensOf(made);
      made.forEach(el => el.remove());
      items.forEach((b, i) => { b.innerHTML = originals[i]; b.removeAttribute('tabindex'); });
    }
  };
}

document.querySelectorAll('[data-k-toggle-group]').forEach(el => initToggleGroup(el));
