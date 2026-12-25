# 管理頁、本機伺服器、縮圖與分享圖

改這些檔案之前先讀：manage.html、js/manage.js、css/manage.css、tools/、share/

## 管理頁
- 管理頁（manage.html，js/manage.js、css/manage.css）：只在 localhost 出現（頁首齒輪圖示），列出所有練習（含隱藏的，serve.py 的 GET /api/works），切換「顯示」會用 POST /api/works/<id>/hidden 寫回 meta.json 的 `"hidden": true`（顯示時不寫這個欄位）；build_works.py 跳過隱藏的練習（網站各頁、搜尋、練習數都看不到，作品頁網址會顯示找不到），make_og.py 也只算顯示中的。
- 線上網站和手機打開只顯示說明。

## 手機開啟
- 手機（同一個 Wi-Fi）可以用 serve.py 顯示的區網網址開啟；不是 localhost 時「存回檔案」會隱藏，只能試改。

## 存回檔案
- 作品頁的程式碼可以在網頁上直接編輯、即時預覽；按「存回檔案」會透過 serve.py 寫回 `works/<id>/` 的檔案（只接受 localhost 網址、帶 X-Motion-Lab 標頭的本機請求，只能寫既有練習的 index.html／style.css／script.js；區網讀不到 .git 這類隱藏檔）。

## 縮圖與分享圖
- 首頁縮圖是靜態圖片（每個練習 `thumb-dark.jpg`／`thumb-light.jpg`），滑鼠停在卡片上才載入真的練習。
- 分享預覽圖是根目錄的 `og.png`（中文）和 `og-en.png`（英文），執行 `python3 tools/make_og.py` 產生（練習數量自動帶入）。
- 英文版的分享連結是 `…/motion-lab/en/`（`en/index.html` 放英文的分享資訊，真人打開會轉到 `?lang=en`）。
- 每個練習也有自己的分享圖 `works/<練習>/og.jpg`／`og-en.jpg`（`python3 tools/make_og.py <練習>`，版面 `tools/og-work.html`：深色底、縮圖、名稱、分類、GSAP 功能）；因為社群爬蟲不跑 JS、`work.html?id=` 只會顯示全站圖，`tools/build_works.py` 會替每個顯示中的練習產生靜態分享頁 `share/<練習>/`（英文 `share/<練習>/en/`，放 og meta，真人打開轉到 `work.html?id=`），隱藏的練習沒有分享圖和分享頁；作品頁標題區右邊的「分享連結」按鈕複製這個網址（在本機開時複製正式網站網址）。
