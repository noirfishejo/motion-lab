// 畫面檢查的設定（程式在 ~/.claude/skills/web-qa-checklist/scripts/check_pages.mjs，欄位說明見那支的開頭）
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const has = (...p) => existsSync(join(ROOT, ...p));

export default {
  url: 'http://localhost:5173/', // 沒開著時自己在空的連接埠啟動一個
  server: { command: ['python3', 'tools/serve.py', '{port}'], probe: 'js/works-data.js', expect: 'export const WORKS', timeout: 10 },
  pages: ['index.html', 'works.html', 'work.html?id=11-toggle-switch', 'work.html?id=65-horizontal-timeline',
    'guide.html', 'ease.html', 'kit.html', 'kit.html?c=tabs', 'making.html', 'manage.html'],
  widths: { 320: 568, 375: 667, 600: 960, 834: 1112, 1024: 768, 1440: 900 }, // 375×667 是矮手機
  variants: [{ name: '中', query: { lang: 'zh-TW' } }, { name: '英', query: { lang: 'en' } }],
  colorScheme: 'dark',
  sameRow: ['.site-header .header-end > *', '.filters-bar > :is(.search, .fav-filter, .refine-toggle)'],
  ignore: [
    '.carousel-titles',  // 首頁最新練習：大字名稱整排橫向推進，本來就比畫面寬
    '.k-ti-ink',         // 文字局部反白：複製的那一份用 clip-path 露出
  ],
  // 開場動畫播完、語系文字填進去才量
  pending: () => document.documentElement.classList.contains('intro') || !!document.querySelector('.nav-hidden')
    || [...document.querySelectorAll('[data-i18n]')].every(e => !e.textContent),

  // --all：每個顯示中的練習頁、每個元件頁（外框都一樣，只看最窄和最寬）
  allPages: () => [
    ...readdirSync(join(ROOT, 'works')).filter(d => /^\d/.test(d) && has('works', d, 'meta.json')
      && !JSON.parse(readFileSync(join(ROOT, 'works', d, 'meta.json'), 'utf8')).hidden).map(d => `work.html?id=${d}`),
    ...readdirSync(join(ROOT, 'kit')).filter(d => has('kit', d, 'script.js')).map(d => `kit.html?c=${d}`),
  ],
  allWidths: [320, 1440],

  // 練習或元件的名稱打錯時，網站只會顯示「找不到」，版面當然沒問題 → 先擋下來
  validate(page) {
    if (!has(page.split(/[?#]/)[0])) return `找不到頁面：${page}`;
    const q = new URL(page, 'http://x/').searchParams;
    if (q.has('id') && !has('works', q.get('id'), 'script.js')) return `找不到練習：${q.get('id')}`;
    if (q.has('c') && !has('kit', q.get('c'), 'script.js')) return `找不到元件：${q.get('c')}`;
    return null;
  },

  // 重現網站過去踩過的問題
  selfTest: [
    { name: '橫向溢出', page: 'works.html', width: 375, css: '.works-head{width:900px}', expect: '頁面可以往右捲' },
    { name: '文字被裁切', page: 'works.html', width: 375, css: '#works-title{width:20px;overflow:hidden;white-space:nowrap}', expect: '文字被裁切' },
    { name: '文字超出按鈕', page: 'works.html', width: 1440, css: '.sort-btn{width:20px!important;padding:0!important;white-space:nowrap}', expect: '文字超出按鈕' },
    { name: '按鈕被擠到下一列', page: 'works.html', width: 320, css: '.search{min-width:300px!important}', expect: '沒有排在同一列' },
    { name: '程式錯誤', page: 'works.html', width: 375, js: 'setTimeout(() => { throw new Error("self-test") })', expect: '程式錯誤' },
    { name: '讀不到檔案', page: 'works.html', width: 375, js: 'fetch("no-such-file.json").then(() => 0)', expect: '讀不到檔案' },
  ],
};
