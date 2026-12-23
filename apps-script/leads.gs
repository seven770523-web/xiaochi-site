/**
 * 網站「請小漆打給我」→ 直接寫進試算表「網站留資名單｜請小漆打給我」，並寄 Email 通知小漆。
 * 放在 Google Apps Script（script.google.com），部署成「網頁應用程式」：
 *   執行身分＝我（小漆）、存取權＝所有人。部署後的 /exec 網址填進 plan/lead.js 與 index.html。
 * 改了這份程式後，要在 Apps Script 按「部署 → 管理部署作業 → 編輯 → 新版本」才會生效（網址不變）。
 */
const SHEET_ID = '1ZUf-3L9CxIQ-8PkJRhd_zfLEy5Mk93gyilGLF_2jKO8';
const SHEET_NAME = '名單';
const HEAD = ['時間', '稱呼', '電話', '年齡', '方便接電話的時段', '來源', '主題／試算重點', '已聯絡', '備註', '完整報告檔'];
const REPORT_FOLDER = '網站客戶報告'; // 客戶同意附上數字時，備份檔存到雲端硬碟這個資料夾

/* 把客戶的試算數字存成備份檔（.json），回傳檔案連結；小漆在財務航線顧問模式（網址加 ?advisor=1）「我的規劃 → 匯入備份檔」打開就是同一份完整報告 */
function saveReport_(name, json) {
  if (!json) return '';
  try {
    const R = JSON.parse(json);
    if (!R || R.app !== '財務規劃積木桌' || !Array.isArray(R.list) || R.list.length !== 1) return '';
  } catch (err) { return ''; }
  const it = DriveApp.getFoldersByName(REPORT_FOLDER);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(REPORT_FOLDER);
  const stamp = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyyMMdd-HHmm');
  const file = folder.createFile(stamp + '_' + name.replace(/[\\/:*?"<>|]/g, '') + '_財務航線.json', json, 'application/json');
  return file.getUrl();
}

/* 「已有 X 人做過免費財務體檢」：網站每台裝置看完結果時送一次 hit=result，這裡加 1；不記錄任何個人資料 */
const COUNT_KEY = 'resultCount';
function addCount_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const pr = PropertiesService.getScriptProperties();
    pr.setProperty(COUNT_KEY, String((parseInt(pr.getProperty(COUNT_KEY), 10) || 0) + 1));
  } finally { lock.releaseLock(); }
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.hit === 'result') { try { addCount_(); } catch (err) {} return ok_(); }
  if (p.company) return ok_(); // 防機器人欄位，有填就當作垃圾訊息丟掉
  const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
  const name = clip(p.name, 40), phone = clip(p.phone, 20);
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clip(p.email, 120)) ? clip(p.email, 120) : '';
  // 電話或 Email 至少要有一個（基金解鎖、所得稅試算可以只留 Email）
  if (!name || (phone.replace(/\D/g, '').length < 8 && !email)) return ok_();
  const age = parseInt(p.age, 10);
  const row = {
    name: name, phone: phone || ('Email：' + email), age: age >= 18 && age <= 100 ? age : '',
    time: clip(p.time, 20), source: clip(p.source, 20), note: clip((email && phone ? 'Email：' + email + '｜' : '') + clip(p.note, 1200), 1300)
  };

  let reportUrl = '';
  try { reportUrl = saveReport_(row.name, String(p.data || '').slice(0, 400000)); } catch (err) { /* 存檔失敗不影響留資 */ }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    let sh = ss.getSheetByName(SHEET_NAME);
    if (!sh) sh = ss.insertSheet(SHEET_NAME, 0);
    if (sh.getLastRow() === 0) {
      sh.appendRow(HEAD);
      sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    // 文字前加 ' ：電話保留開頭的 0，也避免有人填「=」開頭的公式
    if (sh.getRange(1, HEAD.length).getValue() === '') sh.getRange(1, HEAD.length).setValue(HEAD[HEAD.length - 1]).setFontWeight('bold');
    const t = v => (v === '' ? '' : "'" + v);
    sh.appendRow([new Date(), t(row.name), t(row.phone), row.age, t(row.time), t(row.source), t(row.note), false, '', reportUrl]);
    sh.getRange(sh.getLastRow(), 8).insertCheckboxes();
  } finally {
    lock.releaseLock();
  }

  try {
    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      subject: '【網站留資】' + row.name + ' 請小漆打給他（' + (row.time || '都可以') + '）',
      body: '稱呼：' + row.name + '\n電話：' + row.phone + '\n年齡：' + row.age +
        '\n方便時段：' + row.time + '\n來源：' + row.source + '\n\n' + row.note +
        (reportUrl ? '\n\n完整報告檔：' + reportUrl + '\n（下載後打開 https://seven770523-web.github.io/xiaochi-site/plan/desk.html?advisor=1 ，按「我的規劃 → 匯入備份檔」，就能打開他的完整報告）' : '') +
        '\n\n名單：https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit'
    });
  } catch (err) { /* 寄信失敗不影響寫入 */ }
  return ok_();
}

/* 網站讀人數：…/exec?count=1 → {"n":123} */
function doGet(e) {
  if (e && e.parameter && e.parameter.count) {
    const n = parseInt(PropertiesService.getScriptProperties().getProperty(COUNT_KEY), 10) || 0;
    return ContentService.createTextOutput(JSON.stringify({ n: n })).setMimeType(ContentService.MimeType.JSON);
  }
  return ok_();
}
function ok_() { return ContentService.createTextOutput('ok'); }

// 第一次授權用：在編輯器選這個函式按「執行」
function setup() { SpreadsheetApp.openById(SHEET_ID).getName(); MailApp.getRemainingDailyQuota(); DriveApp.getRootFolder().getName(); }
