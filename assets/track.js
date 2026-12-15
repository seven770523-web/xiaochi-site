/* 網站流量統計（Google Analytics 4，直接送，不需要在 GTM 後台設定）
 * GA_ID 留空＝完全不啟用。
 * 另有 GTM 容器 GTM-PXKBH9VB：目前不載入，避免和 GA 重複計算；
 * 以後若要改用 GTM 管理，把 GA_ID 清空、改在 GTM 裡放 GA4 代碼即可。
 *
 * 會記錄的關鍵步驟（GA 報表 → 事件）：
 *   plan_cash     財務航線第 1 頁（收支）
 *   plan_assets   第 2 頁（現在的錢）
 *   plan_retire   第 3 頁（退休）
 *   plan_result   看到結果頁
 *   report_gate   按了「領完整報告」、看到留資料表單
 *   generate_lead 成功留下資料（lead_source 記錄是哪個表單）
 *   line_click    點了加 LINE
 * 不會送出任何填寫的金額、姓名或電話。
 */
(function () {
  /* 只在正式網站統計；本機測試不送，避免報表混進測試數據 */
  var GA_ID = /github\.io$/.test(location.hostname) ? 'G-M6CRC8QNL4' : '';
  var sent = {};
  window.xcTrack = function (name, params, once) {
    if (once) { if (sent[name]) return; sent[name] = 1; }
    if (!GA_ID || typeof window.gtag !== 'function') return;
    var p = {};
    if (params && params.source) p.lead_source = params.source;
    if (params && params.page) p.link_page = params.page;
    try { window.gtag('event', name, p); } catch (e) {}
  };
  /* 「已有 X 人做過免費財務體檢」：計數存在小漆的 Apps Script，只記次數、不含任何個人資料 */
  var COUNT_URL = 'https://script.google.com/macros/s/AKfycbwP0f82UYWS9idu-5KcwbTJZ6UQV1zyQgwOFXtE-WaQT70vclimJVR4aB6rHL9rH9mNrA/exec';
  var COUNT_MIN = 100; /* 未滿這個數字先不顯示，避免「已有 3 人」反而扣分 */
  var live = /github\.io$/.test(location.hostname);
  window.xcCountResult = function () {
    try {
      if (!live || localStorage.getItem('xcCounted')) return;
      localStorage.setItem('xcCounted', '1');
      var body = new URLSearchParams({ hit: 'result' });
      if (!(navigator.sendBeacon && navigator.sendBeacon(COUNT_URL, body)))
        fetch(COUNT_URL, { method: 'POST', mode: 'no-cors', body: body });
    } catch (e) {}
  };
  function showCount() {
    var els = document.querySelectorAll('[data-xc-count]');
    if (!els.length) return;
    fetch(COUNT_URL + '?count=1').then(function (r) { return r.json(); }).then(function (d) {
      var n = d && +d.n;
      if (!(n >= COUNT_MIN)) return;
      Array.prototype.forEach.call(els, function (el) {
        var b = el.querySelector('b'); if (b) b.textContent = n.toLocaleString('zh-TW');
        el.hidden = false;
      });
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showCount); else showCount();

  if (!GA_ID) return;
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="line.me"]');
    if (a) window.xcTrack('line_click', { page: location.pathname });
  }, true);
})();
