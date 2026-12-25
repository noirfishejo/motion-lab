---
name: motion-lab-new-component
description: 在 Motion Lab 的動態元件包（kit/）新增一個元件的完整流程：先有來源練習、寫 kit/<元件>/ 三個檔案（initXxx(root, options)、data-k-*、destroy）、填 js/kit-data.js 的規則、元件頁驗收、更新待做清單與文件、commit 合併。使用者說「做元件」「收進元件包」「做清單 B 的○○」時使用；通常和 motion-lab-new-practice 一起用（先練習、再元件）。
---

# 新增一個動態元件包的元件

回報一律用繁體中文；提到練習用側欄短名稱。

## 0. 開工第一步（不要做到一半才想起來）
1. 呼叫這份 skill，並讀 `~/.claude/skills/web-motion-pitfalls/SKILL.md`（通用陷阱）和 `.claude/skills/motion-lab-pitfalls/SKILL.md`（專案規則）的相關段落。
2. 要做的東西還沒有練習 → 同時呼叫 `motion-lab-new-practice`，**練習和元件一起做**（元件的 `from` 要指向練習）。
3. 找最接近的現有元件當範本（浮層 → `kit/popover`、`kit/modal`；下拉 → `kit/dropdown`、`kit/combobox`；清單選取 → `kit/command`；通知 → `kit/toast`；拖曳 → `kit/slider`、`kit/drawer`），先讀它的 script.js，寫法照抄再改。
4. 開分支：`git checkout -b kit-<元件>`（和練習同一個主題可以共用一個分支）。

## 1. 三個檔案：`kit/<id>/markup.html`、`style.css`、`script.js`
- **markup.html**：最上面一段中文註解說明 `data-k-<id>` 自動初始化、可用的 `data-*` 設定。HTML 文字、class 用英文。class 前綴 `k-`。示範按鈕都要有看得見的結果。
- **style.css**：只用 `kit/tokens.css` 的變數（`--bg`、`--surface`、`--surface-2`、`--line`、`--line-strong`、`--text`、`--muted`、`--accent`、`--accent-fg`、`--accent-ink`、`--success`、`--danger`、`--dur-fast`、`--font-mono`…），不寫死顏色。直角。假圖片用 `--surface-2`。
- **script.js**：
  - 開頭註解：做什麼、動態怎麼走、為什麼這樣寫；`用法：initXxx(root, options)`、data-* 列表、回傳值。
  - 一個 `function initXxx(root, options = {})`；`const opts = { …data-* 預設, ...options }`；`const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches`。
  - id 用計數器產生（`let kXxxCount = 0`），一頁放好幾個不衝突；aria 由程式補上。
  - 狀態（class、aria、值）在事件當下就設好，動畫只負責「怎麼變過去」。
  - 進場 expo.out（0.3～0.5 秒）、離場 power2.in（0.15 秒左右）；減少動態時直接 set 到結果。
  - 浮層：搬到 body 最外層或用 `<dialog>`；加 `data-lenis-prevent`；鍵盤、Esc、焦點回到觸發元素。
  - 回傳可操作的方法和 `destroy()`（拿掉所有監聽、還原程式產生的 DOM）。
  - 最後一行：`document.querySelectorAll('[data-k-<id>]').forEach(el => initXxx(el));`
- 用 `node --check kit/<id>/script.js` 檢查語法。

## 2. `js/kit-data.js`
- 在同一組（topic）的位置加一筆：`id`、`height`（預覽最小高度，浮層類要放得下打開後的樣子）、`topic`、`name`／`text`（中英文）、`from`（來源練習 id，第一個放主要的練習）、`plugins`（GSAP 外掛檔名）、`fill`（需要 Phosphor Fill 時 true）。
- `rules` 四類各 2～3 條、中英文：`use` 何時用、`avoid` 不要、`motion` 數值（秒數、ease、位移）、`a11y`（role、aria、鍵盤）。
- `BRIEF`（kit-data.js 最後）補一列：四類各一行短語、中英文（不寫成句子，中文約 15 字內），元件頁預設只顯示這四行，完整規則點開才看。

## 3. 元件頁驗收（`kit.html?c=<id>`）
- 先確認瀏覽器分頁在前景、面板有顯示（不然動畫不會跑）。
- 用 `javascript_tool` 進預覽 iframe（`document.querySelector('.kit-frame').contentDocument`）操作、讀數值：打開／關閉、鍵盤、選取結果、aria 屬性。
- 用真的滑鼠或鍵盤測一次主要互動（hover、Tab、Enter、Esc）。
- 375 和 1440 各看一次，深色、亮色；截圖只在最後看一次版面。
- 減少動態：srcdoc 在 head 最前面把 matchMedia 的 `prefers-reduced-motion: reduce` 換成 `min-width: 0px`，確認直接到結果。

## 4. 收尾
- `待做練習.md`：清單 B 刪掉這一項，「A」段補一行「日期＋練習＋元件＋共 N 個元件」。
- `docs/kit.md` 的「目前 N 個」改數字；動態規則有變時 DESIGN.md 第 8 節、`js/guide-data.js` 一起改。
- `python3 tools/check_site.py` 和 `node tools/check_pages.mjs 'kit.html?c=<id>' kit.html` 通過 → commit（訊息寫做了什麼，結尾 Co-Authored-By）→ 合併回 main（不要 push）。
- 使用者回報的新問題寫進 pitfalls（通用或專案那一份）。
