/* بيانات تجريبية: استبدلها ببيانات النظام */
var ROWS = [
  {
    id: 2,
    sync: '1448-05-02 10:32:03',
    desc: 'إعلان تجريبي للمنقولات 2',
    item: '',
    place: 'مكة المكرمة',
    ad: '20261014',
    days: '11',
    start: '1448-5-2',
    status: 'ساري',
    contact: 'مسؤول تجريبي',
    phone: '0500000000',
    file: '',
  },
  {
    id: 1,
    sync: '1445-02-19 10:32:03',
    desc: 'إعلان تجريبي للمنقولات 1',
    item: '',
    place: 'مكة المكرمة',
    ad: '20230904',
    days: '15',
    start: '1446-2-18',
    status: 'منتهي',
    contact: 'مسؤول تجريبي',
    phone: '0500000000',
    file: '',
  },
];
document.addEventListener('DOMContentLoaded', function () {
  var $ = function (i) {
      return document.getElementById(i);
    },
    tb = $('tb'),
    current,
    TITLE = 'منصة المنقولات';
  var KEYS = ['desc', 'place', 'days', 'start', 'status', 'contact', 'phone'];
  var REP_COLS = [
    ['start', 'تاريخ البداية'],
    ['desc', 'الوصف'],
    ['ad', 'رقم الاعلان'],
    ['days', 'مدة الاعلان'],
    ['status', 'الحالة'],
    ['place', 'الموقع'],
    ['contact', 'مسئول التواصل'],
  ];
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function tag(v) {
    return (
      '<span class="nds-tag nds-sm" data-status="' +
      (v === 'ساري' ? 'success' : 'error') +
      '"><span class="nds-label">' +
      esc(v) +
      '</span></span>'
    );
  }
  function file(r) {
    return r.file
      ? r.url
        ? '<a class="nds-link" target="_blank" rel="noopener" download="' +
          esc(r.file) +
          '" href="' +
          r.url +
          '">' +
          esc(r.file) +
          '</a>'
        : esc(r.file)
      : '-';
  }
  function act(c, i, t) {
    return (
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item ' +
      c +
      '">' +
      icon(i) +
      '<span class="nds-label">' +
      t +
      '</span></button>'
    );
  }
  function cells(a) {
    return a
      .map(function (v) {
        return '<td>' + esc(v) + '</td>';
      })
      .join('');
  }
  function padDate(d) {
    return String(d || '').replace(/-(\d)(?!\d)/g, '-0$1');
  }
  function syncPagedCounter() {
    var items = tb.querySelectorAll('tr.nds-page-item:not([hidden]):not(.nds-hidden):not([data-filtered])');
    var total = items.length;
    var visible = Array.prototype.filter.call(items, function (tr) {
      return tr.style.display !== 'none';
    });
    var count = visible.length || total;
    document.querySelectorAll('[data-paged-target="tb"]').forEach(function (el) {
      var fromEl = el.querySelector('[data-paged-from]');
      var toEl = el.querySelector('[data-paged-to]');
      var countEl = el.querySelector('[data-paged-count]');
      if (fromEl) fromEl.textContent = total ? '1' : '0';
      if (toEl) toEl.textContent = total ? String(count) : '0';
      if (countEl) countEl.textContent = String(total);
    });
  }
  function render() {
    tb.innerHTML = ROWS.map(function (r) {
      return (
        '<tr class="nds-page-item" data-id="' +
        r.id +
        '"><td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
        cells([r.start, r.desc, r.ad, r.days + ' يوم']) +
        '<td>' +
        tag(r.status) +
        '</td>' +
        '<td class="actions-column"><div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;"><button type="button" class="nds-btn nds-subtle nds-md nds-icon-only" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="sub-' +
        r.id +
        '" aria-expanded="false">' +
        icon('list-view') +
        '</button><div class="nds-dropmenu" data-portal><button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger" title="الإجراءات" aria-label="إجراءات السجل">' +
        icon('more-vertical') +
        '</button><div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">' +
        act('a-edit', 'edit-02', 'تعديل') +
        '<hr class="nds-divider">' +
        act('nds-destructive a-del', 'delete-02', 'حذف') +
        '</div></div></div></div></td></tr>' +
        '<tr id="sub-' +
        r.id +
        '" class="nds-sub" hidden><td colspan="7"><div class="nds-toolbar"><div class="nds-bar-start"><span class="nds-bar-text">تفاصيل السجل: ' +
        esc(r.desc) +
        '</span></div><div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white a-more"><span class="nds-label">عرض المزيد</span></button></div></div><table class="nds-table nds-compact"><thead><tr><th>الرقم المميز</th><th>الموقع</th><th>مسئول التواصل</th><th>رقم التواصل</th></tr></thead><tbody><tr>' +
        cells([r.id, r.place, r.contact, r.phone]) +
        '</tr></tbody></table></td></tr>'
      );
    }).join('');
    tb.querySelectorAll('tr.nds-page-item').forEach(function (tr) {
      var r = ROWS.filter(function (x) {
        return x.id == tr.dataset.id;
      })[0];
      tb.querySelector('#sub-' + r.id + ' .a-more').onclick = function () {
        current = r;
        details();
      };
      tr.querySelector('.a-edit').onclick = function () {
        current = r;
        edit();
      };
      tr.querySelector('.a-del').onclick = function () {
        remove([r]);
      };
    });
    if (window.NDS && NDS.Init) NDS.Init.refresh(tb);
    syncPagedCounter();
    setTimeout(syncPagedCounter, 0);
  }
  function show(name, title) {
    ['list', 'add', 'edit', 'det'].forEach(function (k) {
      $(k + 'Section').hidden = k !== name;
    });
    $('listActions').hidden = name !== 'list';
    $('detActions').hidden = name !== 'det';
    $('pTitle').textContent = title;
    $('pSub').textContent = '';
    $('crumb').innerHTML =
      '<li><a href="main.html">الرئيسية</a></li>' +
      (name === 'list' ? '' : '<li><a href="#" class="btn-crumb">' + TITLE + '</a></li>') +
      '<li class="nds-truncate" aria-current="page">' +
      title +
      '</li>';
    window.scrollTo(0, 0);
  }
  function list() {
    render();
    show('list', TITLE);
  }
  function details() {
    var r = current;
    $('dl').innerHTML = [
      ['id', 'الرقم المميز', r.id],
      ['calendar-03', 'تاريخ المزامنة', r.sync],
      ['file-02', 'الوصف', r.desc],
      ['tag-01', 'رقم الصنف', r.item],
      ['location-01', 'الموقع', r.place],
      ['megaphone-01', 'رقم الاعلان', r.ad],
      ['clock-01', 'مدة الاعلان', r.days],
      ['calendar-03', 'تاريخ البداية', r.start],
      ['checkmark-circle-02', 'الحالة', r.status],
      ['user', 'مسئول التواصل', r.contact],
      ['call', 'رقم التواصل', r.phone],
      ['file-01', 'التفاصيل', file(r), true],
    ]
      .map(function (f) {
        return (
          '<div class="nds-definition-item"><dt>' +
          icon(f[0]) +
          '<span class="nds-label">' +
          f[1] +
          '</span></dt><dd>' +
          (f[3] ? f[2] : esc(f[2]) || '-') +
          '</dd></div>'
        );
      })
      .join('');
    $('logDate').textContent = r.sync;
    $('logOp').textContent = r.log || 'إضافة';
    $('logUser').textContent = 'مستخدم تجريبي';
    show('det', 'تفاصيل السجل');
  }
  function status(el, msg) {
    if (window.NDS && NDS.Forms)
      NDS.Forms.setStatus({ element: el.closest('.nds-form-container'), status: msg ? 'error' : '', message: msg });
  }
  function changed(el) {
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function sync(f) {
    var b = f.querySelector('.nds-file-upload'),
      has = !!(b.querySelector('input').files[0] || b.dataset.existing);
    b.querySelectorAll('.f-view, .f-rem').forEach(function (x) {
      x.hidden = !has;
    });
  }
  function reset(f) {
    f.reset();
    f.querySelector('.nds-file-upload').dataset.existing = '';
    sync(f);
    changed(f.elements.status);
    f.querySelectorAll('.nds-input, .nds-file-input').forEach(function (e) {
      status(e, '');
    });
  }
  function edit() {
    var f = $('editForm');
    reset(f);
    KEYS.forEach(function (k) {
      f.elements[k].value = current[k];
      changed(f.elements[k]);
    });
    f.querySelector('.nds-file-upload').dataset.existing = current.file;
    sync(f);
    show('edit', 'تعديل السجل');
  }
  function remove(rows) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل ترغب بحذف السجلات المحددة (' + rows.length + ')؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      ROWS = ROWS.filter(function (r) {
        return rows.indexOf(r) < 0;
      });
      list();
      NdsAlert.toast('success', 'تم الحذف', 'تم الحذف بنجاح');
    });
  }
  ['add', 'edit'].forEach(function (mode) {
    var form = $(mode + 'Form'),
      box = form.querySelector('.nds-file-upload'),
      input = box.querySelector('input');
    input.addEventListener('change', function () {
      sync(form);
    });
    box.querySelector('.f-rem').onclick = function () {
      input.value = '';
      box.dataset.existing = '';
      sync(form);
    };
    box.querySelector('.f-view').onclick = function () {
      var f = input.files[0],
        url = f ? URL.createObjectURL(f) : current && current.url;
      if (!url) return NdsAlert.toast('info', 'ملف تجريبي', 'لا يوجد ملف فعلي للعرض');
      var a = document.createElement('a');
      a.href = url;
      a.download = f ? f.name : current.file;
      a.click();
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {},
        bad = false,
        f = input.files[0];
      KEYS.forEach(function (k) {
        var el = form.elements[k],
          v = (data[k] = el.value.trim()),
          msg = v ? '' : 'هذا الحقل إلزامي';
        if (v && k === 'days' && !/^[1-9]\d*$/.test(v)) msg = 'أدخل عدد الأيام';
        if (v && k === 'start' && !/^1[34]\d\d-(0?[1-9]|1[0-2])-(0?[1-9]|[12]\d|30)$/.test(v))
          msg = 'صيغة التاريخ: 1448-1-1';
        if (msg) bad = true;
        status(el, msg);
      });
      var fm = f
        ? !/\.(docx?|pdf|xlsx)$/i.test(f.name) || f.size > 3145728
          ? 'صيغة غير مدعومة أو أكبر من 3 ميغا'
          : ''
        : mode === 'add'
          ? 'هذا الحقل إلزامي'
          : '';
      status(input, fm);
      if (bad || fm) return NdsAlert.toast('error', 'تنبيه', 'يرجى مراجعة الحقول');
      if (f) {
        data.file = f.name;
        data.url = URL.createObjectURL(f);
      } else if (!box.dataset.existing) {
        data.file = '';
        data.url = '';
      }
      if (mode === 'add') {
        var p = {};
        new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { year: 'numeric', month: '2-digit', day: '2-digit' })
          .formatToParts(new Date())
          .forEach(function (x) {
            p[x.type] = x.value;
          });
        data.id =
          Math.max.apply(
            null,
            [0].concat(
              ROWS.map(function (r) {
                return r.id;
              }),
            ),
          ) + 1;
        data.sync = p.year + '-' + p.month + '-' + p.day + ' ' + new Date().toTimeString().slice(0, 8);
        data.ad = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        data.item = '';
        ROWS.unshift(data);
      } else Object.assign(current, data, { log: 'تم التعديل' });
      list();
      NdsAlert.toast('success', 'تم', mode === 'add' ? 'تمت إضافة المعلومات بنجاح' : 'تم تحديث المعلومات بنجاح');
    });
  });
  function filtered() {
    var v = function (k) {
      return $('r_' + k).value.trim();
    };
    var fromDate = padDate(v('from')),
      toDate = padDate(v('to'));
    if (fromDate && toDate && toDate < fromDate) {
      NdsAlert.toast('error', 'تنبيه', 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية أو مساوياً له.');
      return null;
    }
    return ROWS.filter(function (r) {
      var d = padDate(r.start);
      return (
        ['desc', 'place', 'contact'].every(function (k) {
          return String(r[k] || '').indexOf(v(k)) > -1;
        }) &&
        (!v('days') || String(r.days || '') === v('days')) &&
        (!v('status') || String(r.status || '') === v('status')) &&
        (!fromDate || d >= fromDate) &&
        (!toDate || d <= toDate)
      );
    });
  }
  function output(rows, pdf) {
    var data = [
      REP_COLS.map(function (c) {
        return c[1];
      }),
    ].concat(
      rows.map(function (r) {
        return REP_COLS.map(function (c) {
          return r[c[0]];
        });
      }),
    );
    if (pdf) {
      var w = window.open('', '_blank');
      if (!w) return;
      w.document.write(
        '<html dir="rtl"><meta charset="utf-8"><title>' +
          TITLE +
          '</title><style>body{font-family:sans-serif;padding:16px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:6px;text-align:right}th{background:#f3f4f6}</style><h3>' +
          TITLE +
          '</h3><table>' +
          data
            .map(function (l, idx) {
              var tagName = idx === 0 ? 'th' : 'td';
              return (
                '<tr>' +
                l
                  .map(function (v) {
                    return '<' + tagName + '>' + esc(v) + '</' + tagName + '>';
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
          .map(function (x) {
            x = String(x == null ? '' : x);
            if (/^[=+\-@]/.test(x)) x = "'" + x;
            return '"' + x.replace(/"/g, '""') + '"';
          })
          .join(',');
      })
      .join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    a.download = 'movables.csv';
    a.click();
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
    changed($('r_status'));
  };
  document.addEventListener('click', function (e) {
    if (e.target.closest('.btn-cancel-action, .btn-crumb')) {
      e.preventDefault();
      list();
    }
  });
  $('btnAdd').onclick = function () {
    current = null;
    reset($('addForm'));
    show('add', 'اضافة إعلان جديد');
  };
  $('dEdit').onclick = edit;
  $('detActions').querySelector('.nds-destructive').onclick = function () {
    remove([current]);
  };
  $('bulk-delete').onclick = function () {
    var ids = Array.prototype.map.call(tb.querySelectorAll('.nds-check:checked'), function (c) {
      return c.closest('tr').dataset.id;
    });
    if (ids.length)
      remove(
        ROWS.filter(function (r) {
          return ids.indexOf(String(r.id)) > -1;
        }),
      );
  };
  list();
});
