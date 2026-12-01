// Toast：從下方滑入、新的把舊的往上推，停一下自動消失；滑過時暫停計時（還在讀就不要收走）
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIFE = 3.2;   // 停留秒數
const MAX = 3;      // 最多同時幾則：再多就先收掉最舊的
const stack = document.querySelector('.k-toasts');
const ICONS = { success: 'ph-check-circle', error: 'ph-warning-circle' };
const TEXT = { success: 'Draft saved to your library.', error: 'Couldn’t upload — check your connection.' };

function toast(message, type = 'success') {
  const wrap = document.createElement('li');
  wrap.className = 'k-toast-wrap';
  wrap.innerHTML = `<div class="k-toast" data-type="${type}"><i class="ph-light ${ICONS[type]}" aria-hidden="true"></i><span></span><button class="k-toast-close" type="button" aria-label="Dismiss"><i class="ph-light ph-x"></i></button></div>`;
  wrap.querySelector('span').textContent = message;
  stack.append(wrap);
  if (stack.children.length > MAX) remove(stack.firstElementChild);

  const timer = gsap.delayedCall(LIFE, () => remove(wrap));
  wrap.addEventListener('pointerenter', () => timer.pause());
  wrap.addEventListener('pointerleave', () => timer.resume());
  wrap.querySelector('.k-toast-close').addEventListener('click', () => remove(wrap));
  wrap._timer = timer;

  if (reduce) return;
  gsap.timeline()
    .from(wrap, { height: 0, duration: 0.4, ease: 'expo.out' })
    .from(wrap.firstElementChild, { y: 20, opacity: 0, duration: 0.45, ease: 'expo.out' }, 0);
}

function remove(wrap) {
  if (!wrap || wrap._leaving) return;
  wrap._leaving = true;
  wrap._timer?.kill();
  if (reduce) return wrap.remove();
  gsap.timeline({ onComplete: () => wrap.remove() })
    .to(wrap.firstElementChild, { x: 40, opacity: 0, duration: 0.25, ease: 'power2.in' }) // 離開用 in：越走越快，乾脆
    .to(wrap, { height: 0, duration: 0.3, ease: 'expo.inOut' });
}

document.querySelectorAll('.k-trigger').forEach(b => b.addEventListener('click', () => toast(TEXT[b.dataset.type], b.dataset.type)));
