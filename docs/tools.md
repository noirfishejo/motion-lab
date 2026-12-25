# 管理頁、本機伺服器、縮圖與分享圖

改這些檔案之前先讀：manage.html、js/manage.js、css/manage.css、tools/、share/

## 管理頁
- 管理頁（manage.html，js/manage.js、css/manage.css）：只在 localhost 出現（頁首齒輪圖示），列出所有練習（含隱藏的，serve.py 的 GET /api/works），切換「顯示」會用 POST /api/works/<id>/hidden 寫回 meta.json 的 `"hidden": true`（顯示時不寫這個欄位）；build_works.py 跳過隱藏的練習（網站各頁、搜尋、練習數都看不到，作品頁網址會顯示找不到），make_og.py 也只算顯示中的。
- 線上網站和手機打開只顯示說明。

## 手機開啟
- 手機（同一個 Wi-Fi）可以用 serve.py 顯示的區網網址開啟；不是 localhost 時「存回檔案」會隱藏，只能試改。

## 存回檔案
- 作品頁的程式碼可以在網頁上直接編輯、即時預覽；按「存回檔案」會透過 serve.py 寫回 `works/<id>/` 的檔案（只接受 localhost 網址、帶 X-Motion-Lab 標頭的本機請求，只能寫既有練習的 index.html／style.css／script.js；區網讀不到 .git 這類隱藏檔）。

## 收尾指令
- `python3 tools/finish.py`：改完之後跑這一個，依序做縮圖 → 分享圖和分享頁 → check_site.py → check_pages.mjs（主要頁面＋改過的練習和元件），約 1 分鐘。前一個檢查沒過，後一個還是會跑；有問題回傳 1。
- 改過哪些：和 main 比，再加上還沒 commit 的。圖片比程式碼新就不重做，所以修完檢查的問題再跑一次很快；指定練習（`python3 tools/finish.py <練習>`）則一定重做。
- 刪除或隱藏練習時，也會更新全站分享圖的練習數。
- `--check` 只跑檢查；`--all` 畫面檢查加上每個練習頁和元件頁（約 3 分鐘）。
- 不會自動 commit，圖片要先打開看過。
- 需要截圖的工具共用 `tools/local_server.py`：5173 開著就用，沒開就自己啟動一個、用完關掉（以前沒開時會把 Chrome 的錯誤頁截成縮圖）。

## 畫面檢查
- 程式是所有專案共用的 `~/.claude/skills/web-qa-checklist/scripts/check_pages.mjs`；`tools/check_pages.mjs` 只是入口，指令不變。換電腦時要連同那個 skill 一起搬。
- 要檢查哪些頁、寬度、哪些要同一列、哪些不算問題、`--self-test` 的案例：改 `tools/check-pages.config.mjs`。
- 改共用程式前先讀該 skill 的「自動畫面檢查」，改完跑 `--self-test` 和這個專案的檢查。

## 縮圖與分享圖
- 首頁縮圖是靜態圖片（每個練習 `thumb-dark.jpg`／`thumb-light.jpg`），滑鼠停在卡片上才載入真的練習。
- 分享預覽圖是根目錄的 `og.png`（中文）和 `og-en.png`（英文），執行 `python3 tools/make_og.py` 產生（練習數量自動帶入）。
- 英文版的分享連結是 `…/motion-lab/en/`（`en/index.html` 放英文的分享資訊，真人打開會轉到 `?lang=en`）。
- 每個練習也有自己的分享圖 `works/<練習>/og.jpg`／`og-en.jpg`（`python3 tools/make_og.py <練習>`，版面 `tools/og-work.html`：深色底、縮圖、名稱、分類、GSAP 功能）；因為社群爬蟲不跑 JS、`work.html?id=` 只會顯示全站圖，`tools/build_works.py` 會替每個顯示中的練習產生靜態分享頁 `share/<練習>/`（英文 `share/<練習>/en/`，放 og meta，真人打開轉到 `work.html?id=`），隱藏的練習沒有分享圖和分享頁；作品頁標題區右邊的「分享連結」按鈕複製這個網址（在本機開時複製正式網站網址）。
