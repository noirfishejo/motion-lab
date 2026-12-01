// ═══════════════════════════════════════════════
// 動態元件包（kit.html）的資料：每個元件的名稱、來源練習、使用規則（中英文）
// 元件的程式碼放在 kit/<id>/ 的 markup.html、style.css、script.js（真的檔案，改了就生效）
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
        L('一句話以內的補充；要更多說明用彈出面板。', 'One short phrase; anything longer belongs in a popover.')
      ],
      avoid: [
        L('不要放可以點的東西（連結、按鈕）：滑鼠移過去提示就消失了。', 'No links or buttons inside — it disappears as the pointer moves to it.'),
        L('不要用瀏覽器的 title：等太久、樣式不一致、觸控和鍵盤都看不到。', 'Not the native title attribute: slow, unstyled, invisible to touch and keyboard.')
      ],
      motion: [
        L('第一次延遲 0.45 秒，出現 0.3 秒 expo 快出（淡入＋往上 4px）；消失 0.15 秒。', 'First show waits 0.45s, then 0.3s expo out (fade in, rising 4px); hide in 0.15s.'),
        L('關掉 0.4 秒內移到別的按鈕：立刻顯示，位置 0.35 秒滑過去。', 'Within 0.4s of closing, the next one shows at once and glides over in 0.35s.')
      ],
      a11y: [
        L('role="tooltip"，顯示時在按鈕上加 aria-describedby；圖示按鈕本身仍要有 aria-label。', 'role="tooltip" and aria-describedby while shown; the icon button still needs its own aria-label.'),
        L('鍵盤聚焦時立刻顯示，Esc 關閉。', 'Show immediately on keyboard focus; Esc closes it.')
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
        L('圖示用狀態色：成功 --success、失敗 --danger、一般訊息 --accent-fg。', 'Colour the icon by status: --success, --danger, or --accent-fg for neutral info.')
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
  }
];
