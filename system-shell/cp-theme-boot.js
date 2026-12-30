(function () {
  var v;
  try {
    v = localStorage.getItem('nds-theme');
  } catch (e) {}
  if (v) document.documentElement.setAttribute('data-theme', v);
})();
document.documentElement.classList.add('cp-instant');
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    document.documentElement.classList.remove('cp-instant');
  }, 800);
});
