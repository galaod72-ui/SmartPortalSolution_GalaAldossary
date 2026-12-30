/* Hijri Date  */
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

/* Switcher */
document.addEventListener('DOMContentLoaded', function () {
  var btns = document.querySelectorAll('#statsSwitcher .nds-tab');
  var panels = document.querySelectorAll('#statsSwitcher .nds-tab-panel');
  var title = document.getElementById('dynamicStatsTitle');
  btns.forEach(function (btn, i) {
    btn.addEventListener('click', function () {
      btns.forEach(function (b) {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
        b.setAttribute('tabindex', '-1');
      });
      panels.forEach(function (p) {
        p.classList.remove('active');
        p.setAttribute('aria-hidden', 'true');
        p.hidden = true;
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      btn.setAttribute('tabindex', '0');
      if (title && btn.dataset.title) title.textContent = btn.dataset.title;
      panels[i].classList.add('active');
      panels[i].setAttribute('aria-hidden', 'false');
      panels[i].hidden = false;
    });
  });
});
