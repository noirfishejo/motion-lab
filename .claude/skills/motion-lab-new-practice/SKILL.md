---
name: motion-lab-new-practice
description: 在 Motion Lab 新增一個 GSAP 練習的完整流程：確認不重複、複製範本、寫練習（英文程式碼、亮暗色、自動示範可中斷、減少動態）、填 meta.json 中英文、瀏覽器驗收、產生縮圖與分享圖、更新待做清單、commit 合併。使用者說「新增練習」「做下一個練習」「做待做清單第 N 個」「做一個○○效果的練習」時使用。
---

# 新增一個 Motion Lab 練習

新增練習的步驟和規則**只寫在這一份**（根目錄的 `新增作品.md` 是給使用者看的簡短說明，不放規則）。
回報一律用繁體中文；提到練習用側欄的短名稱（short），不用編號。

## 0. 開始前
- **開工第一步**：先呼叫這份 skill，再讀 `~/.claude/skills/web-motion-pitfalls/SKILL.md`（通用陷阱）和 `.claude/skills/motion-lab-pitfalls/SKILL.md`（專案規則）的相關段落；不要做到一半才想起來。做完照兩份的「怎麼檢查」自查。
1. **確認不重複**：列出現有練習的名稱，看要做的效果是不是已經有了（或可以併進既有練習）。
   ```bash
   python3 -c "import json,glob;[print(p.split('/')[1], json.load(open(p))['short']['zh-TW']) for p in sorted(glob.glob('works/[0-9]*/meta.json'))]"
   ```
2. **待做清單**：使用者沒指定時，照 `待做練習.md` 的順序做第一個。開工前用一句話說要做哪一個、打算怎麼做（效果、GSAP 功能、互動方式）。
3. 伺服器用 `preview_start`（name：`motion-lab`）啟動，網址 http://localhost:5173 。回報連接埠已被使用時，代表使用者已經開著，直接用瀏覽器面板 `navigate` 過去就好。
4. 開分支：`git checkout -b practice-<slug>`。
5. 這個練習之後要收進元件包（`待做練習.md`「元件包待做」的項目）→ 同時呼叫 `motion-lab-new-component`，練習和元件一起做。

## 1. 建資料夾
- 編號＝目前最大編號＋1（兩位數），名稱用英文小寫加連字號：`works/58-otp-input`。
- `cp -R works/_template works/<id>`。範本已經有亮色變數、`[hidden]` 修正、跟著作品集切換配色的小程式，不要刪。

## 2. 寫練習（index.html／style.css／script.js）
**語言**：HTML 文字、class、變數、label、字串一律英文；註解可以寫中文，說明「為什麼」。

**樣式**
- 顏色用 style.css 最上面的變數，深色、亮色兩組都要有；強調色只用在「選取中、可點擊、正在動」的地方，不要大面積。
- 直角（不要圓角）；中文和按鈕文字字重 ≤ 500。
- 圖示只用 Phosphor Light：`<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/light/style.css">`，不手繪 SVG 圖示。
- 練習要在作品頁的預覽框裡看起來完整：窄（約 320px）和寬的預覽都要排得下，內容不寫死高度。

**script.js**
- 最上面放「試著改這幾個數字」的常數（時長、距離、ease），作品頁的人一眼就能改。
- 節奏預設 `expo.out`；只動 transform、opacity、clip-path；跟著游標的值用 `gsap.quickTo`。
- `const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;` 減少動態時直接顯示結果、不做大位移。
- **自動示範**（載入後自己播一次給人看）一定要這樣包：
  ```js
  // #region demo（複製時會自動拿掉這一段：只是載入後自己播一次給你看）
  const demo = gsap.context(() => {
    if (reduce) return;
    // …示範
  });
  // 只取消示範「排好的步驟」（一開始建立的 delayedCall、假游標）；步驟裡已經開始播的動畫讓它播完，
  // 不然整個 context 一起 kill，會連正在播的動畫一起停住，畫面卡在一半
  const demoSteps = demo.data.slice();
  // 自己動手（按滑鼠或鍵盤）就停掉示範，免得和你的操作互搶
  ['pointerdown', 'keydown'].forEach(type => addEventListener(type, () => demoSteps.forEach(a => a.kill()), { once: true, capture: true }));
  // #endregion demo
  ```
  **不要用 `demo.kill()`**：context 也會記錄 delayedCall 回呼裡建立的動畫，整個 kill 會讓正在播的動畫卡在一半（「通知鈴鐺」踩過，2026-11-30 全部 38 個練習一起改掉）。
- **timeline 裡的 `fromTo` 預設建立當下就套用起點**；要等輪到它才開始的（例如彈一下的 scale），加 `immediateRender: false`（「結帳步驟條」踩過）。
- 示範**不要呼叫 `.focus()`**（會把焦點從作品頁搶走）。
- `resize` 只在**寬度**變了才重算（作品頁展開程式碼時 iframe 只改高度，每一格都會觸發 resize），並且要 debounce。
- 蓋住其他內容的面板打開時，把被蓋住的區塊設成 `inert`；只在畫面上變化的數字或狀態，另外寫進 `aria-live` 區域。
- 可以用鍵盤操作，焦點框看得到；按鈕有可讀的名稱。
- ScrollTrigger 練習：meta.json 加 `"markers": true`，script.js 用
  `const SHOW_MARKERS = window.SHOW_MARKERS ?? new URLSearchParams(location.search).has('markers');`
- GSAP 外掛（SplitText、Flip、DrawSVG…）在 index.html 從 CDN 載入並 `gsap.registerPlugin()`；寫法參考 `gsap-core`、`gsap-plugins`、`gsap-scrolltrigger`、`gsap-performance` skill。
- 中文用 SplitText 時拆 `chars`，不要拆 `words`。
- **狀態 class（is-current、is-done…）在事件當下就設好，不要放進 timeline 的 `.call()`**；顏色變化也不要靠 CSS transition。
  縮圖工具的 `thumbAt` 會手動推進 GSAP 時間，`.call()` 可能被跳過、CSS transition 不會前進，縮圖會停在舊狀態（「結帳步驟條」踩過）。

## 3. 填 meta.json（serve.py 會自動合成 js/works-data.js，不要直接改它）
| 欄位 | 規則 |
|---|---|
| `title` | 「元件＋效果（＋情境）」的名詞片語，元件放最前面，用設計師會搜尋的詞，不用 GSAP 名詞開頭。英文也是名詞片語、句首大寫（例：輸入框浮動標籤／Input floating label） |
| `short` | 側欄名稱，中文 8 個字以內（英文一個詞算一個字） |
| `summary` | 一兩句：看得到什麼、怎麼互動、示範會播什麼 |
| `topic` | 依用途：`forms` 表單／`overlays` 導覽與浮層／`feedback` 回饋與狀態／`pointer` 拖曳與游標／`transitions` 進場與轉場／`scroll` 捲動／`graphics` 文字與視覺效果 |
| `tech` | 主要的 GSAP 功能（Tween、Timeline、ScrollTrigger、Flip、Draggable、SplitText、DrawSVG…）；`tags` 放細節技巧 |
| `date` | 今天的日期（YYYY-MM-DD）。首頁「最新練習」照日期排 |
| `useCases` | 從 `ecommerce`、`saas`、`brand`、`launch`、`content`、`app`、`trust` 挑 |
| `cost`／`costNote` | `light`／`medium`／`heavy`；原因用 locales 已有的 `costNote.*` key（transform、layout、blur、scroll、pin、clip、pointer、ticker、mask、flip3d、flip、svg、loop、particles、drag、3d、text、path、number、paint）。真的沒有合適的才新增，而且 zh-TW、en 兩個語系檔都要加 |
| `notes` | 3～5 則，每則 `code`＋中英文 `text`：這行在做什麼、**為什麼這樣寫**（取捨、踩過的坑）。code 或 text 裡寫到 GSAP 內建 ease（例如 `expo.out`、`back.out(2)`）會自動連到 Ease 實驗室 |
| 選填 | `markers`、`thumb`（縮圖對準的元素）、`thumbEnd`（截圖前跳到結尾）、`thumbAt`（示範播到第幾秒時截圖，游標互動類練習用） |

## 4. 瀏覽器驗收（`work.html?id=<id>`）
- 主控台沒有錯誤（`read_console_messages` onlyErrors）。
- 寬度 375 和 1440 各看一次；中文、英文（`?lang=en`）；亮色、暗色。
- 自動示範會播，而且一按滑鼠或鍵盤就停。
- 預覽右上角的全螢幕、程式碼分頁、「複製完整頁面」打開後能跑（示範那段被拿掉後不能出錯）。
- 作品頁的卡片、搜尋（中英文名稱、tech、tags）找得到。
- 用 `javascript_tool` 量預覽 iframe 裡 `scrollWidth` 沒有橫向溢出（check_pages.mjs 只量外框，不量預覽裡面）。

## 5. 縮圖、分享圖、清單
縮圖和分享圖都是必要的（check_site.py 會檢查）；之後改了練習的畫面或名稱，也要重跑這兩個指令。
```bash
python3 tools/make_thumbs.py <id>
```
- 用 Read 打開 `works/<id>/thumb-dark.jpg`、`thumb-light.jpg` 看：截到的是不是效果最好看的那一刻；不是的話調 `thumb`／`thumbAt`／`thumbEnd` 再重跑。
  沒設 `thumbAt` 時是等約 4.5 秒（虛擬時間）後截圖，示範不一定播得到，示範中段最好看的練習直接設 `thumbAt`。
  **`thumbAt` 最多約 4 秒**：工具每 16ms 推一格、整個截圖只有約 4.5 秒，設更大也推不到（「打字效果」踩過）。想截的畫面要排在示範的前 4 秒內。
```bash
python3 tools/make_og.py <id>
```
- 產生這個練習的分享圖 `works/<id>/og.jpg`、`og-en.jpg`（版面 `tools/og-work.html`，要先有縮圖），並更新全站分享圖（og.png、og-en.png）的練習數，最後重建分享頁 `share/<id>/`、`share/<id>/en/`。
- 用 Read 打開 `works/<id>/og.jpg`、`og-en.jpg` 看：名稱沒有被截斷、縮圖看得出效果。
- `share/<id>/` 是 `tools/build_works.py` 產生的，和分享圖一起 commit，不要手改。
- 從 `待做練習.md` 刪掉這一項；那份只放還沒做的，完成紀錄看 git。
- 新用到的 GSAP 技巧如果改變了動態規則，DESIGN.md 第 8 節和 `js/guide-data.js` 一起更新。

## 6. 檢查並存檔
```bash
python3 tools/check_site.py
node tools/check_pages.mjs 'work.html?id=<id>' works.html index.html
```
全部通過後 commit（訊息寫「新增練習『短名稱』：做了什麼」，結尾加 Co-Authored-By），合併回 main、刪掉分支；**不要 push**（使用者用 GitHub Desktop 推）。

## 7. 回報
1. 結果：新增了哪個練習（短名稱）、在哪裡看（作品頁網址）、存成哪個版本。
2. 做法與原因：用了哪些 GSAP 功能、互動怎麼設計、為什麼。
3. 檢查了什麼（寬度、語言、配色、縮圖），沒檢查到什麼（例如真手機觸控）。
4. 待做清單的下一個是什麼。
