/* 「傳給小漆一起看」共用視窗：財務航線的結果頁用這個。
   網站沒有後台，訊息由訪客自己從 LINE（或 Email）傳出，網站不保存任何內容。 */
(() => {
  const LINE_ADD = 'https://line.me/ti/p/d-mvnD2T2r';
  const MAIL = 'seven770523@gmail.com';
  const TOPICS = ['每月要多存多少才夠', '能不能早點退休', '現在的保險夠不夠', '其他問題（我自己打）'];
  const css = `
#lineAsk{width:min(94vw,460px);max-height:92vh;padding:20px 18px 16px;border:0;border-radius:18px;color:#13283f;background:#fff;box-shadow:0 30px 80px -20px #08131f99;font-family:"Noto Sans TC",system-ui,"Microsoft JhengHei",sans-serif}
#lineAsk::backdrop{background:#08131fb3}
#lineAsk h2{margin:0 0 8px;font-family:"Noto Serif TC",serif;font-size:1.3rem}
#lineAsk .la-promise{margin:0 0 14px;padding:10px 12px;border-left:3px solid #e3c58a;border-radius:6px;background:#fbf6ec;font-size:.92rem;line-height:1.6}
#lineAsk fieldset{margin:0 0 10px;padding:0;border:0}
#lineAsk legend{margin-bottom:6px;font-weight:700;font-size:.95rem}
#lineAsk .la-topics{display:flex;flex-wrap:wrap;gap:6px}
#lineAsk .la-topics label{position:relative}
#lineAsk .la-topics input{position:absolute;opacity:0;inset:0}
#lineAsk .la-topics span{display:inline-block;padding:7px 12px;border:1px solid #c6d4e4;border-radius:999px;font-size:.9rem;cursor:pointer}
#lineAsk .la-topics input:checked+span{background:#10233a;border-color:#10233a;color:#fff}
#lineAsk .la-topics input:focus-visible+span{outline:2px solid #2f7de1;outline-offset:2px}
#lineAsk .la-chk{display:flex;gap:8px;align-items:flex-start;margin:4px 0 10px;font-size:.92rem;line-height:1.5}
#lineAsk .la-chk input{margin-top:4px;width:18px;height:18px}
#lineAsk pre{white-space:pre-wrap;margin:0 0 12px;padding:11px 13px;border:1px solid #d6e2ee;border-radius:12px;background:#f5f8fb;font:inherit;font-size:.9rem;line-height:1.6}
#lineAsk .la-steps{margin:0 0 10px;padding-left:1.3em;font-size:.9rem;line-height:1.7}
#lineAsk .la-steps a{color:#06873c;font-weight:700}
#lineAsk .la-go{display:flex;justify-content:center;align-items:center;min-height:50px;border-radius:12px;background:#06c755;color:#fff;font-weight:750;font-size:1.05rem;text-decoration:none;width:100%;border:0;font-family:inherit;cursor:pointer}
#lineAsk .la-go:hover{background:#05a948}
#lineAsk details{margin:12px 0 0;font-size:.9rem}
#lineAsk summary{cursor:pointer;color:#1d4f86;font-weight:650}
#lineAsk .la-sample{margin:8px 0 0;padding:10px 12px;border-radius:12px 12px 12px 4px;background:#eef5e9;line-height:1.65}
#lineAsk .la-sample small{display:block;margin-top:6px;color:#66788a}
#lineAsk .la-msg{min-height:1.2em;margin:8px 0 0;color:#06873c;font-size:.85rem}
#lineAsk .la-act{display:flex;justify-content:space-between;gap:8px;margin-top:8px}
#lineAsk .la-act a,#lineAsk .la-act button{min-height:42px;padding:8px 14px;border:1px solid #c6d4e4;border-radius:10px;background:#fff;color:#13283f;font:inherit;font-size:.9rem;text-decoration:none;cursor:pointer;display:inline-flex;align-items:center}`;

  let d, opts = {};
  function build() {
    const st = document.createElement('style');
    st.textContent = css;
    document.head.append(st);
    d = document.createElement('dialog');
    d.id = 'lineAsk';
    d.setAttribute('aria-labelledby', 'lineAskTitle');
    d.innerHTML = `<h2 id="lineAskTitle">傳給小漆一起看</h2>
      <p class="la-promise">小漆會親自看過，用文字回你建議。訊息不含你的姓名和電話，小漆不會主動打給你；要不要再聊，由你決定。</p>
      <fieldset><legend>我最想知道</legend><div class="la-topics">${TOPICS.map((t, i) =>
        `<label><input type="radio" name="laTopic" value="${i}"${i === 0 ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
      <label class="la-chk"><input type="checkbox" id="laNums" checked><span>附上這次的試算數字（不勾就只問問題，不帶任何數字）</span></label>
      <pre id="laText" aria-label="會傳出的訊息"></pre>
      <ol class="la-steps"><li>還沒加好友？<a href="${LINE_ADD}" target="_blank" rel="noopener">先加小漆的 LINE</a>，加完回到這頁</li><li>按下面的按鈕，在 LINE 選「小漆學長」傳送</li></ol>
      <button class="la-go" id="laGo" type="button">傳到 LINE 問小漆</button>
      <details><summary>看看小漆會怎麼回（範例）</summary><p class="la-sample">你好，謝謝你傳來！依你填的數字，每月結餘約 1.6 萬，退休資金預估是夠的。我會建議先確認兩件事：① 緊急預備金有沒有留到 6 個月生活費；② 退休預算有沒有算進醫療和長照。想再細聊可以約時間，不想也沒關係，有問題隨時傳訊息給我。<small>示意範例，實際回覆依你的狀況而定。</small></p></details>
      <p class="la-msg" id="laMsg" role="status"></p>
      <div class="la-act"><button type="button" id="laMail">改用 Email</button><button type="button" id="laClose">返回結果</button></div>`;
    document.body.append(d);
    d.querySelector('#laClose').addEventListener('click', () => d.close());
    d.addEventListener('change', update);
    d.querySelector('#laMail').addEventListener('click', () => { location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('【' + (opts.source || '財務航線') + '】想請小漆一起看') + '&body=' + encodeURIComponent(text()); });
    /* 試算數字不放在連結網址裡：統計工具會記錄被點的連結，所以按下去才組網址、直接開 LINE */
    d.querySelector('#laGo').addEventListener('click', async () => {
      const t = text(), url = 'https://line.me/R/share?text=' + encodeURIComponent(t);
      window.xcTrack?.('line_click', { page: location.pathname });
      /* 先複製再開 LINE：新視窗被擋、改在原頁開時，也有文字可以貼 */
      let copied = null; try { copied = navigator.clipboard.writeText(t); copied.catch(() => {}); } catch {}
      const w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch {} } else location.href = url;
      try { if (!copied) return; await copied; d.querySelector('#laMsg').textContent = '訊息也已複製；LINE 沒帶入文字的話，直接貼上即可。'; } catch {}
    });
  }
  function text() {
    const i = +d.querySelector('input[name=laTopic]:checked').value;
    const other = i === TOPICS.length - 1;
    const topic = other ? '（我直接打在下面）' : TOPICS[i] + '？';
    const withNums = d.querySelector('#laNums').checked && opts.numbers && opts.numbers.length;
    if (!withNums) return `小漆你好，我在你的網站看到${opts.source || '財務航線'}，想問你一個問題：${other ? '\n' : topic}`;
    return `小漆你好，我在你的網站${opts.did || '用' + (opts.source || '財務航線') + '算了一下'}：\n${opts.numbers.map(x => '・' + x).join('\n')}\n我最想知道：${topic}`;
  }
  function update() {
    const t = text();
    d.querySelector('#laText').textContent = t;
    d.querySelector('#laMsg').textContent = '';
  }
  window.LineAsk = {
    open(o) {
      opts = o || {};
      if (!d) build();
      const has = !!(opts.numbers && opts.numbers.length);
      d.querySelector('#laNums').closest('label').hidden = !has;
      update();
      d.showModal();
    }
  };
})();
