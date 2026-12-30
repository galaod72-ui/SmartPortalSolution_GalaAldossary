(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function enhance(sel) {
    if (sel.multiple || sel.dataset.cpSelect) return;
    var control = sel.closest('.nds-form-control');
    if (!control) return;
    sel.dataset.cpSelect = '1';

    var placeholder = '';
    var options = '';
    Array.prototype.forEach.call(sel.options, function (o) {
      if (o.value === '') { if (!placeholder) placeholder = o.text.trim(); return; }
      if (o.disabled) return;
      options += '<button type="button" class="nds-btn nds-subtle nds-select-option" data-value="' + esc(o.value) + '">' +
        '<span class="nds-option-text"><span class="nds-label">' + esc(o.text.trim()) + '</span></span></button>';
    });

    // الحقل الظاهر (نص للقراءة فقط) — الـ label يشير له
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'nds-input nds-select-input';
    input.readOnly = true;
    input.setAttribute('data-cp-select-ui', '');
    input.placeholder = placeholder || 'اختر من القائمة';
    if (sel.id) {
      input.id = sel.id + '_ui';
      var lbl = document.querySelector('label[for="' + sel.id + '"]');
      if (lbl) lbl.setAttribute('for', input.id);
    }
    if (sel.tabIndex > 0) { input.tabIndex = sel.tabIndex; sel.tabIndex = -1; }

    // الـ select الأصلي = حقل القيمة. نشيل required من المخفي عشان المتصفح ما يوقف الإرسال على حقل ما يقدر يوصله
    // (التحقق من الحقل المطلوب يصير من السيرفر ويطلع الخطأ تحت الحقل بشكل NDS)
    sel.classList.add('nds-select-value');
    sel.classList.remove('nds-input');
    sel.hidden = true;
    sel.required = false;

    var dd = document.createElement('div');
    dd.className = 'nds-select-dropdown';
    dd.hidden = true;
    dd.innerHTML = '<div class="nds-select-options">' + options + '</div>';

    control.insertBefore(input, sel);
    control.insertBefore(dd, sel.nextSibling);
    control.closest('.nds-form-container').classList.add('nds-select');

    // القيمة الحالية (من old() أو بيانات التعديل) تطلع في الحقل من أول ما تفتح الصفحة
    var cur = sel.options[sel.selectedIndex];
    if (cur && cur.value !== '') input.value = cur.text.trim();
  }

  // تهيئة مكون NDS للحقل (NDS يهيئه عادةً أول ما ينضغط، هنا نضمن إنه جاهز)
  function create(input) {
    var ctrl = input && input.closest('.nds-form-control');
    if (!ctrl || ctrl.classList.contains('nds-dropmenu')) return;
    if (global.NDS && NDS.CustomSelect && NDS.CustomSelect.create) NDS.CustomSelect.create(input);
  }
  function createAll(root) {
    (root || document).querySelectorAll('.nds-select-input[data-cp-select-ui]').forEach(create);
  }

  global.cpEnhanceSelects = function (root) {
    (root || document).querySelectorAll('.nds-form-container select:not([multiple])').forEach(enhance);
    createAll(root);
  };

  // أي محتوى يجي بعدين (نوافذ تتحمل بـ ajax مثل التقارير): نحول قوائمه أول ما ينضاف للصفحة
  // أثناء تحميل الصفحة نتجاهله: المتصفح يضيف الـ select قبل خياراته، فيتحول ناقص (cpEnhanceSelects في آخر الصفحة يحول الكل)
  new MutationObserver(function (muts) {
    if (document.readyState === 'loading') return;
    for (var i = 0; i < muts.length; i++) {
      var added = muts[i].addedNodes;
      for (var j = 0; j < added.length; j++) {
        var n = added[j];
        if (n.nodeType === 1 && (n.matches('select') || n.querySelector('select'))) {
          global.cpEnhanceSelects(n.matches('select') ? n.parentNode : n);
        }
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });

  // بعد تحميل NDS، وقبل أول ضغطة/تركيز (احتياط)
  document.addEventListener('DOMContentLoaded', function () { createAll(document); });
  global.addEventListener('load', function () { createAll(document); });
  ['pointerdown', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.nds-select-input[data-cp-select-ui]') : null;
      if (t) create(t);
    }, true);
  });
})(window);
