const start = document.getElementById('launchStart');
const label = document.getElementById('launchLabel');
const sky = document.getElementById('launchRocket');
const rocket = sky.querySelector('.launch-rocket');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const startLabel = label.textContent;
let flight;

start.addEventListener('click', async event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (reduceMotion.matches || typeof rocket.animate !== 'function') return;

  event.preventDefault();
  if (start.dataset.flying === 'true') return;
  start.dataset.flying = sky.dataset.flying = 'true';
  label.textContent = '正在開啟規劃…';
  try {
    flight = rocket.animate([
      { transform: 'translate(0, 0) rotate(28deg)' },
      { transform: 'translate(-4px, 6px) rotate(30deg)', offset: 0.2 },
      { transform: 'translate(76px, -54px) rotate(38deg)', opacity: 0.15 }
    ], { duration: 480, easing: 'cubic-bezier(.3,.05,.5,1)', fill: 'forwards' });
    /* 畫面沒在繪製時動畫不會跑完，最多等 0.7 秒就直接換頁 */
    await Promise.race([flight.finished, new Promise(r => setTimeout(r, 700))]);
  } catch {
    // Navigation still works if the animation was interrupted.
  }
  window.location.assign(start.href);
});

window.addEventListener('pageshow', () => {
  flight?.cancel();
  delete start.dataset.flying;
  delete sky.dataset.flying;
  label.textContent = startLabel;
});
