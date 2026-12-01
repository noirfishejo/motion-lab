// 骨架屏：載入中每一條骨架有一道光從左掃到右；資料回來後骨架淡出、真實內容依序往上浮現（圖片 → 標題 → 內文）
// 光澤用 transform 移動一個亮帶（不補間 background-position：那會每一格重畫整塊背景）
// 每一條的出發時間依它在畫面上的位置錯開一點，整排看起來像同一道光由左上掃到右下
//
// 用法：initSkeleton(root, { revealAfter, onReveal, onReset })；有 data-k-skeleton 的會自動初始化
//   root（或 root 裡）帶 aria-busy="true" 的元素是「載入中的區塊」：一開始就是載入中；完成後拿掉 aria-busy
//   每個項目放一組 .k-skeleton（骨架）＋ .k-content（真實內容，hidden）
//   資料回來、內容填好之後呼叫 reveal()；要重新載入時呼叫 reset()
//   data-reveal-after="1.8"：幾秒後自動 reveal()（示範或固定時長用；真實資料不要設，自己呼叫 reveal()）
//   root 裡 data-k-reload 的按鈕會自動接上 reset()
// 回傳 { reveal(), reset(), destroy() }
// 需要：GSAP 核心
function initSkeleton(root, options = {}) {
  const opts = { revealAfter: Number(root.dataset.revealAfter ?? 0), ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const skeletons = [...root.querySelectorAll('.k-skeleton')];
  const contents = [...root.querySelectorAll('.k-content')];
  const bones = [...root.querySelectorAll('.k-bone')];
  // aria-busy 放在內容區塊上（不放在包含按鈕的外層：忙碌中的區塊，讀屏可能整塊跳過，按鈕也會被跳過）
  const region = root.hasAttribute('aria-busy') ? root : root.querySelector('[aria-busy]') ?? root;
  const reloadBtn = root.querySelector('[data-k-reload]');

  // 每一條骨架裡放一個光澤元素（程式產生，HTML 保持乾淨）
  const shines = bones.map(b => {
    const s = document.createElement('i');
    s.className = 'k-shine';
    b.append(s);
    return s;
  });

  let shimmer = null;
  let revealTl = null;
  let loading = false;
  let auto = null; // revealAfter 排好的自動 reveal

  function startShimmer() {
    shimmer?.kill();
    if (reduce) return; // 減少動態：骨架靜止，不掃光
    const box = root.getBoundingClientRect();
    shimmer = gsap.timeline({ repeat: -1, repeatDelay: 0.4 });
    shines.forEach(s => {
      const r = s.parentElement.getBoundingClientRect();
      // 越右下的越晚出發（最多晚 0.4 秒）
      const lag = ((r.left - box.left) / (box.width || 1) + (r.top - box.top) / (box.height || 1)) * 0.2;
      shimmer.fromTo(s, { xPercent: -100 }, { xPercent: 100, duration: 1.2, ease: 'none' }, lag);
    });
  }

  // 載入中：狀態先設好（aria-busy、內容藏起來），再開始掃光
  function reset() {
    loading = true;
    revealTl?.kill();
    auto?.kill();
    region.setAttribute('aria-busy', 'true');
    contents.forEach(c => { c.hidden = true; });
    gsap.set(skeletons, { autoAlpha: 1 });
    startShimmer();
    if (opts.revealAfter > 0) auto = gsap.delayedCall(opts.revealAfter, reveal);
    opts.onReset?.();
  }

  function reveal() {
    if (!loading) return;
    loading = false;
    auto?.kill();
    // 狀態當下就改：讀屏可以開始唸內容；動畫只是畫面上的交接
    region.removeAttribute('aria-busy');
    contents.forEach(c => { c.hidden = false; });
    opts.onReveal?.();
    if (reduce) { shimmer?.kill(); gsap.set(skeletons, { autoAlpha: 0 }); return; }
    // 骨架用 autoAlpha 淡出（結束時 visibility: hidden，但仍佔著位置，卡片高度不會跳）
    revealTl = gsap.timeline({ onComplete: () => shimmer?.kill() })
      .to(skeletons, { autoAlpha: 0, duration: 0.3, stagger: 0.1, ease: 'power1.out' })
      .fromTo(contents.flatMap(c => [...c.children]), { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'expo.out' }, 0.05);
  }

  if (region.getAttribute('aria-busy') === 'true') reset();
  else gsap.set(skeletons, { autoAlpha: 0 });
  reloadBtn?.addEventListener('click', reset);

  return {
    reveal, reset,
    destroy() { shimmer?.kill(); revealTl?.kill(); auto?.kill(); reloadBtn?.removeEventListener('click', reset); shines.forEach(s => s.remove()); }
  };
}

document.querySelectorAll('[data-k-skeleton]').forEach(el => initSkeleton(el));
