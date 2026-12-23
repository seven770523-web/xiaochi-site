/* 財務航線輸入過程的視覺效果：進度條、即時換算「萬」、數字跳動、完成時的小慶祝。
   只讀畫面上的文字和欄位，不改任何試算資料；系統設定「減少動態效果」時只保留靜態部分。 */
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const toNum = s => { const m = String(s).replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? Number(m[0]) : NaN; };
  const wanTxt = v => {
    if (!isFinite(v) || Math.abs(v) < 10000) return '';
    const w = v / 10000;
    return '≈ ' + (Math.abs(w) >= 100 ? Math.round(w).toLocaleString('zh-TW') : (Math.round(w * 10) / 10).toString()) + ' 萬';
  };

  /* ---------- 1. 進度條：第幾步、完成的步驟打勾 ---------- */
  let lastStep = -1;
  function progress() {
    const trail = $('entryTrail');
    if (!trail) return;
    let bar = $('fxProgress');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'fxProgress';
      bar.className = 'fx-progress';
      bar.innerHTML = '<div class="fx-track"><i></i></div><span aria-live="polite"></span>';
      trail.after(bar);
    }
    const btns = [...trail.querySelectorAll('button')];
    bar.hidden = trail.hidden || !btns.length;
    if (bar.hidden) return;
    const i = btns.findIndex(b => b.getAttribute('aria-current') === 'step');
    const n = btns.length, last = i === n - 1;
    btns.forEach((b, k) => b.classList.toggle('fx-done', k < i));
    bar.querySelector('i').style.width = (last ? 100 : ((i + 0.5) / n) * 100) + '%';
    bar.querySelector('span').textContent = last ? '完成！看看你的結果' : `第 ${i + 1} 步，共 ${n - 1} 步`;
    bar.classList.toggle('fx-finished', last);
    if (i !== lastStep) {
      if (!calm && lastStep >= 0 && i > lastStep) {
        const done = btns[i - 1];
        done && done.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
        const main = document.querySelector('main');
        main && main.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.2,.7,.3,1)' });
      }
      if (last && lastStep !== i) setTimeout(celebrate, 450);
      lastStep = i;
    }
  }

  /* ---------- 2. 金額欄位：邊打邊顯示「≈ 8 萬」 ---------- */
  const MONEY = 'input[data-money],input[data-quick-asset],input[data-quick-monthly],input[data-invest-monthly],input[data-alloc]';
  function wanHint(input) {
    const box = input.closest('.inp') || input;
    let tip = box.nextElementSibling;
    if (!tip || !tip.classList.contains('fx-wan')) {
      tip = document.createElement('span');
      tip.className = 'fx-wan';
      tip.setAttribute('aria-hidden', 'true');
      box.after(tip);
    }
    const t = wanTxt(toNum(input.value));
    if (tip.textContent !== t) {
      tip.textContent = t;
      if (t && !calm) tip.animate([{ opacity: .3, transform: 'translateY(-3px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
    }
    tip.hidden = !t;
  }
  document.addEventListener('input', e => { if (e.target.matches?.(MONEY)) wanHint(e.target); });

  /* ---------- 3. 數字跳動：結果數字從舊值滑到新值 ---------- */
  /* 快速結論的大標是一句話，不跳數字：跳到一半時會和下面的比率卡對不起來 */
  const COUNT = ['#entryCashResult', '#entryAssetTotal', '#entryRetireEstimate', '.retirement-plan-metrics dd', '.plan-legend b'];
  const lastVal = new Map();
  function tween(el, from, to, key) {
    const text = el.textContent, m = text.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
    if (!m) return;
    const raw = text.match(/-?[\d,]+(\.\d+)?/)[0], dec = (raw.split('.')[1] || '').length;
    const show = v => text.replace(raw, dec ? v.toFixed(dec) : Math.round(v).toLocaleString('zh-TW'));
    el.__fxBusy = true;
    const t0 = performance.now(), dur = 650;
    let shown = text;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      /* 跳動途中網站自己改了這個數字（例如還在打字），就停下來改跳新的值 */
      if (!el.isConnected || el.textContent !== shown) { el.__fxBusy = false; schedule(); return; }
      shown = p < 1 ? show(from + (to - from) * e) : text;
      el.textContent = shown;
      if (p < 1) requestAnimationFrame(step); else { el.__fxBusy = false; lastVal.set(key, to); }
    };
    requestAnimationFrame(step);
  }
  function counts() {
    for (const sel of COUNT) {
      document.querySelectorAll(sel).forEach((el, idx) => {
        if (el.__fxBusy || el.children.length || !el.offsetParent) return;
        const key = sel + '#' + idx, v = toNum(el.textContent);
        if (!isFinite(v)) { lastVal.delete(key); return; }
        const prev = lastVal.get(key);
        if (prev === v) return;
        lastVal.set(key, v);
        if (calm) return;
        tween(el, prev === undefined ? 0 : prev, v, key);
      });
    }
    const cash = $('entryCashResult');
    if (cash) cash.classList.toggle('fx-neg', /短少/.test(cash.textContent));
  }

  /* ---------- 4. 看結果：狀況不錯時撒一點金色碎片，要注意時只閃一下，入不敷出時不放特效 ---------- */
  function celebrate() {
    if (calm) return;
    const card = document.querySelector('.instant-answer');
    if (!card) return;
    card.animate([{ opacity: 0, transform: 'translateY(18px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' });
    const tone = (card.className.match(/tone-(\w+)/) || [])[1];
    if (tone === 'urgent' || tone === 'info') return;
    const r = card.getBoundingClientRect(), many = tone === 'good' ? 34 : 12;
    const colors = tone === 'good' ? ['#e3c58a', '#f3dfae', '#b5d1e4', '#2e7d5b', '#ffffff'] : ['#e3c58a', '#b5d1e4'];
    const layer = document.createElement('div');
    layer.className = 'fx-confetti';
    document.body.append(layer);
    for (let k = 0; k < many; k++) {
      const p = document.createElement('i');
      p.style.background = colors[k % colors.length];
      p.style.left = (r.left + r.width * (0.15 + Math.random() * 0.7)) + 'px';
      p.style.top = (r.top + 20) + 'px';
      layer.append(p);
      const dx = (Math.random() - .5) * 260, up = 60 + Math.random() * 120, fall = 220 + Math.random() * 260, rot = (Math.random() - .5) * 720;
      p.animate([
        { transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: `translate(${dx * .6}px,${-up}px) rotate(${rot / 2}deg)`, opacity: 1, offset: .35 },
        { transform: `translate(${dx}px,${fall}px) rotate(${rot}deg)`, opacity: 0 }
      ], { duration: 1300 + Math.random() * 700, easing: 'cubic-bezier(.2,.6,.4,1)', delay: Math.random() * 120, fill: 'forwards' });
    }
    setTimeout(() => layer.remove(), 2400);
  }

  /* ---------- 5. 點選的小按鈕彈一下 ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.entry-budget-chips button,.chips button,.chip,[data-inc]');
    if (b && !calm) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(.92)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 300 });
  });

  /* ---------- 6. 每一站的開場：站號、線條圖示、一句承諾；卡片底部放小漆的提醒 ---------- */
  const ICON = {
    cash: '<path d="M6 16h30a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H6z"/><path d="M6 16l24-7 3 7"/><circle cx="32" cy="27" r="2.4"/><path d="M44 20h8M48 16l4 4-4 4M52 34h-8M48 30l-4 4 4 4"/>',
    assets: '<path d="M30 6l18 7v11c0 11-8 18-18 22-10-4-18-11-18-22V13z"/><path d="M22 26l6 6 11-12"/>',
    retirement: '<path d="M6 40h48"/><path d="M16 40a14 14 0 0 1 28 0"/><path d="M30 14v-6M15 20l-4-4M45 20l4-4M10 30H5M55 30h-5"/><path d="M12 46h10M28 46h20"/>',
    result: '<circle cx="30" cy="27" r="19"/><path d="M30 8v5M30 41v5M11 27h5M44 27h5"/><path d="M36 21l-4 9-9 4 4-9z"/>'
  };
  const HERO = {
    cash: ['01', '第 1 站・每月現金流', '先看清楚，錢每個月怎麼流', '3 個數字、大約 1 分鐘，做完免費領財務體檢摘要。資料只存在你這台裝置。'],
    assets: ['02', '第 2 站・你的安全網', '算算你的安全網有多厚', '抓個整數就好，30 秒就能填完。'],
    retirement: ['03', '第 3 站・退休那一天', '把退休那天，先畫出來', '想像每月花多少，我們幫你算要準備多少。'],
    result: ['✓', '終點・你的財務體檢', '這是依你的數字算出的結果', '先看結論，再看每月怎麼分、這個月先做哪一件事。']
  };
  const TIP = {
    cash: '很多人第一次算，都會發現開銷比想像中多一點。很正常，先抓大概，之後隨時能改。',
    assets: '預備金是你的安全網。先確定它夠厚，再談投資，順序不要反過來。',
    retirement: '退休後時間變多，旅行、醫療、照顧的花費也會跟著增加；建議抓和現在的月收入一樣，甚至更高。'
  };
  function skin() {
    if (!document.body.classList.contains('entry-core')) return;
    const key = document.body.dataset.planTheme, h = HERO[key];
    let hero = $('fxHero');
    if (!h) { if (hero) hero.hidden = true; return; }
    if (!hero) {
      hero = document.createElement('div');
      hero.id = 'fxHero';
      hero.className = 'fx-hero';
      ($('fxProgress') || $('entryTrail')).after(hero);
    }
    if (hero.dataset.key !== key) {
      hero.dataset.key = key;
      hero.innerHTML = `<div class="fx-hero-num">${h[0]}</div><div class="fx-hero-txt"><p>${h[1]}</p><h1>${h[2]}</h1><span>${h[3]}</span></div><svg class="fx-hero-art" viewBox="0 0 60 52" aria-hidden="true">${ICON[key]}</svg>`;
      if (!calm) hero.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' });
    }
    hero.hidden = false;
    /* 小漆的提醒：放在目前這一站表單的最後 */
    const side = document.querySelector('main .view.on > .side');
    if (!side || !TIP[key]) return;
    let tip = side.querySelector(':scope > .fx-tip');
    if (tip && tip.dataset.key === key) return;
    tip?.remove();
    tip = document.createElement('aside');
    tip.className = 'fx-tip';
    tip.dataset.key = key;
    tip.innerHTML = `<span class="fx-tip-face" aria-hidden="true">漆</span><p><b>小漆的提醒</b>${TIP[key]}</p>`;
    const anchor = side.querySelector(':scope > .talk, :scope > .board-step-actions');
    anchor ? anchor.before(tip) : side.append(tip);
  }

  /* ---------- 畫面有變動時重新套用（合併成一次處理） ---------- */
  let queued = false;
  const run = () => {
    queued = false;
    progress();
    skin();
    document.querySelectorAll(MONEY).forEach(wanHint);
    counts();
  };
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  const start = () => {
    new MutationObserver(muts => {
      if (muts.every(m => m.target.__fxBusy || m.target.parentElement?.__fxBusy || m.target.closest?.('.fx-confetti,.fx-wan,#fxProgress,#fxHero,.fx-tip'))) return;
      schedule();
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-current', 'hidden'] });
    schedule();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
