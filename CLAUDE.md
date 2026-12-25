# Motion Portfolio（動態練習作品集）

收藏 GSAP 練習的個人作品集。每個練習都能看即時預覽、看程式碼、一鍵複製，參考 CodePen 的用法。
純前端：HTML／CSS／JS＋GSAP（CDN），沒有後端和資料庫。需要用本機預覽伺服器開啟，因為作品頁要讀取程式碼檔案：
雙擊專案資料夾裡的 `開啟 Motion Lab.command`（或在專案資料夾執行 `python3 tools/serve.py`），再打開 http://localhost:5173 （這個伺服器關閉了快取，改檔後重新整理一定是最新版）。

## 改哪裡，先讀哪一份
各頁的版面、互動和做過的決定都在 `docs/`，**動手前先讀對應的那一份**，做完把有變的地方更新回同一份（不要寫回這裡；這份每次對話都會載入，只放到處都適用的規則）。

| 要改的東西 | 先讀 |
|---|---|
| 首頁（開場、介紹段落、最新練習輪播） | `docs/home.md` |
| 作品列表（篩選、搜尋、收藏、作品卡） | `docs/works.md` |
| 單一練習頁（預覽、程式碼、筆記、全螢幕） | `docs/work.md` |
| 頁首、主選單、漢堡選單、全站搜尋 | `docs/header.md` |
| 換頁轉場、進場、游標、提示框、滑動底色、圖示、平滑捲動、側欄 | `docs/site.md` |
| 動態規範、製作紀錄、Ease 實驗室 | `docs/guide.md` |
| 動態元件包（kit.html、`kit/`） | `docs/kit.md` |
| 管理頁、本機伺服器、存回檔案、縮圖、分享圖 | `docs/tools.md` |
| 顏色、字體、按鈕狀態、動態規則 | `DESIGN.md` |

## 到處都適用的規則
- 介面上不顯示練習編號；和使用者溝通時用側欄的短名稱（works.js 的 short）指練習。
- 標題字級只用 `--fs-h1`（每頁大標）／`--fs-h2`（區塊、單一練習標題）／`--fs-h3`（卡片、面板）。
- 文字量：先一行摘要，細節預設收合。
- 提示框、Toast、複製按鈕、滑動底色、全站搜尋直接用元件包（`kit/`）：改這些元件就是改網站。
- 練習的自動示範包在 `gsap.context` 裡，使用者一按滑鼠或鍵盤就停；所有動態都要有減少動態（prefers-reduced-motion）的處理。
- GSAP 會動到的 transform 不加 CSS transition；固定（pin）的段落外面不要再包一層固定。
- 不直接改自動產生的檔案：`js/works-data.js`、`share/`（改 `works/<練習>/meta.json`）。
- 改動態規則時，DESIGN.md 第 8 節和 `js/guide-data.js` 一起改；有重要的改版決定時，在 `js/making-data.js` 的 CHANGES 補一條（中英文）。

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
步驟和規則都在 skill `motion-lab-new-practice`（元件是 `motion-lab-new-component`）；還沒做的列在 `待做練習.md`。練習的資料寫在該資料夾的 `meta.json`，serve.py 會把列表用的欄位合成 `js/works-data.js`；重點筆記、適用情境、縮圖設定不放進去，作品頁打開時才讀該練習的 meta.json，所以每頁載入的資料不會隨練習數暴增。

縮圖、分享圖和檢查用收尾指令 `python3 tools/finish.py` 一次做完，細節見 `docs/tools.md`。

## 版本管理
- 使用 git，每個改版主題開一個分支。
- 完成一個改版主題就自動 commit 並合併回 main，不用先問使用者（使用者 2026-11-20 指定）。回覆中說明存了哪個版本。

## 檢視網站
每次改完都跑收尾指令，通過才 commit：`python3 tools/finish.py`。它會自動找出這個分支改過的練習和元件，重做過期的縮圖、分享圖，再跑下面兩個檢查（改到共用的頁首、側欄、版面時加 `--all`）。產生的圖片要打開看過。
- `python3 tools/check_site.py`：檔案（語系、練習資料、設計規範、連結）。
- `node tools/check_pages.mjs`：畫面（各寬度 × 中英文的溢出、文字裁切、按鈕換行、主控台錯誤）；改一半想單獨看某一頁時用 `node tools/check_pages.mjs 'kit.html?c=tabs'`。它看不到動畫手感、固定段落和浮層，這些還是要用瀏覽器看。

**改首頁、元件包、浮層、換頁、假圖片，或做新練習、新元件之前，先讀兩份錯誤清單：通用的 `~/.claude/skills/web-motion-pitfalls/SKILL.md`（使用者層級，所有專案共用）和專案的 `.claude/skills/motion-lab-pitfalls/SKILL.md`，做完照它們自查。新增元件包的元件用 `motion-lab-new-component`（`.claude/skills/motion-lab-new-component/SKILL.md`）。** 新增練習用專案的 skill `motion-lab-new-practice`（`.claude/skills/motion-lab-new-practice/SKILL.md`）。畫面有沒有太像 AI 設計用 `motion-lab-ai-look`。改版後或要驗收時，用專案的 skill `motion-lab-review`（`.claude/skills/motion-lab-review/SKILL.md`）：先跑 `python3 tools/check_site.py` 靜態檢查，再照清單看各寬度（含矮手機 375×667）、中英文、亮暗色，有固定（pin）的段落一定要用平滑捲動真的捲過去量位置。
