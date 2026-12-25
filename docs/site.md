# 全站共用：換頁、游標、互動、捲動

改這些檔案之前先讀：js/interactions.js、js/smooth.js、js/icons.js、js/side-nav.js、css/base.css、css/side-nav.css

## 換頁轉場
- 從側欄換頁不播進場動畫，改用瀏覽器內建的 View Transitions 淡出淡入（頁首、側欄不動，css/side-nav.css）；其他換頁（頁首、上一個／下一個）在 pagereveal 跳過 View Transitions、只播 GSAP 進場，兩種不疊在一起（各頁 head 的小程式）。

## 標題字級
- 標題字級全站統一：--fs-h1 每頁大標（首頁「作品」、規範、Ease）、--fs-h2 區塊和單一練習的標題、--fs-h3 卡片面板，不要另訂字級。

## 各頁進場
- 動態規範、Ease 實驗室的進場和作品頁相同（interactions.js 的 pageReveal：標題、側欄依序浮上來，面板捲到時一批一批浮出）。

## 會動的圖示
- 會動的圖示用 js/icons.js：載入 Phosphor 官方 Light SVG（存在專案的 icons/，不讀 CDN；新增圖示要下載放進去，check_site.py 會檢查），先描外框再填滿，滑過時各自有小動作（眨眼、搖鈴…），讀不到 SVG 時維持圖示字型。

## 全站互動：游標、滑動底色、複製、提示框
- 全站互動（js/interactions.js，把練習的動效用在網站上）：自訂游標取代系統游標（只有一個 8px 方塊，稍微落後滑鼠一點、比較滑順；可點的東西方塊放大成外框、作品卡變成實心方塊＋眼睛圖示；預覽／程式碼／輸入框換回系統游標；觸控與減少動態時用系統游標；頁首有「使用系統游標」開關〔js/header.js，只在會用自訂游標時出現〕，給在系統放大游標的人改回系統游標，localStorage 的 cursor 記住、全站套用，瀏覽器偵測不到系統游標大小所以只能手動選）、Markers 開關的滑塊伸縮（練習 11）、頁首圖示按鈕磁吸、篩選列（作品頁分類、元件包互動方式、管理頁）與程式碼分頁的滑動底色＋文字局部反白（interactions.js 的 slidingIndicator 直接載入元件包的 kit/text-invert：一塊藍底滑到選中項目，文字只在藍底蓋到的地方變白；第二個參數是底色上下內縮 px；容器裡會多一份複製的內容〔沒有 role、aria、data-*〕，找按鈕要用 data-*／role，不要只用 tag 或 class）、存檔結果用 Toast 通知；複製（作品頁、元件包、Ease 實驗室的所有複製鈕、分享連結）用元件包的 kit/copy-button 原地變勾（interactions.js 的 copyButton；分享連結另外跳附分享圖的 Toast）；說明文字用 data-tip（本站樣式的提示框，不用瀏覽器的 title；第一次停 0.45 秒才出現，剛看過的 0.4 秒內移到別的按鈕會直接滑過去，同練習 31）。
- 搜尋建議欄的高亮底色只有一塊、會滑動（同練習 24）。
- 提示框、Toast、複製按鈕、滑動底色直接用元件包的 kit/tooltip、kit/toast、kit/copy-button、kit/text-invert（interactions.js 的 loadKit 載入程式和樣式，網站只在 base.css 調層級），規範只維護一份；改這兩個元件就是改網站。

## 平滑捲動
- 全站用 Lenis 平滑捲動（js/smooth.js，滾輪停下後微微滑行；減少動態時關閉）。
