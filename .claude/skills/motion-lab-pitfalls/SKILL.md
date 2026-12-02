---
name: motion-lab-pitfalls
description: Motion Lab 過去踩過、使用者指出過的錯誤清單（假圖片底色、首頁段落固定與間距、換頁 View Transitions、Lenis 與浮層捲動、iframe 預覽、元件包與網站共用、瀏覽器驗收的陷阱）。改首頁、元件包、浮層、換頁、假圖片，或做新練習、新元件之前先讀，做完照清單自查。
---

# Motion Lab：不要再犯的錯

每一條都是使用者實際看到、回報過的問題。寫成「規則 → 為什麼 → 怎麼檢查」。
做新東西前先掃一遍相關的段落；做完照「怎麼檢查」自己驗一次再回報。

## 1. 視覺規則

### 假圖片（照片、縮圖、頭像、預覽圖）全站同一個底色
- **規則**：一律 `background: var(--surface-2)`，上面的圖示／字用 `var(--muted)`（頭像字母、大數字用 `var(--text)`）。網站、元件包（kit/）、練習（works/）都一樣。
- **為什麼**：強調色 `--accent` 只給「選中、可點、正在動」。假圖片塗成藍色是大面積強調色，而且每個練習各塗各的，整站看起來不一致（2026-12-02 一次改了 13 個練習）。
- **例外**（要有理由，寫在 CSS 註解裡）：東西本身就是主角或狀態，例如被拖曳／堆疊的卡片本體、信用卡、「前後對比」裡要凸顯的改版後、選中狀態。
- **怎麼檢查**：`grep -n "background: var(--accent)" works/*/style.css kit/*/style.css`，逐一確認不是假圖片；練習的 style.css 要有 `--surface-2` 的深色、亮色兩組變數。改了練習記得重產縮圖和分享圖（`make_thumbs.py`、`make_og.py`）。
- 不要用條紋（repeating-gradient），check_site.py 會擋。

### 首頁段落（js/home-story.js、css/home.css）
- **規則**：每一段標題到頁首、標題到內容的距離都用 `#story` 上的 `--story-top`／`--story-gap`（和「最近做的練習」同一組，手機一起縮）。`.story-section` 要有 `align-content:start`。
- **為什麼**：段落有最小高度（固定時是一個螢幕高），沒有 `align-content:start` 時格線會把多的高度分給標題列和內容列，標題和卡片中間多出一大段空白。
- **規則**：標題和內容要一起動。不要只把標題做成 sticky：卡片會從標題底下捲過去、上緣被切掉（使用者回報過）。每一段都是「捲到頂就整段固定、下一段蓋上來」；最後一段也固定到頁面結束，由頁尾（不透明、z-index 較高、沒有上方 margin）蓋上來。
- **怎麼檢查**：用 Lenis 把每一段捲到頂（`__lenis.scrollTo(y, { immediate: true })`），量標題頂端、標題底到內容頂的距離，五段要一致；再捲到頁面最底，最後一段的標題和卡片不能被頁首蓋住。375、834、1440 都量。

## 2. 互動與捲動

### 浮層（彈窗、抽屜、指令面板）裡要能捲
- **規則**：網站用 Lenis 平滑捲動。浮層的根元素加 `data-lenis-prevent`，打開時 `window.__lenis?.stop()`、關閉時 `start()`，並鎖住 `<html>` 的捲動。
- **為什麼**：Lenis 會攔下整頁的滾輪事件，停住時也照樣攔，結果滾輪捲的是後面的網站，面板裡的列表捲不動（指令面板踩過）。`<dialog>` 的 showModal 只擋點擊和焦點，不擋捲動。
- **怎麼檢查**：在列表上、在背景上各用真的滾輪捲一次：列表的 scrollTop 要變、`scrollY` 不能變；關掉後頁面要能再捲。

### 對話框和自訂游標
- `<dialog>` 在瀏覽器最上層，網站的自訂游標方塊畫不到它上面：對話框裡換回系統游標（base.css 的 `html.has-cursor dialog`）。

### 換頁：View Transitions 只給「從側欄換頁」
- **規則**：各頁 head 的小程式在舊頁面的 `pageswap` 就 `skipTransition()`（不是從側欄點的就跳過），新頁面的 `pagereveal` 也跳過；只有側欄換頁（不播進場）才用淡入。
- **為什麼**：舊頁面一旦截圖，畫面會凍結到新頁面準備好，看起來「卡一下才出現」，GSAP 進場也被蓋掉。只在新頁面跳過太晚（使用者在 Chrome 和內建瀏覽器都回報過，從 Ease 換頁不卡，因為 Ease 沒開 View Transitions）。
- 新增有 `css/side-nav.css` 的頁面時，head 要一起放這段小程式（參考 kit.html）。

## 3. 元件包（kit/）

### iframe 預覽（srcdoc）裡的連結
- **規則**：元件裡跳頁時，`#錨點` 只改 `location.hash`；不要用 `a.href`（完整網址）。示範用的選項要有看得見的結果，不要做「按了沒反應」的假按鈕。
- **為什麼**：srcdoc 的相對網址會以外層頁面解析，`#overview` 變成 `kit.html?c=…#overview`，整個元件包頁被載進預覽裡，變成無限鏡室（指令面板踩過）。

### 網站和元件包只維護一份
- 網站的 Toast、提示框、全站搜尋直接載入 `kit/toast`、`kit/tooltip`、`kit/command`（interactions.js 的 `loadKit`）。改這幾個元件就是改網站；網站只在 base.css 調層級，選擇器前面加 `:root`（元件的樣式比較晚載入）。
- 通知容器是 `role="status"`，各頁不要再另外唸一次。

### 元件頁
- 「用法」只放引入檔案、HTML、初始化三段（參考 shadcn），完整原始碼預設收合。程式碼片段用 runMode 上色，和原始碼同一套配色。
- 預覽高度依內容撐高（資料裡的 height 是最小值）；只量 body 的直接子元素，打開下拉選單時不會跳。
- 浮層類元件的預覽高度要放得下打開後的樣子（下拉選單 420）。

## 4. 寫法細節
- 格線裡的子元素：`max-height: calc(100% - …)` 算不出來（列高是自動的），用 `dvh`；很長的不換行文字會把子元素撐寬，格線欄寬用 `minmax(0, 1fr)`。
- 進度環 `stroke-dasharray` 寫「100 200」，0% 時不會殘留一小段。
- 星星、勾選框這類「空的」外框要看得見：用 `--muted`，不要用 `--line-strong`（對比太低）。
- 右鍵選單：macOS 的 Shift+F10 不會發 contextmenu，自己聽 keydown。
- 減少動態時「停留」不是動畫（例如驗證碼錯誤停 0.9 秒讓人看清楚），不要一起拿掉。
- check_site.py 會把 js 裡的 `icon: 'xxx'` 當成要有 SVG 的會動圖示；用圖示字型時改寫法（例如 `icon: ph('house')`）。

## 5. 瀏覽器驗收的陷阱（工具本身的問題，不是網站的問題）
- 瀏覽器面板被隱藏、或分頁不在前景時，requestAnimationFrame 會停，GSAP 的 `ticker.time` 停在 0：動畫、示範看起來「沒跑」。先 `tabs_context` 確認，必要時 `show_pane`、`tabs_select`。
- 編輯 works/ 或 kit/ 的 HTML 時，面板可能自動開一個 file:// 分頁並跑到前景：量測前關掉它。
- `left_click_drag` 是瞬間拖完，速度很快，會觸發「甩」的判斷；要測慢慢拖，用 pointer 事件模擬（必要時暫時替換 setPointerCapture）。
- 程式觸發的 click 沒有使用者手勢，剪貼簿會被擋（顯示複製失敗）；測複製要用真的點擊。
- 頁面卡不卡：用 `long-animation-frame`（buffered）和逐格記錄 rAF 間隔量，不要只看截圖。
