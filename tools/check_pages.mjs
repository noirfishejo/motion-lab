#!/usr/bin/env node
// ═══════════════════════════════════════════════
// 網站畫面檢查：用背景的 Chrome 打開各頁 × 各寬度 × 中英文，量出版面問題
//   node tools/check_pages.mjs                       主要頁面 × 6 種寬度 × 中英文（約 1 分鐘，每次改版跑這個）
//   node tools/check_pages.mjs works.html            只檢查指定的頁（可以寫好幾個，可帶 ?參數）
//   node tools/check_pages.mjs --plus 'kit.html?c=tabs'   主要頁面，再加上指定的頁（tools/finish.py 用這個）
//   node tools/check_pages.mjs --all                 再加上每個練習頁、每個元件頁（外框都一樣，只看最窄 320 和最寬 1440；
//                                                    約 3 分鐘，改到共用的頁首、側欄、版面時在背景跑）
//   node tools/check_pages.mjs --widths=320,375      只看指定寬度
//   node tools/check_pages.mjs --shots               每個狀態都存截圖（預設只存有問題的）
//   node tools/check_pages.mjs --light               用亮色（預設深色；版面和配色無關，主要給截圖用）
//   node tools/check_pages.mjs --self-test           故意弄壞頁面，確認每一種檢查都真的抓得到
// 檢查項目
//   1. 頁面可以往右捲（橫向溢出），列出是哪個元素撐寬的
//   2. 文字被裁切、超出畫面、超出自己的按鈕
//   3. 應該同一列的按鈕被擠到下一列（SAME_ROW）
//   4. 主控台錯誤、本機檔案讀不到
// 檢查不到：動畫手感、捲動固定（pin）的段落、浮層打開後的樣子、好不好看 → 照 motion-lab-review 用瀏覽器看
// 不用安裝套件：需要 Google Chrome 和 Node 22 以上；伺服器沒開時會自己啟動，結束時關掉
// 有問題回傳 1，全部通過回傳 0，工具本身出錯回傳 2
// ═══════════════════════════════════════════════
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
let BASE = 'http://localhost:5173/'; // 沒開著時會換成自己啟動的那一個（ensureServer）
const TABS = Math.max(2, Math.min(8, availableParallelism() - 2)); // 同時開幾個分頁：留兩個核心給電腦做別的事

const PAGES = ['index.html', 'works.html', 'work.html?id=11-toggle-switch', 'work.html?id=65-horizontal-timeline',
  'guide.html', 'ease.html', 'kit.html', 'kit.html?c=tabs', 'making.html', 'manage.html'];
const SIZES = { 320: 568, 375: 667, 600: 960, 834: 1112, 1024: 768, 1440: 900 }; // 寬: 高（375×667 是矮手機）
const LANGS = ['zh-TW', 'en'];

// 這幾組元素看得到的時候，一定要排在同一列（選擇器: 元素）
const SAME_ROW = ['.site-header .header-end > *', '.filters-bar > :is(.search, .fav-filter, .refine-toggle)'];
// 刻意超出、不算問題的地方（要寫原因）
const IGNORE = [
  '.carousel-titles',  // 首頁最新練習：大字名稱整排橫向推進，本來就比畫面寬
  '.k-ti-ink',         // 文字局部反白：複製的那一份用 clip-path 露出
];

// ── 參數 ──
const args = process.argv.slice(2);
const has = f => args.includes(f);
const KNOWN = ['--all', '--plus', '--shots', '--light', '--self-test'];
const unknown = args.filter(a => a.startsWith('--') && !KNOWN.includes(a) && !a.startsWith('--widths='));
if (unknown.length) { console.error(`不認得的參數：${unknown.join(' ')}（用法見檔案開頭）`); process.exit(2); }
const widths = (args.find(a => a.startsWith('--widths='))?.slice(9).split(',') ?? Object.keys(SIZES)).map(Number);
if (widths.some(w => !(w >= 200))) { console.error('--widths 要是數字，例如 --widths=320,375'); process.exit(2); }

const extra = new Set(); // --all 多加的頁：沒指定寬度時只看 EXTRA_WIDTHS
const EXTRA_WIDTHS = [320, 1440];
let pages = args.filter(a => !a.startsWith('--'));
if (!pages.length || has('--plus')) pages = [...new Set([...PAGES, ...pages])];
if (has('--all')) {
  const works = readdirSync(join(ROOT, 'works')).filter(d => /^\d/.test(d) && existsSync(join(ROOT, 'works', d, 'meta.json'))
    && !JSON.parse(readFileSync(join(ROOT, 'works', d, 'meta.json'), 'utf8')).hidden);
  const kit = readdirSync(join(ROOT, 'kit')).filter(d => existsSync(join(ROOT, 'kit', d, 'script.js')));
  for (const p of [...works.map(d => `work.html?id=${d}`), ...kit.map(d => `kit.html?c=${d}`)]) if (!pages.includes(p)) extra.add(p);
  pages.push(...extra);
}
for (const p of pages) if (!existsSync(join(ROOT, p.split(/[?#]/)[0]))) { console.error(`找不到頁面：${p}`); process.exit(2); }
// 練習或元件的名稱打錯時，網站只會顯示「找不到」，版面當然沒問題 → 先擋下來
for (const p of pages) {
  const q = new URL(p, BASE).searchParams, dir = q.has('id') ? ['works', q.get('id')] : q.has('c') ? ['kit', q.get('c')] : null;
  if (dir && !existsSync(join(ROOT, ...dir, 'script.js'))) { console.error(`找不到${dir[0] === 'kit' ? '元件' : '練習'}：${dir[1]}`); process.exit(2); }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const cleanups = [];
async function cleanup() { for (const f of cleanups.reverse()) await f(); cleanups.length = 0; }
process.on('SIGINT', () => cleanup().then(() => process.exit(130)));

// ── 伺服器：5173 開著就直接用；沒開就自己在空的連接埠啟動一個（同時跑兩個檢查也不會互相關掉） ──
async function serverUp() {
  try { return (await fetch(BASE + 'js/works-data.js')).ok; } catch { return false; }
}
async function ensureServer() {
  if (await serverUp()) return;
  const port = await new Promise(ok => { const s = createServer().listen(0, () => { const n = s.address().port; s.close(() => ok(n)); }); });
  BASE = `http://localhost:${port}/`;
  const p = spawn('python3', [join(ROOT, 'tools/serve.py'), String(port)], { stdio: 'ignore' });
  cleanups.push(() => p.kill());
  for (let i = 0; i < 40; i++) { await sleep(150); if (await serverUp()) return; }
  throw new Error('本機伺服器啟動不了（python3 tools/serve.py）');
}

// ── Chrome：用 DevTools Protocol 控制 ──
async function openChrome() {
  if (!existsSync(CHROME)) throw new Error('找不到 Google Chrome');
  const profile = mkdtempSync(join(tmpdir(), 'motion-lab-chrome-'));
  const p = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
    '--mute-audio', '--disable-renderer-backgrounding', '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
  cleanups.push(async () => {
    const gone = new Promise(r => p.once('exit', r));
    if (p.exitCode === null) { p.kill(); await Promise.race([gone, sleep(3000)]); }
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !(existsSync(portFile) && readFileSync(portFile, 'utf8').includes('\n')); i++) await sleep(100);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('連不上 Chrome')); });

  let id = 0;
  const waiting = new Map(), listeners = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); }
    else listeners.get(m.sessionId)?.(m.method, m.params);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
    waiting.set(++id, { ok, no });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  return { send, listeners };
}

async function openTab(chrome) {
  const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (m, p) => chrome.send(m, p, sessionId);
  const tab = { send, errors: [], loaded: null, inflight: new Set() };
  chrome.listeners.set(sessionId, (method, p) => {
    if (method === 'Page.loadEventFired') tab.loaded?.();
    if (method === 'Network.requestWillBeSent') tab.inflight.add(p.requestId);
    if (method === 'Network.loadingFinished' || method === 'Network.loadingFailed') tab.inflight.delete(p.requestId);
    if (method === 'Runtime.exceptionThrown') {
      const d = p.exceptionDetails;
      tab.errors.push(`程式錯誤：${(d.exception?.description ?? d.text).split('\n')[0]}（${(d.url ?? '').replace(BASE, '')}:${d.lineNumber + 1}）`);
    }
    if (method === 'Runtime.consoleAPICalled' && p.type === 'error')
      tab.errors.push(`主控台錯誤：${p.args.map(a => a.value ?? a.description ?? '').join(' ').split('\n')[0]}`);
    if (method === 'Network.responseReceived' && p.response.status >= 400 && !p.response.url.endsWith('/favicon.ico'))
      tab.errors.push(`讀不到檔案（${p.response.status}）：${p.response.url.replace(BASE, '')}`);
    // 換頁時被取消的請求不算
    if (method === 'Network.loadingFailed' && !p.canceled && p.errorText !== 'net::ERR_ABORTED')
      tab.errors.push(`網路請求失敗：${p.errorText}（${p.type}）`);
  });
  for (const d of ['Page', 'Runtime', 'Network']) await send(`${d}.enable`);
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  tab.eval = async expression => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return tab;
}

// ── 在頁面裡執行：回傳問題清單 ──
function measure(vw, SAME_ROW, IGNORE) {
  const out = new Set();
  const ignored = el => IGNORE.some(s => el.closest(s));
  const name = el => {
    const one = e => e.id ? `#${e.id}` : e.tagName.toLowerCase() + [...e.classList].slice(0, 2).map(c => '.' + c).join('');
    return el.id || !el.parentElement ? one(el) : `${one(el.parentElement)} > ${one(el)}`;
  };
  const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  // 最近一個會裁切橫向內容的外層；body／html 的裁切等於畫面邊緣，不算
  const clipper = el => {
    for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      if (getComputedStyle(e).overflowX !== 'visible') return e;
      if (getComputedStyle(e).position === 'fixed') return null;
    }
    return null;
  };

  // 1. 橫向溢出
  const doc = document.documentElement;
  if (doc.scrollWidth > vw + 1) {
    const wide = [...document.body.querySelectorAll('*')].filter(e => {
      const r = e.getBoundingClientRect();
      return r.width && r.right > vw + 1 && !clipper(e.parentElement);
    });
    // 只留最裡面的：外層通常是被它撐寬的
    const inner = wide.filter(e => !wide.some(o => o !== e && e.contains(o))).slice(0, 3);
    out.add(`頁面可以往右捲：內容寬 ${doc.scrollWidth}px，畫面 ${vw}px（${inner.map(name).join('、') || '找不到是哪個元素'}）`);
  }

  // 2. 文字
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const text = walker.currentNode.data.trim(), el = walker.currentNode.parentElement;
    if (!text || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TEXTAREA|OPTION)$/.test(el.tagName) || !visible(el) || ignored(el)) continue;
    range.selectNodeContents(walker.currentNode);
    const r = range.getBoundingClientRect();
    if (r.width < 2) continue;
    const label = `「${text.replace(/\s+/g, ' ').slice(0, 24)}」${name(el)}`;
    const box = clipper(el);
    const b = box?.getBoundingClientRect();
    if (b && (b.width <= 2 || b.height <= 2)) continue; // 只給讀屏的隱藏文字、收合中的面板
    const scrolls = box && /auto|scroll/.test(getComputedStyle(box).overflowX);
    const ellipsis = box && getComputedStyle(box).textOverflow === 'ellipsis';
    if (box && !scrolls && !ellipsis && (r.right > b.right + 2 || r.left < b.left - 2) && r.left < b.right && r.right > b.left)
      out.add(`文字被裁切：${label}，超出 ${Math.round(Math.max(r.right - b.right, b.left - r.left))}px`);
    else if (!box && (r.right > vw + 1 || r.left < -1) && r.left < vw && r.right > 0)
      out.add(`文字超出畫面：${label}，超出 ${Math.round(Math.max(r.right - vw, -r.left))}px`);
    const btn = el.closest('a, button, [role="tab"], [role="option"]');
    if (btn && !ellipsis && !(scrolls && btn.contains(box))) {
      const q = btn.getBoundingClientRect();
      if (q.width > 2 && (r.right > q.right + 2 || r.left < q.left - 2)) out.add(`文字超出按鈕：${label}`);
    }
  }

  // 3. 應該同一列
  for (const s of SAME_ROW) {
    const els = [...document.querySelectorAll(s)].filter(e => visible(e) && e.getBoundingClientRect().width);
    const mid = els.map(e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
    if (els.length > 1 && Math.max(...mid) - Math.min(...mid) > 12) out.add(`沒有排在同一列：${els.map(name).join('、')}`);
  }
  return [...out];
}
const measureCode = w => `(${measure})(${w}, ${JSON.stringify(SAME_ROW)}, ${JSON.stringify(IGNORE)})`;

// 等字型、語系文字、開場播完（最多 9 秒）
const READY = `(async () => {
  await document.fonts.ready;
  const end = Date.now() + 9000;
  const pending = () => document.documentElement.classList.contains('intro') || document.querySelector('.nav-hidden')
    || [...document.querySelectorAll('[data-i18n]')].every(e => !e.textContent);
  while (pending() && Date.now() < end) await new Promise(r => setTimeout(r, 100));
})()`;
// 版面的指紋：內容數量、頁面大小、字型載入狀態
const LAYOUT = `[document.querySelectorAll('*').length, document.documentElement.scrollWidth, document.documentElement.scrollHeight, document.fonts.status].join()`;
// 等到網路請求都結束、而且連續三次（每次隔 100ms）版面都沒變；比固定等一段時間快，載入慢的時候也會繼續等（最多 6 秒）
async function settle(tab) {
  let last, same = 0;
  for (let i = 0; i < 60 && same < 3; i++) {
    const now = await tab.eval(LAYOUT);
    same = now === last && tab.inflight.size === 0 ? same + 1 : 0;
    last = now;
    await sleep(100);
  }
}

async function visit(tab, page, w, lang) {
  tab.errors = [];
  tab.inflight.clear();
  const mobile = w < 800;
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: SIZES[w] ?? 800, deviceScaleFactor: 1, mobile });
  await tab.send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: has('--light') ? 'light' : 'dark' }] });
  const url = new URL(page, BASE);
  url.searchParams.set('lang', lang);
  const loaded = new Promise(r => { tab.loaded = r; });
  const nav = await tab.send('Page.navigate', { url: url.href });
  if (nav.errorText) throw new Error(`${page} 打不開：${nav.errorText}`);
  await Promise.race([loaded, sleep(20000)]);
  await tab.eval(READY);
  await settle(tab);
}
async function check(tab, w) {
  let found = await tab.eval(measureCode(w));
  // 進場動畫播到一半會誤判：有問題就再等一下，重量一次，以第二次為準
  if (found.length) { await sleep(1500); found = await tab.eval(measureCode(w)); }
  return [...found, ...new Set(tab.errors)];
}

// ── 自我測試：重現過去踩過的問題，每一種都要抓得到 ──
async function selfTest(tab) {
  const css = s => `document.head.insertAdjacentHTML('beforeend', ${JSON.stringify(`<style>${s}</style>`)})`;
  const cases = [
    ['橫向溢出', 'works.html', 375, css('.works-head{width:900px}'), '頁面可以往右捲'],
    ['文字被裁切', 'works.html', 375, css('#works-title{width:20px;overflow:hidden;white-space:nowrap}'), '文字被裁切'],
    ['文字超出按鈕', 'works.html', 1440, css('.sort-btn{width:20px!important;padding:0!important;white-space:nowrap}'), '文字超出按鈕'],
    ['按鈕被擠到下一列', 'works.html', 320, css('.search{min-width:300px!important}'), '沒有排在同一列'],
    ['程式錯誤', 'works.html', 375, 'setTimeout(() => { throw new Error("self-test") })', '程式錯誤'],
    ['讀不到檔案', 'works.html', 375, 'fetch("no-such-file.json").then(() => 0)', '讀不到檔案'],
  ];
  let failed = 0;
  for (const [label, page, w, breakIt, expect] of cases) {
    await visit(tab, page, w, 'en');
    const before = (await check(tab, w)).some(m => m.startsWith(expect));
    await tab.eval(breakIt + '; 0'); await sleep(300);
    const ok = !before && (await check(tab, w)).some(m => m.startsWith(expect));
    if (!ok) failed++;
    console.log(`${ok ? '抓得到' : '✗ 沒抓到'}：${label}`);
  }
  return failed ? 1 : 0;
}

async function main() {
  await ensureServer();
  const chrome = await openChrome();
  if (has('--self-test')) return selfTest(await openTab(chrome));

  const widthsOf = page => extra.has(page) && !args.some(a => a.startsWith('--widths=')) ? EXTRA_WIDTHS : widths;
  const jobs = pages.flatMap(page => widthsOf(page).flatMap(w => LANGS.map(lang => ({ page, w, lang }))));
  const total = jobs.length, started = Date.now(), results = new Map();
  const shotDir = join(tmpdir(), 'motion-lab-shots');
  rmSync(shotDir, { recursive: true, force: true }); mkdirSync(shotDir);
  let shots = 0;
  await Promise.all(Array.from({ length: Math.min(TABS, total) }, async () => {
    const tab = await openTab(chrome);
    for (let job; (job = jobs.shift());) {
      const { page, w, lang } = job;
      await visit(tab, page, w, lang);
      const found = await check(tab, w);
      if (found.length || has('--shots')) {
        const { data } = await tab.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(shotDir, `${page.replace(/[^\w-]+/g, '_')}-${w}-${lang}.png`), Buffer.from(data, 'base64'));
        shots++;
      }
      // 同一個問題在好幾個寬度出現時合成一行（數字不同也算同一個）
      for (const m of found) {
        const key = page + '|' + m.replace(/\d+px/g, '');
        if (!results.has(key)) results.set(key, { page, m, where: [] });
        results.get(key).where.push(`${w} ${lang === 'en' ? '英' : '中'}`);
      }
    }
  }));

  console.log(`檢查了 ${pages.length} 頁、${total} 個畫面（各寬度 × 中英文）（${Math.round((Date.now() - started) / 1000)} 秒）`);
  if (shots) console.log(`截圖：${shotDir}`);
  if (!results.size) { console.log('畫面檢查全部通過：橫向溢出、文字裁切、同一列、主控台錯誤'); return 0; }
  console.log(`有 ${results.size} 個問題：`);
  let last;
  for (const r of [...results.values()].sort((a, b) => pages.indexOf(a.page) - pages.indexOf(b.page))) {
    if (r.page !== last) console.log(`\n${last = r.page}`);
    console.log(`  · ${r.m}　［${r.where.sort((a, b) => parseInt(a) - parseInt(b)).join('、')}］`);
  }
  return 1;
}

let code = 2;
try { code = await main(); } catch (e) { console.error('檢查工具出錯：' + e.message); }
await cleanup();
process.exit(code);
