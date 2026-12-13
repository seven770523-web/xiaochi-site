const unknown = ['unknown', '不確定'];
const questions = [
  {id:'scope', group:'評估範圍', title:'你想評估哪一份財務？', hint:'後面的題目請採用相同範圍。', choices:[
    ['personal','我個人的財務'], ['household','我和家人的共同財務']
  ]},
  {id:'cash', group:'每月收支', title:'付完日常開銷和還款後，每月大概剩多少？', hint:'用最近幾個月的稅後收入估計。支出請包含保費和貸款月付。', choices:[
    ['deficit','通常不夠用'], ['even','大致打平'], ['small','剩不到 NT$10,000'], ['medium','剩 NT$10,000–29,999'], ['large','剩 NT$30,000 以上'], unknown
  ]},
  {id:'reserve', group:'緊急預備金', title:'如果收入暫停，可立即動用的錢夠用多久？', hint:'以必要生活費和應繳款項估計，只算可立即使用且未指定用途的資金。', choices:[
    ['short','少於 1 個月'], ['some','1 至未滿 3 個月'], ['mid','3 至未滿 6 個月'], ['long','6 個月以上'], unknown
  ]},
  {id:'debt', group:'負債', title:'目前的還款情況如何？', hint:'包含房貸、信貸、車貸及未繳清的信用卡帳款。', choices:[
    ['none','沒有需要還款的負債'], ['current','有負債，目前可以按時還款'], ['pressure','仍按時還款，但已影響必要支出'], ['overdue','有逾期或可能繳不出下一期'], unknown
  ]},
  {id:'cover', group:'保障', title:'你清楚自己或家庭有哪些保障嗎？', hint:'想想現有保單、雇主福利和可領取的社會保險給付。', choices:[
    ['reviewed','已整理，知道主要給付與限制'], ['partial','大致知道，還沒完整整理'], ['none','目前沒有額外配置保障'], unknown
  ]},
  {id:'goal', group:'財務目標', title:'你現在最想先了解什麼？', hint:'選一個最想處理的項目。', choices:[
    ['budget','整理收支與存款'], ['loan','處理負債'], ['purchase','買房、教育或其他大筆支出'], ['retire','準備退休'], ['protect','盤點家庭保障'], unknown
  ]},
  {id:'plan', group:'準備進度', title:'你對這個目標有多具體的規劃？', hint:'如果還沒決定目標，可以選「不確定」。', choices:[
    ['funded','知道時間和金額，也已開始準備'], ['known','知道時間和金額，還沒開始準備'], ['idea','有方向，時間或金額還不清楚'], unknown
  ]}
];

const goalSteps = {
  budget:'整理最近三個月的收入和必要支出，確認每月實際留下多少。',
  loan:'列出借款餘額、利率、月付金與到期日，作為還款規劃依據。',
  purchase:'確認預計何時用錢、需要多少，以及已為這筆支出準備多少。',
  retire:'整理預計退休年齡、目前物價下的每月生活費，以及已知退休給付。',
  protect:'整理現有保障、依賴這筆收入的家人，以及希望保障的期間。',
  unknown:'先決定一項你想處理的財務目標，再填時間與預計金額。'
};

function createReport(answers) {
  const priorities = [];
  if (answers.debt === 'overdue') priorities.push(['先釐清近期應繳款項','把下一期繳款日、應繳金額和手上可動用的錢列在一起，確認是否有缺口。']);
  if (answers.cash === 'deficit') priorities.push(['找出每月差額','核對實領收入、必要開銷和還款，算出平均每月短少多少。']);
  if (answers.debt === 'pressure') priorities.push(['確認還款占用的現金','把每期還款和必要支出排在同一張表，找出壓力最大的月份。']);
  if (answers.reserve === 'short') priorities.push(['確認短期可用資金','你選擇的預備金少於一個月。先核對可立即動用的金額與下一個月的必要支出。']);
  if (['cash','reserve','debt'].some(id => answers[id] === 'unknown')) priorities.push(['補齊還不確定的數字','查一下近期帳單、存款和貸款資料，弄清每月結餘、可動用資金與還款狀況。']);
  if (answers.cover === 'unknown' || answers.cover === 'partial' || answers.cover === 'none') {
    priorities.push(['確認已有的保障','列出社會保險、雇主福利和手上的保單，確認哪些風險已有基本保障。']);
  }
  if (priorities.length === 0 || answers.goal !== 'unknown') {
    const planned = answers.goal !== 'unknown' && answers.plan === 'funded';
    priorities.push(planned
      ? ['檢查目標進度','把目前已準備的金額和目標金額相比，確認剩餘時間內需要準備多少。']
      : ['整理你的目標',goalSteps[answers.goal]]);
  }
  const rows = questions.slice(1).map(question => ({
    label:question.group,
    answer:question.choices.find(([value]) => value === answers[question.id])[1]
  }));
  return {scope:answers.scope === 'household' ? '家庭財務' : '個人財務', priorities:priorities.slice(0,3), rows};
}

const app = document.getElementById('app');
const answers = {};
let step = 0;
function focusHeading() {
  app.querySelector('h1').focus();
  window.scrollTo(0,0);
}

function showQuestion() {
  const q = questions[step];
  app.innerHTML = `<section class="card">
    <div class="progress-label"><span>${q.group}</span><span>第 ${step+1} 題，共 ${questions.length} 題</span></div>
    <progress aria-label="評估進度" value="${step+1}" max="${questions.length}"></progress>
    <form id="question">
      <h1 id="questionTitle" tabindex="-1">${q.title}</h1><p id="hint">${q.hint}</p>
      <fieldset aria-labelledby="questionTitle" aria-describedby="hint">
        ${q.choices.map(([value,label]) => `<label class="choice"><input type="radio" name="answer" value="${value}" required ${answers[q.id]===value?'checked':''}><span>${label}</span></label>`).join('')}
      </fieldset>
      <div class="actions"><button id="back" type="button">${step===0?'回首頁':'上一題'}</button><button class="primary" type="submit">${step===questions.length-1?'查看報表':'下一題'}</button></div>
    </form>
  </section>`;
  const form = document.getElementById('question');
  form.onchange = event => { answers[q.id] = event.target.value; };
  form.onsubmit = event => {
    event.preventDefault();
    answers[q.id] = new FormData(form).get('answer');
    step += 1;
    if (step === questions.length) showReport();
    else showQuestion();
  };
  document.getElementById('back').onclick = () => {
    if (step === 0) showWelcome();
    else { step -= 1; showQuestion(); }
  };
  focusHeading();
}

function showReport() {
  const report = createReport(answers);
  app.innerHTML = `<section class="card report">
    <h1 tabindex="-1">你的財務初估</h1><p>${report.scope} · 根據這次選擇的答案整理</p>
    <section class="priority"><h2>可以先做什麼</h2><ol>${report.priorities.map(([title,tip]) => `<li><strong>${title}</strong><p>${tip}</p></li>`).join('')}</ol></section>
    <h2>財務現況</h2><dl>${report.rows.map(row => `<div><dt>${row.label}</dt><dd>${row.answer}</dd></div>`).join('')}</dl>
    <section class="ask-line"><h2>想聽聽小漆怎麼看？</h2><p>一鍵把這次的重點傳到 LINE，不含你的姓名和聯絡方式。LINE 打開後選「小漆學長」按傳送就好。</p>
      <a class="line-go" id="lineGo" target="_blank" rel="noopener">傳到 LINE 問小漆</a>
      <p class="note">還沒加好友？<a href="https://line.me/ti/p/d-mvnD2T2r" target="_blank" rel="noopener">先加小漆的 LINE</a>。想算出精確金額和退休缺口，可以<a href="desk.html?input=new">繼續用財務航線算得更細</a>。</p></section>
    <div class="actions report-actions">
      <button type="button" id="edit">修改答案</button><button type="button" id="restart">重新評估</button><button type="button" id="print">列印／儲存 PDF</button>
    </div>
  </section>`;
  const pick = id => questions.find(q => q.id === id).choices.find(([v]) => v === answers[id])[1];
  const lineText = `小漆你好，我在你的網站做了七題財務快照，想請你幫我看看：\n・每月收支：${pick('cash')}\n・緊急預備金：${pick('reserve')}\n・最想先了解：${pick('goal')}`;
  const go = document.getElementById('lineGo');
  go.href = 'https://line.me/R/share?text=' + encodeURIComponent(lineText);
  go.onclick = () => { try { navigator.clipboard.writeText(lineText); } catch {} };
  document.getElementById('edit').onclick = () => { step=0; showQuestion(); };
  document.getElementById('restart').onclick = () => {
    for (const key of Object.keys(answers)) delete answers[key];
    step=0;
    showQuestion();
  };
  document.getElementById('print').onclick = () => window.print();
  focusHeading();
}

const welcome = app.innerHTML;
function showWelcome() {
  app.innerHTML = welcome;
  document.getElementById('start').onclick = showQuestion;
  focusHeading();
}
document.getElementById('start').onclick = showQuestion;
