// ═══════════════════════════════════════════════
// 重點摘要（動態規範、製作紀錄共用）：標題列是開關，預設收合，點開才看一條一行的摘要
// 每條前面是所屬區塊的標題，整列連到該區塊（樣式 css/guide.css 的 .takeaways）
// ═══════════════════════════════════════════════
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// rows：[{ to: 區塊 id, sec: 區塊標題（純文字）, html: 一行重點（已處理過的 HTML） }]
export function takeawaysPanel({ id, title, rows }) {
  return `
  <section class="panel guide-summary" id="${id}" aria-labelledby="${id}-title">
    <h2 class="label" id="${id}-title"><button class="sum-toggle" type="button" aria-expanded="false" aria-controls="${id}-body"><span>${esc(title)}</span><span class="sum-count">${rows.length}</span><i class="ph-light ph-caret-down" aria-hidden="true"></i></button></h2>
    <div class="sum-body" id="${id}-body" hidden>
      <ul class="takeaways">${rows.map(r => `
        <li><a href="#${r.to}" data-jump="${r.to}"><span class="take-sec">${esc(r.sec)}</span><span class="take-title">${r.html}</span><i class="ph-light ph-arrow-down take-arrow" aria-hidden="true"></i></a></li>`).join('')}</ul>
    </div>
  </section>`;
}

// 展開／收合：高度補間（減少動態時直接切換）；改了高度讓 ScrollTrigger 重算位置
export function initTakeaways(root = document) {
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.querySelectorAll('.sum-toggle').forEach(btn => {
    const body = document.getElementById(btn.getAttribute('aria-controls'));
    const done = () => { body.style.height = ''; body.style.overflow = ''; window.ScrollTrigger?.refresh(); };
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      if (window.gsap) gsap.killTweensOf(body);
      if (!window.gsap || reduce()) { body.hidden = !open; done(); return; }
      body.style.overflow = 'hidden';
      if (open) { body.hidden = false; gsap.fromTo(body, { height: 0 }, { height: 'auto', duration: 0.5, ease: 'expo.out', onComplete: done }); }
      else gsap.to(body, { height: 0, duration: 0.4, ease: 'expo.out', onComplete: () => { body.hidden = true; done(); } });
    });
  });
}
