// ═══════════════════════════════════════════════
// 動態元件包（kit.html）的資料：每個元件的名稱、來源練習、使用規則（中英文）
// 元件的程式碼放在 kit/<id>/ 的 markup.html、style.css、script.js（真的檔案，改了就生效）
// height：預覽高度（px）；plugins：要載入的 GSAP 外掛檔名（例如 ['Draggable', 'InertiaPlugin']）；fill：需要 Phosphor Fill 圖示
// topic：側欄分組（作品頁的用途分類）；沒寫就跟著第一個來源練習的分類
// 規則分四類：何時用（use）、不要（avoid）、動態（motion）、無障礙（a11y）
// 改動態數值時，DESIGN.md 第 8 節、guide-data.js 要一起看
// ═══════════════════════════════════════════════
const L = (zh, en) => ({ 'zh-TW': zh, en });

export const RULE_KINDS = ['use', 'avoid', 'motion', 'a11y'];

export const KIT = [
  {
    id: 'button',
    topic: 'forms', // 來源練習「按鈕動效八款」放在拖曳與游標；在元件包裡按鈕歸在表單
    name: L('按鈕', 'Button'),
    text: L('實心、外框兩種，滑過時文字上捲；非同步按鈕在同一格裡切換「送出中、完成」。', 'Solid and outline, with a text roll on hover; the async button swaps busy and done states in place.'),
    from: ['49-button-hovers', '13-submit-states'],
    rules: {
      use: [
        L('一個區塊只放一顆實心按鈕，代表最主要的動作；其他用外框。', 'One solid button per area for the main action; everything else is outline.'),
        L('送出要等伺服器回應的動作，用非同步按鈕：按下後就看得到「正在處理」。', 'Use the async button when an action waits on a server, so the press is acknowledged right away.')
      ],
      avoid: [
        L('不要讓按鈕在換狀態時改變寬度：三種狀態疊在同一格，寬度取最寬的。', 'Don’t let the width jump between states: stack them in one cell sized to the widest.'),
        L('滑過效果只在有滑鼠的裝置出現（@media (hover: hover)），手機點過不會卡在滑過的樣子。', 'Keep hover effects behind @media (hover: hover), or taps leave touch screens stuck in the hover state.')
      ],
      motion: [
        L('文字上捲 0.45 秒 expo 快出；按下縮成 0.97（0.15 秒）。', 'Text roll 0.45s expo out; press scales to 0.97 over 0.15s.'),
        L('狀態切換：舊字往上離開 0.35 秒、新字從下面進來 0.5 秒，只動 yPercent 和透明度。', 'State swap: old label leaves up in 0.35s, new one rises in 0.5s — yPercent and opacity only.')
      ],
      a11y: [
        L('處理中加 aria-busy；結果另外寫進 role="status"，讀屏才會唸出「已儲存」。', 'Set aria-busy while working and write the result into role="status" so it gets announced.'),
        L('只換字的狀態用 aria-hidden 藏起看不到的那兩個，讀屏不會一次唸三種。', 'aria-hidden the two inactive labels so screen readers don’t read all three.')
      ]
    }
  },
  {
    id: 'copy-button', height: 220,
    name: L('複製按鈕', 'Copy button'),
    text: L('按下複製：圖示往上捲成綠色的勾、文字換成 Copied，被複製的那一列掃過淡底色；剪貼簿被擋下時顯示 Failed 並搖一下。', 'Press copy and the icon rolls into a green check while the label becomes Copied, with a soft sweep over the copied row; if the clipboard is blocked it says Failed and shakes.'),
    from: ['91-copy-button'],
    rules: {
      use: [
        L('程式碼、指令、分享連結、邀請碼、API key 這類「拿去貼在別的地方」的短文字。', 'Short text people paste elsewhere: code, commands, share links, invite codes, API keys.'),
        L('按鈕緊貼在被複製的文字旁邊（同一列），使用者才知道複製的是哪一段。', 'Put the button right next to the text it copies, in the same row, so it’s clear what gets copied.')
      ],
      avoid: [
        L('失敗時不要假裝成功：顯示 Failed，並提示手動選取、⌘C。', 'Never fake success: show Failed and suggest selecting the text and pressing ⌘C.'),
        L('不要讓按鈕在換字時變寬變窄：三種文字疊在同一格，寬度取最寬的。', 'Don’t let the width jump when the label changes: stack all three labels in one cell sized to the widest.')
      ],
      motion: [
        L('舊圖示／文字往上離開 0.2 秒 power2.in，新的從下面進來 0.45 秒 expo 快出；按鈕按下縮成 0.92 再彈回。', 'The old icon/label leaves upward in 0.2s power2.in and the new one rises in 0.45s expo out; the button dips to 0.92 and springs back.'),
        L('成功的樣子停 1.6 秒再捲回來；減少動態時直接換、但一樣停 1.6 秒（停留是讓人看清楚，不是動畫）。', 'The success state holds for 1.6s before rolling back; with reduced motion it swaps instantly but still holds 1.6s — the hold is for reading, not motion.')
      ],
      a11y: [
        L('結果寫進整頁共用的 role="status"，讀屏唸出「Copied to clipboard」；只有圖示的按鈕要寫 aria-label。', 'The result goes into a shared role="status" so it’s announced; icon-only buttons need an aria-label.'),
        L('先用 Clipboard API，失敗才退回 execCommand；退回時焦點會被搬走，複製完還給按鈕。', 'Try the Clipboard API first and fall back to execCommand; the fallback moves focus, so it’s handed back to the button afterwards.')
      ]
    }
  },
  {
    id: 'fab', height: 440,
    name: L('浮動操作按鈕', 'Floating action button'),
    text: L('固定在右下角的主要動作：往下捲收成只有圖示、往上捲展開；可以加快速選單，按下去＋轉成 ×、項目從按鈕往上依序升起。', 'The main action pinned to the corner: it shrinks to an icon as you scroll down and expands on the way up; add a speed dial and the + turns into × while items rise from the button one by one.'),
    from: ['92-fab'],
    rules: {
      use: [
        L('一個畫面只有一個最主要、而且常用的動作（新增筆記、寫信、建立）。', 'One primary, frequent action per screen — new note, compose, create.'),
        L('快速選單放 2～5 個同類的「新增」動作；更多就改用一般選單或頁面。', 'A speed dial holds 2–5 related create actions; beyond that use a regular menu or page.')
      ],
      avoid: [
        L('不要放刪除、設定這類次要或危險的動作；也不要一頁放兩顆 FAB。', 'Don’t use it for secondary or destructive actions like delete or settings, and never two FABs on one screen.'),
        L('不要擋住內容：清單底部留出按鈕的高度，捲動時收成只有圖示。', 'Don’t cover content: pad the bottom of lists by the button height and shrink it while scrolling.')
      ],
      motion: [
        L('打開：＋轉 45 度、項目從按鈕往上 stagger 0.05 秒升起（0.5 秒 expo 快出）；關閉 0.16 秒 power2.in。', 'Open: the + rotates 45° and items rise from the button with a 0.05s stagger (0.5s expo out); close in 0.16s power2.in.'),
        L('收合是補間按鈕寬度（兩個值先量好）0.45 秒；文字先淡掉再收，展開時等寬度長出來才出現。', 'Collapsing tweens the measured width over 0.45s; the label fades before shrinking and only appears once the width has grown.')
      ],
      a11y: [
        L('主按鈕有 aria-haspopup="menu"、aria-expanded；打開時改名為「Close menu」，被遮住的內容設成 inert（data-inert）。', 'The button has aria-haspopup="menu" and aria-expanded, is renamed “Close menu” while open, and covered content becomes inert (data-inert).'),
        L('鍵盤打開時焦點到最近的項目，↑／↓ 移動，Esc 關閉並把焦點還給主按鈕。', 'Opening by keyboard focuses the nearest item, ↑/↓ move, and Esc closes and returns focus to the button.')
      ]
    }
  },
  {
    id: 'switch',
    name: L('開關', 'Switch'),
    text: L('設定的開／關：滑塊被拉過去時先伸長再縮回，狀態一眼看得出來。', 'On/off settings: the thumb stretches as it’s pulled across, so the state reads at a glance.'),
    from: ['11-toggle-switch'],
    rules: {
      use: [
        L('會立刻生效的設定（通知、音效、預覽模式）。', 'Settings that take effect immediately (notifications, sound, preview modes).'),
        L('原本用「按下去會變色的按鈕」表示開關的地方，改用開關：看滑塊在哪邊就知道狀態。', 'Anywhere a pressed-looking button stands for on/off — a switch shows the state by position.')
      ],
      avoid: [
        L('不要用在要按「儲存」才生效的表單裡，那裡用核取方塊。', 'Not inside forms that apply on Save; use a checkbox there.'),
        L('不要把動作（例如「重播」）做成開關：開關只表示狀態。', 'Don’t turn actions (like Replay) into switches — a switch only holds state.')
      ],
      motion: [
        L('滑塊位移 0.45 秒 expo 快出；同時從後面那一邊撐長 1.5 倍、0.4 秒縮回。', 'Thumb slides 0.45s expo out while stretching 1.5× from the trailing edge and settling in 0.4s.'),
        L('底色換色不用補間，直接換（0.2 秒以內）。', 'The fill colour just switches (under 0.2s), no tween.')
      ],
      a11y: [
        L('<button role="switch" aria-checked>，讀屏會唸「開關，開啟」。', '<button role="switch" aria-checked> — read as “switch, on”.'),
        L('文字標籤用 aria-labelledby 連到開關；點文字也能切換的話用 <label>。', 'Link the visible text with aria-labelledby; use a <label> if the text should toggle too.')
      ]
    }
  },
  {
    id: 'tabs',
    name: L('分頁', 'Tabs'),
    text: L('整排只有一條底線，滑到選中的分頁；內容淡入往上 8px。', 'One underline slides to the selected tab; the panel fades up 8px.'),
    from: ['15-tabs'],
    rules: {
      use: [
        L('同一個主題的幾種內容並列，一次只需要看一種（方案細節、規格、評價）。', 'Parallel views of one subject where only one is needed at a time (details, pricing, reviews).'),
        L('2～5 個分頁；更多就改用下拉或側欄。', '2–5 tabs; beyond that use a select or side navigation.')
      ],
      avoid: [
        L('不要用分頁切換「步驟」：有先後順序的用步驟條。', 'Don’t use tabs for sequential steps — that’s a stepper.'),
        L('不要讓每個分頁有自己的底線各自淡入：一條底線移過去，眼睛才跟得上。', 'Don’t fade a separate underline per tab; one moving line is easier to follow.')
      ],
      motion: [
        L('底線 x、scaleX 0.5 秒 expo 快出；內容 y 8px → 0、透明度 0 → 1，0.5 秒。', 'Underline x/scaleX 0.5s expo out; panel y 8px → 0 and opacity 0 → 1 over 0.5s.'),
        L('字體載入、寬度改變時重新對準，不播動畫。', 'Re-align without animating after fonts load or the width changes.')
      ],
      a11y: [
        L('role="tablist／tab／tabpanel"，aria-selected、aria-controls 互相連起來。', 'tablist/tab/tabpanel roles wired up with aria-selected and aria-controls.'),
        L('整排只佔一個 Tab 位置：←／→、Home／End 在分頁之間移動。', 'The row is one Tab stop: ←/→ and Home/End move between tabs.')
      ]
    }
  },
  {
    id: 'tooltip',
    name: L('提示框', 'Tooltip'),
    text: L('停 0.45 秒才出現；剛看過提示就直接滑到下一顆按鈕，不用再等。', 'Appears after 0.45s; once one is open it glides to the next button without the wait.'),
    from: ['31-tooltip'],
    rules: {
      use: [
        L('只有圖示的按鈕，補上它的名稱。', 'Name icon-only buttons.'),
        L('一句話以內的補充；要更多說明用彈出面板。', 'One short phrase; anything longer belongs in a popover.'),
        L('Motion Lab 網站本身的提示框就是這一份（頁首按鈕上面沒空間，網站預設 side: \'bottom\'）。', 'Motion Lab’s own tooltips use this exact file (the site defaults to side: \'bottom\' since header buttons have no room above).')
      ],
      avoid: [
        L('不要放可以點的東西（連結、按鈕）：滑鼠移過去提示就消失了。', 'No links or buttons inside — it disappears as the pointer moves to it.'),
        L('不要用瀏覽器的 title：等太久、樣式不一致、觸控和鍵盤都看不到。', 'Not the native title attribute: slow, unstyled, invisible to touch and keyboard.')
      ],
      motion: [
        L('第一次延遲 0.45 秒，出現 0.3 秒 expo 快出（淡入＋從按鈕那一側浮 4px）；消失 0.15 秒。', 'First show waits 0.45s, then 0.3s expo out (fade in, drifting 4px away from the button); hide in 0.15s.'),
        L('預設在上方，放不下就翻到下方；左右夾在畫面裡，靠邊的按鈕也不會被切掉。', 'Sits above by default and flips below when there’s no room; clamped horizontally so edge buttons never clip it.'),
        L('關掉 0.4 秒內移到別的按鈕：立刻顯示，位置 0.35 秒滑過去。', 'Within 0.4s of closing, the next one shows at once and glides over in 0.35s.')
      ],
      a11y: [
        L('role="tooltip"，顯示時在按鈕上加 aria-describedby；圖示按鈕本身仍要有 aria-label。', 'role="tooltip" and aria-describedby while shown; the icon button still needs its own aria-label.'),
        L('鍵盤聚焦時立刻顯示，Esc 關閉；觸控不顯示（手指點下去就是要按，提示只會擋住）。', 'Show immediately on keyboard focus; Esc closes it. Skip it on touch — a tap means “press”, a tooltip would only get in the way.')
      ]
    }
  },
  {
    id: 'toast-stack', height: 360,
    topic: 'feedback',
    name: L('堆疊通知', 'Stacked toasts'),
    text: L('通知疊成一疊、後面的往上露出一點；滑過整疊展開、計時暫停，往右拖或按 ✕ 關掉。', 'Toasts stack with the older ones peeking above; hover expands the stack and pauses timers, and you can swipe right or press ✕ to dismiss.'),
    from: ['85-toast-stack', '14-toast'],
    rules: {
      use: [
        L('短時間內可能連續出現好幾則（上傳多個檔案、批次操作）：疊起來不會佔滿畫面。', 'When several can arrive in a burst (multi-file uploads, batch actions): stacking keeps them from taking over the screen.'),
        L('只有偶爾一則的就用一般的 Toast 通知。', 'If they only come one at a time, use the regular toast.')
      ],
      avoid: [
        L('不要一直往上長出一整排：最多看得到 3 層，超過 5 則最舊的先離開。', 'Don’t grow an ever-taller column: show at most three layers and drop the oldest past five.'),
        L('不要只能用滑鼠展開：鍵盤 Tab 進去也要展開，後面那幾則收合時用 inert 跳過。', 'Don’t make expanding mouse-only: tabbing in expands it too, and collapsed back layers are inert.')
      ],
      motion: [
        L('收合：每往後一層往上 10px、縮小 5%，transform-origin 在上緣；展開：排成一列、間距 10px；都用 0.4 秒 expo 快出補間到新位置。', 'Collapsed: each layer back moves up 10px and shrinks 5% from the top edge; expanded: a column with 10px gaps; both tween to their spot in 0.4s expo out.'),
        L('新的從下方滑上來淡入；關掉的往右滑出 60px 淡掉（0.25 秒 power2.in），其他的同時補位。', 'New ones slide up and fade in; dismissed ones slide 60px right and fade (0.25s power2.in) while the rest close the gap.')
      ],
      a11y: [
        L('列表是 role="status"（aria-live="polite"）：讀屏會唸出新的通知，不搶焦點。', 'The list is role="status" (polite), so new toasts are announced without stealing focus.'),
        L('展開時（滑過或聚焦）暫停所有計時：還在讀的不會被收走；每則都有關閉鈕。', 'Expanding (hover or focus) pauses every timer so nothing disappears mid-read; each toast has a close button.')
      ]
    }
  },
  {
    id: 'toast',
    name: L('Toast 通知', 'Toast'),
    text: L('從右下角滑入、新的把舊的往上推，停一下自動消失；滑過時暫停。', 'Slides in bottom-right, pushes older ones up, dismisses itself — and pauses while hovered.'),
    from: ['14-toast'],
    rules: {
      use: [
        L('動作完成的回報（已儲存、已複製），不需要使用者處理。', 'Confirming something finished (saved, copied) that needs no response.'),
        L('最多同時 3 則，再多就先收掉最舊的。', 'At most three at once; the oldest leaves first.'),
        L('圖示用狀態色：成功 --success、失敗 --danger、一般訊息 --accent-fg。', 'Colour the icon by status: --success, --danger, or --accent-fg for neutral info.'),
        L('要讓人確認結果時可以附一張預覽圖和一行小字（例如分享連結的分享圖＋網址），停留多 2 秒。Motion Lab 網站的通知就是這一份。', 'Add a preview image and a detail line when the result is worth checking (a share image plus URL); it stays 2s longer. Motion Lab’s own toasts use this exact file.')
      ],
      avoid: [
        L('不要放需要決定的事（刪除確認）：自動消失會讓人來不及看，改用對話框。', 'No decisions (like confirming a delete) — it times out; use a dialog.'),
        L('不要從畫面中間彈出蓋住內容。', 'Don’t pop up over the middle of the content.')
      ],
      motion: [
        L('進來：外層高度 0 → 自動 0.4 秒，卡片往上 20px 淡入 0.45 秒，都是 expo 快出。', 'In: wrapper height 0 → auto in 0.4s, card rises 20px and fades in over 0.45s, expo out.'),
        L('離開：往右 40px 淡出 0.25 秒（power2.in，越走越快），再收起高度 0.3 秒。', 'Out: slides 40px right and fades in 0.25s (power2.in), then collapses in 0.3s.')
      ],
      a11y: [
        L('放在 role="status"（aria-live="polite"）裡，讀屏會唸出但不搶焦點。', 'Live inside role="status" (polite) so it’s announced without stealing focus.'),
        L('滑過或聚焦時暫停計時；有關閉按鈕。', 'Pause the timer on hover/focus and include a dismiss button.')
      ]
    }
  },
  {
    id: 'accordion',
    name: L('摺疊面板', 'Accordion'),
    text: L('高度從 0 補間到內容高度，加號轉 45° 變成 ×。', 'Height tweens from 0 to its content; the plus turns 45° into a cross.'),
    from: ['17-accordion'],
    rules: {
      use: [
        L('常見問題、篩選條件這類「大多數人只看其中幾條」的長清單。', 'Long lists where most people read only a few items — FAQs, filter groups.'),
        L('一次可以開好幾個；需要比較時才加上 data-single，改成一次只開一個。', 'Allow several open by default; add data-single for one-at-a-time only when needed.')
      ],
      avoid: [
        L('不要把重要、每個人都要看的內容收起來。', 'Don’t hide content everyone needs.'),
        L('不要用 max-height 的 CSS 技巧：數字猜太大時收起來會先停頓一下。', 'Avoid the max-height CSS trick — an oversized guess makes closing stall.')
      ],
      motion: [
        L('打開：height 0 → auto 0.6 秒 expo 快出，內文往下 8px 淡入；收起 0.45 秒。', 'Open: height 0 → auto 0.6s expo out with the text fading down 8px; close in 0.45s.'),
        L('圖示轉 45° 0.5 秒；動畫結束後清掉 height，之後內容變多也不會被切掉。', 'Icon rotates 45° in 0.5s; clear the height afterwards so later content isn’t clipped.')
      ],
      a11y: [
        L('標題裡放 <button aria-expanded aria-controls>；內容 role="region"。', 'A <button aria-expanded aria-controls> inside the heading; the panel is role="region".'),
        L('收起的動畫播完才設 hidden，Tab 鍵不會走進看不到的內容。', 'Set hidden once the close finishes, so Tab can’t land inside collapsed content.')
      ]
    }
  },
  {
    id: 'stepper',
    name: L('步驟條', 'Stepper'),
    text: L('進度線長到目前這一步，完成的圓點填色、數字換成勾，新的一步彈一下。', 'The line grows to the current step, finished dots fill with a check, and the new step pops.'),
    from: ['58-checkout-stepper'],
    rules: {
      use: [
        L('有固定順序、3～5 步的流程（結帳、註冊、設定精靈）。', 'Fixed-order flows of 3–5 steps (checkout, sign-up, setup).'),
        L('讓人知道還剩幾步；可以回上一步。', 'Show how many steps remain and allow going back.')
      ],
      avoid: [
        L('不要超過 5 步：太多就合併步驟。', 'Not more than five steps — merge some instead.'),
        L('狀態 class 不要放在動畫的回呼裡設定：動畫被打斷時畫面會停在舊狀態。', 'Don’t set state classes in animation callbacks — an interrupted tween leaves the old state.')
      ],
      motion: [
        L('進度線 scaleX 0.7 秒 expo 快出。', 'Progress line scaleX 0.7s expo out.'),
        L('往前走時新的圓點 0.6 → 1，back.out(3)、延遲 0.2 秒；往回不彈。', 'Moving forward, the new dot pops 0.6 → 1 with back.out(3) after 0.2s; no pop going back.')
      ],
      a11y: [
        L('<ol> 列出步驟，目前這一步 aria-current="step"。', 'An ordered list with aria-current="step" on the current one.'),
        L('完成的步驟另外寫「completed」給讀屏，不能只靠顏色和勾。', 'Add “completed” for screen readers — colour and a check alone aren’t enough.')
      ]
    }
  },
  {
    id: 'field',
    name: L('浮動標籤輸入框', 'Floating label field'),
    text: L('標籤在輸入框裡當提示，聚焦或有內容時縮到左上角；離開欄位才檢查錯誤。', 'The label sits inside as a hint and shrinks to the top-left on focus; errors are checked on blur.'),
    from: ['12-floating-label'],
    rules: {
      use: [
        L('欄位多、空間小的表單（登入、結帳、設定）。', 'Dense forms with little room (sign-in, checkout, settings).'),
        L('標籤一直看得到：不像 placeholder 一打字就消失。', 'The label stays visible, unlike a placeholder that vanishes as you type.')
      ],
      avoid: [
        L('不要邊打字邊跳紅字：離開欄位才檢查，改對了才馬上拿掉。', 'Don’t flash errors mid-typing: check on blur, clear as soon as it’s fixed.'),
        L('浮動標籤不用 JS：:focus、:placeholder-shown 就夠了，越少程式越不會壞。', 'No JS for the float itself — :focus and :placeholder-shown are enough.')
      ],
      motion: [
        L('標籤只動 transform（translateY＋scale 0.76），0.45 秒 expo 快出；不動 top、font-size。', 'Only transform moves the label (translateY + scale 0.76), 0.45s expo out — never top or font-size.'),
        L('錯誤：輸入框左右晃 0.4 秒（keyframes），訊息往下 6px 淡入。', 'Error: a 0.4s keyframed shake and the message fading down 6px.')
      ],
      a11y: [
        L('真的 <label for>；錯誤訊息用 aria-describedby 連到輸入框，並加 aria-invalid。', 'A real <label for>; link the message with aria-describedby and set aria-invalid.'),
        L('減少動態時標籤直接換位置，只保留顏色變化。', 'With reduced motion the label just moves, keeping only the colour change.')
      ]
    }
  },
  {
    id: 'modal', height: 340,
    name: L('彈窗', 'Modal'),
    text: L('背景變暗，彈窗從下方稍微浮起；窄螢幕自動變成從底部滑上來的抽屜。', 'The page dims and the dialog rises slightly; on narrow screens it becomes a sheet sliding up from the bottom.'),
    from: ['16-modal-sheet'],
    rules: {
      use: [
        L('要使用者先回答才能繼續的事：確認刪除、離開前儲存。', 'Decisions that must be answered before continuing — confirm a delete, save before leaving.'),
        L('會刪資料的彈窗，預設焦點放在「取消」，危險按鈕用 --danger 的外框和字。', 'For destructive dialogs, focus Cancel by default and give the danger button a --danger outline and label.')
      ],
      avoid: [
        L('不要拿來放一般資訊或廣告：會打斷使用者，能放在頁面裡就放頁面裡。', 'Not for general info or promos — it interrupts; keep it in the page when you can.'),
        L('不要彈窗裡再開彈窗；內容長到要捲動時，改成獨立頁面或抽屜。', 'No modal on top of a modal; if the content needs scrolling, use a page or a drawer.')
      ],
      motion: [
        L('打開：背景 0.3 秒淡入，彈窗 0.5 秒 expo 快出（往上 24px、0.96 → 1 倍、淡入）；窄螢幕從畫面底部整個滑上來。', 'Open: scrim fades in over 0.3s; the dialog takes 0.5s expo out (rising 24px, 0.96 → 1, fading in); narrow screens slide it up from the bottom.'),
        L('關閉 0.3 秒 power2.in，比打開快；按 Esc 時先攔下來，播完離場動畫才真的關掉。', 'Close in 0.3s power2.in, faster than opening; Esc is intercepted so the exit plays before it actually closes.')
      ],
      a11y: [
        L('用原生 <dialog> 的 showModal()：後方內容自動 inert，焦點移進彈窗、Tab 在裡面繞回來。', 'Native <dialog> with showModal(): the page behind becomes inert, focus moves in and Tab wraps inside.'),
        L('Esc、點背景都能關，關閉後焦點回到打開它的按鈕；標題和說明用 aria-labelledby／aria-describedby 連起來。', 'Esc or a scrim click closes it and focus returns to the opener; title and text are wired with aria-labelledby/aria-describedby.')
      ]
    }
  },
  {
    id: 'drawer', height: 380,
    name: L('底部抽屜', 'Bottom sheet'),
    text: L('從畫面底部滑上來，抓住頂端往下拖、放開時拖得夠遠或甩得夠快就關上，否則彈回去。', 'Slides up from the bottom; drag the top down and release — far or fast enough closes it, otherwise it springs back.'),
    from: ['07-draggable'],
    rules: {
      use: [
        L('手機上的分享、篩選、更多動作：手指搆得到，關掉後原本的位置還在。', 'Share, filters and more-actions on phones — within thumb reach, and the page stays where it was.'),
        L('拖曳區只放在頂端（把手＋標題），下面的內容照常可以捲動。', 'Keep the drag zone to the top (grip and title) so the content below still scrolls.')
      ],
      avoid: [
        L('不要只能靠拖曳關閉：一定要有關閉按鈕、Esc 和點背景。', 'Never drag-only: always offer a close button, Esc and a scrim click.'),
        L('不要放長篇內容或多步驟流程：高度最多 85%，再多就用整頁。', 'No long content or multi-step flows — it caps at 85% height; beyond that, use a page.')
      ],
      motion: [
        L('打開 0.6 秒 expo 快出從底部滑上來；拖到一半放開，0.5 秒 expo 快出彈回。', 'Opens with a 0.6s expo-out slide from the bottom; a release short of the threshold springs back in 0.5s expo out.'),
        L('拖超過高度 30% 或往下甩超過 600 px/s 就關：甩的接著放手速度滑（power2.out，0.12～0.3 秒），按鈕和 Esc 用 0.3 秒 power2.in。', 'Closes past 30% of its height or a flick over 600 px/s: flicks continue at release speed (power2.out, 0.12–0.3s); button and Esc use 0.3s power2.in.')
      ],
      a11y: [
        L('用原生 <dialog> 的 showModal()：後方內容 inert，焦點移進抽屜、Tab 鎖在裡面。', 'Native <dialog> with showModal(): the page behind is inert, focus moves in and Tab stays inside.'),
        L('Esc 關閉後焦點回到觸發按鈕；觸發按鈕有 aria-haspopup="dialog" 和 aria-expanded。', 'Esc closes it and focus returns to the trigger, which carries aria-haspopup="dialog" and aria-expanded.')
      ]
    }
  },
  {
    id: 'dropdown', height: 420,
    topic: 'overlays', // 來源練習「下拉選單」放在拖曳與游標；在元件包裡歸浮層比較好找
    name: L('下拉選單', 'Dropdown menu'),
    text: L('從按鈕底下長出來，一塊高亮底色跟著滑鼠和方向鍵滑過選項；下面放不下就往上開。', 'Grows out from under the button; one highlight glides with the pointer and arrow keys, and it opens upward when there’s no room below.'),
    from: ['24-dropdown'],
    rules: {
      use: [
        L('排序、檢視方式這類 3～7 個選項的單選，選了直接在按鈕上顯示目前的值。', 'Single choices of 3–7 options like sort or view, showing the current value on the button.'),
        L('單選用 menuitemradio，只是執行動作的用 menuitem，兩種可以放在同一個選單。', 'Use menuitemradio for choices and menuitem for actions; both can share one menu.')
      ],
      avoid: [
        L('選項超過 10 個或需要搜尋時，不要用下拉選單，改用可搜尋的清單。', 'Over 10 options or needs searching? Use a searchable list instead.'),
        L('不要每個選項各自做滑過的底色：整個選單只有一塊會滑動的高亮。', 'Don’t give every option its own hover fill — one sliding highlight per menu.')
      ],
      motion: [
        L('打開 0.35 秒 expo 快出（scaleY 0.96 → 1、往下 6px 淡入），選項每個間隔 0.03 秒出現，箭頭轉 180°。', 'Opens in 0.35s expo out (scaleY 0.96 → 1, 6px drop, fade), options staggered 0.03s, caret turns 180°.'),
        L('高亮底色用 quickTo 0.3 秒 expo 快出跟過去；一打開直接停在選中的那項。關閉 0.15 秒 power2.in。', 'The highlight follows via quickTo in 0.3s expo out and starts on the selected option; closing takes 0.15s power2.in.')
      ],
      a11y: [
        L('按鈕有 aria-haspopup="menu"、aria-expanded、aria-controls；選單 role="menu"，選中的用 aria-checked。', 'The button has aria-haspopup="menu", aria-expanded and aria-controls; the list is role="menu" with aria-checked on the choice.'),
        L('↑／↓ 移動、Home／End、打字跳到同字首、Esc 關閉並回到按鈕、Tab 關閉後照常往下。', '↑/↓ to move, Home/End, type-ahead, Esc closes back to the button, Tab closes and moves on.')
      ]
    }
  },
  {
    id: 'time-picker', height: 440,
    topic: 'forms',
    name: L('時間選擇器', 'Time picker'),
    text: L('滾輪式的時間選擇：原生捲動加 scroll-snap 吸附，每一格依離中線的距離變淡縮小；鍵盤 ↑↓ 也能用，欄位上的時間換字時往上捲。', 'A wheel time picker: native scrolling with scroll-snap, each item fading and shrinking with distance from the centre line; ↑↓ work too, and the field’s time rolls when it changes.'),
    from: ['89-time-picker', '43-odometer'],
    rules: {
      use: [
        L('選一個時間點（會議開始、提醒時間），尤其是手機上：滑滾輪比打字快。', 'Picking a time (meeting start, reminder), especially on phones where flicking a wheel beats typing.'),
        L('分鐘用合理的間隔（5、15 分）：選項少一點，滾輪短一點。', 'Use sensible minute steps (5 or 15) so the wheels stay short.')
      ],
      avoid: [
        L('不要自己寫滾輪的慣性：用原生捲動和 scroll-snap，觸控板、滑鼠滾輪、手指的手感都是瀏覽器內建的。', 'Don’t hand-roll wheel inertia — native scrolling with scroll-snap gives trackpads, mouse wheels and fingers their built-in feel.'),
        L('不要只能用滾輪：聚焦後 ↑↓ 要能調，還要有確認和取消（Esc 還原）。', 'Don’t make it wheel-only: ↑↓ must work when focused, with confirm and cancel (Esc restores).')
      ],
      motion: [
        L('捲動時每一格依距離中線的格數變淡（每格 −28%）、縮小（每格 −8%），只改 opacity 和 transform。', 'While scrolling, each item fades 28% and shrinks 8% per row from the centre — opacity and transform only.'),
        L('滑鼠滾輪、觸控板、鍵盤、「Now」都用 GSAP 補間 scrollTop 一格一格滑過去（0.4 秒 expo 快出），補間時先關掉 scroll-snap；觸控板的小幅捲動累積滿一格才走；手指滑用原生捲動。', 'Mouse wheel, trackpad, keys and “Now” all tween scrollTop row by row with GSAP (0.4s expo out), with scroll-snap off during the tween; small trackpad deltas accumulate to a full row; finger swipes stay native.'),
        L('面板從欄位底下長出來（0.3 秒 expo 快出）；欄位上的時間換字：舊的往上捲出、新的從下面進來。', 'The panel grows from under the field (0.3s expo out); the field’s time rolls up when it changes.')
      ],
      a11y: [
        L('每個滾輪是 role="spinbutton"、aria-valuetext 是看得到的文字（「9」「30」「AM」）；↑↓、PageUp／PageDown、Home／End。', 'Each wheel is role="spinbutton" with aria-valuetext set to the visible text (“9”, “30”, “AM”); ↑↓, PageUp/PageDown, Home/End.'),
        L('欄位按鈕有 aria-expanded、aria-controls，名稱裡唸出目前的時間；Enter 確認、Esc 取消並回到欄位。', 'The field has aria-expanded and aria-controls and speaks the current time; Enter confirms, Esc cancels back to the field.')
      ]
    }
  },
  {
    id: 'calendar', height: 460,
    topic: 'forms',
    name: L('日期選擇器', 'Calendar'),
    text: L('換月份時整個月份左右滑、高度補間；選範圍時中間的底色從開始那一側一路畫過去，還沒選結束前滑過就先預覽。', 'Months slide sideways with the height tweening; when picking a range, the band draws itself from the start side, previewing on hover before you pick the end.'),
    from: ['88-calendar', '29-segmented-control'],
    rules: {
      use: [
        L('要看得到星期幾、前後幾天的日期選擇：訂房、排程、報表區間。', 'Date picks where weekdays and neighbouring days matter: bookings, scheduling, report ranges.'),
        L('只知道生日這類「一個固定日期」，直接讓人打字（或用原生 input type="date"）比較快。', 'For a known fixed date like a birthday, typing (or a native date input) is faster.')
      ],
      avoid: [
        L('換月份不要直接換掉格子：看不出往前還是往後；整個月份往移動方向滑。', 'Don’t swap the grid instantly when changing months — you can’t tell forward from back; slide the month in the direction of travel.'),
        L('範圍的底色不要用大面積實心強調色：開始、結束用實心，中間用淡色。', 'Don’t fill the range with solid accent: solid ends, a light tint between.')
      ],
      motion: [
        L('換月：舊的往反方向、新的從移動方向滑進來（0.45 秒 expo 快出），外框高度一起補間；月份名稱上下捲。', 'Month change: the old month slides out, the new slides in from the direction of travel (0.45s expo out) while the frame height tweens and the title rolls.'),
        L('範圍：每週一條底色，兩端用同一個數值補間（0.4 秒 expo 快出），跨週也連續，像一支筆一路畫過去；不透明的混色，邊界不會變深。選中那天的方塊從 0.8 倍彈出來（0.35 秒）。', 'Range: one band per week with both ends tweened as a single value (0.4s expo out), continuous across weeks like one pen stroke; an opaque mix so boundaries never darken. The picked day pops from 0.8 (0.35s).')
      ],
      a11y: [
        L('role="grid"＋每週一個 row；只有焦點那天 tabindex 0（roving tabindex），每天的按鈕有完整的日期名稱。', 'role="grid" with a row per week; only the focused day has tabindex 0 (roving tabindex), and each day button carries the full date as its name.'),
        L('←／→ 一天、↑／↓ 一週、Home／End 週頭週尾、PageUp／PageDown 換月、Enter 選取；月份名稱 aria-live 唸出換到哪個月。', '←/→ a day, ↑/↓ a week, Home/End the week ends, PageUp/PageDown the month, Enter to pick; the month title is aria-live.')
      ]
    }
  },
  {
    id: 'select', height: 420,
    topic: 'forms',
    name: L('下拉選擇', 'Select'),
    text: L('包住原生 select：展開時目前選中的那一項正好疊在按鈕上，選單從那一列往上下展開。', 'Wraps a native select: the chosen option opens right over the button and the list unfolds from that row.'),
    from: ['84-select', '24-dropdown'],
    rules: {
      use: [
        L('選項不多（大約 3～8 個）、只能選一個的欄位；表單送出仍然用原生 select 的值。', 'Single-choice fields with a handful of options (about 3–8); the form still submits the native select’s value.'),
        L('選項更多、要搜尋就用可搜尋的下拉選單；只有 2～4 個常切換的用分段控制。', 'For long lists use the combobox; for 2–4 frequently switched options use a segmented control.')
      ],
      avoid: [
        L('不要拿掉原生 select：藏起來就好，表單、框架、自動填入才照常運作。', 'Don’t remove the native select — hide it, so forms, frameworks and autofill keep working.'),
        L('不要每次都從按鈕底下往下開：選中的在中間時，眼睛要往下找；疊在按鈕上最省事。', 'Don’t always drop below the button: with the choice in the middle, the eye has to hunt — opening it over the button saves that.')
      ],
      motion: [
        L('打開：clip-path 從選中的那一列往上下展開，0.35 秒 expo 快出；關閉 0.15 秒淡出 power2.in。', 'Open: clip-path unfolds up and down from the chosen row in 0.35s expo out; close fades in 0.15s power2.in.'),
        L('高亮底色 quickTo 0.25 秒滑動；選定時按鈕上的字往上浮 6px 進來。', 'The highlight glides with quickTo in 0.25s; on choose the button text rises 6px into place.')
      ],
      a11y: [
        L('按鈕 role="combobox"、aria-haspopup="listbox"、aria-expanded，焦點留在按鈕上，目前這一項用 aria-activedescendant。', 'The button is role="combobox" with aria-haspopup="listbox" and aria-expanded; focus stays on it and aria-activedescendant marks the current option.'),
        L('↑↓、Home／End、打字跳到同字首、Enter／空白鍵選取、Esc 關閉、Tab 選定後照常往下；原生 select 設 aria-hidden、tabindex -1。', '↑↓, Home/End, type-ahead, Enter/Space to choose, Esc to close, Tab chooses and moves on; the native select gets aria-hidden and tabindex -1.')
      ]
    }
  },
  {
    id: 'combobox', height: 640,
    topic: 'forms',
    name: L('可搜尋的下拉選單', 'Combobox'),
    text: L('打字即篩選，打的字在選項裡標出來；一塊高亮底色跟著 ↑／↓ 滑動，選中的那一項有勾。選項很多的下拉選單用它。', 'Filters as you type and marks the match in each option; one highlight glides with ↑/↓ and the chosen option gets a check. Use it when a dropdown has too many options.'),
    from: ['81-combobox', '24-dropdown'],
    rules: {
      use: [
        L('選項多到要捲（大約 8 個以上）、使用者知道自己要找什麼：國家、時區、成員、標籤。', 'Long lists (roughly 8+) where people know what they want: countries, time zones, members, tags.'),
        L('只有幾個選項就用一般的下拉選單或分段控制，不需要打字。', 'With only a few options, use a plain dropdown or segmented control — no typing needed.'),
        L('選項可以帶看不到的關鍵字（例如「台灣」也找得到 Taiwan），搜不到時說出「找不到什麼」。', 'Give options hidden keywords (so “台灣” finds Taiwan) and echo the query when nothing matches.')
      ],
      avoid: [
        L('不要讓打一半的字變成值：離開輸入框、按 Esc 都還原成已選的那一項。', 'Don’t let half-typed text become the value — blur and Esc restore the chosen option.'),
        L('不要用底色標出打的字：會和高亮底色打架，用字色和字重就好。', 'Don’t highlight the match with a background; it fights the row highlight — use text colour and weight.')
      ],
      motion: [
        L('打開 0.35 秒 expo 快出（scaleY 0.96 → 1、往下 6px 淡入），箭頭轉 180°；關閉 0.15 秒 power2.in。', 'Opens in 0.35s expo out (scaleY 0.96 → 1, 6px drop), caret turns 180°; closes in 0.15s power2.in.'),
        L('高亮底色 quickTo 0.3 秒 expo 快出滑動；打字換結果時直接跳到第一個，不滑。', 'The highlight glides with quickTo in 0.3s expo out; when typing changes the results it jumps to the first one.'),
        L('選定時輸入框的字往上浮 4px 進來（0.35 秒），表示「填好了」。', 'On choose, the input text rises 4px into place (0.35s) to signal it’s filled.')
      ],
      a11y: [
        L('輸入框 role="combobox"＋aria-expanded、aria-controls，列表 role="listbox"，目前這一項用 aria-activedescendant：焦點一直在輸入框。', 'The input is role="combobox" with aria-expanded and aria-controls, the list role="listbox", and aria-activedescendant marks the current option so focus stays in the input.'),
        L('↓ 打開、↑／↓ 移動、Enter 選取、Esc 先還原再關閉、Tab 關閉後照常往下；注音選字的 Enter（isComposing）不算選取。', '↓ opens, ↑/↓ move, Enter chooses, Esc restores then closes, Tab closes and moves on; an IME Enter (isComposing) doesn’t choose.')
      ]
    }
  },
  {
    id: 'nav-menu', height: 360,
    topic: 'overlays',
    name: L('導覽選單', 'Navigation menu'),
    text: L('頂部選單的項目共用一個下拉面板：換項目時面板滑過去、寬高補間成新內容的大小，舊內容直接消失、新內容從移動方向滑進來。', 'Top-nav items share one dropdown panel: switching items slides it over and tweens its size to the new content, swapping content in the direction you moved.'),
    from: ['86-nav-menu', '40-menu-expand'],
    rules: {
      use: [
        L('網站主選單的項目底下有一組連結（產品、方案、資源）：滑過看一眼就能決定去哪。', 'Site navigation where each top item holds a group of links (products, solutions, resources) to scan at a glance.'),
        L('每份內容的大小可以不同：面板會補間到新的寬高，不必把每份硬塞成一樣大。', 'Contents can differ in size — the panel tweens to fit, so you don’t have to force them to match.')
      ],
      avoid: [
        L('不要每換一個項目就關掉重開：面板閃一下、眼睛要重新找；共用一個面板滑過去。', 'Don’t close and reopen on every switch — it flickers and the eye has to re-find it; slide one shared panel instead.'),
        L('不要只能滑過才打開：觸控和鍵盤要能用點擊、Enter 打開。', 'Don’t make it hover-only: touch and keyboard need click and Enter.')
      ],
      motion: [
        L('第一次打開往下 6px 淡入（0.3 秒 expo 快出）；換項目時面板的 x、寬、高 0.4 秒 expo 快出補間。', 'First open fades in from 6px above (0.3s expo out); switching tweens the panel’s x, width and height in 0.4s expo out.'),
        L('內容交換：舊的直接消失（淡出會和新內容疊成殘影），新的從移動方向 40px 進來（0.4 秒 expo 快出）。', 'Content swap: the old disappears at once (a fade would ghost over the new), and the new enters 40px from the direction of travel (0.4s expo out).'),
        L('滑過第一次停 0.12 秒才開，開著時換項目立刻換；離開整個選單 0.2 秒才收。', 'Hover waits 0.12s on first open, switches instantly while open, and closes 0.2s after leaving the whole menu.')
      ],
      a11y: [
        L('項目是 button＋aria-expanded＋aria-controls；Enter／空白鍵／↓ 打開並把焦點移到第一個連結，←／→ 換項目，Esc 關閉並回到項目。', 'Items are buttons with aria-expanded and aria-controls; Enter/Space/↓ open and focus the first link, ←/→ switch items, Esc closes back to the item.'),
        L('Tab 離開整個選單時自動關閉；面板裡就是一般的連結，照 Tab 順序走。', 'Tabbing out of the menu closes it; the panel holds ordinary links in normal tab order.')
      ]
    }
  },
  {
    id: 'alert-dialog', height: 460,
    topic: 'overlays',
    name: L('警示對話框', 'Alert dialog'),
    text: L('破壞性動作的確認：一定要選一個，點背景不會關、面板彈一下；焦點預設在取消，可以要求打字確認。', 'Confirms destructive actions: a choice is required, so the backdrop only nudges the panel; focus starts on Cancel and you can require typed confirmation.'),
    from: ['83-alert-dialog', '16-modal-sheet'],
    rules: {
      use: [
        L('刪除、覆蓋、送出付款這類做了就回不去的動作。', 'Deleting, overwriting, paying — actions you can’t take back.'),
        L('影響很大的（整個專案、很多人）再加「打字確認」；一般的刪除兩顆按鈕就好。', 'Add typed confirmation only for big blasts (whole projects, many people); ordinary deletes need just two buttons.'),
        L('做完給「復原」比多問一次更好：能復原的動作不需要警示對話框。', 'Undo beats asking twice: anything undoable doesn’t need an alert dialog.')
      ],
      avoid: [
        L('不要點背景就關：等於讓人不選就走掉，結果不明。', 'Don’t close on backdrop click — leaving without choosing leaves the outcome unclear.'),
        L('確認鈕不要寫「確定」：寫出動作本身（刪除、覆蓋），用狀態色的外框和字。', 'Don’t label it “OK”: name the action (Delete, Overwrite) in the status colour.')
      ],
      motion: [
        L('打開 0.4 秒 expo 快出：面板從下方 16px、0.96 倍浮上來，背景 0.2 秒淡入；關閉 0.2 秒 power2.in。', 'Opens in 0.4s expo out from 16px below at 0.96, backdrop fading in 0.2s; closes in 0.2s power2.in.'),
        L('點背景：面板從 1.03 倍彈回（0.5 秒 expo 快出）；沒打對字：輸入框晃一下（keyframes 五段、0.35 秒、ease none）。', 'Backdrop click: the panel springs back from 1.03 (0.5s expo out); wrong text: the input shakes (five keyframes, 0.35s, ease none).')
      ],
      a11y: [
        L('role="alertdialog"，aria-labelledby／describedby 連到標題和說明；焦點預設在取消，Esc＝取消，Tab 鎖在對話框裡。', 'role="alertdialog" labelled and described by its title and text; focus starts on Cancel, Esc cancels, Tab stays inside.'),
        L('還不能按的確認鈕用 aria-disabled（不用 disabled），鍵盤和讀屏才找得到它；等待時加 aria-busy。', 'Use aria-disabled (not disabled) on the locked confirm button so keyboard and screen reader users can reach it; add aria-busy while waiting.')
      ]
    }
  },
  {
    id: 'popover', height: 540,
    topic: 'overlays',
    name: L('浮層與名片', 'Popover & hover card'),
    text: L('從觸發元素那一側長出來，放不下就翻到另一邊；點擊打開的浮層放操作，滑過才出現的名片放補充資訊。', 'Grows out of its trigger and flips when there’s no room; click popovers hold actions, hover cards hold extra context.'),
    from: ['82-popover', '67-context-menu'],
    rules: {
      use: [
        L('浮層：和某個按鈕有關、一兩個步驟就做完的小操作（分享、篩選、快速設定）。', 'Popover: small tasks tied to one button that finish in a step or two (share, filter, quick settings).'),
        L('名片：滑過人名、連結時的補充資訊（頭像、職稱、簡介）；拿掉它也不影響操作。', 'Hover card: extra context on names or links (avatar, role, bio) that nothing depends on.'),
        L('用強調色的字標出「可以滑過看更多」的觸發元素（底線＋ --accent-fg）。', 'Mark hover-card triggers so people know there’s more (underline plus --accent-fg).')
      ],
      avoid: [
        L('名片裡不要放唯一的操作或重要資訊：觸控裝置沒有「滑過」，看不到。', 'No essential actions or information in a hover card — touch devices can’t hover.'),
        L('不要一滑過就馬上出現：停 0.5 秒才開，只是經過的游標不會一直閃出卡片。', 'Don’t open on the first frame of hover: wait 0.5s so a passing pointer doesn’t flash cards.'),
        L('內容多到要捲動、或要好幾步才做完，改用彈窗或抽屜。', 'If it needs scrolling or several steps, use a modal or sheet instead.')
      ],
      motion: [
        L('打開 0.3 秒 expo 快出：scale 0.96 → 1、從觸發元素那一側位移 6px 淡入，transform-origin 對準觸發元素的中線；關閉 0.15 秒 power2.in。', 'Opens in 0.3s expo out: scale 0.96 → 1 and a 6px drift away from the trigger, transform-origin on the trigger’s centre line; closes in 0.15s power2.in.'),
        L('名片離開 0.25 秒才收：游標從觸發元素移到卡片上的那一段空隙，不會先把卡片關掉。', 'Hover cards wait 0.25s before closing, so crossing the gap from trigger to card doesn’t close it.')
      ],
      a11y: [
        L('浮層：按鈕有 aria-haspopup="dialog"、aria-expanded、aria-controls；鍵盤打開時焦點進到浮層裡，Esc 關閉並回到按鈕。', 'Popover: the button has aria-haspopup="dialog", aria-expanded and aria-controls; keyboard opening moves focus inside, Esc closes back to the button.'),
        L('名片：觸發元素用 aria-describedby 指向它，鍵盤聚焦時立刻顯示，焦點不移進卡片。', 'Hover card: the trigger points to it with aria-describedby; it shows on keyboard focus without taking focus.')
      ]
    }
  },
  {
    id: 'command', height: 480,
    topic: 'overlays',
    name: L('指令面板', 'Command palette'),
    text: L('⌘K 打開，輸入即篩選，一塊高亮底色跟著 ↑／↓ 滑動；Enter 開啟、Esc 關閉。網站頁首的全站搜尋就是它。', 'Opens with ⌘K, filters as you type, and one highlight glides with ↑/↓; Enter opens, Esc closes. It powers this site’s header search.'),
    from: ['80-command-palette', '24-dropdown'],
    rules: {
      use: [
        L('東西很多、知道名字就想直接跳過去的地方：全站搜尋、切換頁面、常用動作。', 'When there’s a lot and people know what they want: site search, jumping between pages, frequent actions.'),
        L('一定要有看得見的入口（搜尋按鈕，上面寫出 ⌘K），快捷鍵只是給熟手的捷徑。', 'Always give it a visible entry (a search button showing ⌘K); the shortcut is for regulars.'),
        L('選項依類型分組（頁面、動作…），每組一個小標；搜不到時說「找不到什麼」。', 'Group options by kind (pages, actions…) with a small heading; when nothing matches, echo what was searched.')
      ],
      avoid: [
        L('不要當成唯一的導覽：不知道有什麼可以搜的人會找不到東西。', 'Don’t make it the only navigation — people who don’t know what exists can’t search for it.'),
        L('不要每次打開都讓選項依序出現：天天用的東西要快，只有第一次播。', 'Don’t stagger the options on every open; it’s a daily tool, so play it only the first time.')
      ],
      motion: [
        L('打開：背景 0.2 秒淡入，面板 0.35 秒 expo 快出（從上方 8px、0.97 倍浮下來）；關閉 0.15 秒 power2.in。', 'Open: scrim fades in 0.2s, panel 0.35s expo out (dropping 8px, 0.97 → 1); close in 0.15s power2.in.'),
        L('高亮底色整個列表只有一塊，quickTo 0.3 秒 expo 快出滑到目前這一項；輸入時直接跳到第一個結果，不滑。', 'One highlight for the whole list, gliding with quickTo in 0.3s expo out; typing jumps it to the first result without sliding.')
      ],
      a11y: [
        L('輸入框是 role="combobox"、列表 role="listbox"，目前這一項用 aria-activedescendant：焦點留在輸入框，打字不會被打斷。', 'The input is role="combobox" with a role="listbox"; the current option uses aria-activedescendant so focus stays in the input.'),
        L('用原生 <dialog> 的 showModal()：後面的內容自動 inert；Esc 關閉，焦點回到打開它的地方。', 'Native <dialog> showModal() makes the page behind inert; Esc closes and returns focus to where it came from.'),
        L('注音、日文輸入選字時按的 Enter（isComposing）不算選取。', 'An Enter pressed while composing text with an IME (isComposing) doesn’t select.')
      ]
    }
  },
  {
    id: 'context-menu', height: 340,
    topic: 'overlays', // 來源練習「右鍵選單」放在拖曳與游標；在元件包裡和其他浮層放一起
    name: L('右鍵選單', 'Context menu'),
    text: L('從游標那一點長出來；靠邊放不下就翻到另一側，長出的方向也跟著翻。開著時在別處再按右鍵，直接滑過去。', 'Grows from the exact pointer position; near an edge it flips and grows from the matching corner. Right-click elsewhere while open and it slides over.'),
    from: ['67-context-menu'],
    rules: {
      use: [
        L('檔案、畫布、列表項目這類「對這個東西做事」的快捷動作。', 'Shortcut actions on a thing — files, canvas objects, list rows.'),
        L('同一個選單一定要有看得見的入口（⋯ 按鈕），觸控長按也能打開。', 'Always pair it with a visible entry point (a ⋯ button) and long-press on touch.')
      ],
      avoid: [
        L('不要把功能只藏在右鍵裡：很多人不知道可以按右鍵。', 'Don’t hide features only behind right-click — many people never try it.'),
        L('不要擋掉整頁的瀏覽器右鍵選單，只在需要的區域攔下來。', 'Don’t block the browser menu page-wide; intercept only where you need it.')
      ],
      motion: [
        L('打開 0.35 秒 expo 快出，scale 0.85 → 1，transform-origin 設在觸發點；選項每個間隔 0.025 秒從觸發點那一側滑進來。', 'Opens in 0.35s expo out, scale 0.85 → 1 with transform-origin at the pointer; items stagger 0.025s in from that side.'),
        L('開著時換位置 0.4 秒 expo 快出滑過去；關閉 0.15 秒 power2.in，只縮到 0.96。', 'Repositioning slides over in 0.4s expo out; closing is 0.15s power2.in, shrinking only to 0.96.')
      ],
      a11y: [
        L('Shift+F10 和選單鍵也能打開（開在聚焦的元素上，焦點到第一項）；⋯ 按鈕有 aria-haspopup、aria-expanded。', 'Shift+F10 and the menu key open it at the focused element with focus on the first item; the ⋯ button has aria-haspopup and aria-expanded.'),
        L('role="menu"／menuitem，↑／↓、Home／End 移動，Esc 關閉並把焦點還給觸發的元素。', 'role="menu"/menuitem; ↑/↓ and Home/End move, Esc closes and returns focus to the trigger.')
      ]
    }
  },
  {
    id: 'checkbox', height: 280,
    name: L('勾選框', 'Checkbox'),
    text: L('勾選時方塊縮一下再彈回、填色放大、勾從左邊擦出來，待辦清單還會劃上刪除線；取消時快速收回。', 'Checking presses the box, grows the fill and wipes the tick in from the left — to-do lists also strike through the text; unchecking retracts fast.'),
    from: ['27-checkbox'],
    rules: {
      use: [
        L('可以複選，或要按「儲存」才生效的選項（同意條款、篩選條件、待辦清單）。', 'Multi-select options, or choices that apply on Save (terms, filters, to-do lists).'),
        L('待辦清單加 data-strike：勾完的文字變淡並劃線，一眼看出還剩哪些。', 'Add data-strike on to-do lists: finished items dim and get struck through, so what’s left stands out.')
      ],
      avoid: [
        L('不要用在「多選一」：那是分段控制或單選按鈕。', 'Not for pick-one choices — use a segmented control or radios.'),
        L('不要用 display: none 藏掉真的 checkbox：鍵盤和讀屏會找不到，用 clip-path 讓它看不到就好。', 'Never hide the real checkbox with display: none; clip it so keyboards and screen readers still find it.')
      ],
      motion: [
        L('勾選：方塊從 0.85 回到 1（0.45 秒）、填色放大 0.35 秒、勾用 clip-path 擦出 0.3 秒，全部 expo 快出，依序錯開 0.08 秒。', 'Check: box 0.85→1 over 0.45s, fill scales in 0.35s, tick wipes in with clip-path in 0.3s — all expo out, offset by 0.08s.'),
        L('取消：全部一起 0.2 秒 power2.in 收回；刪除線用 scaleX 從左畫到右 0.45 秒。', 'Uncheck: everything retracts together in 0.2s power2.in; the strike draws left to right with scaleX over 0.45s.')
      ],
      a11y: [
        L('底下是真的 <input type="checkbox"> 包在 <label> 裡：點文字、空白鍵、表單送出都是原生的。', 'A real <input type="checkbox"> inside a <label>: clicking the text, Space and form submit all work natively.'),
        L('焦點框畫在方塊外面（:focus-visible + 相鄰選擇器）；減少動態時直接換成結果。', 'The focus ring is drawn around the box via :focus-visible; reduced motion jumps straight to the result.')
      ]
    }
  },
  {
    id: 'segmented', height: 220,
    topic: 'forms', // 來源練習「分段控制」放在導覽與浮層；在元件包裡是表單的多選一
    name: L('分段控制', 'Segmented control'),
    text: L('多選一的切換：整組只有一塊藍色底色，滑到選中的那一格；底下是原生 radio。', 'Pick one of a few: a single blue pill slides to the chosen segment, with native radios underneath.'),
    from: ['29-segmented-control'],
    rules: {
      use: [
        L('2～5 個互斥選項、切換後同一區內容立刻跟著換（日／週／月、清單／格狀）。', '2–5 mutually exclusive options that switch content in place (Day/Week/Month, List/Grid).'),
        L('選項短到一行放得下；文字和圖示可以混用。', 'Labels short enough for one row; text and icons can mix.')
      ],
      avoid: [
        L('不要超過 5 個或文字很長：改用下拉選單。', 'No more than 5 or long labels — use a dropdown instead.'),
        L('不要每格各自畫底色：整組只有一塊，才看得出是「從這裡移到那裡」。', 'Don’t paint each segment: one shared pill shows the move from here to there.')
      ],
      motion: [
        L('底色量出選中那一格的 offsetLeft／offsetWidth，用 x、scaleX 滑過去，0.5 秒 expo 快出。', 'The pill measures the chosen segment’s offsetLeft/offsetWidth and slides with x and scaleX, 0.5s expo out.'),
        L('文字顏色直接換（0.2 秒以內）；字體載入或寬度改變時不播動畫、直接對準。', 'Text colour just switches (under 0.2s); on font load or resize the pill re-aligns without animating.')
      ],
      a11y: [
        L('原生 radio 包在 role="radiogroup" 裡：←／→ 切換、整組只佔一個 Tab 位置，讀屏唸「第 2 個，共 4 個」。', 'Native radios in role="radiogroup": arrows switch, one Tab stop, announced as “2 of 4”.'),
        L('焦點框畫在整排外面，不疊在藍色底上；減少動態時底色直接跳過去。', 'The focus ring wraps the whole group, not the blue pill; reduced motion jumps the pill.')
      ]
    }
  },
  {
    id: 'toggle-group', height: 220,
    name: L('切換按鈕組', 'Toggle group'),
    text: L('一排可以按下／放開的按鈕：多選時每顆各自開關、相鄰選中的底色連成一塊（留一條分隔線）；文字跟著底色局部反白。單選時一次一顆。', 'A row of buttons that press in and out: in multiple mode each toggles on its own and neighbouring fills join (with a faint divider), the text inverting as the fill passes; in single mode one at a time.'),
    from: ['93-toggle-group'],
    rules: {
      use: [
        L('工具列上可以同時開著的設定：粗體、斜體、底線；或可以疊加的篩選條件。', 'Toolbar settings that can be on together — bold, italic, underline — or stackable filters.'),
        L('單選版用在「只有圖示」的少數選項（對齊方式）；有文字、會換整區內容的用分段控制。', 'Use single mode for a few icon-only options like alignment; for text labels that swap content, use a segmented control.')
      ],
      avoid: [
        L('不要拿來做開／關一個設定：單一開關用 Switch。', 'Don’t use it for a single on/off setting — that’s a switch.'),
        L('只有圖示時一定要有 aria-label 和提示文字，不要讓人猜。', 'Icon-only buttons always need an aria-label and a tooltip; don’t make people guess.')
      ],
      motion: [
        L('底色從中線往上下打開（clip-path）0.4 秒 expo 快出，收起 0.15 秒 power2.in；底色裡有一份白色的內容跟著一起露出，文字被蓋到哪就反白到哪。', 'Fills open from the middle with clip-path in 0.4s expo out and close in 0.15s power2.in; a white copy of the content inside is revealed with it, so text inverts exactly where the fill covers it.'),
        L('相鄰都選中時，縫上的「橋」也塗滿、中間留一條淡淡的分隔線，連在一起也分得出是哪幾顆；只補間狀態有變的那幾顆。', 'When neighbours are both on, the bridge between them fills too, keeping a faint divider so the buttons stay distinguishable; only buttons that changed animate.')
      ],
      a11y: [
        L('每顆是 aria-pressed 的按鈕，讀屏唸「Bold, pressed」；整組 role="group" 加 aria-label。', 'Each is an aria-pressed button announced as “Bold, pressed”; the set is role="group" with an aria-label.'),
        L('整組只佔一個 Tab 位置（roving tabindex），←／→、Home／End 在按鈕之間移動，空白鍵、Enter 切換。', 'The group is a single Tab stop (roving tabindex): ←/→ and Home/End move, Space and Enter toggle.')
      ]
    }
  },
  {
    id: 'text-invert', height: 300,
    name: L('文字局部反白', 'Text invert'),
    text: L('底色移到哪，文字就在那裡變白：進度條經過的字、分段控制滑過的那一格、按鈕滑過擦進來的那一半。疊一份藍底白字的內容，用 clip-path 只露出底色的範圍。', 'Text turns white exactly where the fill covers it — the characters a progress bar has passed, the segment a pill slides across, the half of a button a hover wipe has reached. A blue-and-white copy of the content is clipped to the fill’s range.'),
    from: ['94-text-invert', '93-toggle-group'],
    rules: {
      use: [
        L('底色會移動、而且會經過文字的地方：進度條、分段控制、篩選列、分頁、按鈕滑過的擦色。', 'Anywhere a fill moves across text: progress bars, segmented controls, filter bars, tabs, hover wipes.'),
        L('想讓「底色在哪」一眼看清楚：反白的邊界就是底色的邊界，不用另外畫底線。', 'When the fill’s position should read at a glance — the inverted edge is the fill’s edge, no extra underline needed.')
      ],
      avoid: [
        L('不要用 mix-blend-mode: difference 代替：顏色會變成算出來的反色，不是設計好的 --accent-ink，亮色模式更明顯。', 'Don’t fake it with mix-blend-mode: difference — you get a computed inverse instead of the designed --accent-ink, worst in light mode.'),
        L('不要讓兩層的版面靠 button 預設置中，版面寫在 class 上；頁面找按鈕時不要只用 tag 或 class（會找到複製的那份），用 role、aria、data-* 找。', 'Don’t rely on default button centring — put the layout on the class so both layers line up; and find buttons by role, aria or data-* rather than tag or class alone, or you’ll pick up the copy.')
      ],
      motion: [
        L('補間的是露出範圍左右兩邊的 px（CSS 變數），clip-path 由 calc 算；跟隨選中 0.5 秒 expo 快出，滑過擦進來 0.45 秒 expo 快出、擦出去 0.36 秒 power2.in，方向都是由左往右。', 'Tween the left and right edges in px as CSS variables and let calc build the clip-path: following 0.5s expo out, hover wipe in 0.45s expo out and out 0.36s power2.in, always left to right.'),
        L('不要直接補間 clip-path 字串（瀏覽器會把 inset 的起點簡寫，GSAP 對不上會跳）；底色用 clip-path，不用 scale（裡面的字會被壓扁）。', 'Don’t tween the clip-path string (browsers shorten inset values and GSAP jumps); clip, don’t scale, or the text inside gets squashed.')
      ],
      a11y: [
        L('疊上去的那份 aria-hidden、inert，id、name 都拿掉：讀屏只唸一次，radio 不會被複製的那份搶走選中。', 'The copy is aria-hidden and inert with ids and names stripped, so screen readers read once and cloned radios can’t steal the checked state.'),
        L('減少動態時底色直接跳到結果；進度條例外，它是資訊，改成一格一格前進（steps），不要整個拿掉。', 'Reduced motion jumps the fill to its end; progress is information, so it advances in steps instead of being removed.')
      ]
    }
  },
  {
    id: 'slider', height: 220,
    name: L('範圍滑桿', 'Range slider'),
    text: L('拖曳、點軌道或用鍵盤調整數值；數值標籤掛在把手上，拖得快會往反方向傾斜，放開對齊到最近的一格。', 'Drag, click the track or use the keyboard; the value label rides the thumb, tilts against fast drags and snaps to the nearest step on release.'),
    from: ['39-range-slider'],
    rules: {
      use: [
        L('大概範圍比精確數字重要的設定（價格上限、音量、半徑）。', 'Settings where a rough range matters more than an exact number (max price, volume, radius).'),
        L('改了要馬上看到結果的篩選：拖曳中 onChange 就會在每跨一格時呼叫。', 'Filters with live results: onChange fires every time a step is crossed mid-drag.')
      ],
      avoid: [
        L('不要用在需要精確數字的地方（數量、年份）：改用數量增減或輸入框。', 'Not for exact values (quantities, years) — use a number stepper or field.'),
        L('已選範圍不要畫成 --accent 的細線：深色底上看不清楚，軌道至少 6px 當色塊。', 'Don’t draw the filled range as a thin --accent line; keep the track at least 6px so it reads as a block.')
      ],
      motion: [
        L('點軌道、鍵盤、放開對齊：把手 0.4 秒 expo 快出滑過去；拖曳中緊跟手指、不補間。', 'Track click, keys and release snap: the thumb slides 0.4s expo out; while dragging it follows the pointer with no tween.'),
        L('數值標籤拿起時放大到 1.15（0.2 秒），依拖曳速度反向傾斜最多 18°（quickTo 0.4 秒），停 0.1 秒回正。', 'The label grows to 1.15 on press (0.2s) and tilts up to 18° against the drag (quickTo 0.4s), settling after 0.1s idle.')
      ],
      a11y: [
        L('把手 role="slider"，有 aria-valuenow／min／max，aria-valuetext 帶單位（讀屏唸「$200」）。', 'The thumb is role="slider" with aria-valuenow/min/max and a unit-bearing aria-valuetext (“$200”).'),
        L('←／→／↑／↓ 一格、PageUp／PageDown 十格、Home／End 到頭尾；減少動態時不傾斜、不補間。', 'Arrows move one step, PageUp/PageDown ten, Home/End to the ends; reduced motion drops the tilt and tweens.')
      ]
    }
  },
  {
    id: 'number-stepper', height: 240,
    topic: 'forms', // 來源練習「數量增減」放在回饋與狀態；在元件包裡是表單輸入
    name: L('數量增減', 'Number stepper'),
    text: L('按＋－時舊數字滑出、新數字滑進（方向和增減一致）；超過上限整組晃一下並說明原因，也能直接打字。', 'Plus and minus roll the old number out and the new one in, matching the direction; past the limit the control shakes and explains why. Typing works too.'),
    from: ['45-quantity-stepper'],
    rules: {
      use: [
        L('小範圍的整數，而且常常只加減一兩個（購物車數量、人數、房間數）。', 'Small integer ranges usually nudged by one or two (cart quantity, guests, rooms).'),
        L('有上限時寫 data-max-message，按不下去時告訴使用者為什麼。', 'Set data-max-message so hitting the limit tells people why.')
      ],
      avoid: [
        L('不要把到上限的＋設成 disabled：按了沒反應又不知道原因，改成晃一下並顯示說明。', 'Don’t disable plus at the limit — a dead button explains nothing; shake and show the reason.'),
        L('不要用在範圍很大或要粗調的數值：改用滑桿或輸入框。', 'Not for large or coarse ranges — use a slider or a plain field.')
      ],
      motion: [
        L('換數字：舊的 yPercent ±100 淡出、新的從另一邊進來，0.45 秒 expo 快出；加往上、減往下。', 'Number swap: old one leaves at yPercent ±100 while the new one enters from the other side, 0.45s expo out; up for plus, down for minus.'),
        L('到上限：整組 keyframes 左右晃 0.4 秒（ease: none），說明往下 6px 淡入 0.4 秒；自己打字的不捲動。', 'At the limit: a 0.4s keyframed shake (ease: none) and the message fading down 6px over 0.4s; typed values don’t roll.')
      ],
      a11y: [
        L('輸入框是 role="spinbutton"，有 aria-valuenow／min／max，↑／↓ 加減、Home／End 到頭尾。', 'The field is role="spinbutton" with aria-valuenow/min/max; ↑/↓ step, Home/End jump to the ends.'),
        L('按鈕改數字時焦點不在輸入框，另外用 aria-live 唸出新數字；到下限用 aria-disabled，不讓焦點跳走。', 'Button changes are announced through an aria-live region; the minimum uses aria-disabled so focus isn’t lost.')
      ]
    }
  },
  {
    id: 'otp', height: 260,
    name: L('驗證碼輸入', 'OTP input'),
    text: L('一格一個數字，打字跳到下一格、貼上整串自動分格；錯了整排晃動再清空，對了一格一格依序變綠。', 'One digit per box: typing advances, pasting spreads the code; a wrong code shakes the row and clears, a right one turns green box by box.'),
    from: ['61-otp-input'],
    rules: {
      use: [
        L('簡訊、Email 寄出的 4～8 位數驗證碼（登入、兩步驟驗證、確認信箱）。', '4–8 digit codes sent by SMS or email (sign-in, two-step verification, email confirmation).'),
        L('填滿就自動驗證：onComplete(code) 回傳 true／false 或 Promise（去問伺服器）。', 'Verify as soon as it’s full: onComplete(code) returns true/false or a Promise from the server.')
      ],
      avoid: [
        L('不要把正確碼寫在頁面上：data-code 只給示範用。', 'Never ship the answer in the page — data-code is for demos only.'),
        L('錯了不要馬上清空：停 0.9 秒讓人看清楚紅框，再從最後一格往前清。', 'Don’t wipe a wrong code instantly: hold 0.9s so the red is seen, then clear from the last box back.')
      ],
      motion: [
        L('每填一格，格子從 y −6px 落回 0.45 秒 expo 快出；錯誤整排 keyframes 左右晃 0.45 秒（ease: none，擺幅越來越小）。', 'Each digit drops its box from y −6px over 0.45s expo out; errors shake the whole row with keyframes for 0.45s (ease: none, shrinking swings).'),
        L('正確：綠色外框從 scale 1.15、透明度 0 依序出現 0.4 秒，每格間隔 0.06 秒；狀態 class 當下就設好。', 'Success: green rings fade in from scale 1.15 over 0.4s, staggered 0.06s per box; state classes are set immediately.')
      ],
      a11y: [
        L('第一格 autocomplete="one-time-code"、inputmode="numeric"：手機會提示簡訊驗證碼，填入的整串自動分到每一格。', 'autocomplete="one-time-code" and inputmode="numeric" on the first box: phones suggest the SMS code and it spreads across boxes.'),
        L('每格有「Digit 1 of 6」的 aria-label，結果寫進 role="status" 並設 aria-invalid；退格回前一格、←／→ 移動。', 'Each box is labelled “Digit 1 of 6”; results go to role="status" with aria-invalid; Backspace steps back, arrows move.')
      ]
    }
  },
  {
    id: 'rating', fill: true, height: 240,
    name: L('星等評分', 'Star rating'),
    text: L('滑過時星星由左到右依序亮起預覽，選定那顆彈一下、前面的跟著小跳；本質是一組 radio。', 'Stars light up left to right on hover; the chosen one pops and the ones before it hop. Underneath it’s a radio group.'),
    from: ['53-star-rating'],
    rules: {
      use: [
        L('只需要一個 1～5 分的快速回饋時：評價、滿意度、推薦程度。', 'Quick 1–5 feedback in a single tap — reviews, satisfaction, likelihood to recommend.'),
        L('每個分數配一個字（Poor…Loved it），滑過時就看得到這一分代表什麼。', 'Give every score a word (Poor…Loved it) so people see what it means while hovering.')
      ],
      avoid: [
        L('不要用 div 加點擊事件自己做：用 radio，鍵盤方向鍵和讀屏才會直接能用。', 'Don’t build it from clickable divs — radios give you arrow keys and screen-reader support for free.'),
        L('不要在觸控裝置做滑過預覽：手指按下時會先觸發預覽，反而干擾選擇。', 'Skip hover preview on touch — the press triggers it first and gets in the way.')
      ],
      motion: [
        L('亮起：每顆 scale 0 → 1 0.35 秒 back.out(2.5)、間隔 0.04 秒；熄掉從右到左 0.2 秒 power2.in。', 'Light up: each star scales 0 → 1 in 0.35s back.out(2.5), 0.04s apart; turning off runs right to left in 0.2s power2.in.'),
        L('選定：那顆從 1.35 倍、轉 -18° 回正 0.7 秒 elastic.out(1, 0.4)；文字換字往上滑出 0.15 秒、新字 0.3 秒 expo 快出。', 'Select: the star settles from 1.35× and −18° in 0.7s elastic.out(1, 0.4); the label slides out in 0.15s and the new one in over 0.3s expo out.')
      ],
      a11y: [
        L('用 fieldset＋legend 包住一組 radio，每顆的名稱是「3 of 5 stars, Good」。', 'Wrap the radios in a fieldset with a legend; each is named “3 of 5 stars, Good”.'),
        L('radio 藏在畫面外但不 display: none，焦點框畫在它後面那顆星上。', 'Hide radios off-screen, not with display: none, and draw the focus ring on the star that follows.')
      ]
    }
  },
  {
    id: 'skeleton', height: 340,
    name: L('骨架屏', 'Skeleton loader'),
    text: L('載入中一道光掃過骨架；資料回來後骨架淡出、真實內容依序往上浮現，卡片高度不跳。', 'A shine sweeps the placeholders while loading; when data arrives they fade and the real content rises in without the card changing height.'),
    from: ['20-skeleton'],
    rules: {
      use: [
        L('等待超過約 0.3 秒、而且內容版面已知的地方：文章列表、卡片、個人資料。', 'Waits longer than about 0.3s where the layout is known — feeds, cards, profiles.'),
        L('骨架的每一條對齊真實內容的一行（條的高度＋上下留白＝行高），換上內容時版面才不會跳。', 'Match each bar to a real line (bar height plus margins equals line height) so nothing jumps on swap.')
      ],
      avoid: [
        L('不要用條紋或花俏的底：骨架一律純色，光澤只是一道淡淡的亮帶。', 'No stripes or busy fills — skeletons are solid, with one faint shine.'),
        L('不要補間 background-position 做光澤：每一格都會重畫整塊背景；改用 transform 移動亮帶。', 'Don’t animate background-position for the shine — it repaints every frame; move a highlight with transform.')
      ],
      motion: [
        L('光澤：xPercent -100 → 100 1.2 秒 linear，間隔 0.4 秒重複；依位置錯開最多 0.4 秒，像同一道光由左上掃到右下。', 'Shine: xPercent −100 → 100 in 1.2s linear, repeating every 0.4s, offset up to 0.4s by position so it reads as one sweep.'),
        L('交接：骨架淡出 0.3 秒、間隔 0.1 秒；內容往上 12px 淡入 0.6 秒 expo 快出、間隔 0.05 秒。', 'Handoff: placeholders fade in 0.3s, 0.1s apart; content rises 12px and fades in over 0.6s expo out, 0.05s apart.')
      ],
      a11y: [
        L('載入中的區塊加 aria-busy="true"，完成時當下就拿掉（不等動畫）；骨架本身 aria-hidden。', 'Set aria-busy="true" on the loading region and remove it immediately on reveal; placeholders are aria-hidden.'),
        L('減少動態時骨架靜止不掃光，內容直接出現。', 'With reduced motion the placeholders stay still and content appears instantly.')
      ]
    }
  },
  {
    id: 'progress-ring', height: 260,
    name: L('進度環', 'Progress ring'),
    text: L('圓環畫出百分比、中間數字跟著跑；到 100% 時百分比淡出、勾彈出來，環換成成功色。', 'The ring draws the percentage with a counter in the middle; at 100% the number fades, a check pops in and the ring turns success.'),
    from: ['30-progress-ring'],
    rules: {
      use: [
        L('進度可以量得出來的等待：上傳、下載、匯出，空間小（列表、檔案卡片）時用環。', 'Measurable waits — uploads, downloads, exports — where space is tight, like file rows or cards.'),
        L('跑完要給明確的結果：勾＋成功色，再搭配一句狀態文字（Uploaded · 4.2 MB）。', 'End with a clear result: a check in the success color plus a status line (Uploaded · 4.2 MB).')
      ],
      avoid: [
        L('不知道要多久時不要用假的百分比：改用不確定的轉圈或骨架屏。', 'Don’t fake a percentage when the duration is unknown — use an indeterminate spinner or a skeleton.'),
        L('不要把強調色 #1733E5 當細線畫在深色底上：進行中用 --accent-fg，完成用 --success。', 'Don’t draw thin #1733E5 strokes on dark backgrounds — use --accent-fg while running and --success when done.')
      ],
      motion: [
        L('每次更新：stroke-dashoffset 和數字一起補間 0.6 秒 expo 快出（補間同一個值，環和數字永遠對得上）。', 'Each update tweens stroke-dashoffset and the counter together over 0.6s expo out, driven by one value so they never disagree.'),
        L('完成：百分比縮到 0.6 倍淡出 0.2 秒，勾從 0.4 倍彈到 1 0.5 秒 back.out(3)。', 'Done: the number shrinks to 0.6× and fades in 0.2s; the check pops from 0.4× to 1 in 0.5s back.out(3).')
      ],
      a11y: [
        L('role="progressbar"＋aria-valuemin／max／now，aria-valuenow 在 set() 當下就更新，不等動畫。', 'Use role="progressbar" with aria-valuemin/max/now; update aria-valuenow on set(), not when the tween ends.'),
        L('元件上寫 aria-label（Upload progress）；結果另外用 aria-live 的狀態文字唸出來。', 'Label it with aria-label (Upload progress) and announce the result in a separate aria-live status line.')
      ]
    }
  },
  {
    id: 'resizable', height: 320,
    topic: 'pointer',
    name: L('分割面板', 'Resizable panels'),
    text: L('拖中間的分隔線調整兩欄寬度：拖曳時緊跟游標，拖到很窄放手就收合；鍵盤、雙擊回到預設比例都有補間。', 'Drag the divider to resize two panes: it sticks to the pointer, collapses if released very narrow, and keyboard steps or a double-click reset tween into place.'),
    from: ['87-resizable', '54-before-after'],
    rules: {
      use: [
        L('側欄＋主內容、清單＋細節這類「兩邊都要看」的版面，讓使用者自己決定比例。', 'Two-pane layouts people read side by side — sidebar and main, list and detail — where they pick the split.'),
        L('設最小、最大寬度；側欄可以收合時，拖到很窄或按 Enter 收起來。', 'Set a minimum and maximum; if the side can collapse, dragging very narrow or pressing Enter folds it.')
      ],
      avoid: [
        L('拖曳時不要加補間：分隔線會落後游標，感覺黏不住；補間只用在放手後、鍵盤和雙擊。', 'Don’t tween while dragging — the divider lags the pointer; tween only after release, on keys and on double-click.'),
        L('分隔線不要只有 1px 能抓：可以抓的範圍至少 12px，滑過時把手長出來提示「可以拖」。', 'Don’t make the grab area 1px: give it at least 12px and grow a grip on hover to say “draggable”.')
      ],
      motion: [
        L('放手彈回範圍、鍵盤一步 5%、Enter 收合展開、雙擊回預設：都是 0.35 秒 expo 快出補間同一個百分比。', 'Release snap-back, 5% key steps, Enter collapse/expand and double-click reset all tween the same percentage in 0.35s expo out.'),
        L('拖到比最小寬度還窄時給阻力（開根號），讓人感覺到「再拖就會收起來」。', 'Below the minimum, resistance (a square-root curve) signals “keep going and it folds”.')
      ],
      a11y: [
        L('分隔線 role="separator"、aria-orientation="vertical"、aria-valuenow／min／max、tabindex 0，有可讀的名稱。', 'The divider is role="separator" with aria-orientation="vertical", aria-valuenow/min/max, tabindex 0 and an accessible name.'),
        L('←／→ 調整、Home／End 到最窄最寬、Enter 收合或展開；聚焦時把手變成強調色。', '←/→ adjust, Home/End jump to the limits, Enter collapses or expands; the grip turns accent on focus.')
      ]
    }
  },
  {
    id: 'carousel', height: 400, plugins: ['Draggable', 'InertiaPlugin'],
    name: L('拖曳輪播', 'Drag carousel'),
    text: L('拖曳卡片，放開後依甩動速度繼續滑，停下時吸附到最近的一張；可以切換成無縫循環。', 'Drag the cards and they glide on with your flick, snapping to the nearest one; switch on a seamless loop when you need it.'),
    from: ['44-drag-carousel'],
    rules: {
      use: [
        L('同類內容、可以只看前幾張的橫向清單：精選、推薦、相簿；露出下一張的一角，暗示可以拖。', 'Horizontal rows of similar items where the first few are enough — featured, recommendations, galleries; show a sliver of the next card as a hint.'),
        L('張數夠多、沒有先後順序時才開循環（總長要比畫面寬＋一張長，不然右邊會露空）。', 'Loop only when there are enough cards and no order — the total must exceed the viewport plus one card.')
      ],
      avoid: [
        L('不要只能拖：一定要有上一張／下一張按鈕和圓點，滑鼠、鍵盤都要能換張。', 'Don’t make dragging the only way — always add previous/next buttons and dots.'),
        L('不要自動輪播重要內容：使用者還沒讀完就被換走。', 'Don’t auto-advance important content; it moves before people finish reading.')
      ],
      motion: [
        L('放開：InertiaPlugin 依速度滑行，停點吸附到最近的一張；拉過頭時阻力 0.85。', 'Release: InertiaPlugin glides by velocity and snaps to the nearest card; edge resistance 0.85 past the ends.'),
        L('按鈕、圓點、方向鍵：0.8 秒 expo 快出；循環時走比較近的那一邊。', 'Buttons, dots and arrow keys move in 0.8s expo out; in loop mode it takes the shorter way round.')
      ],
      a11y: [
        L('外層 aria-roledescription="carousel"＋aria-label，每張 role="group"、aria-roledescription="slide"、「2 of 5」。', 'Give the root aria-roledescription="carousel" and a label; each card is role="group" with aria-roledescription="slide" and “2 of 5”.'),
        L('焦點在輪播上時 ←／→ 換張；完全在畫面外的卡片設 aria-hidden 和 inert，讀屏和 Tab 都不會走進去。', 'Arrow keys change cards when it has focus; fully off-screen cards get aria-hidden and inert so neither screen readers nor Tab reach them.')
      ]
    }
  }
];

// ── 分類與互動方式（元件包的查找方式，2026-12-02）──
// 分類依「元件的角色」（參考 shadcn、各家元件庫），和作品頁依「用途」的分類不同；一個元件可以在兩個分類（第一個是主要的，決定上一個／下一個的順序）
// 互動方式是另一個角度的篩選：想找「可以拖的」「滑過會有反應的」時用
// aka：英文別名，搜尋時比對（例如打 dropdown 也找得到 Select）
export const CATEGORIES = ['actions', 'inputs', 'selection', 'navigation', 'overlays', 'feedback', 'layout'];
export const INTERACTIONS = ['click', 'hover', 'drag', 'scroll', 'type', 'keyboard'];
const META = {
  button: { cats: ['actions'], ix: ['click', 'hover'], aka: 'cta action' },
  'copy-button': { cats: ['actions', 'feedback'], ix: ['click', 'keyboard'], aka: 'copy to clipboard clipboard copied' },
  fab: { cats: ['actions', 'overlays'], ix: ['click', 'scroll', 'keyboard'], aka: 'floating action button speed dial extended fab' },
  switch: { cats: ['selection', 'inputs'], ix: ['click', 'keyboard'], aka: 'toggle' },
  tabs: { cats: ['navigation', 'layout'], ix: ['click', 'keyboard'], aka: 'tab bar tab list tab panel pills underline tabs' },
  tooltip: { cats: ['overlays', 'feedback'], ix: ['hover', 'keyboard'], aka: 'hint title' },
  toast: { cats: ['feedback'], ix: ['click'], aka: 'snackbar notification' },
  'toast-stack': { cats: ['feedback'], ix: ['hover', 'drag'], aka: 'sonner notifications' },
  accordion: { cats: ['layout', 'navigation'], ix: ['click', 'keyboard'], aka: 'collapse collapsible disclosure expand faq details summary' },
  stepper: { cats: ['navigation', 'inputs'], ix: ['click'], aka: 'steps wizard checkout progress' },
  field: { cats: ['inputs'], ix: ['type'], aka: 'text field input floating label' },
  modal: { cats: ['overlays'], ix: ['click', 'keyboard'], aka: 'dialog popup lightbox' },
  drawer: { cats: ['overlays'], ix: ['click', 'drag'], aka: 'bottom sheet sheet' },
  dropdown: { cats: ['overlays', 'selection'], ix: ['click', 'keyboard'], aka: 'menu dropdown menu' },
  'time-picker': { cats: ['inputs', 'selection'], ix: ['scroll', 'keyboard'], aka: 'clock wheel' },
  calendar: { cats: ['inputs', 'selection'], ix: ['click', 'keyboard'], aka: 'date picker date range' },
  select: { cats: ['selection', 'inputs'], ix: ['click', 'keyboard'], aka: 'picker dropdown listbox' },
  combobox: { cats: ['selection', 'inputs'], ix: ['type', 'keyboard'], aka: 'autocomplete searchable select typeahead' },
  'nav-menu': { cats: ['navigation', 'overlays'], ix: ['hover', 'click', 'keyboard'], aka: 'navigation menu mega menu' },
  'alert-dialog': { cats: ['overlays', 'feedback'], ix: ['click', 'keyboard'], aka: 'confirm dialog destructive' },
  popover: { cats: ['overlays'], ix: ['click', 'hover'], aka: 'hover card popup' },
  command: { cats: ['navigation', 'overlays'], ix: ['type', 'keyboard'], aka: 'command palette search cmdk spotlight' },
  'context-menu': { cats: ['overlays', 'actions'], ix: ['click', 'keyboard'], aka: 'right click menu' },
  checkbox: { cats: ['selection'], ix: ['click', 'keyboard'], aka: 'check tick' },
  segmented: { cats: ['selection', 'navigation'], ix: ['click', 'keyboard'], aka: 'segmented control button group radio buttons' },
  'toggle-group': { cats: ['selection', 'actions'], ix: ['click', 'keyboard'], aka: 'toggle buttons toolbar formatting button group multi select' },
  'text-invert': { cats: ['feedback', 'selection'], ix: ['hover', 'click'], aka: 'text invert inverted text fill highlight progress bar color reveal wipe' },
  slider: { cats: ['inputs'], ix: ['drag', 'keyboard'], aka: 'range' },
  'number-stepper': { cats: ['inputs'], ix: ['click', 'type', 'keyboard'], aka: 'quantity counter number input spinner' },
  otp: { cats: ['inputs'], ix: ['type'], aka: 'verification code pin input' },
  rating: { cats: ['selection', 'inputs'], ix: ['hover', 'click', 'keyboard'], aka: 'stars review' },
  skeleton: { cats: ['feedback'], ix: [], aka: 'loading placeholder shimmer' },
  'progress-ring': { cats: ['feedback'], ix: ['click'], aka: 'progress circle loader upload' },
  resizable: { cats: ['layout'], ix: ['drag', 'keyboard'], aka: 'split pane splitter divider' },
  carousel: { cats: ['navigation', 'layout'], ix: ['drag', 'click', 'keyboard'], aka: 'slider gallery swiper' }
};
KIT.forEach(k => Object.assign(k, META[k.id] || { cats: ['layout'], ix: [], aka: '' }));

// ── 規則摘要：元件頁每類一行（短語，不寫成句子），完整規則點開才看 ──
// 順序同 RULE_KINDS：何時用、不要、動態、無障礙；新增元件時一起補
const B = (...rows) => Object.fromEntries(RULE_KINDS.map((kind, i) => [kind, L(...rows[i])]));
export const BRIEF = {
  'button': B(['一區一顆實心，其他用外框', 'One solid per area, rest outline'], ['換狀態時寬度不跳', 'No width jump between states'], ['文字上捲 0.45s expo.out', 'Text roll 0.45s expo.out'], ['aria-busy＋role="status" 唸結果', 'aria-busy, result in role="status"']),
  'copy-button': B(['要貼到別處的短文字，緊貼原文', 'Short text to paste elsewhere, right beside it'], ['失敗不裝成功、寬度不跳', 'Never fake success; no width jump'], ['0.2s 離開、0.45s 進來，停 1.6s', 'Out 0.2s, in 0.45s, hold 1.6s'], ['role="status" 唸 Copied', 'Announce via role="status"']),
  'fab': B(['一頁一個最主要的動作', 'The one main action on a screen'], ['不放刪除、設定；不擋內容', 'No delete or settings; don’t cover content'], ['＋轉 45°、項目 stagger 0.05s', '+ turns 45°, items stagger 0.05s'], ['aria-expanded、↑↓ 移動、Esc 關', 'aria-expanded, ↑↓, Esc closes']),
  'switch': B(['立刻生效的設定', 'Settings that apply instantly'], ['要按儲存的表單、動作按鈕', 'Forms with Save, or actions'], ['滑塊 0.45s，撐長 1.5 倍', 'Thumb 0.45s, stretches 1.5×'], ['role="switch"＋aria-checked', 'role="switch" + aria-checked']),
  'tabs': B(['同主題、一次看一種，2～5 個', 'One view at a time, 2–5 tabs'], ['不拿來切步驟', 'Not for sequential steps'], ['一條底線滑過去 0.5s', 'One indicator slides, 0.5s'], ['tablist／tab，←／→ 移動', 'tablist/tab, ← → to move']),
  'tooltip': B(['圖示按鈕的名稱、一句補充', 'Names icon buttons, one-line hints'], ['不放可點的東西、不用 title', 'Nothing clickable; not title'], ['停 0.45s 才出現，0.3s 浮出', '0.45s delay, 0.3s in'], ['aria-describedby，聚焦即顯示', 'aria-describedby, shows on focus']),
  'toast-stack': B(['短時間連續好幾則', 'Several in quick succession'], ['最多看到 3 層', 'At most 3 layers visible'], ['疊放、展開都 0.4s expo.out', 'Stack and spread 0.4s expo.out'], ['role="status"，展開時暫停計時', 'role="status", timers pause when open']),
  'toast': B(['動作完成的回報', 'Confirming a finished action'], ['不放要決定的事', 'Nothing that needs a decision'], ['進 0.45s、出 0.25s power2.in', 'In 0.45s, out 0.25s power2.in'], ['role="status"，滑過暫停', 'role="status", pause on hover']),
  'accordion': B(['大多數人只看幾條的長清單', 'Long lists people skim'], ['不收重要內容、不用 max-height', 'Don’t hide key content; no max-height trick'], ['height auto 0.6s、收 0.45s', 'height auto 0.6s, close 0.45s'], ['button aria-expanded，收完才 hidden', 'aria-expanded; hidden after closing']),
  'stepper': B(['3～5 步的固定流程', 'Fixed flows of 3–5 steps'], ['不超過 5 步', 'No more than 5 steps'], ['進度線 scaleX 0.7s', 'Progress line scaleX 0.7s'], ['<ol>＋aria-current="step"', '<ol> + aria-current="step"']),
  'field': B(['欄位多、空間小的表單', 'Dense forms with little space'], ['不邊打字邊跳紅字', 'No errors while typing'], ['標籤只動 transform 0.45s', 'Label moves by transform, 0.45s'], ['<label for>＋aria-describedby', '<label for> + aria-describedby']),
  'modal': B(['要先回答才能繼續的事', 'Questions that block progress'], ['不放一般資訊、不疊彈窗', 'No plain info, no nested modals'], ['開 0.5s、關 0.3s power2.in', 'Open 0.5s, close 0.3s power2.in'], ['原生 <dialog> showModal()', 'Native <dialog> showModal()']),
  'drawer': B(['手機的分享、篩選、更多動作', 'Share, filter, more on phones'], ['不只能拖曳關閉', 'Never drag-only to close'], ['0.6s 滑上、拖 30% 或甩就關', 'Slides up 0.6s; closes past 30% or a flick'], ['showModal()，焦點回觸發鈕', 'showModal(), focus returns']),
  'dropdown': B(['3～7 個選項的單選、動作', 'Pick one of 3–7 or run an action'], ['超過 10 個改用可搜尋清單', 'Over 10? Use a searchable list'], ['開 0.35s，高亮一塊滑過去', 'Open 0.35s, one sliding highlight'], ['role="menu"，↑↓、打字跳項', 'role="menu", ↑↓, type-ahead']),
  'time-picker': B(['選時間點，手機尤其好用', 'Picking a time, great on phones'], ['不自己寫滾輪慣性', 'Don’t fake wheel inertia'], ['一格一格滑 0.4s expo.out', 'Steps one row at a time, 0.4s'], ['role="spinbutton"，↑↓ 調整', 'role="spinbutton", ↑↓ to adjust']),
  'calendar': B(['要看星期、前後日期的選擇', 'Dates where the week matters'], ['換月不直接換、範圍不全實心', 'No hard month swap; no solid ranges'], ['換月滑動 0.45s，範圍一筆畫過', 'Months slide 0.45s; range draws through'], ['role="grid"，方向鍵、PageUp／Down', 'role="grid", arrows, PageUp/Down']),
  'select': B(['3～8 個選項的單選欄位', 'Single choice from 3–8 options'], ['不拿掉原生 select', 'Keep the native select'], ['從選中那列展開 0.35s', 'Opens from the selected row, 0.35s'], ['role="combobox"＋listbox', 'role="combobox" + listbox']),
  'combobox': B(['8 個以上、知道要找什麼', '8+ options, known target'], ['打一半的字不變成值', 'Half-typed text never becomes the value'], ['開 0.35s，打字時高亮直接跳', 'Open 0.35s; highlight jumps while typing'], ['焦點留在輸入框、isComposing', 'Focus stays in input; isComposing']),
  'nav-menu': B(['主選單底下有一組連結', 'Top-level items with link groups'], ['換項目不關掉重開', 'Don’t close and reopen between items'], ['面板寬高 0.4s 補間滑過去', 'Panel morphs size and slides, 0.4s'], ['button aria-expanded，Esc 回項目', 'aria-expanded buttons, Esc returns']),
  'alert-dialog': B(['做了就回不去的動作', 'Actions that can’t be undone'], ['不點背景就關、不寫「確定」', 'No backdrop close, no “OK”'], ['開 0.4s、關 0.2s，點背景彈一下', 'Open 0.4s, close 0.2s, bounce on backdrop'], ['role="alertdialog"，焦點在取消', 'role="alertdialog", focus on Cancel']),
  'popover': B(['按鈕旁的小操作、滑過名片', 'Small tasks by a button; hover cards'], ['唯一的操作不放名片裡', 'No sole actions inside hover cards'], ['開 0.3s，從觸發點長出', 'Open 0.3s from the trigger'], ['aria-haspopup="dialog"，Esc 回按鈕', 'aria-haspopup="dialog", Esc returns']),
  'command': B(['全站搜尋、跳頁、常用動作', 'Site search, jump, quick actions'], ['不當唯一導覽', 'Never the only navigation'], ['開 0.35s，高亮一塊滑動', 'Open 0.35s, one sliding highlight'], ['combobox＋listbox，showModal()', 'combobox + listbox, showModal()']),
  'context-menu': B(['對某個東西做事的快捷動作', 'Shortcuts acting on an item'], ['功能不只藏在右鍵', 'Never right-click only'], ['從觸發點 scale 0.85 → 1', 'Scales 0.85 → 1 from the click point'], ['Shift+F10 打開，role="menu"', 'Shift+F10 opens, role="menu"']),
  'checkbox': B(['可複選、要儲存才生效', 'Multi-select or save-to-apply'], ['不用在多選一', 'Not for one-of-many'], ['方塊、填色、勾依序 0.08s', 'Box, fill, tick staggered 0.08s'], ['真的 <input> 包在 <label>', 'Real <input> inside <label>']),
  'segmented': B(['2～5 個互斥、立刻換內容', '2–5 exclusive views, instant switch'], ['超過 5 個、文字長', 'Over 5 or long labels'], ['一塊底色滑過去 0.5s', 'One block slides, 0.5s'], ['radiogroup，←／→ 切換', 'radiogroup, ← → to switch']),
  'toggle-group': B(['可同時開的工具列設定', 'Toolbar options that stack'], ['單一開關改用 Switch', 'Single on/off? Use Switch'], ['clip-path 從中線打開 0.4s', 'clip-path opens from the middle, 0.4s'], ['aria-pressed，整組一個 Tab', 'aria-pressed, one Tab stop']),
  'text-invert': B(['底色移動、經過文字的地方', 'Moving fills that pass over text'], ['不用 mix-blend-mode', 'Not mix-blend-mode'], ['補間 CSS 變數，不補 clip-path', 'Tween CSS vars, not clip-path'], ['複製的那份 aria-hidden、inert', 'Copy is aria-hidden and inert']),
  'slider': B(['大概範圍比精確數字重要', 'Rough ranges over exact numbers'], ['精確數字改用輸入框', 'Exact values? Use an input'], ['放手 0.4s 對齊，拖曳不補間', 'Snaps 0.4s on release, no tween while dragging'], ['role="slider"，aria-valuetext 帶單位', 'role="slider", aria-valuetext with units']),
  'number-stepper': B(['小範圍、常加減一兩個', 'Small counts, nudged by one or two'], ['上限不用 disabled', 'Don’t disable + at the max'], ['數字上下捲 0.45s', 'Digits roll 0.45s'], ['role="spinbutton"＋aria-live', 'role="spinbutton" + aria-live']),
  'otp': B(['4～8 位數驗證碼', '4–8 digit verification codes'], ['錯了不馬上清空', 'Don’t clear instantly on error'], ['填一格落下 0.45s，錯了晃', 'Each digit drops 0.45s; shakes on error'], ['autocomplete="one-time-code"', 'autocomplete="one-time-code"']),
  'rating': B(['1～5 分的快速回饋', 'Quick 1–5 feedback'], ['不用 div 自己做', 'Don’t build it from divs'], ['亮起 back.out、選定 elastic', 'Light up back.out, pick elastic'], ['fieldset＋radio', 'fieldset + radios']),
  'skeleton': B(['等超過 0.3s、版面已知', 'Waits over 0.3s, known layout'], ['不用條紋、不補 background', 'No stripes, no background tween'], ['光澤 1.2s linear 掃過', 'Shimmer sweeps 1.2s linear'], ['aria-busy，骨架 aria-hidden', 'aria-busy; skeleton aria-hidden']),
  'progress-ring': B(['量得出進度的等待', 'Waits with measurable progress'], ['不知道多久就不用假百分比', 'No fake percentages'], ['環和數字一起 0.6s', 'Ring and number tween together, 0.6s'], ['role="progressbar"，當下更新', 'role="progressbar", updated instantly']),
  'resizable': B(['兩邊都要看的版面', 'Layouts where both panes matter'], ['拖曳時不補間', 'No tween while dragging'], ['放手、鍵盤 0.35s expo.out', 'Release and keys 0.35s expo.out'], ['role="separator"，←／→ 調整', 'role="separator", ← → to resize']),
  'carousel': B(['同類、只看前幾張的橫向清單', 'Browsable rows of similar items'], ['不只能拖、不自動輪播重點', 'Not drag-only; no autoplay for key content'], ['慣性滑行、按鈕 0.8s', 'Inertia glide; buttons 0.8s'], ['每張 slide 群組，畫面外 inert', 'Slide groups; off-screen inert'])
};
