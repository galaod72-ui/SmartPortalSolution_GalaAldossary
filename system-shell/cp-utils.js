/* دوال مساعدة مشتركة بين الصفحات */
function toast(type, title, text) {
  NdsAlert.toast(type, title, text);
}

function ipvRefresh() {
  if (window.NDS && NDS.Ipv && NDS.Ipv.reinit) NDS.Ipv.reinit();
}

function clearStatuses() {
  if (!(window.NDS && NDS.Forms)) return;
  document
    .querySelectorAll('.cp-form .nds-form-container[data-status="error"]')
    .forEach((box) => NDS.Forms.clearStatus(box));
}

function setAccordion(btn, open) {
  if (btn && btn.getAttribute('aria-expanded') !== String(open)) btn.click();
}

function esc(v) {
  return String(v == null || v === '' ? '—' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function icon(n) {
  return '<i class="hgi hgi-stroke hgi-' + n + '" aria-hidden="true"></i>';
}

function today() {
  var d = new Date();
  return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
}

function $(id) {
  return document.getElementById(id);
}

function focusFirstField(panel) {
  var target = panel.querySelector(
    'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
  );
  if (!target) {
    target = panel.querySelector('h1, h2, h3, .nds-card-title, .nds-section-title');
    if (target && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  }
  if (target) target.focus({ preventScroll: true });
}

function item(cls, ic, text) {
  return (
    '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item ' +
    cls +
    '">' +
    icon(ic) +
    '<span class="nds-label">' +
    text +
    '</span></button>'
  );
}

function fileButtons(box, on) {
  box.querySelectorAll('.f-view, .f-rem').forEach(function (b) {
    b.hidden = !on;
  });
}

function syncSelects(form) {
  form.querySelectorAll('.nds-form-container.nds-select').forEach(function (box) {
    var hid = box.querySelector('.nds-select-value');
    var vis = box.querySelector('.nds-select-input');
    if (!hid || !vis) return;
    var opt = hid.value ? box.querySelector('.nds-select-option[data-value="' + hid.value + '"]') : null;
    vis.value = opt ? (opt.textContent || '').trim() : hid.value || '';
  });
}

function clearBox(e) {
  var box = e.target.closest && e.target.closest('.nds-form-container[data-status="error"]');
  if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
}

function removeRow(row) {
  var sub = $('detail-' + row.getAttribute('data-id'));
  if (sub) sub.remove();
  row.remove();
}
