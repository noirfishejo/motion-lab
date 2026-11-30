// ═══════════════════════════════════════════════
// 收藏：存在這台裝置的瀏覽器（localStorage 的 favorites，練習 id 的陣列）
// 作品卡和作品頁的收藏按鈕、作品頁的「已收藏」篩選、匯出 zip 共用
// 改變時發出 favoriteschange 事件；其他分頁改了也會同步（storage 事件）
// ═══════════════════════════════════════════════
import { WORKS } from './works.js';

const KEY = 'favorites';
let cache = null;

export function getFavorites() {
  if (cache) return cache;
  let ids = [];
  try { ids = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
  // 已刪除或隱藏的練習不算
  const known = new Set(WORKS.map(w => w.id));
  cache = Array.isArray(ids) ? ids.filter(id => known.has(id)) : [];
  return cache;
}

export function isFavorite(id) { return getFavorites().includes(id); }

// 切換收藏；回傳切換後是不是收藏中
export function toggleFavorite(id) {
  const ids = getFavorites();
  const on = !ids.includes(id);
  cache = on ? [...ids, id] : ids.filter(x => x !== id);
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch {}
  document.dispatchEvent(new CustomEvent('favoriteschange', { detail: { id, on } }));
  return on;
}

addEventListener('storage', e => {
  if (e.key !== KEY) return;
  cache = null;
  document.dispatchEvent(new CustomEvent('favoriteschange', { detail: {} }));
});

// 複製、匯出用：拿掉練習裡標成 demo 的段落（載入後自己播一次的示範，貼到自己的專案不需要）
export const stripDemo = js => js.replace(/[ \t]*\/\/ #region demo[\s\S]*?\/\/ #endregion demo[^\n]*\n?/g, '').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';

// ── 匯出 zip：每個練習一個資料夾（index.html／style.css／script.js，拿掉自動示範），加一頁目錄 ──
// JSZip 匯出時才從 CDN 載入（平常用不到，不拖慢頁面）
const JSZIP = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
function loadJsZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  return new Promise((resolve, reject) => {
    const s = Object.assign(document.createElement('script'), { src: JSZIP, onload: () => resolve(window.JSZip), onerror: reject });
    document.head.append(s);
  });
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// works：要匯出的練習（WORKS 裡的物件）；pick：取目前語言的文字；labels：目錄頁的文字
export async function exportZip(works, { pick, lang, labels }) {
  const JSZip = await loadJsZip();
  const zip = new JSZip();
  const root = zip.folder('motion-lab-favorites');
  await Promise.all(works.map(async w => {
    const [html, css, js] = await Promise.all(['index.html', 'style.css', 'script.js'].map(f =>
      fetch(`works/${w.id}/${f}`).then(r => { if (!r.ok) throw new Error(f); return r.text(); })));
    const dir = root.folder(w.id);
    dir.file('index.html', html);
    dir.file('style.css', css);
    dir.file('script.js', stripDemo(js));
  }));
  // 目錄頁：直接打開 zip 裡的 index.html 就能點進各個練習
  root.file('index.html', `<!doctype html>
<html lang="${lang === 'en' ? 'en' : 'zh-Hant'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(labels.title)}</title>
  <style>
    body { margin: 0; padding: 48px 24px; background: #0B0D10; color: #F0F0F0; font: 16px/1.6 "Inter Tight", "Noto Sans TC", system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
    main { max-width: 760px; margin: 0 auto; }
    h1 { font-weight: 500; font-size: 32px; margin: 0 0 8px; }
    p { color: #8F8C85; margin: 0 0 32px; }
    ol { list-style: none; padding: 0; margin: 0; border-top: 1px solid #23262B; }
    li { border-bottom: 1px solid #23262B; padding: 16px 0; }
    a { color: #F0F0F0; font-weight: 500; text-decoration: none; }
    a:hover, a:focus-visible { color: #6E83FF; }
    small { display: block; color: #8F8C85; font: 12px/1.8 ui-monospace, monospace; }
  </style>
</head>
<body>
  <main>
    <h1>${esc(labels.title)}</h1>
    <p>${esc(labels.intro)}</p>
    <ol>
${works.map(w => `      <li><a href="${w.id}/index.html">${esc(pick(w.title))}</a><small>${esc(w.tech)} · ${w.id}/</small></li>`).join('\n')}
    </ol>
  </main>
</body>
</html>
`);
  const blob = await zip.generateAsync({ type: 'blob' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'motion-lab-favorites.zip' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
