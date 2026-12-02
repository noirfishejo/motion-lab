// ═══════════════════════════════════════════════
// 全站互動：把練習裡的動效用在網站本身
// · 游標跟隨方塊（練習 09 的 quickTo）
// · 磁吸按鈕（練習 09）
// · 滑動底線（練習 15）：首頁篩選列、作品頁的 HTML／CSS／JS 分頁
// · Toast 通知、提示框：直接用動態元件包的 kit/toast、kit/tooltip（練習 14、31）
// 全部在「減少動態」時關閉或改成直接顯示
// ═══════════════════════════════════════════════
import { t } from './i18n.js';

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

// ── 自訂游標 ─────────────────────────────────────
// 取代系統游標（有滑鼠的裝置才啟用；觸控、減少動態時維持系統游標）。只有一個方塊：
// · 平常：8px 品牌方塊，用 quickTo 稍微落後滑鼠一點點，移動起來比較滑順
// · 移到可以點的東西上：方塊放大成外框，把它框起來
// · 移到作品卡上：變成實心方塊，裡面是「眼睛」圖示（看作品）
// · 預覽、程式碼、輸入框：換回系統游標（打字需要文字游標；iframe 裡也收不到滑鼠位置）
// · 頁首的游標按鈕可以整個改回系統游標（記住設定）
const LAG = 0.16; // 方塊追上滑鼠要幾秒：0 是完全貼著，越大越滑順但越不精準（建議 0.1～0.25）

// 頁首的游標開關（js/header.js）：選了「系統游標」就記在 localStorage，並發出 cursorchange 讓這裡即時切換
// （系統把游標放大的人看不清楚 8px 方塊；瀏覽器偵測不到系統的游標大小設定，只能讓使用者自己選）
export const customCursorAvailable = () => !!window.gsap && !reduce() && finePointer();
export function prefersSystemCursor() {
  try { return localStorage.getItem('cursor') === 'system'; } catch { return false; }
}

export function initCursor() {
  if (!customCursorAvailable()) return;
  const root = document.documentElement;
  let el = null, on = false;

  const setState = target => {
    const native = !!target.closest('iframe, .CodeMirror, input, textarea, select, .preview-frame');
    const card = !native && !!target.closest('.work-card, .carousel-stage'); // 作品卡、首頁輪播的縮圖：實心方塊＋眼睛
    const link = !native && !card && !!target.closest('a, button, [role="tab"], [role="switch"], [role="option"], label, summary');
    root.classList.toggle('cursor-native', native);
    el.classList.toggle('is-hidden', native);
    el.classList.toggle('is-card', card);
    el.classList.toggle('is-link', link);
  };

  // 第一次啟用才建立方塊和監聽；之後切換只開關 on
  const build = () => {
    el = document.createElement('div');
    el.className = 'cursor';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i class="ph-light ph-eye"></i>';
    document.body.append(el);
    const moveX = gsap.quickTo(el, 'x', { duration: LAG, ease: 'power3.out' });
    const moveY = gsap.quickTo(el, 'y', { duration: LAG, ease: 'power3.out' });
    let first = true;
    document.addEventListener('pointermove', e => {
      if (!on || e.pointerType !== 'mouse') return;
      if (first) { gsap.set(el, { x: e.clientX, y: e.clientY }); first = false; }
      moveX(e.clientX);
      moveY(e.clientY);
      el.classList.add('is-visible');
      setState(e.target);
    }, { passive: true });
    // 游標離開視窗，或移進 iframe（之後就收不到移動事件了）時藏起來
    document.addEventListener('pointerout', e => { if (!e.relatedTarget || e.relatedTarget.tagName === 'IFRAME') el.classList.remove('is-visible'); });
    document.addEventListener('pointerdown', () => on && gsap.to(el, { scale: 0.8, duration: 0.15, ease: 'power2.out' }));
    document.addEventListener('pointerup', () => on && gsap.to(el, { scale: 1, duration: 0.5, ease: 'expo.out' }));
  };
  const enable = () => {
    if (!el) build();
    on = true;
    root.classList.add('has-cursor'); // CSS：這時才把系統游標藏起來
  };
  const disable = () => {
    on = false;
    root.classList.remove('has-cursor', 'cursor-native');
    el?.classList.remove('is-visible');
  };
  if (!prefersSystemCursor()) enable();
  document.addEventListener('cursorchange', () => (prefersSystemCursor() ? disable() : enable()));
}

// ── 提示框（data-tip）、Toast 通知（頁首的指令面板也是，見 header.js）：直接用動態元件包的版本 ─────────
// kit/tooltip、kit/toast、kit/command 是唯一的來源（程式＋樣式），網站和元件包共用，規範只維護一份；
// 這裡只負責把那兩個檔案載進來，網站上的層級、位置在 css/base.css 調整
const kitLoads = {};
export function loadKit(name) {
  return kitLoads[name] ??= new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `kit/${name}/style.css` });
    const script = Object.assign(document.createElement('script'), { src: `kit/${name}/script.js`, onload: resolve, onerror: reject });
    document.head.append(link, script);
  });
}

// 整頁共用一組提示框：事件掛在 <html> 上，之後才產生的按鈕也有提示；網站上預設放在按鈕下方（頁首按鈕上面沒有空間）
export function initTooltips() {
  if (!window.gsap) return;
  loadKit('tooltip').then(() => window.initTooltips(document.documentElement, { side: 'bottom', edge: 12 })).catch(() => {});
}

// ── 磁吸按鈕 ─────────────────────────────────────
const STRENGTH = 0.3; // 按鈕跟著游標移動的比例（練習 09 用 0.4，網站上收斂一點）

// 按鈕本身（格子）不動，被吸過去的是裡面的圖示或文字：頁首的按鈕是一格一格的，格子跟著跑會破壞尺規
export function magnetic(selector) {
  if (!window.gsap || reduce() || !finePointer()) return;
  document.querySelectorAll(selector).forEach(btn => {
    if (!btn.firstElementChild) btn.innerHTML = `<span>${btn.textContent}</span>`; // 只有文字的按鈕（中／EN）：包一層才有東西可以移動
    const inner = btn.firstElementChild;
    const mx = gsap.quickTo(inner, 'x', { duration: 0.5, ease: 'expo.out' });
    const my = gsap.quickTo(inner, 'y', { duration: 0.5, ease: 'expo.out' });
    // 中心點在進來時量一次（扣掉按鈕目前被吸走的位移）：移動時不再每次讀版面，也不會因為按鈕自己在動而越吸越偏
    let cx = 0, cy = 0;
    btn.addEventListener('pointerenter', () => {
      const r = btn.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
    });
    btn.addEventListener('pointermove', e => {
      mx((e.clientX - cx) * STRENGTH);
      my((e.clientY - cy) * STRENGTH);
    });
    btn.addEventListener('pointerleave', () => gsap.to(inner, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.45)' }));
  });
}

// ── 滑動底線 ─────────────────────────────────────
// 整排只有一條底線，量出選中項目的位置和寬度，用 x 和 scaleX 滑過去（練習 15 的做法）
// inset：底線左右各內縮多少，對齊文字而不是整顆按鈕
export function slidingIndicator(container, isActive, inset = 0) {
  const line = document.createElement('span');
  line.className = 'slide-line';
  line.setAttribute('aria-hidden', 'true');
  container.append(line);
  const BASE = 100; // CSS 裡底線本身的寬度

  const update = (animate = true) => {
    const item = [...container.querySelectorAll('button')].find(isActive);
    if (!item) return;
    const to = { x: item.offsetLeft + inset, scaleX: (item.offsetWidth - inset * 2) / BASE };
    if (!animate || !window.gsap || reduce()) {
      if (window.gsap) gsap.set(line, to);
      else line.style.transform = `translateX(${to.x}px) scaleX(${to.scaleX})`;
    } else {
      gsap.to(line, { ...to, duration: 0.5, ease: 'expo.out', overwrite: true });
    }
  };
  update(false);
  document.fonts?.ready.then(() => update(false));
  new ResizeObserver(() => update(false)).observe(container);
  return update;
}

// Toast：右下角一疊；stack 是 role="status"，讀屏會唸出通知（不搶焦點），各頁不用另外再唸一次
let toaster, stack;
const toastReady = window.gsap ? loadKit('toast').then(() => {
  stack = Object.assign(document.createElement('ol'), { className: 'k-toasts' }); // 先放好：live region 要先在頁面上，第一則才唸得出來
  stack.setAttribute('role', 'status');
  stack.setAttribute('aria-live', 'polite');
  document.body.append(stack);
}).catch(() => {}) : Promise.resolve();

// media：{ image, detail, alt } → 通知上方多一張圖（例如分享連結的分享圖），下面一行小字（網址）；圖要看一下，所以停久一點
export function toast(message, type = 'success', media) {
  toastReady.then(() => {
    if (!stack) return;
    toaster ??= window.createToaster(stack, { closeLabel: t('toast.dismiss') }); // 第一次用到才建：這時語系已經載好
    toaster.show(message, type, media || {});
  });
}

// ── 複製文字（作品頁、Ease 實驗室共用） ─────────────
// 手機用區網網址（http://192.168…）開啟時不是安全環境，沒有 navigator.clipboard，改用舊的 execCommand 方法
export async function copyText(text) {
  // 有新的剪貼簿 API 先用它；權限被擋（例如嵌在其他程式裡的瀏覽器）時改用下面的舊方法
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(text); return; } catch {}
  }
  const area = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  if (!ok) throw new Error('copy failed');
}

// ── 複製按鈕（作品頁、元件包、Ease 實驗室共用）：直接用元件包的 kit/copy-button ─────────
// 按下後圖示（和文字）往上捲成勾、停 1.6 秒再捲回來，結果在按鈕上原地顯示，不另外跳 Toast
// btn：原本的 .btn（裡面是 <i> 圖示＋<span> 文字，或只有圖示）；getText 可以回傳 Promise
// what()：讀屏唸「已複製 ○○」用（announce: false：成功時另外有 Toast 會唸，這裡就不唸）；回傳 { setLabel(text) }，例如「複製 JS」跟著分頁換字
export function copyButton(btn, { getText, what = () => '', onCopy, announce = true } = {}) {
  const span = btn.querySelector('span');
  btn.classList.add('copy-btn');
  const icon = (btn.querySelector('i')?.className.match(/ph-(?!light\b)([\w-]+)/) || [])[1] || 'copy';
  const fallback = { setLabel: text => { if (span) span.textContent = text; } };
  if (!window.gsap) { // 沒有 GSAP（CDN 載入失敗）：照舊用 Toast
    btn.addEventListener('click', async () => {
      try { const s = await getText(); if (!s.trim()) throw new Error('empty'); await copyText(s); toast(t('work.copiedStatus', { what: what() })); onCopy?.(true); }
      catch { toast(t('work.copyFailed'), 'error'); onCopy?.(false); }
    });
    return Promise.resolve(fallback);
  }
  return loadKit('copy-button').then(() => window.initCopyButton(btn, {
    getText, icon, label: span?.textContent || undefined,
    doneLabel: t('copy.done'), failLabel: t('copy.failed'),
    doneMessage: announce ? () => t('work.copiedStatus', { what: what() }) : '', failMessage: t('work.copyFailed'),
    onCopy
  })).catch(() => fallback);
}

// ── 頁面進場（動態規範、Ease 實驗室）：和作品頁相同的做法 ─────────
// 標題、左側欄先從下面浮上來（依序）；右邊的面板捲進畫面時一批一批浮出來
// 播完清掉 transform：側欄是 sticky，留著 transform 會影響定位
export function pageReveal() {
  if (!window.gsap || reduce()) return;
  const done = { clearProps: 'transform,opacity' };
  // 起點現在就設好（paused 的 timeline 裡的 from 會立刻套用起點），等初始化的長畫格過去才播（見 afterSettle）
  const head = gsap.timeline({ paused: true }).from('.page-head, .side-panel', { opacity: 0, y: 32, duration: 1, stagger: 0.08, ease: 'expo.out', ...done });
  const panels = [...document.querySelectorAll('.page-main > .panel')];
  gsap.set(panels, { opacity: 0, y: 56 });
  afterSettle(() => {
    head.play();
    if (!window.ScrollTrigger) { gsap.to(panels, { opacity: 1, y: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out', ...done }); return; }
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.batch(panels, {
      start: 'top 92%', once: true,
      onEnter: batch => gsap.to(batch, { opacity: 1, y: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out', ...done })
    });
  });
}

// ── 進場等「初始化的長畫格」過去才開始 ─────────
// 頁面程式剛跑完（讀語系、產生內容、建立元件）的那一格常常卡 50～100ms；
// 進場用 expo.out，前 0.15 秒就走完大半的位移，剛好被卡住的幾格吃掉，看起來像「頓一下就直接出現」（2026-12-01 逐格量到）
// 做法：起點當下就設好（不會先閃出完整畫面），兩個畫格之後才開始播
export function afterSettle(fn) {
  requestAnimationFrame(() => requestAnimationFrame(fn));
}
