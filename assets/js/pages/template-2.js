/* التاريخ الهجري (أم القرى) بجانب اسم المستخدم */
(function () {
  try {
    /* نفس صيغة « »: اليوم ثم يوم-شهر-سنة بأرقام إنجليزية، مثل: الأحد 21-05-1448 */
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
