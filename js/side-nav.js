// ═══════════════════════════════════════════════
// 共用側欄（作品頁、動態元件包）：參考 shadcn/ui 文件的側欄
// · 依分組列出短名稱，目前這一頁 aria-current；上方有搜尋（即時篩選，找不到時顯示空狀態）
// · ≥1280px 固定在左側、可收合（記住開關，兩頁共用同一個設定）；較窄時蓋在畫面上（後方 inert、Esc 關閉）
// · 從側欄換頁：記住側欄捲動位置、下一頁跳過進場動畫（搭配 css/side-nav.css 的 View Transitions，像在同一頁切換內容）
// · 也可以是「同一頁的目錄」（動態規範）：href 用 #錨點，點了平滑捲過去；目前讀到哪一節由頁面呼叫 setCurrent 標示
// HTML 結構見 work.html／kit.html／guide.html 的 #worksNav、#worksNavToggle、#worksNavScrim
// ═══════════════════════════════════════════════
import { matches } from './works.js';
import { addClearButton, renderEmpty, stopEmpty } from './search.js';
import { scrollToY } from './smooth.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const SIDE_NAV_WIDE = '(min-width: 1280px)';
const OPEN_KEY = 'worksNav'; // 開／關的記憶：作品頁和元件包共用（像同一個側欄）

/**
 * groups：[{ title, items: [{ href, label, search, current }] }]
 * scrollKey：記住捲動位置用的 sessionStorage key（每種頁面各自一個）
 * onToggle：側欄開合後（內容寬度改變）要做的事，例如重新量編輯器
 * 回傳 { setCurrent(href) }：換掉目前標示的項目（同一頁目錄捲動時用）
 */
export function initSideNav({ groups, scrollKey, onToggle }) {
  const nav = document.getElementById('worksNav');
  const toggle = document.getElementById('worksNavToggle');
  const scrim = document.getElementById('worksNavScrim');
  const list = document.getElementById('worksNavList');
  const search = document.getElementById('worksSearch');
  const empty = document.getElementById('worksNavEmpty');
  const wide = matchMedia(SIDE_NAV_WIDE);
  const behind = [document.getElementById('main'), document.querySelector('.site-footer')];

  list.innerHTML = groups.filter(g => g.items.length).map(g => `
    <div class="works-nav-group">
      ${g.title ? `<h3>${esc(g.title)}</h3>` : ''}
      <ul>${g.items.map(it => `
        <li><a href="${it.href}"${it.current ? ` aria-current="${it.href.startsWith('#') ? 'location' : 'page'}"` : ''} data-search="${esc(it.search || it.label)}">${esc(it.label)}</a></li>`).join('')}
      </ul>
    </div>`).join('');

  // 搜尋：輸入時即時篩選，沒有符合的分組整組藏起來
  search.addEventListener('input', () => {
    let any = false;
    nav.querySelectorAll('.works-nav-group').forEach(group => {
      let groupHit = false;
      group.querySelectorAll('li').forEach(li => {
        const hit = matches(li.firstElementChild.dataset.search, search.value);
        li.hidden = !hit;
        groupHit ||= hit;
      });
      group.hidden = !groupHit;
      any ||= groupHit;
    });
    empty.hidden = any;
    if (any) stopEmpty(empty);
    else renderEmpty(empty, search.value.trim(), { compact: true, onPick: word => {
      search.value = word;
      search.dispatchEvent(new Event('input'));
      search.focus();
    } });
  });
  addClearButton(search, () => search.dispatchEvent(new Event('input')));
  search.addEventListener('keydown', e => { if (e.key === 'Escape' && search.value) { search.value = ''; search.dispatchEvent(new Event('input')); e.stopPropagation(); } });

  const remembered = () => { try { return localStorage.getItem(OPEN_KEY) !== 'closed'; } catch { return true; } };
  const set = (open, { focus = true, save = true, init = false, keyboard = false } = {}) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
    const overlay = !wide.matches;
    document.body.classList.toggle('nav-docked', open && !overlay);
    scrim.hidden = !(open && overlay);
    behind.forEach(el => { if (el) el.inert = open && overlay; }); // 蓋住時，後方內容不能被 Tab 到
    if (save && !overlay) try { localStorage.setItem(OPEN_KEY, open ? 'open' : 'closed'); } catch {}
    if (open && !init) nav.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    if (focus && !open) toggle.focus();
    // 蓋在畫面上時，焦點要留在側欄裡：鍵盤打開直接進搜尋欄；手指點開聚焦側欄本身（不跳出手機鍵盤）
    if (focus && open && overlay) {
      if (keyboard) search.focus();
      else { nav.tabIndex = -1; nav.focus({ preventScroll: true }); }
    }
    if (!init) requestAnimationFrame(() => onToggle?.()); // 內容寬度直接改變（不補間），下一格再重新量
    // 打開時：分組標題和連結依序浮出；背景遮罩淡入
    if (open && !init && window.gsap && !reduceMotion()) {
      gsap.fromTo(nav.querySelectorAll('.works-nav-search, .works-nav-group h3, .works-nav-group li'),
        { x: -12, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, stagger: 0.015, ease: 'expo.out', clearProps: 'transform,opacity' });
      if (overlay) gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
    }
  };

  set(wide.matches && remembered(), { focus: false, save: false, init: true });
  // 換頁時保留側欄的捲動位置，看起來像同一個側欄（不會跳回最上面）
  try {
    const y = sessionStorage.getItem(scrollKey);
    if (y !== null) list.scrollTop = +y; else nav.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  } catch {}
  list.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    const hash = a.getAttribute('href');
    if (hash.startsWith('#')) {
      // 同一頁的目錄：平滑捲到那一節（扣掉頁首高度），蓋在畫面上的側欄先關起來；焦點移到那一節，鍵盤接著往下 Tab
      e.preventDefault();
      const target = document.getElementById(hash.slice(1));
      if (!target) return;
      if (!wide.matches) set(false, { focus: false });
      const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64;
      // 用 offsetTop 量排版上的位置：還沒捲到的段落可能正停在進場動畫的起點（往下位移），getBoundingClientRect 會量到偏低的位置
      let top = 0;
      for (let el = target; el; el = el.offsetParent) top += el.offsetTop;
      scrollToY(top - headerH - 16, { immediate: reduceMotion() });
      history.replaceState(null, '', hash);
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
      return;
    }
    try { sessionStorage.setItem(scrollKey, list.scrollTop); sessionStorage.setItem('skipReveal', '1'); } catch {}
  });
  // 初始狀態畫好之後，才恢復側欄的開合動畫
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('nav-init', 'nav-preload')));
  wide.addEventListener('change', e => set(e.matches && remembered(), { focus: false, save: false }));
  toggle.addEventListener('click', e => set(!nav.classList.contains('is-open'), { keyboard: e.detail === 0 })); // detail 0＝用鍵盤按的
  scrim.addEventListener('click', () => set(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open') && !wide.matches) set(false);
  });

  return {
    setCurrent(href) {
      list.querySelectorAll('a').forEach(a => {
        if (a.getAttribute('href') === href) a.setAttribute('aria-current', href.startsWith('#') ? 'location' : 'page');
        else a.removeAttribute('aria-current');
      });
      // 側欄可以捲動時，讓目前這一項留在看得到的地方（只捲側欄，不動頁面）
      const cur = list.querySelector('[aria-current]');
      if (cur && (cur.offsetTop < list.scrollTop || cur.offsetTop + cur.offsetHeight > list.scrollTop + list.clientHeight)) list.scrollTop = cur.offsetTop - list.clientHeight / 2;
    }
  };
}

// 從側欄換頁時跳過進場動畫（側欄點擊時記下，下一頁讀一次就清掉）
export function cameFromSideNav() {
  try { const v = sessionStorage.getItem('skipReveal') === '1'; sessionStorage.removeItem('skipReveal'); return v; } catch { return false; }
}
