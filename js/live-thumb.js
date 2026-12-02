// ═══════════════════════════════════════════════
// 縮圖「滑過才播放」：平常是靜態圖片，滑鼠停上去才放進真的練習（iframe）
// 作品頁的作品卡（js/works-page.js）和首頁「最近做的練習」輪播（js/home-story.js）共用
// 構圖規則和 tools/capture.html 截靜態縮圖的做法相同：
// 練習用 THUMB_VIEW 的大小渲染，量出「主要內容」的範圍，縮放到 FIT_W × FIT_H 安全框裡並置中
// ═══════════════════════════════════════════════
export const THUMB_VIEW = { w: 960, h: 600 };
const FIT_W = 0.82, FIT_H = 0.72;

// box：放 iframe 的外框（要有 data-id；data-fit 可以指定主要內容的選擇器）
export function fitThumb(box) {
  const frame = box.querySelector('iframe:not(.is-leaving)');
  if (!frame) return;
  const W = box.clientWidth, H = box.clientHeight;
  const base = W / THUMB_VIEW.w;
  let k = base, tx = 0, ty = 0;
  try {
    const doc = frame.contentDocument, win = frame.contentWindow;
    const els = box.dataset.fit ? doc.querySelectorAll(box.dataset.fit) : (doc.querySelector('main') || doc.body).children;
    let l = Infinity, tp = Infinity, r = -Infinity, b = -Infinity;
    for (const el of els) {
      const cs = win.getComputedStyle(el);
      if (cs.display === 'none' || cs.position === 'absolute' || cs.position === 'fixed') continue; // 跳過裝飾層、飛行物
      const rc = el.getBoundingClientRect();
      if (!rc.width || !rc.height) continue;
      l = Math.min(l, rc.left); tp = Math.min(tp, rc.top); r = Math.max(r, rc.right); b = Math.max(b, rc.bottom);
    }
    // 主要內容超出練習畫面的下緣（例如長的捲動練習）：先把練習捲到內容開頭再重新量
    if (b > THUMB_VIEW.h && !box.dataset.scrolled) {
      box.dataset.scrolled = '1';
      win.scrollTo(0, win.scrollY + tp - 24);
      win.ScrollTrigger?.update();
      return fitThumb(box);
    }
    if (r > l && b > tp) {
      k = Math.min(W * FIT_W / (r - l), H * FIT_H / (b - tp), base * 2); // 最多放大 2 倍，避免小圖示被放得過大
      tx = W / 2 - (l + r) / 2 * k;
      ty = H / 2 - (tp + b) / 2 * k;
    }
  } catch {}
  frame.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`;
}

const ro = new ResizeObserver(entries => entries.forEach(({ target }) => fitThumb(target)));

// 放進真的練習：載入完成、構圖算好之後才淡入（外框加 is-live），蓋在圖片上面
// before：iframe 要插在哪個元素前面（例如作品卡右下角的箭頭）
export function goLive(box, before = null) {
  if (box.querySelector('iframe:not(.is-leaving)')) return;
  const frame = document.createElement('iframe');
  delete box.dataset.scrolled; // 新的 iframe 從頂端開始，要重新判斷要不要捲
  frame.src = `works/${box.dataset.id}/index.html`;
  frame.tabIndex = -1;
  frame.title = '';
  frame.setAttribute('aria-hidden', 'true');
  box.insertBefore(frame, before);
  frame.addEventListener('load', () => {
    if (frame.classList.contains('is-leaving')) return; // 載入前就被換掉了
    fitThumb(box);
    frame.contentDocument?.fonts?.ready.then(() => fitThumb(box)); // 字體載入後尺寸會變，再算一次
    box.classList.add('is-live');
  });
  ro.observe(box);
}

// 移走：先淡出，再把 iframe 整個拿掉（釋放記憶體）
// 舊的 iframe 標成 is-leaving：馬上可以換下一個練習進來，不用等淡出
export function goStill(box) {
  const frames = box.querySelectorAll('iframe:not(.is-leaving)');
  if (!frames.length || box.dataset.noImage) return;
  box.classList.remove('is-live');
  ro.unobserve(box);
  frames.forEach(frame => {
    frame.classList.add('is-leaving');
    setTimeout(() => frame.remove(), 350);
  });
}
