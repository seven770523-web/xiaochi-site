/**
 * 網站「請小漆打給我」→ 直接寫進試算表「網站留資名單｜請小漆打給我」，並寄 Email 通知小漆。
 * 放在 Google Apps Script（script.google.com），部署成「網頁應用程式」：
 *   執行身分＝我（小漆）、存取權＝所有人。部署後的 /exec 網址填進 plan/lead.js 與 index.html。
 * 改了這份程式後，要在 Apps Script 按「部署 → 管理部署作業 → 編輯 → 新版本」才會生效（網址不變）。
 */
const SHEET_ID = '1ZUf-3L9CxIQ-8PkJRhd_zfLEy5Mk93gyilGLF_2jKO8';
const SHEET_NAME = '名單';
const HEAD = ['時間', '稱呼', '電話', '年齡', '方便接電話的時段', '來源', '主題／試算重點', '已聯絡', '備註'];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.company) return ok_(); // 防機器人欄位，有填就當作垃圾訊息丟掉
  const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
  const name = clip(p.name, 40), phone = clip(p.phone, 20);
  if (!name || phone.replace(/\D/g, '').length < 8) return ok_();
  const age = parseInt(p.age, 10);
  const row = {
    name: name, phone: phone, age: age >= 18 && age <= 100 ? age : '',
    time: clip(p.time, 20), source: clip(p.source, 20), note: clip(p.note, 1200)
  };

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
    const t = v => (v === '' ? '' : "'" + v);
    sh.appendRow([new Date(), t(row.name), t(row.phone), row.age, t(row.time), t(row.source), t(row.note), false, '']);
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
        '\n\n名單：https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit'
    });
  } catch (err) { /* 寄信失敗不影響寫入 */ }
  return ok_();
}

function doGet() { return ok_(); }
function ok_() { return ContentService.createTextOutput('ok'); }

// 第一次授權用：在編輯器選這個函式按「執行」
function setup() { SpreadsheetApp.openById(SHEET_ID).getName(); MailApp.getRemainingDailyQuota(); }
