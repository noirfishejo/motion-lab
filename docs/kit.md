# 動態元件包（kit.html、kit/）

改這些檔案之前先讀：js/kit.js、js/kit-data.js、css/kit.css、kit/

## 頁面、元件寫法與規則
- 動態元件包（kit.html，頁首「元件」連結，js/kit.js、js/kit-data.js、css/kit.css）：把練習整理成可以直接複製的元件（目前 35 個，依元件角色分七組：Actions、Inputs & Forms、Selection、Navigation、Overlays、Feedback、Layout，參考 haoping.tw 的分類；一個元件可以同時在兩組〔kit-data.js 的 META：cats 第一個是主要分類、ix 互動方式、aka 搜尋別名〕；側欄和卡片只用英文名稱，中文名稱只放在單一元件頁標題下面；總覽頁有「互動方式」篩選〔Click／Hover／Drag／Scroll／Type／Keyboard，網址 ?ix= 記住〕；之後要補的列在 待做練習.md 的「元件包待做」），每個元件寫成 `initXxx(root, options)`、用 `data-k-<元件>` 自動初始化、`data-*` 設定，一頁可以放好幾個，回傳可操作的方法和 destroy()；需要外掛或 Phosphor Fill 的在 kit-data.js 寫 plugins／fill；版面和作品頁相同：左邊是同一套側欄（js/side-nav.js、css/side-nav.css，依上面七組分組、可搜尋、開關記憶兩頁共用、換頁用 View Transitions），`kit.html` 是總覽（介紹、共用變數、元件卡片），`kit.html?c=<元件>` 是單一元件頁（預覽、用法〔參考 shadcn：引入檔案、HTML、初始化，各有複製鈕〕、原始碼〔預設收合〕、規則、上一個／下一個）；每個元件的程式碼是 `kit/<元件>/` 的 markup.html／style.css／script.js 三個真檔案（共用變數在 kit/tokens.css），預覽用 iframe 隔離網站樣式，可複製單一分頁、完整頁面、共用變數；規則分何時用／不要／動態／無障礙，中英文寫在 kit-data.js，附來源練習；元件頁在預覽下方先顯示每類一行摘要（kit-data.js 的 BRIEF），完整規則預設收合、點開或「全部展開」才看。
- 元件程式碼和練習一樣用英文、註解中文，要有減少動態的處理。
