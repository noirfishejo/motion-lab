# 動態規範、製作紀錄、Ease 實驗室

改這些檔案之前先讀：js/guide*.js、js/making*.js、js/ease-lab.js、js/takeaways.js 和對應的 css

## Ease 實驗室：版面
- Ease 實驗室用 base.css 的 page-grid／side-panel／panel 版面。

## 動態規範頁
- 動態規範頁（guide.html，頁首「規範」連結）：原則、Ease 怎麼選、時長、依序出現、效能成本、CSS 還是 GSAP、實作檢查、減少動態；內容在 js/guide-data.js（中英文），最上面是「重點摘要」（動態規範、製作紀錄共用 js/takeaways.js：標題列是開關、預設收合，點開才看一條一行；SECTIONS 的 take，整列連到那一節，樣式和製作紀錄共用 guide.css 的 .takeaways），每條規則預設只顯示短語（brief），完整說明和相關練習收在每節標題旁的「看說明」，ease／時長／stagger 有可播放的示範，可「預覽減少動態」（標題下面）；目錄在左邊和作品頁、元件包同一套的側欄（js/side-nav.js：同頁錨點平滑捲過去、捲動時標示目前這一節、搜尋也比對每節的小標，手機從頁首左邊打開）。
- 改動態規則時 DESIGN.md 第 8 節和 guide-data.js 一起更新。

## 製作紀錄頁
- 製作紀錄（making.html，頁首「紀錄」連結，js/making.js、js/making-data.js、css/making.css，版面和側欄目錄同動態規範；讀者設定為想學做法的人，所以最上面是「重點摘要」五條一行〔TAKEAWAYS，每行前面是所屬區塊的標題、整列連到該區塊〕，改版紀錄和踩過的坑每條預設只顯示標題〔踩過的坑加一行問題〕，點開才看原因／處理／預防，高度有補間，每區有「全部展開」）：起點（練習數、元件數、天數即時算）、參考與延伸（每個參考網站只寫出發點和自己的延伸，不寫沒學的部分、也不寫成抄來改）、設計系統（顏色、字級即時從 tokens.css 讀、對比當場算，改 token 或切亮暗色自動跟著變）、改版紀錄（日期＋做了什麼＋為什麼，時間線隨捲動畫出來）、踩過的坑（問題／原因／處理／預防＋三層預防機制）、用程式碼做設計（練習→元件→網站、每輪的流程）；文字用正式、具體的語氣；有新的重要改版決定時在 making-data.js 的 CHANGES 補一條（中英文）。

## Ease 實驗室：功能
- Ease 實驗室（ease.html，頁首「Ease」連結，js/ease-lab.js）：選 ease 種類／方向／參數（back、elastic）／秒數，看曲線、x／scale／rotation／opacity 四種示範、最多 4 條比較賽道，複製 GSAP 或 CSS（有近似 cubic-bezier 就用，否則用 linear() 取樣）；網址 ?ease=&d= 記住設定，規範頁的 ease 名稱連到這裡。
