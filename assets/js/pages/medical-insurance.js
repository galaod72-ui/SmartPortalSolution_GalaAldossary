/* البيانات تجريبية: استبدلها ببيانات النظام */
var TITLE = 'التأمين الطبي',
  SUB = 'عرض طلبات التأمين الطبي للموظفين';
var ROWS = [
  [176, '1444-09-04', 'B', 'موظف'],
  [175, '1444-09-04', 'A', 'موظف'],
].map(function (a, i) {
  var n = i + 1;
  return {
    id: a[0],
    created: a[1],
    ins: a[2],
    type: a[3],
    status: 'معتمد من الموظف',
    name: 'موظف تجريبي ' + n,
    nameAr: 'اسم الموظف الكامل بالعربي ' + n,
    nameEn: 'Employee Full Name ' + n,
    nid: '100000000' + n,
    birth: '1990-0' + (n + 4) + '-1' + n,
    empno: '10' + (200 + n),
    mobile: '050000000' + n,
    log: 'إضافة عبر : - في ' + a[1],
  };
});
var COLS = [
  ['id', 'الرقم'],
  ['created', 'تاريخ الاضافة'],
  ['name', 'الاسم'],
  ['birth', 'تاريخ الميلاد'],
  ['mobile', 'رقم الجوال'],
  ['ins', 'التأمين المطلوب'],
  ['status', 'الحالة'],
];
var SHORT = [
  ['nid', 'رقم الهوية'],
  ['empno', 'الرقم الوظيفي'],
  ['nameAr', 'الاسم كامل بالعربي'],
  ['type', 'النوع'],
];
var FULL = [
  ['id', 'الرقم المميز', 'id'],
  ['created', 'تاريخ الاضافة', 'calendar-03'],
  ['name', 'الاسم', 'user'],
  ['nid', 'رقم الهوية', 'id'],
  ['birth', 'تاريخ الميلاد', 'calendar-01'],
  ['empno', 'الرقم الوظيفي', 'id'],
  ['nameAr', 'الاسم كامل بالعربي', 'user'],
  ['nameEn', 'الاسم كامل بالانجليزي', 'user'],
  ['mobile', 'رقم الجوال', 'file-02'],
  ['type', 'النوع', 'user'],
  ['status', 'الحالة', 'checkmark-circle-02'],
  ['ins', 'التأمين المطلوب', 'file-02'],
];
var TAG = { 'معتمد من الموظف': 'success', 'قيد المراجعة': 'warning', مرفوض: 'error' };
document.addEventListener('DOMContentLoaded', function () {
  var $ = function (id) {
    return document.getElementById(id);
  };
  var tb = $('tb'),
    current = null;
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function cell(r, k) {
    if (k === 'status') return '<span class="nds-tag" data-status="' + TAG[r.status] + '">' + esc(r.status) + '</span>';
    return esc(r[k]);
  }
  function render() {
    tb.innerHTML = ROWS.map(function (r, i) {
      return (
        '<tr class="nds-page-item" data-i="' +
        i +
        '">' +
        COLS.map(function (c) {
          var v = cell(r, c[0]);
          if (c[0] === 'name') v += '<span hidden> ' + esc(r.empno) + '</span>';
          return '<td>' + v + '</td>';
        }).join('') +
        '<td class="actions-column"><div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
        '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="sub-' +
        i +
        '" aria-expanded="false">' +
        icon('list-view') +
        '</button>' +
        '</div></td></tr>' +
        '<tr id="sub-' +
        i +
        '" class="nds-sub" hidden><td colspan="' +
        (COLS.length + 1) +
        '"><div class="nds-toolbar"><div class="nds-bar-start"><span class="nds-bar-text">تفاصيل الطلب: ' +
        r.id +
        '</span></div><div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white a-more"><span class="nds-label">عرض المزيد</span></button></div></div><table class="nds-table nds-compact"><thead><tr>' +
        SHORT.map(function (c) {
          return '<th>' + c[1] + '</th>';
        }).join('') +
        '</tr></thead><tbody><tr>' +
        SHORT.map(function (c) {
          return '<td>' + cell(r, c[0]) + '</td>';
        }).join('') +
        '</tr></tbody></table></td></tr>'
      );
    }).join('');
    tb.querySelectorAll('tr.nds-page-item').forEach(function (tr) {
      var r = ROWS[tr.dataset.i],
        sub = tb.querySelector('#sub-' + tr.dataset.i);
      sub.querySelector('.a-more').onclick = function () {
        current = r;
        details();
      };
    });
    if (window.NDS && NDS.Init) NDS.Init.refresh(tb);
  }
  function show(name, title, sub) {
    ['list', 'det'].forEach(function (k) {
      $(k + 'Section').hidden = k !== name;
    });
    $('listActions').hidden = name !== 'list';
    $('detActions').hidden = name !== 'det';
    $('pTitle').textContent = title;
    $('pSub').textContent = sub;
    $('crumb').innerHTML =
      '<li><a href="main.html">الرئيسية</a></li>' +
      (name === 'list' ? '' : '<li><a href="#" data-list>' + TITLE + '</a></li>') +
      '<li class="nds-truncate" aria-current="page">' +
      title +
      '</li>';
    window.scrollTo(0, 0);
  }
  function list() {
    current = null;
    render();
    show('list', TITLE, SUB);
  }
  function details() {
    $('dl').innerHTML = FULL.map(function (c) {
      return (
        '<div class="nds-definition-item"><dt>' +
        icon(c[2]) +
        '<span class="nds-label">' +
        c[1] +
        '</span></dt><dd>' +
        (cell(current, c[0]) || '-') +
        '</dd></div>'
      );
    }).join('');
    $('logDate').textContent = current.created;
    $('logOp').textContent = 'إضافة';
    $('logUser').textContent = '-';
    show('det', 'تفاصيل السجل', 'عرض بيانات الطلب وسجل العمليات');
  }
  function pick(id, v) {
    $(id).value = v;
    $(id + '_v').value = v;
  }
  document.querySelectorAll('.nds-select-option').forEach(function (o) {
    o.addEventListener('click', function () {
      pick(o.closest('.nds-form-container').querySelector('.nds-select-input').id, o.dataset.value);
    });
  });
  function output(rows) {
    var data = [
      COLS.map(function (c) {
        return c[1];
      }),
    ].concat(
      rows.map(function (r) {
        return COLS.map(function (c) {
          return r[c[0]];
        });
      }),
    );
    var csv = data
      .map(function (l) {
        return l
          .map(function (v) {
            v = String(v);
            if (/^[=+\-@]/.test(v)) v = "'" + v;
            return '"' + v.replace(/"/g, '""') + '"';
          })
          .join(',');
      })
      .join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    a.download = 'medical-insurance.csv';
    a.click();
  }
  function filtered() {
    var v = function (k) {
      return $('r_' + k).value.trim();
    };
    var fromDate = v('from'),
      toDate = v('to');
    if (fromDate && toDate && toDate < fromDate) {
      NdsAlert.toast('error', 'تنبيه', 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية أو مساوياً له.');
      return null;
    }
    var f = function (k) {
      var x = $('r_' + k + '_v').value;
      return x && x !== 'الكل' ? x : '';
    };
    return ROWS.filter(function (r) {
      return (
        (!f('type') || r.type === f('type')) &&
        (!f('status') || r.status === f('status')) &&
        (!f('ins') || r.ins === f('ins')) &&
        (!fromDate || r.created >= fromDate) &&
        (!toDate || r.created <= toDate)
      );
    });
  }
  $('rCsv').onclick = function () {
    var list = filtered();
    if (list) output(list);
  };
  $('rClear').onclick = function () {
    $('repForm').reset();
    ['r_type', 'r_status', 'r_ins'].forEach(function (k) {
      pick(k, '');
    });
  };
  $('crumb').onclick = function (e) {
    if (e.target.closest('[data-list]')) {
      e.preventDefault();
      list();
    }
  };
  list();
});
