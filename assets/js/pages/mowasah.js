/* البيانات تجريبية: استبدلها ببيانات النظام */
var TITLE = 'مبادرة مواساة',
  SUB = 'عرض جميع بلاغات مبادرة مواساة وحالاتها';
var ROWS = [
  [84, '1445-12-13 03:24:17', 'غداً : 1445-12-14', 'ثلاث أيام', 'انتظار'],
  [71, '1445-06-24 22:12:24', 'غداً : 1445-06-25', 'يومان', 'معتمد'],
].map(function (a, i) {
  var n = i + 1;
  return {
    id: a[0],
    created: a[1],
    day: a[2],
    period: a[3],
    status: a[4],
    reason: '',
    reporter: 'مبلغ تجريبي ' + n,
    nid: '100000000' + (i % 10),
    deceased: 'متوفى تجريبي ' + n,
    did: '200000000' + (i % 10),
    receiver: 'مستلم تجريبي ' + n,
    mobile: '050000000' + (i % 10),
    address: 'مكة الشرائع',
    map: 'https://maps.google.com/?q=21.4225,39.8262',
    log: a[0] === 84 ? 'إضافة عبر : - في 2024-06-19 03:24:17' : '-',
  };
});
var COLS = [
  ['id', 'الرقم'],
  ['created', 'تاريخ الطلب'],
  ['reporter', 'المبلغ'],
  ['deceased', 'المتوفي'],
  ['receiver', 'المستلم'],
  ['day', 'التاريخ'],
  ['status', 'الحالة'],
];
var SHORT = [
  ['nid', 'رقم الهوية'],
  ['did', 'هوية المتوفي'],
  ['mobile', 'رقم الجوال'],
  ['address', 'العنوان'],
  ['map', 'موقع العزاء'],
];
var FULL = [
  ['id', 'الرقم المميز', 'id'],
  ['created', 'تاريخ الطلب', 'calendar-03'],
  ['reporter', 'اسم المبلغ', 'user'],
  ['nid', 'رقم الهوية', 'id'],
  ['deceased', 'اسم المتوفي', 'user'],
  ['did', 'هوية المتوفي', 'id'],
  ['receiver', 'اسم المستلم', 'user'],
  ['mobile', 'رقم الجوال', 'file-02'],
  ['day', 'التاريخ', 'calendar-03'],
  ['period', 'المدة', 'calendar-01'],
  ['address', 'العنوان', 'file-02'],
  ['map', 'موقع العزاء', 'link-01'],
  ['status', 'حالة الطلب', 'checkmark-circle-02'],
  ['reason', 'سبب الرفض', 'file-02'],
];
var TAG = { انتظار: 'warning', معتمد: 'success', مرفوض: 'error' };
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
    if (k === 'map') return '<a class="nds-link" target="_blank" rel="noopener" href="' + esc(r.map) + '">الموقع</a>';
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
          if (c[0] === 'day') v += '<br>' + esc(r.period);
          if (c[0] === 'reporter') v += '<span hidden> ' + esc(r.nid) + '</span>';
          return '<td>' + v + '</td>';
        }).join('') +
        '<td class="actions-column"><div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
        '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="sub-' +
        i +
        '" aria-expanded="false">' +
        icon('list-view') +
        '</button>' +
        '<div class="nds-dropmenu" data-portal><button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger" title="الإجراءات" aria-label="إجراءات السجل">' +
        icon('more-vertical') +
        '</button>' +
        '<div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">' +
        item('a-act', 'edit-02', 'إجراء') +
        '<hr class="nds-divider">' +
        item('nds-destructive a-del', 'delete-02', 'حذف') +
        '</div></div></div></div></td></tr>' +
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
      var act = tr.querySelector('.a-act'),
        del = tr.querySelector('.a-del');
      sub.querySelector('.a-more').onclick = function () {
        current = r;
        details();
      };
      act.onclick = function () {
        current = r;
        openAction();
      };
      del.onclick = function () {
        remove(r);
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
    $('logDate').textContent = current.id === 84 ? '2024-06-19 03:24:17' : current.created;
    $('logOp').textContent = 'إضافة';
    $('logUser').textContent = '-';
    show('det', 'تفاصيل الطلب', 'عرض التفاصيل وسجل العمليات');
  }
  function pick(id, v) {
    $(id).value = v;
    $(id + '_v').value = v;
  }
  function toggleReason() {
    $('reasonBox').hidden = $('a_status_v').value !== 'مرفوض';
  }
  function openAction() {
    pick('a_status', current.status);
    $('a_reason').value = current.reason;
    toggleReason();
    $('actOpen').click();
  }
  document.querySelectorAll('.nds-select-option').forEach(function (o) {
    o.addEventListener('click', function () {
      pick(o.closest('.nds-form-container').querySelector('.nds-select-input').id, o.dataset.value);
      toggleReason();
    });
  });
  $('aRun').onclick = function () {
    current.status = $('a_status_v').value;
    current.reason = current.status === 'مرفوض' ? $('a_reason').value.trim() : '';
    $('modal-act').querySelector('[data-modal-close]').click();
    if ($('detSection').hidden) list();
    else details();
    NdsAlert.toast('success', 'تم', 'تم تحديث المعلومات بنجاح');
  };
  function remove(r) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل ترغب بحذف الطلب رقم ' + r.id + '؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      ROWS = ROWS.filter(function (x) {
        return x !== r;
      });
      list();
      NdsAlert.toast('success', 'تم الحذف', 'تم الحذف بنجاح');
    });
  }
  function output(rows, pdf) {
    var data = [
      COLS.map(function (c) {
        return c[1];
      }),
    ].concat(
      rows.map(function (r) {
        return COLS.map(function (c) {
          return c[0] === 'day' ? r.day + ' - ' + r.period : r[c[0]];
        });
      }),
    );
    if (pdf) {
      var w = window.open('', '_blank');
      if (!w) return;
      w.document.write(
        '<html dir="rtl"><meta charset="utf-8"><title>' +
          TITLE +
          '</title><style>table{width:100%;border-collapse:collapse}td{border:1px solid #999;padding:6px}</style><h3>' +
          TITLE +
          '</h3><table>' +
          data
            .map(function (l) {
              return (
                '<tr>' +
                l
                  .map(function (v) {
                    return '<td>' + esc(v) + '</td>';
                  })
                  .join('') +
                '</tr>'
              );
            })
            .join('') +
          '</table>',
      );
      w.document.close();
      w.print();
      return;
    }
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
    a.download = 'mowasah.csv';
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
    var status = $('r_status_v').value;
    return ROWS.filter(function (r) {
      var d = r.created.slice(0, 10);
      return (
        r.reporter.indexOf(v('name')) > -1 &&
        (!status || status === 'الكل' || r.status === status) &&
        (!fromDate || d >= fromDate) &&
        (!toDate || d <= toDate)
      );
    });
  }
  $('rPdf').onclick = function () {
    var list = filtered();
    if (list) output(list, true);
  };
  $('rCsv').onclick = function () {
    var list = filtered();
    if (list) output(list, false);
  };
  $('rClear').onclick = function () {
    $('repForm').reset();
    pick('r_status', '');
  };
  $('dAct').onclick = openAction;
  $('dDel').onclick = function () {
    remove(current);
  };
  $('crumb').onclick = function (e) {
    if (e.target.closest('[data-list]')) {
      e.preventDefault();
      list();
    }
  };
  list();
});
