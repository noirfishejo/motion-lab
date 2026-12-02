// ═══════════════════════════════════════════════
// 製作紀錄頁的內容（中英文）：網站怎麼做出來的——決策、遇到的問題、怎麼調整
// 精簡為主：每一條只寫「做了什麼」和「為什麼」，細節留在 git 紀錄
// ex：相關練習的 id（練習被刪掉或隱藏時自動略過）
// ═══════════════════════════════════════════════
const L = (zh, en) => ({ 'zh-TW': zh, en });

export const SECTIONS = [
  { id: 'start', title: L('起點', 'Starting point') },
  { id: 'refs', title: L('參考與取捨', 'References & trade-offs') },
  { id: 'system', title: L('設計系統', 'Design system') },
  { id: 'changes', title: L('改版紀錄', 'Change log') },
  { id: 'process', title: L('用程式碼做設計', 'Designing in code') }
];

export const START = [
  L('練 GSAP 的時候，每個練習都散在不同的資料夾和 CodePen 裡：要回頭找某個效果，得先記得它叫什麼、放在哪，再打開來看程式碼。',
    'While learning GSAP, practices ended up scattered across folders and CodePens. Finding an effect again meant remembering its name and location, then digging out the code.'),
  L('所以這個網站想解決三件事：看得到真的在動的預覽、程式碼就在旁邊可以直接複製、用設計師會搜尋的名字找得到。做到後來，練習累積成規範和元件包，網站本身也開始用這些元件。',
    'So the site set out to do three things: show a live preview, keep the code right beside it ready to copy, and make every practice findable by the words a designer would search for. Over time the practices grew into guidelines and a component kit, and the site started using those components itself.')
];

export const REFS = [
  { site: 'santalarch.com', href: 'https://santalarch.com/#works',
    took: L('尺規式頁首（刻度、亮線指出目前頁面）；最近練習的橫向推進輪播、縮圖比遮罩慢一點的視差。', 'The ruler header (ticks, a lit line marking the current page); the pinned horizontal carousel with thumbnails moving slower than their masks.'),
    left: L('WebGL 的 3D 文字空間。改用 ScrollTrigger 和 CSS 做近似；首頁試過 3D 轉角度，看了覺得不好看，換成遮罩和向上覆蓋。', 'The WebGL 3D type space. ScrollTrigger and CSS get close enough; a 3D-tilted home page was tried and dropped in favour of masks and cover-ups.') },
  { site: 'gsap.com', href: 'https://gsap.com/',
    took: L('首頁先說清楚「這是什麼」：大字逐字亮起、數字、方法、從哪裡開始看。', 'A home page that first says what this is: a big statement lighting up word by word, numbers, the method, where to start.'),
    left: L('多色的品牌插畫。強調色只留一個克萊因藍，只用在選中、可點、正在動的地方。', 'Multi-colour brand illustration. One Klein blue accent, reserved for selected, clickable or moving things.') },
  { site: 'koleksiyondesign.com', href: 'https://www.koleksiyondesign.com/tr/projeler/',
    took: L('分類篩選列、大圖作品格。', 'The category filter bar and the large-image project grid.'),
    left: L('捲動時 logo 縮小。頁首維持固定高度的尺規，縮小的效果另外做成練習。', 'The logo shrinking on scroll. The header keeps a fixed-height ruler; the shrinking logo became a practice instead.'),
    ex: ['03-scroll-logo'] },
  { site: 'angelamilosevic.com', href: 'https://www.angelamilosevic.com/',
    took: L('大字排版的份量感，標題和留白撐起版面。', 'The weight of large type: headings and white space carry the layout.'),
    left: L('暖紙白配黑。預設深色，亮色做成可以切換的模式，每個練習也跟著換。', 'Warm paper white on black. Dark by default, with a switchable light mode that every practice follows.') },
  { site: 'shadcn/ui · haoping.tw', href: 'https://ui.shadcn.com/',
    took: L('元件包的文件結構：側欄依角色分組、用法只放引入、HTML、初始化三段，完整原始碼收起來。', 'Kit docs: a sidebar grouped by role, and usage reduced to import, HTML and init, with full source collapsed.'),
    left: L('React 和 Tailwind。元件寫成不依賴框架的 initXxx(root, options)，複製三個檔案就能用。', 'React and Tailwind. Components are framework-free initXxx(root, options) functions; copy three files and go.') }
];

// 設計系統：每條決定附上原因；數值由頁面即時從 css/tokens.css 讀出來（改 token 時這頁自動跟著變）
export const SYSTEM = {
  color: {
    title: L('一個強調色，兩種用法', 'One accent, two jobs'),
    text: L('克萊因藍 #1733E5 拿來填色很好看，但當成深色底上的字或細線，對比只有 2.4:1，看不清楚。所以拆成兩個 token：--accent 只填色、上面放白字；--accent-fg 是給字和線用的亮一點的藍。下面的數字是這一頁即時算出來的。',
      'Klein blue #1733E5 looks great as a fill, but as text or a hairline on the dark background it only reaches 2.4:1. So it is split into two tokens: --accent fills (with white text on top), --accent-fg is a lighter blue for text and lines. The ratios below are computed live on this page.')
  },
  type: {
    title: L('三個標題字級，全站共用', 'Three heading sizes, site-wide'),
    text: L('每頁各自訂字級時，換頁標題大小會跳。統一成 --fs-h1／h2／h3 之後不另外加。深色底上的淺色字看起來比實際粗，所以中文大標只用 500、按鈕和小字不超過 500。',
      'When each page had its own sizes, headings jumped between pages. Now there are --fs-h1/h2/h3 and nothing else. Light text on dark reads heavier than it is, so Chinese headings stay at 500 and buttons and small text never go above it.')
  },
  shape: {
    title: L('直角', 'Square corners'),
    text: L('所有圓角都是 0。和尺規頁首、格線一起，讓網站像一張工程圖，動態本身才是主角。',
      'Every radius is 0. With the ruler header and grid lines, the site reads like a technical drawing, so the motion stays the subject.')
  },
  motion: {
    title: L('一條預設的 ease', 'One default ease'),
    text: L('expo 快出：一開始就到位大半，尾巴慢慢收。GSAP 寫 expo.out，CSS 寫 cubic-bezier(.16,1,.3,1)，兩邊看起來一樣。',
      'Expo out: most of the distance is covered immediately, the tail settles slowly. expo.out in GSAP, cubic-bezier(.16,1,.3,1) in CSS, so both feel the same.'),
    ex: ['74-motion-tokens']
  }
};

// 改版紀錄：日期、做了什麼、為什麼（時間由舊到新）
export const CHANGES = [
  { date: '2026-11-23',
    title: L('分類從 GSAP 功能改成用途', 'Categories by purpose, not by GSAP feature'),
    why: L('會來找的人想的是「我要做一個 Toast」，不是「我要用 Timeline」。GSAP 功能留在卡片右上角，另外做成篩選。', 'People arrive thinking “I need a toast”, not “I want a timeline”. The GSAP feature moved to a card label and its own filter.') },
  { date: '2026-11-23',
    title: L('作品格改用靜態縮圖', 'Static thumbnails in the grid'),
    why: L('幾十個 iframe 同時跑動畫太吃效能。改成深、亮兩張截圖，滑過才載入真的練習，捲出畫面就暫停。', 'Dozens of animating iframes were too heavy. Now each card has a dark and a light screenshot, loads the real practice on hover and pauses off-screen.') },
  { date: '2026-11-25',
    title: L('首頁拿掉 3D 轉角度', 'No more 3D tilt on the home page'),
    why: L('實際看了覺得不好看。改成遮罩、視差和「向上覆蓋」，每一段的進場方式都不同。', 'It simply did not look good. Masks, parallax and sections covering each other replaced it, each section entering differently.'),
    ex: ['33-clip-reveal', '22-parallax', '37-stacking-cards'] },
  { date: '2026-11-25',
    title: L('「關於」併入首頁，作品格搬到作品頁', 'About merged into home; the grid moved to Works'),
    why: L('首頁的任務改成介紹網站：是什麼、怎麼做、從哪裡開始看。作品格獨立出去，分類可以直接寫在網址上。', 'The home page now introduces the site: what it is, how it is made, where to start. The grid got its own page, with categories in the URL.') },
  { date: '2026-11-25',
    title: L('輪播捲到一片空白', 'A carousel that scrolled into blank space'),
    why: L('外面又包了一層固定，外層被固定時有 transform，裡面固定的區塊就跑掉了。改成延長同一個固定、下一段往上拉來覆蓋，這條寫進了錯誤清單。', 'A second pin wrapped the first; the outer pin’s transform knocked the inner one out of place. Fixed by extending one pin and pulling the next section up over it, and added to the pitfalls list.') },
  { date: '2026-11-30',
    title: L('練習資料拆成兩份', 'Practice data split in two'),
    why: L('每一頁都載入所有練習的筆記，練習越多越重。列表只留需要的欄位（196 KB → 47 KB），筆記在打開作品頁時才讀。', 'Every page loaded every note, growing with each practice. The list keeps only what it needs (196 KB → 47 KB); notes load when a work page opens.') },
  { date: '2026-11-30',
    title: L('「使用系統游標」開關', 'A “use system cursor” switch'),
    why: L('在系統放大游標的人看不清 8px 的方塊，瀏覽器又偵測不到游標大小，只能交給使用者自己選。', 'People with an enlarged system cursor cannot see an 8px square, and browsers cannot detect cursor size, so the choice goes to the user.') },
  { date: '2026-12-01',
    title: L('換頁淡入只留給側欄', 'Page fades only from the sidebar'),
    why: L('瀏覽器的換頁淡入和 GSAP 進場疊在一起，會先淡入一個空畫面再播進場，看起來頓一下。現在兩種只會出現一種。', 'The browser’s page fade stacked on the GSAP entrance: a blank page faded in, then the entrance played, and it felt like a stutter. Now only one runs.') },
  { date: '2026-12-02',
    title: L('拿掉標題前的裝飾編號', 'Decorative numbers removed'),
    why: L('藍色的 01、02 小標「一看就很 AI 設計」。只留功能性的數字：輪播進度、篩選數量。', 'Blue 01, 02 eyebrows looked generated. Only functional numbers remain: carousel progress, filter counts.') },
  { date: '2026-12-02',
    title: L('網站直接用元件包的元件', 'The site runs on its own kit'),
    why: L('提示框、Toast、複製按鈕、篩選列的滑動底色都直接載入元件包那一份。一份程式、一份規範，改元件就是改網站。', 'Tooltips, toasts, copy buttons and the filter bar’s sliding highlight all load the kit’s code. One implementation, one spec: changing a component changes the site.'),
    ex: ['94-text-invert', '91-copy-button'] }
];

export const PROCESS = {
  flow: {
    title: L('練習 → 元件 → 網站', 'Practice → component → site'),
    text: L('一個效果先做成練習，確定好用再整理成元件包的元件，最後網站自己也換成那個元件。篩選列的滑動底色就是這樣來的：先是「局部反白」練習，再變成 kit/text-invert，現在作品頁、元件包都在用。',
      'An effect starts as a practice, becomes a kit component once it proves useful, and finally the site switches to that component. The filter bar’s sliding highlight went exactly this way: the “text invert” practice, then kit/text-invert, now used on Works and the Kit.'),
    steps: [L('練習', 'Practice'), L('元件', 'Component'), L('網站', 'Site')]
  },
  loop: {
    title: L('每一輪怎麼做', 'Each round'),
    text: L('和 Claude 協作：我決定方向、看畫面、說哪裡不對；Claude 寫程式和檢查。每一輪都照同一套順序走完才存檔。',
      'Working with Claude: I set direction, look at the result and say what is off; Claude writes and checks the code. Every round follows the same order before it is saved.'),
    steps: [
      L('提出想法，先查有沒有重複', 'Propose, check for duplicates'),
      L('寫程式（英文程式碼、中文註解）', 'Build (English code, Chinese comments)'),
      L('靜態檢查：連結、語系、圖示、用字', 'Static checks: links, locales, icons, wording'),
      L('瀏覽器驗收：各寬度、中英文、亮暗色、真的捲過去量', 'Browser review: widths, both languages, both themes, real scrolling'),
      L('踩到的錯寫進錯誤清單', 'New mistakes go into the pitfalls list'),
      L('commit、合併回 main', 'Commit and merge to main')
    ]
  },
  memory: {
    title: L('把決定寫下來', 'Write decisions down'),
    text: L('每次對話都是重新開始，所以決定不能只存在對話裡：CLAUDE.md 記網站的規則，DESIGN.md 記設計規範，錯誤清單記踩過的坑，新增練習、元件、驗收各有固定流程。這一頁也是其中之一。',
      'Every conversation starts fresh, so decisions cannot live only in chat: CLAUDE.md holds the site rules, DESIGN.md the design spec, the pitfalls lists every trap already hit, and adding a practice, a component or reviewing the site each has a fixed routine. This page is one more of those.')
  }
};
