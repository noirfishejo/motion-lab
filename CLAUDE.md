# Motion Portfolio（動態練習作品集）

收藏 GSAP 練習的個人作品集。每個練習都能看即時預覽、看程式碼、一鍵複製，參考 CodePen 的用法。
純前端：HTML／CSS／JS＋GSAP（CDN），沒有後端和資料庫。需要用本機預覽伺服器開啟，因為作品頁要讀取程式碼檔案：
雙擊專案資料夾裡的 `開啟 Motion Lab.command`（或在專案資料夾執行 `python3 tools/serve.py`），再打開 http://localhost:5173 （這個伺服器關閉了快取，改檔後重新整理一定是最新版）。

作品頁版面：電腦版和寬平板（≥800px）左邊預覽固定在畫面上（整個預覽面板含內距、標題列在頁面剛打開、標題還在上面時就完整落在視窗裡：js/work.js 的 fitStage 量出面板起點，CSS 的 --stage-h 扣掉，最矮 240px），右邊依序是程式碼（預設展開、可收合，高度約預覽的六成）和重點筆記，讀筆記時預覽一直看得到。標題區由上往下一條線讀：分類（連到作品頁該分類）／日期 → 標題 → 摘要 → 標籤，收藏、分享按鈕放在右上角（和分類那一行同高），不擋在資訊中間。窄平板、手機（<800px）預覽和程式碼都跟著頁面捲動、各自不超過一個螢幕高，捲到程式碼時出現「回到預覽」按鈕。捲動類練習的預覽上有一層「點一下才捲動」的遮罩。預覽右上角的按鈕是同一頁的全螢幕（不開新分頁）。「作品列表」側欄的開關在作品頁頁首 logo 左邊；側欄參考 shadcn/ui 文件，依主題分組、只列短名稱（works.js 的 short），不顯示編號。≥1280px 固定在左側可收合（記住開關），較窄時覆蓋在畫面上。程式碼預設打開 JS 分頁；展開／收合程式碼有高度補間。重點筆記下面有預設收合的「適用情境與效能」（meta.json 的 useCases／cost／costNote）。介面上不顯示作品編號（和使用者溝通時用側欄的短名稱指練習，不用編號）；所有練習的自動示範包在 gsap.context 裡，使用者一按滑鼠或鍵盤就停；作品頁（works.html，js/works-page.js、css/works.css）左邊也有同一套練習列表側欄（js/side-nav.js）；篩選列捲到頂端會吸附在頁首下方，旁邊有搜尋（和分類一起篩選）。分類列和 GSAP 功能列各只佔一個 Tab 位置：分類用 ←／→（Home／End）直接切換，GSAP 功能用 ←／→ 移動、Enter／空白鍵選取；滑鼠照常點。下方第二排是 GSAP 功能快速篩選（單選，再按一次取消）和排序（最新／最早／名稱／GSAP 功能，預設最新，會記住）。複製按鈕：「複製 JS／CSS／HTML」只複製目前分頁，「複製完整頁面」合成一個可直接打開的 HTML。從側欄換頁不播進場動畫，改用瀏覽器內建的 View Transitions 淡出淡入（頁首、側欄不動，css/side-nav.css）；其他換頁（頁首、上一個／下一個）在 pagereveal 跳過 View Transitions、只播 GSAP 進場，兩種不疊在一起（各頁 head 的小程式）。頁首主選單（js/header.js 產生，參考 santalarch.com 的尺規頁首）：作品／規範／元件／Ease／紀錄 平均分佈（點 logo 回首頁）在 logo 和右邊按鈕之間（600px 以上 logo 那格和作品列表側欄同寬：第一條刻度落在側欄右邊線上，css/base.css 的頁首 grid），每項左邊有一條撐滿整格高、和底線相接的刻度（和右邊語言、配色按鈕格子的分隔線一樣），目前頁面只用底線亮的那段延伸到它來表示（沒有底色）；首頁開場時整個選單連底線都藏起來，播完才依序出現（底線畫出來→刻度長出來→文字捲上來）；換頁時亮線從上一頁的位置伸縮過去（sessionStorage 記住），滑過項目時整格由下往上反白、文字上捲，亮線滑過去預覽；手機（<600px）logo 只留方塊，選單收進漢堡選單，語言和配色按鈕也收進選單底部（就是頁首原本那兩顆，header.js 的 placeSettings 依寬度搬進搬出，不另做一套、不加說明文字；頁首只剩搜尋和漢堡；選單矮螢幕時可捲動）；600px 以上但選單文字放不下時（依語系的字長、右邊按鈕數，header.js 實際量每一格）也自動收進漢堡選單（html.nav-compact），選單文字不會被裁切（三條線變 ×、從頁首下方展開、選項依序升起，目前頁面整列反白，Esc 或點外面關閉）。標題字級全站統一：--fs-h1 每頁大標（首頁「作品」、規範、Ease）、--fs-h2 區塊和單一練習的標題、--fs-h3 卡片面板，不要另訂字級。網站架構（2026-11-25 重整）：首頁＝開場＋介紹網站的段落（js/home-story.js、js/home-data.js，參考 gsap.com：是什麼的大字逐字亮起＋練習數字、方法五步排在尺規上、七個分類入口連到 works.html?topic=、最新 6 個練習、工具入口）；作品格在作品頁 works.html；原本的「關於」頁已併入首頁並移除。首頁各段的標題到頁首、標題到內容的距離都和「最近做的練習」同一組（home.css 的 --story-top／--story-gap，手機一起縮小），最後一段「做練習時一起整理出來的」標題捲到頂後黏在頁首下方；不用 3D 轉角度（使用者 2026-11-25 看了會頭暈；前庭不適也是減少動態要避免的），改用遮罩、視差和「向上覆蓋」（每段捲完先停住、下一段從下面蓋上來、被蓋住的變暗），每段進場方式都不同：大字逐字亮起、數字從遮罩升起、方法步驟隨亮線由左往右擦出、分類卡片分欄視差＋從下緣遮罩長出、工具卡從中間往上下打開；最新練習是固定住橫向推進的輪播（參考 santalarch.com services：大字名稱整排推、縮圖從右擦進來且圖片比遮罩慢（視差）、左邊說明、右下 02 / 06；滑鼠停在縮圖上會播放真的練習，和作品卡共用 js/live-thumb.js，也有藍色外框、右下箭頭、眼睛游標；點上面的大字名稱留在首頁捲到那一張）。頁尾左邊只寫「© 2026 Motion Lab」。最新練習每張之間會停留（前後各留半段，第一張一進來不會被推走），固定時間＝橫向推進＋多一個螢幕高，下一段用負 margin 往上拉一個螢幕高、且至少一個螢幕高，推完時從底部蓋上來、捲完也不會露出下面（不要在外面再包一層固定：外層被固定時會有 transform，裡面固定的區塊會跑掉變空白）。動態規範、Ease 實驗室的進場和作品頁相同（interactions.js 的 pageReveal：標題、側欄依序浮上來，面板捲到時一批一批浮出）。頁首按鈕的磁吸：按鈕圖示平常只過渡透明度，transform 不能加 transition（會讓磁吸失效）。會動的圖示用 js/icons.js：載入 Phosphor 官方 Light SVG（存在專案的 icons/，不讀 CDN；新增圖示要下載放進去，check_site.py 會檢查），先描外框再填滿，滑過時各自有小動作（眨眼、搖鈴…），讀不到 SVG 時維持圖示字型。Ease 實驗室用 base.css 的 page-grid／side-panel／panel 版面。動態規範頁（guide.html，頁首「規範」連結）：原則、Ease 怎麼選、時長、依序出現、效能成本、CSS 還是 GSAP、實作檢查、減少動態；內容在 js/guide-data.js（中英文），最上面是「重點摘要」（動態規範、製作紀錄共用 js/takeaways.js：標題列是開關、預設收合，點開才看一條一行；SECTIONS 的 take，整列連到那一節，樣式和製作紀錄共用 guide.css 的 .takeaways），每條規則預設只顯示短語（brief），完整說明和相關練習收在每節標題旁的「看說明」，ease／時長／stagger 有可播放的示範，可「預覽減少動態」（標題下面）；目錄在左邊和作品頁、元件包同一套的側欄（js/side-nav.js：同頁錨點平滑捲過去、捲動時標示目前這一節、搜尋也比對每節的小標，手機從頁首左邊打開）。改動態規則時 DESIGN.md 第 8 節和 guide-data.js 一起更新。製作紀錄（making.html，頁首「紀錄」連結，js/making.js、js/making-data.js、css/making.css，版面和側欄目錄同動態規範；讀者設定為想學做法的人，所以最上面是「重點摘要」五條一行〔TAKEAWAYS，每行前面是所屬區塊的標題、整列連到該區塊〕，改版紀錄和踩過的坑每條預設只顯示標題〔踩過的坑加一行問題〕，點開才看原因／處理／預防，高度有補間，每區有「全部展開」）：起點（練習數、元件數、天數即時算）、參考與延伸（每個參考網站只寫出發點和自己的延伸，不寫沒學的部分、也不寫成抄來改）、設計系統（顏色、字級即時從 tokens.css 讀、對比當場算，改 token 或切亮暗色自動跟著變）、改版紀錄（日期＋做了什麼＋為什麼，時間線隨捲動畫出來）、踩過的坑（問題／原因／處理／預防＋三層預防機制）、用程式碼做設計（練習→元件→網站、每輪的流程）；文字用正式、具體的語氣；有新的重要改版決定時在 making-data.js 的 CHANGES 補一條（中英文）。Ease 實驗室（ease.html，頁首「Ease」連結，js/ease-lab.js）：選 ease 種類／方向／參數（back、elastic）／秒數，看曲線、x／scale／rotation／opacity 四種示範、最多 4 條比較賽道，複製 GSAP 或 CSS（有近似 cubic-bezier 就用，否則用 linear() 取樣）；網址 ?ease=&d= 記住設定，規範頁的 ease 名稱連到這裡。動態元件包（kit.html，頁首「元件」連結，js/kit.js、js/kit-data.js、css/kit.css）：把練習整理成可以直接複製的元件（目前 35 個，依元件角色分七組：Actions、Inputs & Forms、Selection、Navigation、Overlays、Feedback、Layout，參考 haoping.tw 的分類；一個元件可以同時在兩組〔kit-data.js 的 META：cats 第一個是主要分類、ix 互動方式、aka 搜尋別名〕；側欄和卡片只用英文名稱，中文名稱只放在單一元件頁標題下面；總覽頁有「互動方式」篩選〔Click／Hover／Drag／Scroll／Type／Keyboard，網址 ?ix= 記住〕；之後要補的列在 待做練習.md 的「元件包待做」），每個元件寫成 `initXxx(root, options)`、用 `data-k-<元件>` 自動初始化、`data-*` 設定，一頁可以放好幾個，回傳可操作的方法和 destroy()；需要外掛或 Phosphor Fill 的在 kit-data.js 寫 plugins／fill；版面和作品頁相同：左邊是同一套側欄（js/side-nav.js、css/side-nav.css，依上面七組分組、可搜尋、開關記憶兩頁共用、換頁用 View Transitions），`kit.html` 是總覽（介紹、共用變數、元件卡片），`kit.html?c=<元件>` 是單一元件頁（預覽、用法〔參考 shadcn：引入檔案、HTML、初始化，各有複製鈕〕、原始碼〔預設收合〕、規則、上一個／下一個）；每個元件的程式碼是 `kit/<元件>/` 的 markup.html／style.css／script.js 三個真檔案（共用變數在 kit/tokens.css），預覽用 iframe 隔離網站樣式，可複製單一分頁、完整頁面、共用變數；規則分何時用／不要／動態／無障礙，中英文寫在 kit-data.js，附來源練習；元件頁在預覽下方先顯示每類一行摘要（kit-data.js 的 BRIEF），完整規則預設收合、點開或「全部展開」才看。元件程式碼和練習一樣用英文、註解中文，要有減少動態的處理。首頁開場有聚光燈（js/hero-spec.js，同練習「聚光燈揭露」）：有滑鼠且 ≥600px 時，游標照到的地方露出開場背後的規格（格線、標題實際尺寸、參考線、expo.out 曲線、進場程式碼、練習數、游標座標），開場播完會自動掃過一次；觸控和窄螢幕不顯示。作品格：手機 1 欄、600px 起 2 欄、1680px 起 3 欄。首頁開場播完前只顯示開場本身（頁首按鈕、介紹段落、頁尾先藏起來；一開始就捲動時直接顯示）。開場播完後右下角出現捲動提示（home.js 的 initScrollCue：只有 --accent-fg 細線的 arrow-down、沒有底色，上下輕輕移動，一捲動就淡出不再出現，減少動態時不動）。作品格縮圖只播放畫面上看得到的，捲出畫面就暫停（滑過才載入練習的 iframe：js/live-thumb.js）。全站互動（js/interactions.js，把練習的動效用在網站上）：自訂游標取代系統游標（只有一個 8px 方塊，稍微落後滑鼠一點、比較滑順；可點的東西方塊放大成外框、作品卡變成實心方塊＋眼睛圖示；預覽／程式碼／輸入框換回系統游標；觸控與減少動態時用系統游標；頁首有「使用系統游標」開關〔js/header.js，只在會用自訂游標時出現〕，給在系統放大游標的人改回系統游標，localStorage 的 cursor 記住、全站套用，瀏覽器偵測不到系統游標大小所以只能手動選）、Markers 開關的滑塊伸縮（練習 11）、頁首圖示按鈕磁吸、篩選列（作品頁分類、元件包互動方式、管理頁）與程式碼分頁的滑動底色＋文字局部反白（interactions.js 的 slidingIndicator 直接載入元件包的 kit/text-invert：一塊藍底滑到選中項目，文字只在藍底蓋到的地方變白；第二個參數是底色上下內縮 px；容器裡會多一份複製的內容〔沒有 role、aria、data-*〕，找按鈕要用 data-*／role，不要只用 tag 或 class）、存檔結果用 Toast 通知；複製（作品頁、元件包、Ease 實驗室的所有複製鈕、分享連結）用元件包的 kit/copy-button 原地變勾（interactions.js 的 copyButton；分享連結另外跳附分享圖的 Toast）；說明文字用 data-tip（本站樣式的提示框，不用瀏覽器的 title；第一次停 0.45 秒才出現，剛看過的 0.4 秒內移到別的按鈕會直接滑過去，同練習 31）。搜尋建議欄的高亮底色只有一塊、會滑動（同練習 24）。提示框、Toast、複製按鈕、滑動底色直接用元件包的 kit/tooltip、kit/toast、kit/copy-button、kit/text-invert（interactions.js 的 loadKit 載入程式和樣式，網站只在 base.css 調層級），規範只維護一份；改這兩個元件就是改網站。頁首有全站搜尋（js/header.js 的 setupCommand）：元件包的指令面板 kit/command，搜尋按鈕或 ⌘K／Ctrl+K 打開，可搜練習、元件、頁面，也能切換配色、語言，第一次打開才載入。收藏（js/favorites.js）：作品卡縮圖右上角（滑過或聚焦時出現，已收藏和觸控裝置一直顯示；按鈕在連結外面，所以作品格的每格是 .work-item 包住 a.work-card 和 .fav-btn）和作品頁標題區（「分享連結」旁邊）都能收藏，存在 localStorage 的 favorites（只在這台裝置的瀏覽器），收藏中用 Phosphor Fill 的實心書籤；作品頁篩選列搜尋右邊的「已收藏」和分類、GSAP 功能、搜尋一起篩選，打開時上方出現收藏數量和「匯出 zip」（JSZip 匯出時才從 cdnjs 載入；每個練習一個資料夾 index.html／style.css／script.js，拿掉自動示範，加一頁目錄）；在「已收藏」裡取消收藏時卡片先留著，下次篩選才拿掉。作品頁 GSAP 功能 chip 的數字跟著目前的分類和搜尋重算，0 個的藏起來，顯示的標籤有變時整排淡出再由左至右逐一出現；選中的功能會記住：新分類裡沒有時先不套用（標籤藏起來），換回有它的分類會恢復選中；手機的 GSAP 功能和排序收進只有圖示的「篩選」按鈕；篩選組合沒有結果時顯示「清除篩選」。全螢幕預覽時其他區塊設成 inert，焦點在預覽裡按 Esc 也能關。搜尋（js/search.js）：自製清除鈕、模糊比對（打錯或漏字也找得到）、首頁有建議欄、找不到時顯示有動畫的空狀態。全站用 Lenis 平滑捲動（js/smooth.js，滾輪停下後微微滑行；減少動態時關閉）。

管理頁（manage.html，js/manage.js、css/manage.css）：只在 localhost 出現（頁首齒輪圖示），列出所有練習（含隱藏的，serve.py 的 GET /api/works），切換「顯示」會用 POST /api/works/<id>/hidden 寫回 meta.json 的 `"hidden": true`（顯示時不寫這個欄位）；build_works.py 跳過隱藏的練習（網站各頁、搜尋、練習數都看不到，作品頁網址會顯示找不到），make_og.py 也只算顯示中的。線上網站和手機打開只顯示說明。

手機（同一個 Wi-Fi）可以用 serve.py 顯示的區網網址開啟；不是 localhost 時「存回檔案」會隱藏，只能試改。

作品頁的程式碼可以在網頁上直接編輯、即時預覽；按「存回檔案」會透過 serve.py 寫回 `works/<id>/` 的檔案（只接受 localhost 網址、帶 X-Motion-Lab 標頭的本機請求，只能寫既有練習的 index.html／style.css／script.js；區網讀不到 .git 這類隱藏檔）。

## 練習程式碼的語言
`works/` 裡的程式碼（HTML 文字、class、變數、label、字串）一律用英文；註解可以用中文說明。

## 已定案的設計決策
| 項目 | 決定 |
|---|---|
| 模式 | 深色為主，另有亮色模式（`html[data-theme="light"]`，頁首右上角切換，預設跟著系統）。亮色的數值在 `tokens.css` 的亮色區塊。每個練習的 `style.css` 也有同一組亮色變數，`index.html` 開頭的小程式會跟著作品集切換（單獨打開時維持深色）；新增練習時要一起加。 |
| 背景 | `--bg #0B0D10` |
| 中性色 | `--text #F0F0F0`·`--muted #8F8C85`·`--surface #14161A`·`--line #23262B`·`--line-strong #3B3E44` |
| 強調色（克萊因藍） | 填色 `--accent #1733E5`（按鈕、色塊、動畫長條，上面放白字 `--accent-ink #FFFFFF`）；深色底上的字和線用 `--accent-fg #6E83FF`（篩選底線、標籤、連結、焦點框）。**#1733E5 不可以直接當字或細線放在深色底上**，對比只有 2.4:1。 |
| 字體 | Poppins（標題）／Inter Tight（內文）／JetBrains Mono（程式碼、標籤）／Noto Sans TC（中文備援） |
| 字重 | 中文大標 500；按鈕和 20px 以下的文字 ≤ 400～500；全站開啟 `-webkit-font-smoothing: antialiased`。深色底上的淺色字看起來會比實際更粗，所以字重要偏輕。 |
| 形狀 | 直角，所有圓角都是 0 |
| 圖示 | Phosphor Icons·Light（唯一例外：「選中」需要實心圖示時可加載 Fill，例如星等評分的實心星星） |
| 動態節奏 | expo 快出：GSAP 用 `expo.out`，CSS 用 `cubic-bezier(.16,1,.3,1)` |

所有數值都定義在 `css/tokens.css`，元件裡不寫死數值。完整的設計規範（顏色、字體、按鈕狀態、動態規則）見 **DESIGN.md**，改設計時兩邊一起更新。

## 參考網站
- 滾動敘事、3D 文字空間：https://santalarch.com/#works （用 ScrollTrigger＋CSS 做近似效果，不用 WebGL）
- 大字排版、暖紙白配黑：https://www.angelamilosevic.com/
- 分類篩選列、兩欄大圖作品格、捲動時 logo 縮小：https://www.koleksiyondesign.com/tr/projeler/

## 不要清單
- 不要大面積的螢光色。強調色只用在「選取中、可點擊、正在動」的地方。
- 不要圓角。
- 不要手繪 SVG 圖示，一律用 Phosphor。
- 中文和按鈕文字不要太粗（使用者回饋：太重會糊）。
- 標題、步驟、卡片前面不要加裝飾性編號或小標記（例如藍色的 01、02、kicker 小字；使用者 2026-12-02：「一看就很 AI 設計」）。功能性的數字保留（輪播 02 / 06 進度、篩選數量）。
- 假圖片、縮圖底不要用條紋（repeating-gradient），一律 `--surface-2` 純色底、圖示 `--muted`（網站、元件包、練習都一樣；只有東西本身是主角或狀態時例外，例如被拖曳的卡片、信用卡）。

## 語言
- 繁體中文＋英文（中文用台灣用語；分隔用「·」，不要用日文的中點「・」或其他日文字，check_site.py 會檢查）。頁首右上角切換（記住設定）；沒設定過就跟著瀏覽器語言；網址加 `?lang=en` 可直接開英文版（同一個分頁裡點進其他頁也維持英文；按切換鈕會拿掉網址參數）。
- 介面文字放在 `locales/zh-TW.json` 和 `locales/en.json`（兩邊的 key 要一致），不寫死在 HTML 裡。
- 練習資料（`js/works.js`）的 title、short、summary、notes 都寫成 `{ 'zh-TW': '…', en: '…' }`；新增練習時兩種語言都要填。

## 作品命名與分類
- **分類（topic）依用途**，不依 GSAP 功能：`forms` 表單／`overlays` 導覽與浮層／`feedback` 回饋與狀態／`pointer` 拖曳與游標／`transitions` 進場與轉場／`scroll` 捲動／`graphics` 文字與視覺效果。
- **title**：句型統一為「元件＋效果（＋情境）」的名詞片語：元件名稱放最前面，後面接它的動態效果，不寫成完整句子；用設計師會搜尋的詞，不用 GSAP 名詞開頭。例：「輸入框浮動標籤」「Logo 捲動時飛進頁首」「列表項目左滑刪除」；英文同樣是名詞片語、句首大寫：Input floating label、List item swipe to delete。
- **short**：側欄名稱，中文 8 個字以內。
- **tech**：主要的 GSAP 功能（Tween、Timeline、ScrollTrigger、Flip…），顯示在卡片右上角和作品頁第一個標籤；**tags** 放細節技巧。
- 作品頁側欄有搜尋，比對中英文名稱、分類、tech、tags。

## 新增作品
待做的練習依序列在 `待做練習.md`。請照 `新增作品.md` 的步驟：複製 `works/_template`，填該資料夾的 `meta.json`（serve.py 會自動把列表用的欄位合成 `js/works-data.js`，不要直接改它；重點筆記、適用情境、縮圖設定不放進去，作品頁打開時才讀該練習的 meta.json，所以每頁載入的資料不會隨練習數暴增），再執行 `python3 tools/make_thumbs.py <練習>` 產生首頁縮圖。

首頁縮圖是靜態圖片（每個練習 `thumb-dark.jpg`／`thumb-light.jpg`），滑鼠停在卡片上才載入真的練習。分享預覽圖是根目錄的 `og.png`（中文）和 `og-en.png`（英文），執行 `python3 tools/make_og.py` 產生（練習數量自動帶入）。英文版的分享連結是 `…/motion-lab/en/`（`en/index.html` 放英文的分享資訊，真人打開會轉到 `?lang=en`）。每個練習也有自己的分享圖 `works/<練習>/og.jpg`／`og-en.jpg`（`python3 tools/make_og.py <練習>`，版面 `tools/og-work.html`：深色底、縮圖、名稱、分類、GSAP 功能）；因為社群爬蟲不跑 JS、`work.html?id=` 只會顯示全站圖，`tools/build_works.py` 會替每個顯示中的練習產生靜態分享頁 `share/<練習>/`（英文 `share/<練習>/en/`，放 og meta，真人打開轉到 `work.html?id=`），隱藏的練習沒有分享圖和分享頁；作品頁標題區右邊的「分享連結」按鈕複製這個網址（在本機開時複製正式網站網址）。

## 版本管理
- 使用 git，每個改版主題開一個分支。
- 完成一個改版主題就自動 commit 並合併回 main，不用先問使用者（使用者 2026-11-20 指定）。回覆中說明存了哪個版本。

## 檢視網站
**改首頁、元件包、浮層、換頁、假圖片，或做新練習、新元件之前，先讀兩份錯誤清單：通用的 `~/.claude/skills/web-motion-pitfalls/SKILL.md`（使用者層級，所有專案共用）和專案的 `.claude/skills/motion-lab-pitfalls/SKILL.md`，做完照它們自查。新增元件包的元件用 `motion-lab-new-component`（`.claude/skills/motion-lab-new-component/SKILL.md`）。** 新增練習用專案的 skill `motion-lab-new-practice`（`.claude/skills/motion-lab-new-practice/SKILL.md`）。畫面有沒有太像 AI 設計用 `motion-lab-ai-look`。改版後或要驗收時，用專案的 skill `motion-lab-review`（`.claude/skills/motion-lab-review/SKILL.md`）：先跑 `python3 tools/check_site.py` 靜態檢查，再照清單看各寬度（含矮手機 375×667）、中英文、亮暗色，有固定（pin）的段落一定要用平滑捲動真的捲過去量位置。
