// ═══════════════════════════════════════════════
// 管理頁（manage.html）：不用透過 AI，自己決定哪些練習要在網站上顯示
// · 只在自己電腦上用：要用 tools/serve.py 開、網址是 localhost；其他情況只顯示說明
// · 列出所有練習（包含已隱藏的，資料從 serve.py 的 /api/works 讀 meta.json）
// · 切換「顯示」會馬上寫回 works/<練習>/meta.json 的 hidden 欄位，serve.py 同時重新產生列表資料
//   → 網站上其他頁重新整理就看得到；改完用 GitHub Desktop 推送，線上的網站才會跟著變
// ═══════════════════════════════════════════════
import { initI18n, t, pick } from './i18n.js';
import { searchText, matches } from './works.js';
import { initHeader } from './header.js';
import { initSmooth } from './smooth.js';
import { initCursor, initTooltips, magnetic, toast, slidingIndicator, pageReveal } from './interactions.js';
import { addClearButton, renderEmpty, stopEmpty } from './search.js';

const API = { headers: { 'X-Motion-Lab': 'manage' } };   // serve.py 只接受帶這個標頭的本機請求
const TRAVEL = 14;   // 開關滑塊移動距離：軌道內寬 30 − 左右各 2 − 滑塊 12（和作品頁 Markers 開關相同）
const FILTERS = ['all', 'shown', 'hidden'];

const list = document.getElementById('manageList');
const empty = document.getElementById('manageEmpty');
const search = document.getElementById('manageSearch');
const filterBox = document.getElementById('manageFilter');
const status = document.getElementById('manageStatus');

let works = [];
let filter = 'all';
const changed = new Set();   // 這次打開頁面後改過的練習（提醒推送用）
let lastAction = '';         // 剛剛做了什麼（寫進 role=status，讀屏軟體才會唸；Toast 是 aria-hidden）

await initI18n();
initHeader();
initSmooth();
initCursor();
initTooltips();
magnetic('.site-header .icon-toggle');
document.title = `${t('manage.title')}${t('site.titleSep')}Motion Lab`;

const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
try {
  if (!LOCAL) throw new Error('remote');
  const res = await fetch('api/works', API);
  if (!res.ok) throw new Error('api');
  works = (await res.json()).reverse();   // 最新的在最上面（和作品頁預設排序一致）
  setup();
} catch (e) {
  // 線上網站（GitHub Pages）或用手機開：沒有伺服器可以寫檔；本機但 serve.py 是舊的（沒重開）：讀不到 API
  document.getElementById('manageOff').hidden = false;
  document.getElementById('manageOffText').textContent = t(e.message === 'remote' ? 'manage.off.remote' : 'manage.off.server');
}
pageReveal();

function setup() {
  document.getElementById('manageBody').hidden = false;
  addClearButton(search, render);
  search.addEventListener('input', render);
  renderFilters();
  renderRows();
  render();
}

// ── 篩選：全部／顯示中／已隱藏，數字跟著搜尋重算 ──
function renderFilters() {
  filterBox.innerHTML = FILTERS.map(f => `
    <button type="button" role="radio" class="manage-filter-btn" data-filter="${f}" aria-checked="${f === filter}">
      <span>${t(`manage.filter.${f}`)}</span><sup><span class="visually-hidden">, </span><span data-count></span></sup>
    </button>`).join('');
  const move = slidingIndicator(filterBox, b => b.getAttribute('aria-checked') === 'true');
  filterBox.addEventListener('click', e => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    filter = btn.dataset.filter;
    filterBox.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-checked', b === btn));
    move?.();
    render();
  });
  // 方向鍵切換（radiogroup 的鍵盤慣例）
  filterBox.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = filterBox.querySelectorAll('[data-filter]')[(FILTERS.indexOf(filter) + step + FILTERS.length) % FILTERS.length];
    next.click();
    next.focus();
  });
}

// ── 每個練習一列：縮圖、名稱、分類與日期、開啟、顯示開關 ──
function renderRows() {
  const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  list.innerHTML = works.map(w => `
    <li class="manage-row" data-id="${w.id}">
      <img class="manage-thumb" src="works/${w.id}/thumb-${theme}.jpg" alt="" width="1200" height="750" loading="lazy" decoding="async">
      <div class="manage-name">
        <span class="manage-short">${esc(pick(w.short || w.title))}</span>
        <span class="manage-title">${esc(pick(w.title))}</span>
      </div>
      <div class="manage-meta">
        <span>${t(`topic.${w.topic}`)}</span>
        <span>${w.date.replaceAll('-', '.')}</span>
        <span class="manage-tech">${esc(w.tech)}</span>
      </div>
      <a class="btn btn-icon btn-sm manage-open" data-open aria-label="${esc(t('manage.open', { name: pick(w.short || w.title) }))}" data-tip="${esc(t('manage.openTip'))}">
        <i class="ph-light ph-arrow-square-out" aria-hidden="true"></i>
      </a>
      <button class="switch manage-switch" type="button" role="switch" aria-label="${esc(t('manage.show', { name: pick(w.short || w.title) }))}">
        <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
        <span class="manage-switch-text" aria-hidden="true"></span>
      </button>
    </li>`).join('');
  list.querySelectorAll('.manage-row').forEach(row => {
    const w = works.find(x => x.id === row.dataset.id);
    paint(row, w, false);
    row.querySelector('.manage-switch').addEventListener('click', () => toggle(row, w));
  });
  // 換配色時縮圖跟著換
  document.addEventListener('themechange', () => list.querySelectorAll('.manage-row').forEach(row => {
    const light = document.documentElement.dataset.theme === 'light';
    row.querySelector('.manage-thumb').src = `works/${row.dataset.id}/thumb-${light ? 'light' : 'dark'}.jpg`;
  }));
}

// 把一列畫成目前的狀態：開關位置、文字、隱藏時整列變淡、「開啟」連結
// （隱藏的練習不在網站列表裡，作品頁打不開，改成直接開練習本身）
function paint(row, w, animate = true) {
  const shown = !w.hidden;
  row.classList.toggle('is-hidden', !shown);
  const sw = row.querySelector('.manage-switch');
  sw.setAttribute('aria-checked', shown);
  sw.querySelector('.manage-switch-text').textContent = t(shown ? 'manage.state.shown' : 'manage.state.hidden');
  row.querySelector('[data-open]').href = shown ? `work.html?id=${w.id}` : `works/${w.id}/index.html`;
  const thumb = sw.querySelector('.switch-thumb');
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { gsap.set(thumb, { x: shown ? TRAVEL : 0 }); return; }
  // 滑塊滑過去途中被拉長再縮回（作品頁 Markers 開關的做法）
  gsap.to(thumb, { x: shown ? TRAVEL : 0, duration: 0.45, ease: 'expo.out', overwrite: true });
  gsap.fromTo(thumb, { scaleX: 1.5, transformOrigin: shown ? '0% 50%' : '100% 50%' }, { scaleX: 1, duration: 0.4, ease: 'expo.out' });
}

// ── 切換：先改畫面（感覺馬上有反應），寫檔失敗再改回來 ──
async function toggle(row, w) {
  const sw = row.querySelector('.manage-switch');
  if (sw.getAttribute('aria-busy') === 'true') return;
  const hidden = !w.hidden;
  w.hidden = hidden;
  paint(row, w);
  sw.setAttribute('aria-busy', 'true');
  try {
    const res = await fetch(`api/works/${w.id}/hidden`, {
      method: 'POST', headers: { ...API.headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ hidden })
    });
    if (!res.ok) throw new Error(res.status);
    changed.has(w.id) ? changed.delete(w.id) : changed.add(w.id);   // 切回原狀等於沒改
    lastAction = t(hidden ? 'manage.toast.hidden' : 'manage.toast.shown', { name: pick(w.short || w.title) });
    toast(lastAction);
  } catch {
    w.hidden = !hidden;
    paint(row, w);
    lastAction = t('manage.toast.error');
    toast(lastAction, 'error');
  } finally {
    sw.removeAttribute('aria-busy');
    // 在「顯示中／已隱藏」篩選下切換：這一列不會馬上消失（免得點完就不見、找不到剛剛點的），只更新數字和提示
    render(false);
  }
}

// ── 依篩選、搜尋顯示列；refilter = false 時只更新數字和提示，不藏列 ──
function render(refilter = true) {
  const q = search.value;
  const hit = w => matches(searchText(w, t(`topic.${w.topic}`)), q);
  const pass = { all: () => true, shown: w => !w.hidden, hidden: w => !!w.hidden };
  FILTERS.forEach(f => {
    filterBox.querySelector(`[data-filter="${f}"] [data-count]`).textContent = works.filter(w => pass[f](w) && hit(w)).length;
  });
  if (refilter) {
    let n = 0;
    list.querySelectorAll('.manage-row').forEach(row => {
      const w = works.find(x => x.id === row.dataset.id);
      row.hidden = !(pass[filter](w) && hit(w));
      if (!row.hidden) n++;
    });
    empty.hidden = n > 0;
    if (n) stopEmpty(empty);
    else if (q.trim()) renderEmpty(empty, q, { compact: true, onPick: word => { search.value = word; search.dispatchEvent(new Event('input')); } });
    else { stopEmpty(empty); empty.innerHTML = `<p class="manage-empty-text">${t(`manage.empty.${filter}`)}</p>`; }
  }
  const hiddenCount = works.filter(w => w.hidden).length;
  status.innerHTML = (lastAction ? `<span class="visually-hidden">${esc(lastAction)}。</span>` : '') + `<span>${t('manage.summary', { shown: works.length - hiddenCount, hidden: hiddenCount })}</span>` +
    (changed.size ? `<span class="manage-push"><i class="ph-light ph-upload-simple" aria-hidden="true"></i>${t('manage.push', { n: changed.size })}</span>` : '');
}

function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
