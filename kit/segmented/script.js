// 分段控制：整組只有一塊藍色底色，量出選中那一格的位置和寬度，用 x、scaleX 滑過去（0.5 秒 expo 快出）
// 選項是原生 radio：←／→ 切換、一組只佔一個 Tab 位置、表單送出都是瀏覽器內建的，這段只聽 change 事件移動底色
//
// 用法：initSegmented(root, { onChange })；有 data-k-segmented 的會自動初始化
// radio 沒寫 name 時自動補一個不重複的（一頁放好幾組也不會互相影響）
// 回傳 { select(indexOrValue), get(), destroy() }；onChange(value, index) 在使用者或程式切換後呼叫
let kSegCount = 0;
function initSegmented(root, options = {}) {
  const opts = { ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const radios = [...root.querySelectorAll('input[type="radio"]')];
  const labels = radios.map(r => r.closest('label'));
  // 同一組 radio 要同一個 name 才會「多選一」；HTML 寫了就沿用
  const name = radios.find(r => r.name)?.name || `k-seg-${++kSegCount}`;
  radios.forEach(r => { r.name ||= name; });

  const pill = document.createElement('span');
  pill.className = 'k-seg-pill';
  pill.setAttribute('aria-hidden', 'true');
  root.prepend(pill);

  const index = () => radios.findIndex(r => r.checked);
  function movePill(animate = true) {
    const i = index();
    if (i < 0) return gsap.set(pill, { opacity: 0 }); // 一個都沒選：先不顯示底色
    const label = labels[i];
    const to = { x: label.offsetLeft, scaleX: label.offsetWidth / 100, opacity: 1 };
    if (!animate || reduce) gsap.set(pill, to);
    else gsap.to(pill, { ...to, duration: 0.5, ease: 'expo.out', overwrite: true });
  }

  const onChange = e => {
    const i = radios.indexOf(e.target);
    if (i < 0) return;
    movePill();
    opts.onChange?.(radios[i].value, i);
  };
  function select(which, animate = true) {
    const i = typeof which === 'number' ? which : radios.findIndex(r => r.value === which);
    if (!radios[i] || radios[i].checked) return;
    radios[i].checked = true; // 程式改 checked 不會觸發 change，自己移動、自己通知
    movePill(animate);
    opts.onChange?.(radios[i].value, i);
  }

  root.addEventListener('change', onChange);
  // 字體載入或寬度改變後，每一格的寬度會變：重新對準（不播動畫）
  const ro = new ResizeObserver(() => movePill(false));
  ro.observe(root);
  document.fonts.ready.then(() => movePill(false));
  movePill(false);

  return {
    select,
    get: () => radios[index()]?.value ?? null,
    destroy() { root.removeEventListener('change', onChange); ro.disconnect(); gsap.killTweensOf(pill); pill.remove(); }
  };
}

document.querySelectorAll('[data-k-segmented]').forEach(el => initSegmented(el));
