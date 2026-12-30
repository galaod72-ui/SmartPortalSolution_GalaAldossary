document.addEventListener('DOMContentLoaded', function () {
  var $ = function (id) {
    return document.getElementById(id);
  };
  var inquiryLogs = [];

  function esc(v) {
    return String(v == null || v === '' ? '—' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function today() {
    var d = new Date();
    return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  }
  function toast(type, title, text) {
    if (window.NdsAlert && NdsAlert.toast) NdsAlert.toast(type, title, text);
  }

  function openModal() {
    var m = $('modal-wasel');
    if (!m) return;
    if (window.NDS && NDS.Modal && NDS.Modal.open) NDS.Modal.open(m);
    else {
      m.hidden = false;
      m.setAttribute('aria-hidden', 'false');
    }
  }
  function closeModal() {
    var m = $('modal-wasel');
    if (!m) return;
    if (window.NDS && NDS.Modal && NDS.Modal.close) NDS.Modal.close(m);
    else {
      m.hidden = true;
      m.setAttribute('aria-hidden', 'true');
    }
  }

  function clearFieldStatus(el) {
    var box = el && el.closest('.nds-form-container');
    if (box && window.NDS && NDS.Forms && NDS.Forms.clearStatus) NDS.Forms.clearStatus(box);
  }
  function setFieldError(el, msg) {
    var box = el && el.closest('.nds-form-container');
    if (box && window.NDS && NDS.Forms && NDS.Forms.setStatus) {
      NDS.Forms.setStatus({ element: box, status: 'error', message: msg });
    }
    toast('error', 'تنبيه', msg);
    if (el) el.focus();
  }

  function buildAddressRecord(kind, value) {
    if (kind === 'cr') {
      return {
        source: 'السجل التجاري (' + value + ')',
        name: 'منشأة الخدمات الرقمية المعتمدة',
        city: 'مكة المكرمة',
        district: 'العوالي',
        street: 'شارع إبراهيم الجفالي',
        poBox: '24372',
        buildingNo: '7412',
        unitNo: '302',
        postalCode: '24372-7412',
      };
    }
    return {
      source: 'رقم الهوية / الإقامة (' + value + ')',
      name: 'غلا عمر إبراهيم الدوسري',
      city: 'مكة المكرمة',
      district: 'الشوقية',
      street: 'شارع أم القرى',
      poBox: '24351',
      buildingNo: '6184',
      unitNo: '12',
      postalCode: '24351-6184',
    };
  }

  function renderResult(kind, value) {
    var rec = buildAddressRecord(kind, value);
    var fields = [
      ['الاسم', rec.name, 'hgi-user-account'],
      ['المدينة', rec.city, 'hgi-building-03'],
      ['الحي', rec.district, 'hgi-location-01'],
      ['الشارع', rec.street, 'hgi-route-01'],
      ['صندوق بريد', rec.poBox, 'hgi-mail-01'],
      ['رقم المبنى', rec.buildingNo, 'hgi-building-06'],
      ['رقم الوحدة', rec.unitNo, 'hgi-home-01'],
      ['الرمز البريدي', rec.postalCode, 'hgi-id'],
    ];

    $('resultDl').innerHTML = fields
      .map(function (f) {
        return (
          '<div class="nds-definition-item">' +
          '<dt><i class="hgi hgi-stroke ' +
          f[2] +
          '" aria-hidden="true"></i><span class="nds-label">' +
          f[0] +
          '</span></dt>' +
          '<dd class="' +
          (f[0] === 'صندوق بريد' || f[0] === 'رقم المبنى' || f[0] === 'رقم الوحدة' || f[0] === 'الرمز البريدي'
            ? 'num'
            : '') +
          '">' +
          esc(f[1]) +
          '</dd>' +
          '</div>'
        );
      })
      .join('');

    $('resultSourceText').textContent = 'نتيجة الاستعلام — ' + rec.source;
    inquiryLogs.unshift({ date: today(), action: 'استعلام ناجح عبر ' + rec.source, user: 'غلا الدوسري' });
    $('inquiryLogBody').innerHTML = inquiryLogs
      .map(function (l) {
        return (
          '<tr><td class="num">' + esc(l.date) + '</td><td>' + esc(l.action) + '</td><td>' + esc(l.user) + '</td></tr>'
        );
      })
      .join('');

    $('waselEmptySection').hidden = true;
    $('waselResultSection').hidden = false;
    $('btnPrintResult').hidden = false;

    var acc = $('waselLogToggle');
    if (acc && acc.getAttribute('aria-expanded') === 'true') acc.click();

    closeModal();
    toast('success', 'تم التحقق', 'تم عرض نتيجة الاستعلام عن العنوان الوطني');
  }

  $('btnVerifyNid').addEventListener('click', function () {
    var el = $('nidInput');
    var val = el.value.trim();
    clearFieldStatus(el);
    if (!/^[127][0-9]{9}$/.test(val)) {
      setFieldError(el, 'أدخل رقم هوية أو إقامة أو رقم يبدأ بـ 7 مكوّن من 10 أرقام.');
      return;
    }
    renderResult('nid', val);
  });

  $('btnVerifyCr').addEventListener('click', function () {
    var el = $('crInput');
    var val = el.value.trim();
    clearFieldStatus(el);
    if (!/^7[0-9]{9}$/.test(val)) {
      setFieldError(el, 'أدخل رقم سجل تجاري يبدأ بالرقم 7 مكوّن من 10 أرقام.');
      return;
    }
    renderResult('cr', val);
  });

  $('nidInput').addEventListener('input', function () {
    clearFieldStatus(this);
  });
  $('crInput').addEventListener('input', function () {
    clearFieldStatus(this);
  });

  $('waselForm').addEventListener('reset', function () {
    clearFieldStatus($('nidInput'));
    clearFieldStatus($('crInput'));
    setTimeout(function () {
      toast('success', 'تم التنظيف', 'تمت إعادة تعيين حقول الاستعلام');
    }, 0);
  });

  $('btnOpenInquiry').addEventListener('click', openModal);
  $('btnInlineInquiry').addEventListener('click', openModal);
  document.querySelectorAll('#modal-wasel [data-modal-close], #modal-wasel .nds-modal-close').forEach(function (btn) {
    btn.addEventListener('click', closeModal);
  });
  $('btnPrintResult').addEventListener('click', function () {
    window.print();
  });
});
