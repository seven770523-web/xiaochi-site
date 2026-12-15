/* 網站流量統計（Google Analytics 4）
 * GA_ID 留空＝完全不啟用，不載入任何外部程式、不寫 cookie。
 * 拿到 GA 的「評估 ID」（G- 開頭）後填進下面，並在隱私說明補上 Google Analytics 一句即可。
 *
 * 會記錄的關鍵步驟（GA 報表 → 事件）：
 *   plan_cash     財務航線第 1 頁（收支）
 *   plan_assets   第 2 頁（現在的錢）
 *   plan_retire   第 3 頁（退休）
 *   plan_result   看到結果頁
 *   report_gate   按了「領完整報告」、看到留資料表單
 *   generate_lead 成功留下資料（source 記錄是哪個表單）
 *   line_click    點了加 LINE
 * 不會送出任何填寫的金額、姓名或電話。
 */
(function () {
  var GA_ID = '';
  var sent = {};
  window.xcTrack = function (name, params, once) {
    if (once) { if (sent[name]) return; sent[name] = 1; }
    if (!GA_ID || typeof window.gtag !== 'function') return;
    try { window.gtag('event', name, params || {}); } catch (e) {}
  };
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
