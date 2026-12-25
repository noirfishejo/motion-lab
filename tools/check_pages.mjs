#!/usr/bin/env node
// ═══════════════════════════════════════════════
// 網站畫面檢查：各頁 × 各寬度 × 中英文，量橫向溢出、文字裁切、按鈕換行、主控台錯誤
//   node tools/check_pages.mjs                       主要頁面（約 1 分鐘，每次改版跑這個）
//   node tools/check_pages.mjs works.html            只檢查指定的頁（可以寫好幾個，可帶 ?參數）
//   node tools/check_pages.mjs --plus 'kit.html?c=tabs'   主要頁面，再加上指定的頁（tools/finish.py 用這個）
//   node tools/check_pages.mjs --all                 再加上每個練習頁、每個元件頁（約 3 分鐘，在背景跑）
//   其他：--widths=320,375　--shots　--light　--self-test
// 程式是所有專案共用的 ~/.claude/skills/web-qa-checklist/scripts/check_pages.mjs，這裡只是入口；
// 要檢查哪些頁、哪些不算問題，改 tools/check-pages.config.mjs
// ═══════════════════════════════════════════════
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const shared = join(homedir(), '.claude/skills/web-qa-checklist/scripts/check_pages.mjs');
if (!existsSync(shared)) { console.error(`找不到共用的畫面檢查程式：${shared}`); process.exit(2); }
if (!process.argv.some(a => a.startsWith('--config='))) process.argv.push('--config=' + fileURLToPath(new URL('check-pages.config.mjs', import.meta.url)));
await import(pathToFileURL(shared));
