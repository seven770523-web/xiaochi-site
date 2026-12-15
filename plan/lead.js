/* 「請小漆打給我」留資表單：姓名、電話、年齡、方便的時段。
   網站在 GitHub Pages 上沒有後台，資料直接寫進小漆的試算表「網站留資名單｜請小漆打給我」的「名單」分頁
   （經由小漆自己的 Google Apps Script，程式備份在 apps-script/leads.gs）。
   ACTION 空白時，表單不出現，按鈕改走 LINE。 */
(() => {
  const CFG = {
    ACTION: 'https://script.google.com/macros/s/AKfycbwP0f82UYWS9idu-5KcwbTJZ6UQV1zyQgwOFXtE-WaQT70vclimJVR4aB6rHL9rH9mNrA/exec'
  };
  const on = !!CFG.ACTION;
  const css = `
#leadForm{width:min(94vw,440px);max-height:94vh;padding:22px 20px 18px;border:0;border-radius:20px;color:#13283f;background:#fff;box-shadow:0 30px 80px -20px #08131f99;font-family:"Noto Sans TC",system-ui,sans-serif}
#leadForm::backdrop{background:#08131fb3}
#leadForm .lf-who{display:flex;gap:12px;align-items:center;margin-bottom:12px}
#leadForm .lf-who img{width:54px;height:54px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:2px solid #e3c58a}
#leadForm h2{margin:0;font-family:"Noto Serif TC",serif;font-size:1.3rem;line-height:1.35}
#leadForm .lf-who small{display:block;color:#6b5a32;font-size:.8rem}
#leadForm .lf-promise{margin:0 0 14px;padding:10px 12px;border-left:3px solid #e3c58a;border-radius:6px;background:#fbf6ec;font-size:.9rem;line-height:1.6}
#leadForm label.lf{display:block;margin:0 0 10px;font-size:.9rem;font-weight:700}
#leadForm input[type=text],#leadForm input[type=tel],#leadForm input[type=email],#leadForm input[type=number],#leadForm select{display:block;width:100%;height:48px;margin-top:5px;padding:0 12px;border:1.5px solid #d6e2ee;border-radius:12px;background:#f5f8fb;font:inherit;font-size:16px;color:#13283f}
#leadForm input:focus,#leadForm select:focus{outline:0;border-color:#c9a24e;box-shadow:0 0 0 4px #e3c58a40;background:#fff}
#leadForm .lf-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#leadForm .lf-chk{display:flex;gap:8px;align-items:flex-start;margin:4px 0 10px;font-size:.85rem;line-height:1.55;font-weight:400}
#leadForm .lf-chk input{margin-top:3px;width:18px;height:18px;flex:none;accent-color:#c9a24e}
#leadForm .lf-chk a{color:#1d4f86}
#leadForm .lf-sum{margin:-4px 0 10px 26px;padding:8px 10px;border-radius:10px;background:#f5f8fb;font-size:.82rem;color:#4b5d70;line-height:1.6}
#leadForm .lf-go{width:100%;min-height:52px;border:0;border-radius:14px;background:linear-gradient(135deg,#f3dfae,#d9b56c 60%,#c9a24e);color:#10233a;font:inherit;font-weight:800;font-size:1.05rem;cursor:pointer;box-shadow:0 10px 22px -10px #c9a24ee6}
#leadForm .lf-go:disabled{opacity:.6;cursor:progress}
#leadForm .lf-chk.lf-need{outline:2px solid #d93025;outline-offset:3px;border-radius:8px;background:#fdecea;animation:lfShake .35s}
@keyframes lfShake{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
#leadForm .lf-msg{min-height:1.2em;margin:8px 0 0;font-size:.88rem;color:#b3261e}
#leadForm .lf-act{display:flex;justify-content:space-between;gap:8px;margin-top:10px;font-size:.88rem}
#leadForm .lf-act button{border:0;background:none;color:#4b5d70;font:inherit;cursor:pointer;padding:6px 0}
#leadForm .lf-done{text-align:center;padding:10px 0}
#leadForm .lf-done b{display:block;font-family:"Noto Serif TC",serif;font-size:1.3rem;margin:8px 0}
#leadForm .lf-done p{margin:0 0 14px;color:#4b5d70;line-height:1.7}
#leadForm .lf-done strong{color:#10233a}
#leadForm .lf-done .lf-note{background:#fbf5e8;border:1px solid #ecd9ae;border-radius:12px;padding:8px 12px;color:#5b4a26;font-size:.95em}
#leadForm .lf-line{display:block;margin-top:10px;padding:11px;border-radius:12px;border:1.5px solid #06c755;color:#06a648;font-weight:700;text-decoration:none}
#leadForm .lf-line:hover{background:#06c75514}`;
  let d, opts = {};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    d = document.createElement('dialog'); d.id = 'leadForm'; d.setAttribute('aria-labelledby', 'lfTitle');
    document.body.append(d);
  }
  function form() {
    const sum = (opts.numbers || []).filter(Boolean);
    d.innerHTML = `<form novalidate>
      <div class="lf-who"><img src="${opts.photo || '../assets/me/head.webp'}" alt="小漆學長"><div><h2 id="lfTitle">${esc(opts.title || '請小漆打給你')}</h2><small>小漆學長・特許財務規劃師 FChFP</small></div></div>
      <p class="lf-promise">${opts.promise ? esc(opts.promise) : esc(opts.topic || '留下電話，小漆會親自看過你的數字，打給你聊聊可以怎麼調整。') + '要不要再往下談，由你決定。'}</p>
      <p hidden><label>請勿填寫<input name="company" tabindex="-1" autocomplete="off"></label></p>
      <label class="lf">怎麼稱呼你<input type="text" name="name" maxlength="30" autocomplete="name" placeholder="例如：王小姐"></label>
      <label class="lf">手機號碼<input type="tel" name="phone" maxlength="20" autocomplete="tel" inputmode="tel" placeholder="09xx-xxx-xxx"></label>
      ${opts.email ? '<label class="lf">Email（選填，可收報告重點）<input type="email" name="email" maxlength="80" autocomplete="email" inputmode="email" placeholder="name@example.com"></label>' : ''}
      <div class="lf-row">
        <label class="lf">年齡<input type="number" name="age" min="18" max="100" inputmode="numeric" value="${opts.age ? esc(opts.age) : ''}"></label>
        <label class="lf">方便接電話<select name="time"><option>都可以</option><option>平日白天</option><option>平日晚上</option><option>週末</option></select></label>
      </div>
      ${sum.length ? `<label class="lf-chk"><input type="checkbox" name="withsum" checked><span>附上這次的試算重點，小漆打來前先看過</span></label><div class="lf-sum">${sum.map(x => '・' + esc(x)).join('<br>')}</div>` : ''}
      ${opts.data ? `<label class="lf-chk"><input type="checkbox" name="withdata" checked><span>${esc(opts.dataLabel || '把這次填的數字一起存給小漆，他打來前可以先看過完整報告')}</span></label>` : ''}
      <label class="lf-chk"><input type="checkbox" name="agree"><span>我同意小漆學長用${opts.email ? '這支電話或 Email' : '這支電話'}與我聯繫，已閱讀<a href="${opts.privacy || '../privacy.html'}" target="_blank" rel="noopener">資料與隱私說明</a>。</span></label>
      <button class="lf-go" type="submit">${esc(opts.cta || '請小漆打給我')}</button>
      <p class="lf-msg" role="status"></p>
      <div class="lf-act"><span>請勿填身分證字號或健康資料</span><button type="button" data-close>返回</button></div>
    </form>`;
    d.querySelector('[data-close]').onclick = () => d.close();
    d.querySelector('form').onsubmit = send;
  }
  async function send(e) {
    e.preventDefault();
    const f = e.currentTarget, msg = f.querySelector('.lf-msg'), go = f.querySelector('.lf-go');
    if (f.company.value) return;
    const nm = f.elements.namedItem('name'), name = nm.value.trim(), phone = f.phone.value.trim(), age = f.age.value.trim();
    const digits = phone.replace(/\D/g, '');
    if (!name) { msg.textContent = '請留一個稱呼，小漆打來才知道怎麼叫你。'; nm.focus(); return; }
    if (digits.length < 8 || !/^[\d\s()+-]+$/.test(phone)) { msg.textContent = '電話號碼好像不完整，再確認一下。'; f.phone.focus(); return; }
    if (age && (+age < 18 || +age > 100)) { msg.textContent = '年齡請填 18 到 100 之間。'; f.age.focus(); return; }
    const email = f.email ? f.email.value.trim() : '';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'Email 格式好像不對，再確認一下（也可以不填）。'; f.email.focus(); return; }
    if (!f.agree.checked) {
      msg.textContent = '請勾選上面框起來的「我同意」，小漆才能打給你。';
      const lab = f.agree.closest('label'); lab.classList.add('lf-need');
      lab.scrollIntoView({ block: 'center', behavior: 'smooth' }); f.agree.focus({ preventScroll: true });
      f.agree.addEventListener('change', () => lab.classList.remove('lf-need'), { once: true });
      return;
    }
    const note = [opts.topic || '', email ? 'Email：' + email : '', f.withsum && f.withsum.checked ? (opts.numbers || []).join('；') : ''].filter(Boolean).join('｜');
    go.disabled = true; msg.textContent = '';
    try {
      if (CFG.ACTION) {
        const body = new URLSearchParams({ name, phone, age, time: f.time.value, source: opts.source || '財務航線', note, company: f.company ? f.company.value : '' });
        if (opts.data && f.withdata && f.withdata.checked) { try { body.set('data', opts.data({ name, phone, email })); } catch {} }
        await fetch(CFG.ACTION, { method: 'POST', mode: 'no-cors', body });
      }
      window.xcTrack?.('generate_lead', { source: opts.source || '財務航線' });
      const goLabel =opts.onDone ? (opts.doneCta || '打開我的報告 →') : '回到結果';
      d.innerHTML = `<div class="lf-done"><img src="${opts.photo || '../assets/me/head.webp'}" alt="" style="width:72px;height:72px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:2px solid #e3c58a"><b>收到了，${esc(name)}！</b><p>小漆通常 <strong>1 個工作天內</strong>，在你方便的時段（${esc(f.time.value)}）打給你。<br>來電前會先看過你的試算數字。</p>${opts.doneNote ? `<p class="lf-note">${esc(opts.doneNote)}</p>` : ''}<button class="lf-go" type="button" data-close>${goLabel}</button><a class="lf-line" href="https://line.me/ti/p/d-mvnD2T2r" target="_blank" rel="noopener">等不及？加 LINE 先聊</a></div>`;
      d.querySelector('[data-close]').onclick = () => d.close();
      if (opts.onDone) d.addEventListener('close', () => opts.onDone({ name, time: f.time.value }), { once: true });
    } catch {
      go.disabled = false; msg.textContent = '網路好像斷了，資料還在，請再按一次。';
    }
  }
  window.LeadForm = {
    on,
    open(o) { opts = o || {}; if (!d) build(); form(); d.showModal(); }
  };
})();
