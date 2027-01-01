/* 財務航線建議資料庫：用「儲蓄率、貸款率、存款率」三個比率判斷體質，
   再依年齡層挑出對應的建議。所有句子都是事先寫好的固定規則，不是 AI 產生，也不是投資建議。 */
(() => {
  const pct = v => Math.round(v * 100) + '%';
  const mo = v => v < 1 ? '不到 1 個月' : v >= 24 ? `約 ${(v / 12).toFixed(1).replace(/\.0$/, '')} 年` : `約 ${v.toFixed(1).replace(/\.0$/, '')} 個月`;
  const r100 = v => Math.ceil(v / 100) * 100;
  const dur = m => m < 12 ? `約 ${m} 個月` : `約 ${Math.floor(m / 12)} 年${m % 12 ? `又 ${m % 12} 個月` : ''}`;

  /* ---------- 1. 三個比率的分級 ---------- */
  const SCALE = {
    sav: { label: '儲蓄率', how: '每月結餘 ÷ 收入', bench: '建議 20% 以上',
      levels: [[-Infinity, '入不敷出', 3], [0, '偏低', 2], [.1, '普通', 1], [.2, '良好', 0], [.3, '優秀', 0]] },
    debt: { label: '貸款率', how: '貸款月付 ÷ 收入', bench: '建議 30% 以內',
      levels: [[-Infinity, '沒有貸款', 0], [1e-9, '很輕', 0], [.2, '適中', 0], [.3, '偏高', 2], [.4, '過高', 3]] },
    dep: { label: '存款率', how: '存款夠幾個月生活費', bench: '建議 6 個月',
      levels: [[-Infinity, '危險', 3], [1, '不足', 2], [3, '基本', 1], [6, '充足', 0], [12, '豐厚', 0], [36, '偏多', 1]] }
  };
  const grade = (k, v) => { const L = SCALE[k].levels; let i = 0; for (let j = 0; j < L.length; j++) if (v >= L[j][0]) i = j; return { i, name: L[i][1], sev: L[i][2] }; };
  const COLOR = ['#c0392b', '#d08a12', '#5b7fa6', '#2e7d5b', '#1f6b4c', '#5b7fa6'];
  const barOf = (k, v) => k === 'sav' ? Math.max(4, Math.min(100, (v + .1) / .5 * 100)) : k === 'debt' ? Math.max(4, Math.min(100, v / .6 * 100)) : Math.max(4, Math.min(100, v / 12 * 100));
  const colorOf = (k, g) => g.sev >= 3 ? COLOR[0] : g.sev === 2 ? COLOR[1] : g.sev === 1 ? (k === 'dep' && g.name === '偏多' ? COLOR[2] : '#b7950b') : COLOR[3];

  /* ---------- 2. 年齡層 ---------- */
  const band = c => c.yearsLeft <= 10 || c.age >= 55 ? 'late' : c.age < 30 ? 'young' : c.age < 45 ? 'build' : 'mid';
  const BAND = { young: '30 歲前', build: '30～45 歲', mid: '45～55 歲', late: '退休前 10 年' };

  /* ---------- 3. 各比率、各等級的建議（依年齡層補一句） ---------- */
  const ADV = {
    sav: {
      '入不敷出': c => ({ t: `先把每月短少的 ${c.fmt(-c.sur)} 元補起來`, d: `收入 ${c.fmt(c.inc)} 元，支出 ${c.fmt(c.exp)} 元。先拿最近三個月的帳單，把支出分成「一定要付」和「可以少一點」兩欄，從金額最大的固定支出開始談。這段期間先不要增加投資或新的貸款。`,
        x: { young: '剛出社會最常見的是房租和交際費偏高，先從這兩項找空間。', build: '有家庭的話，先看保費、車貸和孩子才藝費，這幾項通常最有彈性。', mid: '這個階段收入通常是高峰，入不敷出代表支出結構需要重新檢查一次。', late: '離退休不遠，越早打平越好；退休後收入只會變少。' } }),
      '偏低': c => ({ t: `儲蓄率只有 ${pct(c.savR)}，先拉到 10%`, d: `每月結餘 ${c.fmt(c.sur)} 元。要到 10%，每月要再多出約 ${c.fmt(r100(Math.max(0, c.inc * .1 - c.sur)))} 元。最有效的是「先存再花」：薪水入帳當天自動轉一筆到另一個帳戶，剩下的才是生活費。`,
        x: { young: '年輕時存錢的習慣比金額重要，先從每月 3,000 元開始也可以。', build: '這是開銷最大的階段，建議每年加薪時，把加薪的一半直接加進存款。', mid: '時間開始變少，建議一年內把儲蓄率拉到 15% 以上。', late: '離退休不遠，每多存一點都很關鍵；可以先檢查有沒有能停掉的固定支出。' } }),
      '普通': c => ({ t: `儲蓄率 ${pct(c.savR)}，再往 20% 推一點`, d: `每月結餘 ${c.fmt(c.sur)} 元，已經有存錢的習慣。要到 20%，每月約再多 ${c.fmt(r100(Math.max(0, c.inc * .2 - c.sur)))} 元。可以每半年把儲蓄比例往上調 2%，生活感受不太會變。`,
        x: { young: '這時候多存的每一塊錢，複利的時間最長。', build: '有房貸或孩子時 15% 也算不錯，重點是穩定持續。', mid: '這個年紀建議至少 20%，退休準備才跟得上。', late: '退休前幾年是最後的衝刺期，能拉高多少就拉高多少。' } }),
      '良好': c => ({ t: `儲蓄率 ${pct(c.savR)}，存錢的節奏很好`, d: `每月結餘 ${c.fmt(c.sur)} 元。接下來的重點不是存更多，而是幫這筆錢分好用途：預備金、長期目標、退休，各放一份。`,
        x: { young: '可以開始想 5 年內的大目標（進修、買房頭期款），替它開一個專用帳戶。', build: '把孩子教育、換屋這類目標的時間點寫下來，各自分開存。', mid: '可以把一部分結餘明確指定給退休，不要和其他目標混在一起。', late: '這個儲蓄率很漂亮，退休前保持住就好。' } }),
      '優秀': c => ({ t: `儲蓄率 ${pct(c.savR)}，非常優秀`, d: `每月可以存下 ${c.fmt(c.sur)} 元，比大多數家庭都好。要注意的是錢不要全部停在活存，替每一筆錢訂好目標和時間。`,
        x: { young: '在這個年紀能存這麼多很少見，記得也留一些預算投資自己（進修、證照）。', build: '可以考慮把保障規劃一次檢查好，讓這個存錢速度不會被意外打斷。', mid: '照這個速度，退休準備很有機會提前完成。', late: '可以開始規劃退休後每月怎麼領、領多久。' } })
    },
    debt: {
      '偏高': c => ({ t: `貸款率 ${pct(c.debtR)}，在上限邊緣`, d: `每月還款 ${c.fmt(c.dp)} 元。還在可以接受的範圍，但先別再增加新的貸款；有加薪或年終時，先問自己要不要拿一部分提前還款。`,
        x: { young: '年輕時背太多貸款，會限制換工作、進修的選擇。', build: '如果是房貸，通常是這個階段最重的時候，撐過去會越來越輕。', mid: '建議在退休前把房貸還完，退休後就不用再負擔月付。', late: '離退休不遠，建議算一下退休時還剩多少貸款，想好怎麼還。' } }),
      '過高': c => ({ t: `貸款率 ${pct(c.debtR)}，偏高`, d: `每月還款 ${c.fmt(c.dp)} 元，超過收入的 4 成。一般建議控制在 3 成以內。可以把每筆貸款的利率排出來，優先處理利率最高的那筆，或詢問銀行能不能整合、延長年限降低月付。`,
        x: { young: '如果有信用卡循環或信貸，這兩種利率最高，要最先處理。', build: '房貸加車貸常常一起把比率推高，車貸通常是比較好先處理的那筆。', mid: '這個比率會讓存退休金變得很困難，建議優先把它降下來。', late: '退休後收入會減少，貸款月付會變得更重，建議退休前一定要處理。' } })
    },
    dep: {
      '危險': c => ({ t: `存款不到 1 個月生活費，先存緊急預備金`, d: `建議先準備 6 個月生活費（約 ${c.wan(6 * c.exp)}），放在隨時領得出來的活存或定存。${c.saveTxt}${c.inv > 0 ? `你另外有約 ${c.wan(c.inv)} 放在投資裡，但急用時如果剛好遇到下跌，可能要賠錢賣。` : ''}`,
        x: { young: '先存到 3 個月就是很大的一步；工作還在變動，安全網特別重要。', build: '有家庭的話，6 個月是基本，單薪家庭建議 9 個月。', mid: '這個年紀如果失業，找工作通常要比較久，預備金要多一點。', late: '退休前建議預備金至少 1 年，退休後才不會被急用打亂。' } }),
      '不足': c => ({ t: `存款約夠 ${mo(c.depR).replace(/^約 /, '')}，再補到 6 個月`, d: `還差約 ${c.wan(Math.max(0, 6 * c.exp - c.cash))}。${c.saveTxt}${c.inv > 0 ? '投資裡的錢不建議算進預備金，因為急用時不一定能用好價格賣掉。' : ''}`,
        x: { young: '可以先定一個小目標：3 個月內先存到 3 個月生活費。', build: '預備金存好之前，先不要急著加碼投資。', mid: '這個階段建議 6～12 個月，因為家庭支出比較大。', late: '退休前建議存到 1 年以上的生活費。' } }),
      '基本': c => ({ t: `存款約夠 ${mo(c.depR).replace(/^約 /, '')}，及格了`, d: `已經有基本的安全網。可以每月撥結餘的一小部分，慢慢補到 6 個月（約 ${c.wan(6 * c.exp)}），不用急。`,
        x: { young: '補滿 6 個月後，結餘就可以開始分給長期目標。', build: '有小孩或單薪家庭，建議補到 6～9 個月。', mid: '建議補到 6～12 個月，這個年紀的意外支出通常比較大。', late: '退休前建議再多存一些，至少 1 年。' } }),
      '偏多': c => ({ t: `存款約夠 ${mo(c.depR).replace(/^約 /, '')}生活費`, d: `已經遠超過預備金需要（6 個月約 ${c.wan(6 * c.exp)}）。多出來的錢一直放在存款，長期會被通膨慢慢吃掉，可以想想要不要替它做長期規劃。`,
        x: { young: '這個年紀時間是最大的優勢，多的錢可以想想更長期的用途。', build: '可以把多的錢分給幾個明確目標：換屋、孩子教育、退休。', mid: '可以把一部分明確指定為退休金，和日常存款分開。', late: '退休前保留較多現金是合理的，但也可以想想退休後怎麼分批使用。' } })
    }
  };

  /* ---------- 4. 三個比率組合起來的體質類型 ---------- */
  const PROFILES = [
    { key: 'deficit', name: '入不敷出型', when: c => c.savR < 0,
      head: c => c.inc <= 0 ? `目前沒有工作收入，每月要從存款拿約 ${c.fmt(-c.sur)} 元。` : `每月入不敷出約 ${c.fmt(-c.sur)} 元，先止血，再談存錢和退休。` },
    { key: 'heavy', name: '被貸款綁住型', when: c => c.debtR >= .4,
      head: c => `每月收入有 ${pct(c.debtR)} 拿去還貸款，先把月付降下來，會比急著存錢更有感。` },
    { key: 'allin', name: '資產押在投資型', when: c => c.depR < 3 && c.inv >= 6 * c.exp,
      head: c => `資產不少（投資約 ${c.wan(c.inv)}），但存款只夠 ${mo(c.depR).replace(/^約 /, '')}；急用時可能要在下跌時賣掉投資。` },
    { key: 'paycheck', name: '月光型', when: c => c.savR < .1 && c.depR < 3,
      head: c => c.sur === 0 ? '收支剛好打平，手上的存款也不多，先替自己找出一點存錢的空間。' : `每月只存下 ${pct(c.savR)}，存款也不到 3 個月，先把安全網補起來。` },
    { key: 'oldmoney', name: '吃老本型', when: c => c.savR < .1 && c.depR >= 6,
      head: c => `存款還算夠（${mo(c.depR)}），但每月幾乎存不下錢，等於靠過去的存款撐著。` },
    { key: 'tight', name: '勉強打平型', when: c => c.savR < .1,
      head: c => `有基本的預備金，但每月只存下 ${pct(c.savR)}，先把儲蓄率拉到 10% 以上。` },
    { key: 'sprint', name: '起步衝刺型', when: c => c.savR >= .2 && c.depR < 3,
      head: c => `存錢的速度很好（儲蓄率 ${pct(c.savR)}），只是底子還薄，先把預備金存滿。` },
    /* 存款夠 1 年以上生活費的人，貸款 3 成不算「負重」，交給後面的類型判斷 */
    { key: 'loaded', name: '負重前行型', when: c => c.debtR >= .3 && c.depR < 12,
      head: c => `還能存下 ${pct(c.savR)}，但貸款占了收入的 ${pct(c.debtR)}，先別再增加新的貸款。` },
    { key: 'idle', name: '存款閒置型', when: c => c.depR >= 36 && c.band !== 'late',
      head: c => `存錢能力不錯，存款也夠 ${mo(c.depR).replace(/^約 /, '')}；多出來的錢可以替它找個長期的用途。` },
    { key: 'master', name: '存錢高手型', when: c => c.savR >= .3 && c.depR >= 6,
      head: c => `儲蓄率 ${pct(c.savR)}、存款${mo(c.depR)}、貸款壓力也不重，三項都很健康。` },
    { key: 'solid', name: '穩健型', when: c => c.savR >= .2 && c.depR >= 3,
      head: c => `儲蓄率 ${pct(c.savR)}、存款${mo(c.depR)}，體質穩健。` },
    { key: 'steady', name: '穩定累積型', when: c => c.depR >= 3,
      head: c => `有基本的預備金，每月也穩定存下 ${pct(c.savR)}，再往 20% 推一點會更好。` },
    { key: 'slow', name: '慢慢累積型', when: () => true,
      head: c => `每月存下 ${pct(c.savR)}，但存款只夠 ${mo(c.depR).replace(/^約 /, '')}，先把預備金存到 3 個月。` }
  ];

  /* 一切都好時的下一步，依年齡層 */
  const NEXT = {
    young: { t: '下一步：替 5 年內的目標開專用帳戶', d: '進修、出國、買房頭期款，各自分開存，比較不會被日常開銷吃掉。' },
    build: { t: '下一步：把家庭目標排出時間表', d: '孩子教育、換屋、退休，寫下各自需要的時間和金額，再決定每月各分多少。' },
    mid: { t: '下一步：把退休金和其他存款分開', d: '指定一個專門給退休的帳戶，每月固定轉入，退休準備會清楚很多。' },
    late: { t: '下一步：規劃退休後每月怎麼領', d: '算好退休後每月要從存款拿多少、勞保勞退能領多少，退休後才不會越花越慌。' }
  };

  /* 這個月先做的一件事：小到今天就能動手 */
  /* 建議轉存的金額不能比每月結餘多 */
  const within = (c, want, say) => {
    const room = Math.floor(Math.max(0, c.sur) / 100) * 100;
    if (want <= room) return say(want, true);
    return room >= 500 ? say(room, false) : '先從電信費、訂閱、保費找出每月 1,000 元的空間，再設定薪水入帳隔天自動轉存。';
  };
  const NOW = {
    deficit: c => `這週把最近 3 個月的帳單拿出來，圈出 3 項可以少一點的支出，先求每月打平。`,
    heavy: c => `把每筆貸款的利率和剩餘年限寫在同一張紙上，打電話問銀行利率最高的那筆能不能降息或整合。`,
    allin: c => `之後每月的結餘先放活存，直到存款夠 3 個月生活費（約 ${c.wan(3 * c.exp)}）為止。`,
    paycheck: c => within(c, Math.max(1000, r100(c.inc * .05)), n => `設定「薪水入帳隔天自動轉帳 ${c.fmt(n)} 元」到另一個不常用的帳戶，先存再花。`),
    oldmoney: c => `記帳一個月，只要記大筆的就好，看看每月的錢主要花到哪裡。`,
    tight: c => within(c, r100(c.inc * .1), (n, full) => full ? `把每月自動轉存的金額設成收入的 10%（約 ${c.fmt(n)} 元），從下個月開始。` : `先把每月剩下的 ${c.fmt(n)} 元設成自動轉存，從下個月開始；之後再慢慢加到收入的 10%。`),
    sprint: c => `開一個專門放預備金的帳戶，目標 ${c.wan(6 * c.exp)}，每月自動轉入。`,
    loaded: c => `今年先不增加任何新貸款；年終或獎金入帳時，先拿一部分還利率最高的那筆。`,
    idle: c => `把存款分成兩個帳戶：一個放 6 個月預備金（約 ${c.wan(6 * c.exp)}），另一個寫下它要用在哪裡、什麼時候用。`,
    master: c => `把下面的「每月結餘分配」設成薪水入帳當天的自動轉帳，之後就不用再想。`,
    solid: c => `把下面的「每月結餘分配」設成薪水入帳當天的自動轉帳，之後就不用再想。`,
    steady: c => `下次加薪時，把加薪金額的一半直接加進每月自動轉存。`,
    slow: c => `開一個預備金專戶，先以 3 個月生活費（約 ${c.wan(3 * c.exp)}）為目標，每月自動轉入。`
  };

  /* 每月結餘怎麼分：預備金 → 高貸款提前還 → 退休 → 其他目標 */
  function plan(c) {
    if (!(c.sur > 0)) return null;
    let rem = c.sur; const parts = [];
    const needEm = Math.max(0, 6 * c.exp - c.cash);
    if (needEm > 0) { const e = Math.min(needEm, r100(rem * (c.depR < 3 ? .5 : .3))); parts.push({ key: 'em', label: '緊急預備金', amt: e, why: `存到 6 個月生活費（還差約 ${c.wan(needEm)}）` }); rem -= e; }
    if (c.debtR >= .4 && rem > 0) { const d = r100(rem * .25); parts.push({ key: 'debt', label: '提前還款', amt: d, why: '先還利率最高的那筆貸款' }); rem -= d; }
    if (c.retNeed != null && c.retNeed > 0 && rem > 0) { const r = Math.min(rem, r100(c.retNeed)); parts.push({ key: 'ret', label: '退休準備', amt: r, why: r >= r100(c.retNeed) ? '每月存這些（定期定額，依假設報酬率）就能補上退休缺口' : `退休每月需要 ${c.fmt(r100(c.retNeed))} 元，先存這些` }); rem -= r; }
    if (rem > 0) parts.push({ key: 'goal', label: needEm > 0 ? '生活彈性' : '其他目標', amt: rem, why: needEm > 0 ? '保留一點彈性，存錢才能持續' : '換屋、進修、旅行、孩子教育，各自分開存' });
    /* 照做之後 */
    const em = parts.find(p => p.key === 'em'), ret = parts.find(p => p.key === 'ret');
    let after = '';
    if (em && em.amt > 0) {
      const m = Math.ceil(needEm / em.amt);
      const next = PROFILES.find(p => p.when({ ...c, depR: 6, cash: 6 * c.exp }));
      const better = next && ['master', 'solid', 'steady', 'idle'].includes(next.key) && next.name !== c.profName;
      if (m > 36) {
        /* 太慢：改成告訴他把儲蓄率拉高後能快多少 */
        const target = Math.max(c.sur, r100(c.inc * (c.savR < .1 ? .1 : .2))), em2 = r100(target * .5), m2 = em2 > 0 ? Math.ceil(needEm / em2) : 0;
        after = `照現在的結餘要${dur(m)}才存得到 6 個月生活費，太慢了。${target > c.sur && m2 > 0 ? `如果把儲蓄率拉到 ${c.savR < .1 ? '10' : '20'}%（每月多存 ${c.fmt(target - c.sur)} 元），可以縮短到${dur(m2)}。` : '先從支出或貸款找空間，讓每月結餘變多。'}`;
      } else after = `照這樣分，${dur(m)}後存款就夠 6 個月生活費${better ? `，你會從「${c.profName}」變成「${next.name}」` : ''}。`;
    } else if (ret && c.retNeed > ret.amt) after = `照這樣分，退休每月還差 ${c.fmt(r100(c.retNeed - ret.amt))} 元；可以搭配延後退休或調整退休生活費一起看。`;
    else if (ret) after = '照這樣分，依假設的報酬率退休缺口可以補上（不是保證），其他的錢留給你自己的目標。';
    return { parts: parts.filter(p => p.amt > 0), after };
  }

  function assess(c) {
    c = { ...c };
    c.savR = c.inc > 0 ? c.sur / c.inc : -1;
    c.debtR = c.inc > 0 ? c.dp / c.inc : 0;
    c.depR = c.exp > 0 ? c.cash / c.exp : Infinity;
    c.band = band(c);
    const save = c.sur > 0 ? r100(c.sur / 2) : 0, need = Math.max(0, 6 * c.exp - c.cash), months = save > 0 ? Math.ceil(need / save) : 0;
    c.saveTxt = c.sur < 0 ? '等每月收支打平後再開始存。' : save <= 0 ? '先找出每月可以存的錢，哪怕只有 3,000 元。' :
      months > 36 ? `照每月撥一半結餘 ${c.fmt(save)} 元要${dur(months)}，時間太長；建議先處理支出或貸款，讓每月結餘變多。` : `每月先撥結餘的一半 ${c.fmt(save)} 元，${dur(months)}可以存到。`;
    const g = { sav: grade('sav', c.savR), debt: grade('debt', c.debtR), dep: grade('dep', c.depR) };
    const val = { sav: c.inc > 0 ? pct(c.savR) : '—', debt: pct(c.debtR), dep: !isFinite(c.depR) ? '—' : mo(c.depR).replace(/^約 /, '') };
    const ratios = ['sav', 'debt', 'dep'].map(k => ({ key: k, label: SCALE[k].label, how: SCALE[k].how, bench: SCALE[k].bench, value: val[k], level: g[k].name, sev: g[k].sev,
      color: colorOf(k, g[k]), bar: barOf(k, k === 'sav' ? c.savR : k === 'debt' ? c.debtR : c.depR) }));
    const prof = PROFILES.find(p => p.when(c));
    /* 依嚴重程度排出每個比率的建議 */
    const items = ['sav', 'debt', 'dep'].map(k => { const f = ADV[k][g[k].name]; if (!f) return null; const a = f(c); return { k, sev: g[k].sev, t: a.t, d: a.d + (a.x[c.band] ? ' ' + a.x[c.band] : '') }; })
      .filter(Boolean).sort((a, b) => b.sev - a.sev);
    const maxSev = Math.max(0, ...items.map(i => i.sev));
    const tone = c.savR < 0 ? 'urgent' : maxSev >= 2 ? 'watch' : 'good';
    const acts = items.filter(i => i.sev >= 1 || items.filter(j => j.sev >= 1).length < 2);
    if (maxSev === 0) acts.push({ k: 'next', sev: 0, ...NEXT[c.band] });
    c.profName = prof.name;
    return { profile: { key: prof.key, name: prof.name }, head: prof.head(c), tone, ratios, acts, band: BAND[c.band], maxSev, now: NOW[prof.key](c), plan: plan(c) };
  }

  window.AdviceLib = { assess, SCALE, PROFILES, ADV, NEXT };
})();
