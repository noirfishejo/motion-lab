// 文字局部反白（text invert）：底色移動時，文字顏色跟著「底色的邊界」一起換，不是整個字一下子變白
// 做法：元素裡疊一份一樣的內容（.k-ti-ink：同一個 class、同樣大小、藍底白字、aria-hidden、inert），
// 用 clip-path 只露出底色該在的範圍；露出範圍的左右邊是元素上的 CSS 變數 --k-ti-l、--k-ti-r（px），GSAP 補間這兩個數字
// （不直接補間 clip-path 字串：瀏覽器會把 inset 的起點簡寫，GSAP 對不上會跳）
// 原本的內容改了（數字、語言）會自動重做疊上去的那份（MutationObserver，下一格畫面才做一次）
// · follow：底色 0.5 秒 expo 快出滑到選中的項目；滑過中間的項目時，它會半邊反白
// · progress：底色從左邊長到目前的值（補間交給呼叫的人，或 setValue(v, { duration })）
// · hover：滑過從左擦進來 0.45 秒 expo 快出，離開往右擦出去 0.36 秒 power2.in（方向一致，像一道光掃過去）
//
// 用法：initTextInvert(root, { mode, target, inset, value })；有 data-k-text-invert 的會自動初始化
// data-mode="follow|progress|hover"、data-target（follow 的選中條件）、data-inset（底色上下內縮 px）、data-value（progress 的 0～100）
// 回傳 { update(animate), setValue(v, { duration }), wipeIn(), wipeOut(), refresh(), destroy() }
// 疊上去的那份在元素裡面、class 一樣，但沒有 id、role、aria-*、data-*；頁面要找按鈕時用這些屬性找（例如 button[data-topic]），
// 只用 tag 或 class（.chip）會連複製的那份一起找到。可以左右捲動的容器也可以用（例如手機上的篩選列）
function initTextInvert(root, options = {}) {
  const opts = {
    mode: root.dataset.mode || 'follow',
    target: root.dataset.target || '[aria-pressed="true"], [aria-selected="true"], [aria-checked="true"], [aria-current]:not([aria-current="false"]), input:checked',
    inset: parseFloat(root.dataset.inset) || 0,
    value: parseFloat(root.dataset.value) || 0,
    ...options
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wasStatic = getComputedStyle(root).position === 'static';
  if (wasStatic) root.style.position = 'relative';
  root.style.setProperty('--k-ti-y', `${opts.inset}px`);

  // ── 疊上去的那份：用 span（按鈕裡不能再放按鈕），class 一樣 → 版面一樣 ──
  const ink = document.createElement('span');
  ink.className = `${root.className} k-ti-ink`.trim();
  ink.setAttribute('aria-hidden', 'true');
  ink.inert = true;
  function refresh() {
    observer.disconnect();
    const copy = [...root.childNodes].filter(n => n !== ink).map(n => n.cloneNode(true));
    const holder = document.createDocumentFragment();
    holder.append(...copy);
    // 複製出來的不能和原本的打架：拿掉 id、name、for（radio 同名會搶走選中）、自動初始化的屬性
    holder.querySelectorAll('[id], [name], [for], [tabindex], input, button, a').forEach(el => {
      el.removeAttribute('id'); el.removeAttribute('name'); el.removeAttribute('for');
      // 不設 disabled（會套到 :disabled 的樣式、版面變得不一樣）：整份是 inert，點不到也 Tab 不到；沒有 name 也不會跟著表單送出
      el.setAttribute('tabindex', '-1');
    });
    // role、aria-*、data-* 也拿掉：頁面上用 [role="tab"]、[data-…] 找按鈕時才不會找到複製的那份
    holder.querySelectorAll('*').forEach(el => [...el.attributes].forEach(a => { if (a.name === 'role' || /^(aria|data)-/.test(a.name)) el.removeAttribute(a.name); }));
    ink.replaceChildren(holder);
    if (!ink.isConnected) root.append(ink);
    layout();
    observe();
  }
  // 和元素的外框完全疊在一起：absolute 是從框線裡面算，所以往外移一個框線寬
  // 可以左右捲動的容器（例如手機上的篩選列）：疊上去的那份寬度是整排內容的寬度，跟著內容一起捲
  function layout() {
    const width = Math.max(root.offsetWidth, root.scrollWidth + root.offsetWidth - root.clientWidth);
    Object.assign(ink.style, { top: `${-root.clientTop}px`, left: `${-root.clientLeft}px`, width: `${width}px`, height: `${root.offsetHeight}px` });
  }
  let queued = false;
  const observer = new MutationObserver(records => {
    if (records.every(r => ink.contains(r.target))) return;
    if (records.some(r => r.type === 'attributes') && opts.mode === 'follow') requestAnimationFrame(() => update());
    if (records.some(r => r.type !== 'attributes') && !queued) {
      queued = true;
      requestAnimationFrame(() => { queued = false; refresh(); if (opts.mode === 'follow') update(false); });
    }
  });
  const observe = () => observer.observe(root, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ['aria-pressed', 'aria-selected', 'aria-checked', 'aria-current']
  });

  // ── 露出範圍：state 是 px，補間 state、每一格寫回 CSS 變數 ──
  const state = { l: 0, r: 0 };
  const paint = () => { root.style.setProperty('--k-ti-l', state.l); root.style.setProperty('--k-ti-r', state.r); };
  function moveTo(l, r, { animate = true, duration = 0.5, ease = 'expo.out' } = {}) {
    if (!animate || reduce) { gsap.killTweensOf(state); Object.assign(state, { l, r }); return paint(); }
    gsap.to(state, { l, r, duration, ease, overwrite: true, onUpdate: paint });
  }

  // follow：找選中的項目（radio 用它所在的 label），量它相對元素外框的位置
  function update(animate = true) {
    if (opts.mode === 'progress') return setValue(value, { duration: 0 });
    if (opts.mode !== 'follow') return;
    let item = [...root.querySelectorAll(opts.target)].find(el => !ink.contains(el));
    if (item?.matches('input')) item = item.closest('label') || item.parentElement;
    if (!item) return moveTo(state.l, state.l, { animate });
    const box = root.getBoundingClientRect(), rect = item.getBoundingClientRect();
    const x = root.scrollLeft - box.left; // 可以捲動時，位置從內容的最左邊算
    moveTo(rect.left + x, rect.right + x, { animate });
  }

  // progress：0～100；duration 0 就直接設（呼叫的人自己補間時用這個）
  let value = opts.value;
  function setValue(v, { duration = 0, ease = 'power1.out' } = {}) {
    value = Math.min(100, Math.max(0, v));
    moveTo(0, root.offsetWidth * value / 100, { animate: duration > 0, duration, ease });
  }

  // hover：進來從左擦進來；上一次正在往右擦出去（左邊已經離開 0）就從頭開始，不然從目前的位置接著擦
  function wipeIn() {
    const w = root.offsetWidth;
    if (state.l > 0) moveTo(0, 0, { animate: false });
    moveTo(0, w, { duration: 0.45 });
  }
  function wipeOut() { moveTo(root.offsetWidth, root.offsetWidth, { duration: 0.36, ease: 'power2.in' }); }
  const onEnter = () => wipeIn();
  const onLeave = () => wipeOut();
  const onFocus = () => { if (root.matches(':focus-visible')) wipeIn(); };
  const onChange = () => requestAnimationFrame(() => update());
  if (opts.mode === 'hover') {
    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('focus', onFocus);
    root.addEventListener('blur', onLeave);
  }
  if (opts.mode === 'follow') root.addEventListener('change', onChange);

  const resize = new ResizeObserver(() => { layout(); update(false); });
  refresh();
  update(false);
  resize.observe(root);
  document.fonts?.ready.then(() => { layout(); update(false); });

  return {
    update, setValue, wipeIn, wipeOut, refresh,
    destroy() {
      observer.disconnect(); resize.disconnect();
      gsap.killTweensOf(state);
      root.removeEventListener('pointerenter', onEnter);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('focus', onFocus);
      root.removeEventListener('blur', onLeave);
      root.removeEventListener('change', onChange);
      ink.remove();
      ['--k-ti-l', '--k-ti-r', '--k-ti-y'].forEach(p => root.style.removeProperty(p));
      if (wasStatic) root.style.removeProperty('position');
    }
  };
}

const kTextInvert = new Map();
document.querySelectorAll('[data-k-text-invert]').forEach(el => kTextInvert.set(el, initTextInvert(el)));

// ── 示範：「Upload again」重新跑一次進度；百分比文字自己更新，疊上去的那份會自動跟著換 ──
document.querySelectorAll('.k-ti-card').forEach(card => {
  const bar = card.querySelector('.k-ti-bar');
  const ctl = kTextInvert.get(bar);
  const pct = bar.querySelector('.k-ti-pct');
  const p = { v: 0 };
  const render = () => {
    const n = Math.round(p.v);
    pct.textContent = `${n}%`;
    bar.setAttribute('aria-valuenow', n);
    ctl.setValue(p.v);
  };
  const run = () => {
    // 進度本身是資訊：減少動態時也要往前走，只是改成一格一格跳（steps）
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.killTweensOf(p);
    p.v = 0; render();
    gsap.to(p, { v: 100, duration: 2.6, ease: reduce ? 'steps(10)' : 'power1.inOut', onUpdate: render });
  };
  card.querySelector('.k-ti-link').addEventListener('click', run);
  gsap.delayedCall(0.4, run);
});
