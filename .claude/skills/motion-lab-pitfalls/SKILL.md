---
name: motion-lab-pitfalls
description: Motion Lab 專屬的錯誤清單（假圖片底色、首頁段落固定與間距數值、換頁小程式放在哪、Lenis 在網站上的接法、元件包與網站共用的檔案、check_site 的誤判）。通用的網頁動態陷阱在使用者層級的 web-motion-pitfalls skill。在 Motion Lab 改首頁、元件包、浮層、換頁、假圖片，或做新練習、新元件之前，兩份都先讀；做完照清單自查。
---

# Motion Lab：專屬的錯誤清單

**通用的規則（浮層捲動、View Transitions、pin、iframe srcdoc、瀏覽器驗收陷阱…）在 `~/.claude/skills/web-motion-pitfalls/SKILL.md`，先讀那一份。**
這裡只放 Motion Lab 自己的數值、路徑和決定。

## 何時用這份 skill
- **開工第一步**（呼叫 `motion-lab-new-practice`、`motion-lab-new-component`、`motion-lab-review` 時，它們第 0 步都會要你讀這份）。
- 使用者回報了問題：只屬於這個網站的 → 加進這份；可以通用的 → 加進 web-motion-pitfalls。

## 0. 對話太長時提醒開新對話
- **規則**：同一個對話做了很多輪（例如已經完成三、四個改版主題，或來回讀了大量檔案、截圖），在當輪回覆的最後主動提醒使用者「建議開新對話」，並附一段可以直接貼到新對話的交接摘要（目前狀態、已合併的版本、還沒做完的事）。
- **為什麼**：使用者 2026-12-02 指定。對話太長時前面的細節會被摘要掉，容易重做或漏掉決定。
- **怎麼做**：先把這輪的工作做完、commit 合併，再提醒；不要做到一半就叫使用者換對話。

（照片、縮圖、頭像、預覽圖）全站同一個底色
- **規則**：一律 `background: var(--surface-2)`，圖示／字用 `var(--muted)`（頭像字母、大數字用 `var(--text)`）。網站、`kit/`、`works/` 都一樣。
- **為什麼**：`--accent` 只給「選中、可點、正在動」。2026-12-02 一次改了 13 個練習。
- **例外**（CSS 註解寫理由）：東西本身是主角或狀態，例如被拖曳／堆疊的卡片本體、信用卡、「前後對比」的改版後、選中狀態。
- **怎麼檢查**：`grep -n "background: var(--accent)" works/*/style.css kit/*/style.css` 逐一確認；練習的 style.css 要有 `--surface-2` 的深色、亮色兩組。改了練習重產縮圖和分享圖（`make_thumbs.py`、`make_og.py`，一次一個 id 傳，zsh 不會自動拆字串）。不要用條紋（check_site.py 會擋）。

## 1b. 標題前不要加裝飾性編號、小標記
- **規則**：標題、步驟、卡片前面不加「01、02」這種藍色數字小標，也不加只為裝飾的 kicker／eyebrow 小字。功能性的數字保留（輪播右下的 02 / 06 進度、篩選的數量、練習數）。
- **為什麼**：使用者 2026-12-02 回饋「一看就很 AI 設計」，當天拿掉了動態規範的章節編號、元件包「怎麼用／用法」的步驟編號、首頁方法五步的編號。
- **怎麼檢查**：`grep -n "padStart(2\|decimal-leading-zero" js/*.js css/*.css`，每一處都要是功能性的（進度、數量）。

## 1c. 文字量：先摘要、細節收合
- **規則**：寫一頁或一段內容前先確定讀者是誰。最上面給一行能讀完的摘要（短語，不是句子）；列表型內容（紀錄、問題、規則）預設只顯示標題（＋最多一行），點開才看細節，並提供「全部展開」。用收合，不拆新頁面（減少點擊）。
- **為什麼**：使用者 2026-12-02 看製作紀錄頁「好多文字，沒耐心看完」；「標題＋一句話」的重點仍嫌太多，最後改成五條一行的「重點摘要」（前面標出所屬區塊）。
- **呈現方式有取捨時**（卡片／表格／時間線、展開／收合）：開工前先給 2～3 個方案和推薦，使用者選了再做（同一天「踩過的坑」卡片改表格多了一輪）。
- **怎麼檢查**：375 寬打開頁面，第一個螢幕內要看得到這頁在講什麼；每段預設狀態下沒有超過三行的說明文字。收合的做法參考 js/making.js 的 setFold（高度補間、減少動態直接切換、改完高度 ScrollTrigger.refresh）。

## 2. 首頁段落（js/home-story.js、css/home.css）
- 標題到頁首、標題到內容的距離都用 `#story` 上的 `--story-top`／`--story-gap`（和「最近做的練習」同一組，手機一起縮），`.story-section` 有 `align-content:start`。
- 每一段捲到頂就整段固定、下一段蓋上來；最後一段固定到頁面結束，由頁尾（home.css：不透明、z-index 2、margin-top 0）蓋上來。不要做 sticky 標題。
- **怎麼檢查**：用 `__lenis.scrollTo(y, { immediate: true })` 把每段捲到頂，量標題頂端、標題底到內容頂；再捲到最底，最後一段的標題和卡片不能被頁首蓋住。375、834、1440 都量。

## 3. 網站上的浮層與 Lenis
- 網站全站用 Lenis（`window.__lenis`）。浮層要 `data-lenis-prevent`，打開時 `__lenis.stop()`、關閉 `start()`。kit 的 command／modal／drawer 已經內建 `data-lenis-prevent`；頁首搜尋在 header.js 的 onOpen／onClose 停、開 Lenis。
- 對話框裡換回系統游標：base.css 的 `html.has-cursor dialog`。

## 4. 換頁（View Transitions）
- 有 `css/side-nav.css` 的頁面（works、work、kit、guide）head 裡都有一段小程式：舊頁面 `pageswap` 不是側欄點的就 `skipTransition()`，新頁面 `pagereveal` 也跳過。新增這類頁面要照 kit.html 一起放。

## 5. 元件包（kit/）
- 網站的 Toast、提示框、頁首搜尋直接載入 `kit/toast`、`kit/tooltip`、`kit/command`（interactions.js 的 `loadKit`）。改它們就是改網站；網站只在 base.css 用 `:root .k-…` 調層級。
- 元件頁預覽高度寫在 `js/kit-data.js` 的 `height`（最小值），浮層類要放得下打開後的樣子。
- 用法的程式碼片段用 runMode 上色（kit.html 載入 `addon/runmode`）。

## 6. 專案工具
- check_site.py 會把 `js/*.js` 裡的 `icon: '名稱'` 當成要有 SVG 的會動圖示；用 Phosphor 圖示字型時寫成 `icon: ph('house')`。
- 縮圖工具（tools/capture.html）依 `meta.thumb` 元素的外框放大，absolute／fixed 的元素不算；之後才打開的浮層（對話框、固定在角落的通知、下拉面板）會被切掉或根本不在畫面裡 → 用 `"thumb": "body"`（框整個畫面），或在容器下方留空間。`thumbAt` 最多約 4 秒。產生後一定要用 Read 打開縮圖看一次。
- 練習裡示範不呼叫 `focus()`（會搶走作品頁的焦點），`<dialog>.showModal()` 也會搶焦點，示範要用一般的 div 浮層。

## 7. 篩選列、程式碼分頁的滑動底色（kit/text-invert，interactions.js 的 slidingIndicator 載入）
- 元件在容器裡放一份複製的內容（class、tag 都一樣，但沒有 id、role、aria-*、data-*）：**找按鈕要用 `button[data-topic]`、`[role="tab"]`、`.kit-chip[data-ix]` 這類條件**，只用 `button` 或 `.kit-chip` 會連複製的那份一起找到（鍵盤移動會亂掉）。
- 按鈕內容一改（數字、語言），元件會自動重做複製的那份；兩層的版面要寫在 class 上，左右內距對稱。
- 新的一排要用：`slidingIndicator(container, 上下內縮px)`，選中條件是 aria-pressed／aria-selected／aria-checked="true"。改元件就是改網站。
