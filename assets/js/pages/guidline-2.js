(function () {
  var $ = function (i) {
      return document.getElementById(i);
    },
    q = $('gSearch'),
    cat = 'all';
  var items = document.querySelectorAll('.g-item'),
    chips = document.querySelectorAll('.g-tools button[data-cat]');
  function norm(s) {
    return s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  }
  function filter() {
    var v = norm(q.value.trim()),
      n = 0;
    items.forEach(function (c) {
      var view = $('v-' + c.dataset.id);
      var ok = (cat === 'all' || c.dataset.cat === cat) && norm(c.textContent + view.textContent).indexOf(v) > -1;
      c.style.display = ok ? '' : 'none';
      if (ok) n++;
    });
    $('gEmpty').hidden = n > 0;
  }
  q.addEventListener('input', filter);
  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      cat = b.dataset.cat;
      chips.forEach(function (x) {
        var on = x === b;
        x.setAttribute('aria-pressed', on);
        x.classList.toggle('nds-primary', on);
        x.classList.toggle('nds-secondary-outline', !on);
      });
      filter();
    });
  });
  function route() {
    var view = $('v-' + location.hash.slice(1));
    document.querySelectorAll('.g-view').forEach(function (a) {
      a.hidden = a !== view;
    });
    $('gList').hidden = !!view;
    $('gDetail').hidden = !view;
    if (view) {
      view.querySelector('h2').focus();
    }
  }
  window.addEventListener('hashchange', route);
  route();
})();
