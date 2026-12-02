// ═══════════════════════════════════════════════
// 製作紀錄頁的內容（中英文）：網站的製作過程——決策、遇到的問題、處理方式與預防機制
// 寫法：每一條都寫具體的原因與做法；細節留在 git 紀錄
// ex：相關練習的 id（練習被刪掉或隱藏時自動略過）
// ═══════════════════════════════════════════════
const L = (zh, en) => ({ 'zh-TW': zh, en });

export const SECTIONS = [
  { id: 'takeaways', title: L('先看重點', 'Key takeaways') },
  { id: 'start', title: L('起點', 'Starting point') },
  { id: 'refs', title: L('參考與延伸', 'References & variations') },
  { id: 'system', title: L('設計系統', 'Design system') },
  { id: 'changes', title: L('改版紀錄', 'Change log') },
  { id: 'pitfalls', title: L('踩過的坑', 'Problems & prevention') },
  { id: 'process', title: L('用程式碼做設計', 'Designing in code') }
];

// 先看重點：給學習者的五件事，每一條連到頁面裡對應的那一節（to＝節的 id）
export const TAKEAWAYS = [
  { title: L('先定動態的規則，再做效果', 'Set the motion rules first, then build effects'),
    text: L('全站只用一條 ease（expo.out）和一組時長，每個練習都從這裡出發。規則定了，之後新增東西就不必每次重新決定。', 'The whole site uses one ease (expo.out) and one set of durations, and every practice starts from them. With the rules fixed, nothing new has to be decided from scratch.'),
    to: 'system' },
  { title: L('動畫出問題，多半不在 GSAP', 'When an animation breaks, it is usually not GSAP'),
    text: L('磁吸失效、進場看起來直接跳到終點、固定段落變空白，原因都是瀏覽器的細節：CSS transition 疊在 transform 上、卡住的第一個畫格、外層的 transform。', 'A dead magnet effect, an entrance that jumps to its end, a blank pinned section: each came from a browser detail such as a CSS transition on transform, a stalled first frame, or a transform on an ancestor.'),
    to: 'pitfalls' },
  { title: L('減少動態是設計條件，不是補丁', 'Reduced motion is a design constraint, not a patch'),
    text: L('3D 轉角度的捲動讓使用者頭暈，所以整個移除，改用遮罩、視差和覆蓋；每個效果也都有減少動態的版本。', 'Scrolling with 3D tilt made a user dizzy, so it was removed and replaced with masks, parallax and covering. Every effect also has a reduced-motion version.'),
    to: 'changes' },
  { title: L('同樣的錯只犯一次', 'Make each mistake only once'),
    text: L('每個問題都寫成「規則、原因、檢查方式」，再配上靜態檢查和驗收流程；開工前讀、完成後自查。', 'Each problem is written as rule, cause and check, backed by static checks and a review routine: read before starting, self-check afterwards.'),
    to: 'pitfalls' },
  { title: L('練習、元件、網站', 'Practice, component, site'),
    text: L('效果先做成練習驗證，值得重複使用才整理成元件，最後讓網站自己用；改元件就是改網站。', 'An effect is verified as a practice, packaged as a component once it proves reusable, then used by the site itself, so changing the component changes the site.'),
    to: 'process' }
];

export const START = [
  L('學習 GSAP 的過程中，練習分散在不同資料夾與線上編輯器，要重新找到某個效果，必須先記得名稱與位置，再開啟檔案閱讀程式碼，累積的練習無法被有效複習與引用。',
    'While learning GSAP, practices were scattered across folders and online editors. Finding an effect again required remembering its name and location, then opening the files, so accumulated work could not be reviewed or reused effectively.'),
  L('本站因此訂下三個目標：提供可直接操作的即時預覽、將程式碼放在預覽旁並可一鍵複製、以設計師實際會搜尋的詞彙命名與分類。練習累積到一定數量後，進一步整理為動態規範與元件包，網站本身也改用這些元件，形成「練習、元件、網站」的循環。',
    'The site therefore set three goals: a live, interactive preview; code beside it, copyable in one action; and names and categories based on the words designers actually search for. Once enough practices existed they were consolidated into a motion guideline and a component kit, and the site began using those components itself, forming a practice, component, site cycle.')
];

// 參考網站：出發點（觀察到哪一種動態）→ 自己的延伸（改成什麼、用在哪裡）
export const REFS_INTRO = L(
  '下列網站是動態效果的靈感來源。目的在於研究「這類動態還能應用在哪裡、能怎麼變化」：每一項都以練習或元件重新實作，並依本站的需求調整。',
  'The sites below are sources of motion inspiration. The aim is to study where such an effect can be applied and how it can vary: each one was re-implemented as a practice or component and adapted to this site’s needs.');

export const REFS = [
  { site: 'santalarch.com', href: 'https://santalarch.com/#works',
    from: L('尺規式頁首；固定畫面、橫向推進的服務輪播；縮圖移動速度比遮罩慢的視差。', 'A ruler-style header; a pinned, horizontally advancing carousel; thumbnails moving slower than their masks (parallax).'),
    vary: L('頁首的亮線在換頁時由上一頁的位置伸縮到新位置，並在窄螢幕自動收進選單；輪播改為展示最新練習，滑過縮圖時載入真實可操作的練習。', 'The header’s lit line stretches from the previous page’s position on navigation and collapses into a menu on narrow screens; the carousel shows the latest practices and loads the live practice on hover.') },
  { site: 'gsap.com', href: 'https://gsap.com/',
    from: L('首頁先說明網站內容：大字陳述逐字亮起、數字、方法步驟。', 'A home page that first states what the site is: a headline lighting up word by word, numbers, method steps.'),
    vary: L('套用在本站首頁：逐字亮起搭配練習數量，方法五步沿尺規由左往右擦出，每一段使用不同的進場方式。', 'Applied to this home page: word-by-word reveal paired with the practice count, five method steps wiped in along a ruler, each section entering differently.') },
  { site: 'koleksiyondesign.com', href: 'https://www.koleksiyondesign.com/tr/projeler/',
    from: L('分類篩選列；捲動時縮小的 logo。', 'A category filter bar; a logo that shrinks on scroll.'),
    vary: L('篩選列改為單一藍色底色滑動，文字僅在底色覆蓋處反白，並整理成元件；logo 的捲動效果獨立成練習。', 'The filter bar became a single sliding highlight whose text inverts only where covered, packaged as a component; the logo scroll effect became its own practice.'),
    ex: ['03-scroll-logo', '94-text-invert'] },
  { site: 'aiu.is', href: 'https://aiu.is/',
    from: L('以游標互動驅動的版面效果。', 'Layout effects driven by the cursor.'),
    vary: L('拆解為四個練習：字母變方塊、點陣推開、撥動分隔線、按鈕動效，各自探討不同的游標反應方式。', 'Broken down into four practices (letter-grid blob, dot-grid repel, elastic string, button hovers), each exploring a different cursor response.'),
    ex: ['50-letter-grid-blob', '51-dot-grid-repel', '52-elastic-string', '49-button-hovers'] },
  { site: 'angelamilosevic.com', href: 'https://www.angelamilosevic.com/',
    from: L('以大字級標題與留白撐起版面。', 'Layout carried by large headings and white space.'),
    vary: L('建立三級標題字級並全站統一；預設深色，另提供亮色模式，所有練習同步跟隨。', 'A three-level heading scale used site-wide; dark by default with a light mode that every practice follows.') },
  { site: 'shadcn/ui · haoping.tw', href: 'https://ui.shadcn.com/',
    from: L('元件文件的結構：依角色分組的側欄、精簡的使用步驟。', 'The structure of component docs: a role-grouped sidebar and concise usage steps.'),
    vary: L('元件包採同樣的分組與「引入檔案、HTML、初始化」三段用法，但元件不依賴框架，複製三個檔案即可使用。', 'The kit uses the same grouping and a three-step usage (import, HTML, init), but components are framework-free: copy three files and use them.') }
];

// 設計系統：每條決定附上原因；數值由頁面即時從 css/tokens.css 讀出來（改 token 時這頁自動跟著變）
export const SYSTEM = {
  color: {
    title: L('單一強調色，拆成兩個 token', 'One accent, split into two tokens'),
    text: L('克萊因藍 #1733E5 作為填色表現良好，但作為深色背景上的文字或細線，對比僅 2.4:1，低於 WCAG 4.5:1 的文字標準。因此拆為兩個 token：--accent 僅用於填色（其上放白字），--accent-fg 為較亮的藍，專供文字與線條使用。下方數值由本頁即時計算。',
      'Klein blue #1733E5 works as a fill, but as text or a hairline on the dark background its contrast is only 2.4:1, below the WCAG 4.5:1 text threshold. It is therefore split into two tokens: --accent for fills only (with white text on top) and --accent-fg, a lighter blue reserved for text and lines. The values below are computed live on this page.')
  },
  type: {
    title: L('三級標題字級，全站共用', 'Three heading sizes, site-wide'),
    text: L('各頁分別訂定字級時，換頁後標題大小不一致。統一為 --fs-h1／h2／h3 並禁止另訂。淺色字在深色背景上視覺上偏粗，因此中文大標限用字重 500，按鈕與小字不超過 500。',
      'When each page defined its own sizes, headings changed size between pages. They are now unified as --fs-h1/h2/h3, with no additional sizes allowed. Light text appears heavier on dark backgrounds, so Chinese headings are limited to weight 500 and buttons and small text never exceed it.')
  },
  shape: {
    title: L('直角', 'Square corners'),
    text: L('所有圓角為 0。搭配尺規頁首與格線，使介面呈現工程圖般的秩序，讓動態成為視覺主角。',
      'All radii are 0. Together with the ruler header and grid lines the interface reads as a technical drawing, keeping motion as the visual subject.')
  },
  motion: {
    title: L('單一預設 ease', 'A single default ease'),
    text: L('採用 expo 快出：起始即完成大部分位移，尾段緩慢收斂。GSAP 使用 expo.out，CSS 使用 cubic-bezier(.16,1,.3,1)，兩者感受一致。',
      'Expo out is used: most of the displacement completes immediately and the tail settles slowly. expo.out in GSAP and cubic-bezier(.16,1,.3,1) in CSS give the same feel.'),
    ex: ['74-motion-tokens']
  }
};

// 改版紀錄：日期、做了什麼、為什麼（時間由舊到新）
export const CHANGES = [
  { date: '2026-11-23',
    title: L('分類由 GSAP 功能改為使用情境', 'Categories by use case instead of GSAP feature'),
    why: L('使用者搜尋時的思考單位是元件與情境（例如「Toast」），而非 API 名稱（例如「Timeline」）。GSAP 功能保留於卡片標示，並另設篩選。', 'Users think in components and situations (for example “toast”), not API names (for example “timeline”). The GSAP feature stays as a card label with its own filter.') },
  { date: '2026-11-23',
    title: L('作品格改用靜態縮圖', 'Static thumbnails in the grid'),
    why: L('數十個 iframe 同時執行動畫，負擔過高。改為深、淺色各一張截圖，滑過時才載入實際練習，捲出畫面即暫停。', 'Dozens of iframes animating at once was too costly. Each card now uses a dark and a light screenshot, loads the live practice on hover and pauses when off-screen.') },
  { date: '2026-11-25',
    title: L('首頁移除 3D 轉角度的捲動效果', 'Removed 3D-tilt scrolling from the home page'),
    why: L('實際操作時，畫面隨捲動旋轉造成明顯頭暈。這類前庭不適也是減少動態設定所要避免的情況，因此不保留該效果，改以遮罩、視差與「向上覆蓋」表現層次，每個段落使用不同的進場方式。', 'In actual use the page rotating with scroll caused noticeable dizziness. Vestibular discomfort of this kind is what reduced-motion settings exist to avoid, so the effect was dropped in favour of masks, parallax and sections covering one another, with a different entrance per section.'),
    ex: ['33-clip-reveal', '22-parallax', '37-stacking-cards'] },
  { date: '2026-11-25',
    title: L('「關於」併入首頁，作品格獨立成作品頁', 'About merged into home; grid moved to its own Works page'),
    why: L('首頁的任務調整為說明網站（是什麼、怎麼做、從哪裡開始）。作品格獨立後，分類可直接以網址參數指定，從首頁的分類入口一步進入。', 'The home page’s job became explaining the site (what it is, how it works, where to start). With the grid on its own page, a category can be set through a URL parameter and entered in one step from the home page.') },
  { date: '2026-11-30',
    title: L('練習資料拆為列表與詳細兩份', 'Practice data split into list and detail'),
    why: L('每一頁都載入全部練習的筆記，資料量隨練習數線性成長。列表只保留必要欄位（196 KB 降為 47 KB），筆記改於開啟作品頁時才讀取。', 'Every page loaded every practice’s notes, so payload grew linearly with the number of practices. The list keeps only required fields (196 KB reduced to 47 KB); notes load when a work page opens.') },
  { date: '2026-11-30',
    title: L('新增「使用系統游標」開關', 'Added a “use system cursor” switch'),
    why: L('放大系統游標的使用者難以看見 8px 的自訂方塊，而瀏覽器無法偵測游標大小，因此將選擇權交給使用者，並記住設定。', 'Users who enlarge the system cursor cannot easily see an 8px custom square, and browsers cannot detect cursor size, so the choice is left to the user and remembered.') },
  { date: '2026-12-01',
    title: L('換頁淡入僅用於側欄切換', 'Page cross-fade limited to sidebar navigation'),
    why: L('瀏覽器的換頁轉場與 GSAP 進場重疊時，會先淡入空白畫面再播進場，產生停頓。現在兩者擇一使用（細節見「踩過的坑」）。', 'When the browser’s page transition overlapped the GSAP entrance, a blank page faded in before the entrance played, causing a stall. Only one of the two now runs (details under Problems & prevention).') },
  { date: '2026-12-02',
    title: L('移除標題前的裝飾性編號', 'Removed decorative numbering'),
    why: L('標題與步驟前的藍色編號（01、02）只具裝飾作用，不傳達資訊，且帶有範本化的觀感。僅保留具功能的數字，例如輪播進度與篩選數量。', 'Blue numerals (01, 02) before headings and steps were purely decorative, conveyed no information and gave a templated impression. Only functional numbers remain, such as carousel progress and filter counts.') },
  { date: '2026-12-02',
    title: L('網站直接使用元件包的元件', 'The site now runs on its own kit'),
    why: L('提示框、Toast、複製按鈕與篩選列的滑動底色都載入元件包的同一份實作。程式碼與規範各只維護一份，修改元件即同步修改網站，也等於持續驗證元件的可用性。', 'Tooltips, toasts, copy buttons and the filter bar’s sliding highlight all load the kit’s implementation. Code and spec are each maintained once, changing a component updates the site, and the site continuously validates the components.'),
    ex: ['94-text-invert', '91-copy-button'] },
  { date: '2026-12-02',
    title: L('製作紀錄改成「先看重點、細節收合」', 'Making-of page: key takeaways first, details folded'),
    why: L('這一頁的讀者是想學做法的人，全部展開的長文容易讓人讀不完。現在最上面先列五個重點並連到對應章節，改版紀錄與踩過的坑每條預設只顯示標題，點開才看原因與處理，也可以整區全部展開。', 'The readers are people who want to learn the method, and a fully expanded long page is hard to finish. The page now opens with five takeaways linked to their sections; each change and pitfall shows only its title until opened, and a section can also be expanded all at once.') }
];

// 踩過的坑：問題／原因／處理／預防（對應 .claude/skills 的錯誤清單）
export const PITFALLS_INTRO = L(
  '開發過程中遇到的問題，都記錄成「規則、原因、檢查方式」三段式的錯誤清單，開始新工作前先閱讀、完成後逐條自查。下列為其中具代表性的項目。',
  'Problems met during development are recorded in a pitfalls list as rule, cause and check. It is read before new work starts and used to self-review afterwards. The items below are representative.');

export const PITFALLS = [
  { title: L('固定段落外層再包一層固定，內容變成空白', 'Nesting a pin inside another pin leaves the content blank'),
    problem: L('首頁「最近做的練習」捲到時整片空白。', 'The home page’s “latest practices” section scrolled into an empty screen.'),
    cause: L('外層被 ScrollTrigger 固定後帶有 transform，使內層 position: fixed 的區塊改以外層為定位基準，位置因此偏離。', 'Once the outer element is pinned by ScrollTrigger it carries a transform, so an inner position: fixed block is positioned against the outer element and ends up displaced.'),
    fix: L('拿掉外層固定，改為延長同一個固定的長度（橫向推進加上一個螢幕高），下一段以負 margin 上拉覆蓋。', 'Removed the outer pin and instead lengthened the single pin (horizontal travel plus one viewport height), pulling the next section up over it with a negative margin.'),
    guard: L('寫入錯誤清單；驗收時以 Lenis 的 scrollTo 將每個固定段落實際捲到頂端並量測位置。', 'Added to the pitfalls list; review scrolls every pinned section to its top with Lenis scrollTo and measures positions.'),
    ex: [] },
  { title: L('換頁時畫面停頓，自己的進場動畫被蓋掉', 'Page navigation stalls and hides the page’s own entrance'),
    problem: L('從頁首換頁時，新頁面延遲才出現，GSAP 進場看不到。', 'After navigating from the header the new page appeared late and its GSAP entrance was not visible.'),
    cause: L('瀏覽器對舊頁面截圖後凍結畫面，直到新頁面就緒；若只在新頁面的 pagereveal 才跳過轉場，已經太晚。', 'The browser snapshots the old page and freezes the screen until the new page is ready; skipping only in the new page’s pagereveal is too late.'),
    fix: L('在舊頁面的 pageswap 判斷：不是從側欄點擊就呼叫 skipTransition()。僅側欄切換使用 View Transitions。', 'Decide in the old page’s pageswap: unless navigation came from the sidebar, call skipTransition(). View Transitions are used only for sidebar navigation.'),
    guard: L('每個含側欄的頁面 head 放同一段程式；規則寫入通用錯誤清單。', 'The same snippet sits in the head of every sidebar page; the rule is in the general pitfalls list.') },
  { title: L('浮層開啟時，滾輪捲動到背後的頁面', 'Wheel scrolling reaches the page behind an open overlay'),
    problem: L('指令面板、彈窗開啟時，列表無法捲動，背景頁面卻在移動。', 'With the command palette or a dialog open, the list would not scroll while the page behind it moved.'),
    cause: L('Lenis 會攔截整頁的滾輪事件；<dialog> 的 showModal 只阻擋點擊與焦點，不阻擋捲動。', 'Lenis intercepts wheel events for the whole page; <dialog> showModal only blocks clicks and focus, not scrolling.'),
    fix: L('浮層根元素加上 data-lenis-prevent，開啟時 lenis.stop()、關閉時 start()，並鎖住 html 的 overflow。', 'Added data-lenis-prevent to the overlay root, call lenis.stop() on open and start() on close, and lock the html overflow.'),
    guard: L('驗收時以真實滾輪在列表與背景各捲一次：列表的 scrollTop 必須改變、scrollY 不得改變。', 'Review uses a real wheel on the list and on the background: the list’s scrollTop must change and scrollY must not.') },
  { title: L('頁首按鈕的磁吸效果失效', 'Header button magnet effect stopped working'),
    problem: L('語言、配色按鈕的圖示無法跟隨游標。', 'The language and theme buttons’ icons stopped following the cursor.'),
    cause: L('transform 同時設有 CSS transition，GSAP 每個畫格寫入的值被過渡延遲，圖示追不上游標。', 'transform also had a CSS transition, so the values GSAP writes every frame were delayed and the icon lagged behind the cursor.'),
    fix: L('圖示平時只對透明度做過渡，transform 不設 transition。', 'The icon now transitions only opacity; transform has no transition.'),
    guard: L('寫入專案說明（CLAUDE.md）作為動態屬性的撰寫規則。', 'Recorded in CLAUDE.md as a rule for animated properties.') },
  { title: L('進場動畫看起來「頓一下就直接出現」', 'Entrance animation seems to jump straight to the end'),
    problem: L('頁面進場缺少位移過程，像是瞬間出現。', 'Page entrances lacked the displacement and looked instantaneous.'),
    cause: L('頁面程式剛初始化完的那一個畫格常延遲 50 到 100 ms；expo.out 在前 0.15 秒就走完大半位移，剛好被延遲的畫格吃掉。', 'The frame right after page initialisation often stalls 50 to 100 ms; expo.out covers most of its displacement in the first 0.15 s, which the stalled frame swallows.'),
    fix: L('先設好動畫起點，等兩個 requestAnimationFrame 之後再播放（afterSettle）。', 'Set the start state immediately and play after two requestAnimationFrame ticks (afterSettle).'),
    guard: L('以 long-animation-frame 與逐格記錄 rAF 間隔量測，不只依賴截圖判斷。', 'Measured with long-animation-frame and per-frame rAF intervals rather than screenshots alone.') },
  { title: L('補間 clip-path 時邊界跳動', 'clip-path tween jumps at the boundary'),
    problem: L('文字局部反白的邊界在補間途中出現跳動。', 'The boundary of the partial text inversion jumped during the tween.'),
    cause: L('瀏覽器會將 inset() 的起點簡寫（四個值變成兩個），GSAP 無法逐值對應而直接切換。', 'Browsers shorthand the start of inset() (four values become two), so GSAP cannot match values one to one and snaps instead.'),
    fix: L('改為補間 CSS 變數，clip-path 以 calc() 讀取該變數。', 'Tween CSS variables instead and let clip-path read them through calc().'),
    guard: L('收進通用錯誤清單，並整理為元件 kit/text-invert，由單一實作處理。', 'Added to the general pitfalls list and packaged as kit/text-invert so one implementation handles it.'),
    ex: ['94-text-invert'] },
  { title: L('日期範圍底色逐格跳動且有接縫', 'Date-range highlight steps cell by cell with seams'),
    problem: L('選取範圍的底色一格一格出現，格與格之間有縫。', 'The range highlight appeared cell by cell with gaps between cells.'),
    cause: L('每一格各自補間 scaleX 並錯開時間；半透明底色在邊界重疊時還會變深。', 'Each cell tweened scaleX separately with staggered timing; semi-transparent fills also darkened where they overlapped.'),
    fix: L('以同一個數值補間範圍的兩端（單位為格），每一格依該數值切段繪製，跨週也連續；改用不透明的混色。', 'Tween the range’s two ends with a single value (in cells), draw each cell’s segment from it so it stays continuous across weeks, and use an opaque mixed colour.'),
    guard: L('寫入通用錯誤清單「延伸、交換類的動態」一節。', 'Recorded in the general pitfalls list under extending and swapping motion.') },
  { title: L('自動示範被打斷後，畫面停在一半', 'Interrupting an auto demo leaves the screen half-finished'),
    problem: L('使用者開始操作時，示範被中止，元件卡在中間狀態。', 'When the user started interacting, the demo stopped and left a component mid-state.'),
    cause: L('直接終止整個 gsap.context，已經開始的動畫停在中途。', 'The whole gsap.context was killed, freezing animations that had already started.'),
    fix: L('只取消尚未開始的排程步驟，已開始的動畫播完；一次修正 38 個練習。', 'Only the not-yet-started scheduled steps are cancelled and running animations finish; fixed across 38 practices at once.'),
    guard: L('「示範可被中斷且不留半途狀態」列入新增練習流程的檢查項目。', '“Demos are interruptible and leave no half state” is now a checklist item when adding a practice.') },
  { title: L('預覽 iframe 內的同頁連結載入整個外層頁面', 'A same-page link inside a preview iframe loads the whole outer page'),
    problem: L('指令面板預覽裡點選連結，預覽中又出現整個元件包頁面。', 'Clicking a link in the command palette preview displayed the entire kit page inside the preview.'),
    cause: L('srcdoc 中的相對網址以外層頁面解析，a.href 變成外層網址。', 'Relative URLs in srcdoc resolve against the outer page, so a.href becomes the outer URL.'),
    fix: L('同頁錨點只修改 location.hash。', 'Same-page anchors only change location.hash.'),
    guard: L('收進通用錯誤清單的 iframe 預覽一節；示範的每個連結都要有看得見的結果。', 'Added to the iframe preview section of the general list; every demo link must have a visible result.') },
  { title: L('驗收時動畫看起來沒有播放', 'Animations appear not to play during review'),
    problem: L('以瀏覽器工具驗收時，GSAP 動畫停在起點。', 'While reviewing with browser tooling, GSAP animations sat at their start state.'),
    cause: L('瀏覽器面板隱藏或分頁不在前景時，requestAnimationFrame 暫停，GSAP 的 ticker 時間停在 0。', 'When the browser pane is hidden or the tab is in the background, requestAnimationFrame pauses and GSAP’s ticker time stays at 0.'),
    fix: L('量測前先確認分頁在前景、面板顯示；數值以 javascript 讀取驗證，截圖只用於最後確認版面。', 'Confirm the tab is foregrounded and the pane visible before measuring; verify values by reading them with JavaScript and use screenshots only for the final layout check.'),
    guard: L('寫入通用錯誤清單「用瀏覽器工具驗收」一節。', 'Recorded in the general list under verifying with browser tools.') }
];

// 預防機制：三道檢查
export const GUARDS = {
  title: L('預防再次發生', 'Preventing recurrence'),
  text: L('單靠記憶無法保證不再重複同樣的錯誤，因此把預防做成三層固定流程：',
    'Memory alone cannot guarantee a mistake is not repeated, so prevention is built as three fixed layers:'),
  items: [
    { name: L('錯誤清單', 'Pitfalls lists'), text: L('分為通用（不限專案）與專案專屬兩份，每條為「規則、原因、檢查方式」；開始工作前先讀，完成後逐條自查。', 'Two lists, general (project-independent) and project-specific, each entry written as rule, cause and check; read before starting and used to self-review afterwards.') },
    { name: L('靜態檢查', 'Static checks'), text: L('tools/check_site.py 自動檢查可機械判斷的項目：中英文語系 key 一致、連結與圖示檔案存在、中文裡的日文字元、條紋假圖片等。', 'tools/check_site.py automatically checks what can be decided mechanically: matching zh/en locale keys, existing links and icon files, Japanese characters in Chinese text, striped placeholder images and more.') },
    { name: L('驗收流程', 'Review routine'), text: L('依固定清單檢視各寬度（含 375×667）、中英文、亮暗色；固定段落一定以平滑捲動實際捲過去量測位置，不只看靜態畫面。', 'A fixed checklist covers every width (including 375×667), both languages and both themes; pinned sections are always scrolled through with smooth scrolling and measured, not judged from static views.') }
  ]
};

export const PROCESS = {
  flow: {
    title: L('練習、元件、網站', 'Practice, component, site'),
    text: L('一個效果先做成練習驗證可行性，確認有重複使用價值後整理為元件包的元件，最後讓網站本身改用該元件。篩選列的滑動底色即依此路徑完成：先是「局部反白」練習，接著整理為 kit/text-invert，現在由作品頁、元件包與管理頁共同使用。',
      'An effect is first built as a practice to verify feasibility, packaged as a kit component once it proves reusable, and finally adopted by the site itself. The filter bar’s sliding highlight followed this path: the “text invert” practice, then kit/text-invert, now shared by the Works, Kit and Manage pages.'),
    steps: [L('練習', 'Practice'), L('元件', 'Component'), L('網站', 'Site')]
  },
  loop: {
    title: L('每一輪的工作流程', 'Workflow for each round'),
    text: L('由設計者決定方向並驗收畫面，Claude 負責實作與檢查。每一輪依下列順序完成後才存檔：',
      'The designer sets direction and signs off on the result; Claude implements and checks. Each round is completed in this order before it is saved:'),
    steps: [
      L('提出構想，先確認沒有與既有練習重複', 'Propose an idea and confirm it does not duplicate an existing practice'),
      L('實作（程式碼用英文、註解用中文）', 'Implement (English code, Chinese comments)'),
      L('靜態檢查：連結、語系、圖示、用字', 'Static checks: links, locales, icons, wording'),
      L('瀏覽器驗收：各寬度、中英文、亮暗色，並實際捲動量測', 'Browser review across widths, languages and themes, with real scrolling and measurement'),
      L('新發現的問題寫入錯誤清單', 'Record newly found problems in the pitfalls list'),
      L('commit 並合併回 main', 'Commit and merge to main')
    ]
  },
  memory: {
    title: L('把決定寫成文件', 'Decisions are written down'),
    text: L('每次對話都從零開始，決定不能只存在對話裡。CLAUDE.md 記錄網站規則，DESIGN.md 記錄設計規範，錯誤清單記錄已發生的問題；新增練習、新增元件與驗收各有固定流程。本頁也屬於這套文件的一部分。',
      'Every conversation starts from zero, so decisions cannot live only in chat. CLAUDE.md records site rules, DESIGN.md the design spec and the pitfalls lists the problems already met; adding a practice, adding a component and reviewing each have a fixed routine. This page is part of that documentation.')
  }
};
