/* الشريط العلوي والفوتر: يعدّلان من هنا لكل الصفحات */
(function () {
  var parts = {
    topbar:
      '<div class="cp-topbar">\r\n          <div class="nds-toolbar">\r\n            <div class="nds-bar-start">\r\n              <button type="button" class="nds-btn nds-secondary-outline nds-icon-only cp-menu-btn" aria-label="القائمة الجانبية"\r\n                      onclick="var t=document.querySelector(\'.nds-sidemenu-toggle\'); if(t) t.click();">\r\n                <i class="nds-icon nds-hgi-menu-02" aria-hidden="true"></i>\r\n              </button>\r\n              <span class="cp-brand-name">بوابة الحلول الذكية</span>\r\n            </div>\r\n            <div class="nds-bar-end">\r\n              <a class="nds-btn nds-secondary-outline nds-icon-only nds-tooltip cp-help-btn" data-tooltip-hover="500" href="guidline.html" title="دليل الاستخدام" aria-label="دليل الاستخدام">\r\n                <i class="hgi hgi-stroke hgi-help-circle" aria-hidden="true"></i>\r\n              </a>\r\n              <div class="nds-dropmenu cp-bell">\r\n                <button type="button" class="nds-btn nds-secondary-outline nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500"\r\n                        title="التنبيهات" aria-label="التنبيهات">\r\n                  <i class="nds-icon nds-hgi-notification-02" aria-hidden="true"><span class="nds-badge">2</span></i>\r\n                </button>\r\n                <div class="nds-dropmenu-menu cp-bell-menu" hidden>\r\n                  <div class="cp-bell-head">\r\n                    <span class="cp-bell-title">التنبيهات</span>\r\n                  </div>\r\n                  <p class="cp-notif-empty">مكان آخر التنبيهات.</p>\r\n                </div>\r\n              </div>\r\n              <div class="cp-user">\r\n                <div class="nds-avatar nds-lg">\r\n                  <i class="nds-icon nds-icon-avatar" aria-hidden="true"></i>\r\n                </div>\r\n                <div class="cp-user-text">\r\n                  <span class="cp-user-name">غلا الدوسري</span>\r\n                  <span class="cp-user-sub">اليوم : <span class="cp-hijri"></span></span>\r\n                </div>\r\n              </div>\r\n              <a class="nds-btn nds-secondary-outline nds-icon-only nds-tooltip logout" data-tooltip-hover="500" href="#" title="تسجيل خروج" aria-label="تسجيل خروج">\r\n                <i class="hgi hgi-stroke hgi-logout-01" aria-hidden="true"></i>\r\n              </a>\r\n            </div>\r\n          </div>\r\n        </div>',
    footer:
      '<footer class="cp-footer">\r\n          جميع الحقوق محفوظة لدى <a class="nds-link nds-external" href="https://hmm.gov.sa" target="_blank" rel="noopener">أمانة العاصمة المقدسة</a> · تطوير: وكالة التحول الرقمي\r\n        </footer>',
  };
  var me = document.currentScript;
  me.insertAdjacentHTML('beforebegin', parts[me.dataset.part]);
  me.remove();
})();

(function () {
  try {
    var p = {};
    new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
      .formatToParts(new Date())
      .forEach(function (x) {
        p[x.type] = x.value;
      });
    document.querySelectorAll('.cp-hijri').forEach(function (el) {
      el.textContent = p.weekday + ' ';
      var d = document.createElement('bdi');
      d.dir = 'ltr';
      d.textContent = p.day + '-' + p.month + '-' + p.year;
      el.appendChild(d);
    });
  } catch (e) {}
})();
