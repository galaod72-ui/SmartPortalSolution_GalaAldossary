var CFG = {
  title: 'اختصار الروابط',
  sub: 'عرض جميع الروابط المختصرة وعدد مرات استخدامها',
  cols: [
    ['date', 'تاريخ النشر'],
    ['title', 'اسم الخدمة'],
    ['count', 'عدد الاستخدام'],
  ],
  extra: [
    ['desc', 'وصف الخدمة'],
    ['url', 'الرابط المطلوب اختصاره'],
    ['short', 'الرابط المختصر'],
    ['status', 'حالة الرابط'],
  ],
  rows: [
    {
      id: 595,
      date: '1448-06-26',
      title: 'خدمة تجريبية 1',
      desc: 'وصف تجريبي للخدمة',
      url: 'https://hmm.gov.sa',
      status: 'مفعل',
      alias: '',
      count: 0,
      log: 'إضافة في 1448-06-26',
    },
    {
      id: 594,
      date: '1448-06-20',
      title: 'خدمة تجريبية 2',
      desc: '',
      url: 'https://hmm.gov.sa',
      status: 'مفعل',
      alias: 'service2',
      count: 4,
      log: 'إضافة في 1448-06-20',
    },
  ],
  unit: 'رابط',
  file: 'short-links',
  detail: [
    ['id', 'الرقم المميز'],
    ['count', 'عدد الزيارات'],
    ['date', 'تاريخ الاضافة'],
    ['title', 'اسم الخدمة'],
    ['desc', 'وصف الخدمة'],
    ['url', 'الرابط المطلوب اختصاره'],
    ['short', 'الرابط المختصر'],
    ['status', 'حالة الرابط'],
    ['alias', 'اسم خاص للرابط'],
  ],
  group: '',
  addTitle: 'إضافة اختصار جديد',
  addSub: 'إنشاء رابط مختصر جديد',
  editTitle: 'تعديل رابط',
  shortBase: 'https://hmm.gov.sa/s/',
  canAdd: true,
  det: 'تفاصيل الرابط',
};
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
    if ((k === 'url' || k === 'short') && r[k])
      return (
        '<a class="nds-link" dir="ltr" target="_blank" rel="noopener" href="' + esc(r[k]) + '">' + esc(r[k]) + '</a>'
      );
    return k === 'file'
      ? '<a href="#" class="nds-btn nds-subtle nds-md nds-icon-only" aria-label="تحميل الملف">' +
          icon('csv-01') +
          '</a>'
      : esc(r[k]);
  }

  function refresh() {
    if (window.NDS && NDS.Init) NDS.Init.refresh(tb);
  }
  function render() {
    if (CFG.shortBase)
      CFG.rows.forEach(function (r) {
        r.short = CFG.shortBase + encodeURIComponent(r.alias || r.id);
      });
    tb.innerHTML = CFG.rows
      .map(function (r, i) {
        return (
          '<tr class="nds-page-item" data-i="' +
          i +
          '"><td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
          CFG.cols
            .map(function (c) {
              return '<td>' + cell(r, c[0]) + '</td>';
            })
            .join('') +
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
          item('a-edit', 'edit-02', 'تعديل') +
          '<hr class="nds-divider">' +
          item('nds-destructive a-del', 'delete-02', 'حذف') +
          '</div></div></div></div></td></tr>' +
          '<tr id="sub-' +
          i +
          '" class="nds-sub" hidden><td colspan="' +
          (CFG.cols.length + 2) +
          '"><div class="nds-toolbar"><div class="nds-bar-start"><span class="nds-bar-text">' +
          CFG.det +
          ': ' +
          esc(r.title) +
          '</span></div><div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white a-more"><span class="nds-label">عرض المزيد</span></button></div></div><table class="nds-table nds-compact"><thead><tr><th>الرقم المميز</th>' +
          CFG.extra
            .map(function (c) {
              return '<th>' + c[1] + '</th>';
            })
            .join('') +
          '</tr></thead><tbody><tr><td>' +
          r.id +
          '</td>' +
          CFG.extra
            .map(function (c) {
              return '<td>' + cell(r, c[0]) + '</td>';
            })
            .join('') +
          '</tr></tbody></table></td></tr>'
        );
      })
      .join('');
    tb.querySelectorAll('tr.nds-page-item').forEach(function (tr) {
      var r = CFG.rows[tr.dataset.i];
      tb.querySelector('#sub-' + tr.dataset.i + ' .a-more').onclick = function () {
        current = r;
        details();
      };
      tr.querySelector('.a-edit').onclick = function () {
        current = r;
        edit();
      };
      var d = tr.querySelector('.a-del');
      if (d)
        d.onclick = function () {
          remove([r]);
        };
    });
    refresh();
  }
  function show(name, title, sub) {
    ['list', 'add', 'edit', 'det'].forEach(function (k) {
      var s = $(k + 'Section');
      if (s) s.hidden = k !== name;
    });
    $('listActions').hidden = name !== 'list';
    $('detActions').hidden = name !== 'det';
    $('pTitle').textContent = title;
    $('pSub').textContent = sub;
    $('crumb').innerHTML =
      '<li><a href="main.html">الرئيسية</a></li>' +
      (CFG.group === '' ? '' : '<li><span>البيانات</span></li>') +
      (name === 'list' ? '' : '<li><a href="#" data-list>' + CFG.title + '</a></li>') +
      '<li class="nds-truncate" aria-current="page">' +
      (name === 'list' ? CFG.title : title) +
      '</li>';
    window.scrollTo(0, 0);
  }
  function list() {
    render();
    show('list', CFG.title, CFG.sub);
    if (location.hash) history.replaceState(null, '', location.pathname);
  }
  function details() {
    var ic = {
      id: 'id',
      date: 'calendar-03',
      title: 'file-02',
      file: 'file-02',
      order: 'sorting-05',
      status: 'checkmark-circle-02',
      fileNo: 'file-01',
      name: 'user',
      gender: 'user-multiple',
      age: 'calendar-01',
      job: 'briefcase-01',
      count: 'view',
      desc: 'file-02',
      url: 'link-01',
      short: 'link-04',
      alias: 'file-02',
    };
    var all = CFG.detail || [['id', 'الرقم المميز']].concat(CFG.cols, CFG.extra),
      seen = {};
    $('dl').innerHTML = all
      .filter(function (c) {
        if ((c[0] === 'count' && !CFG.detail) || seen[c[0]]) return false;
        return (seen[c[0]] = true);
      })
      .map(function (c) {
        return (
          '<div class="nds-definition-item"' +
          (c[0] === 'short' ? ' data-short' : '') +
          '><dt>' +
          icon(ic[c[0]]) +
          '<span class="nds-label">' +
          c[1] +
          '</span></dt><dd>' +
          (cell(current, c[0]) || '-') +
          '</dd></div>'
        );
      })
      .join('');
    var box = $('dl').querySelector('[data-short] dd');
    if (box && window.qrcode) {
      var q = qrcode(0, 'M');
      q.addData(current.short);
      q.make();
      box.insertAdjacentHTML(
        'beforeend',
        '<div role="img" aria-label="رمز QR للرابط المختصر" style="margin-top:8px;background:#fff;width:max-content">' +
          q.createSvgTag(4, 16) +
          '</div>',
      );
    }
    $('logDate').textContent = current.date;
    $('logOp').textContent = current.log;
    $('logUser').textContent = '-';
    show('det', CFG.det, 'عرض التفاصيل وسجل العمليات');
  }
  function edit() {
    document.querySelectorAll('#editForm .nds-input, #editForm textarea').forEach(function (el) {
      el.value = current[el.id.slice(5)];
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    document.querySelectorAll('#editForm .nds-file-upload').forEach(function (box) {
      box.querySelector('.nds-file-input').value = '';
      delete box.dataset.removed;
      fileButtons(box, true);
    });
    show('edit', CFG.editTitle || (CFG.canAdd ? 'تعديل الملف' : 'تعديل السجل'), 'حفظ التعديلات');
  }

  document.querySelectorAll('.nds-file-upload').forEach(function (box) {
    var input = box.querySelector('.nds-file-input');
    input.addEventListener('change', function () {
      if (input.files.length) fileButtons(box, true);
    });
    box.querySelector('.f-rem').onclick = function () {
      input.value = '';
      box.dataset.removed = '1';
      fileButtons(box, false);
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    box.querySelector('.f-view').onclick = function () {
      var f = input.files[0];
      if (!f) return NdsAlert.toast('info', 'ملف تجريبي', 'لا يوجد ملف فعلي للعرض');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(f);
      a.download = f.name;
      a.click();
    };
  });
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
      CFG.rows = CFG.rows.filter(function (r) {
        return rows.indexOf(r) < 0;
      });
      list();
      NdsAlert.toast('success', 'تم الحذف', 'تم الحذف بنجاح');
    });
  }
  function save(form, isAdd) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = false,
        data = {};
      form.querySelectorAll('.nds-input, textarea, .nds-file-input').forEach(function (el) {
        var key = el.id.split('_')[1],
          box = el.closest('.nds-form-container');
        if (window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
        var kept = el.type === 'file' && !isAdd && current.hasFile !== false && !box.dataset.removed;
        if (box.classList.contains('cp-required') && !el.value.trim() && !kept) {
          bad = true;
          if (window.NDS && NDS.Forms)
            NDS.Forms.setStatus({ element: box, status: 'error', message: 'هذا الحقل إلزامي' });
        }
        if (el.type !== 'file') data[key] = el.value.trim();
      });
      form.querySelectorAll('input[type=url]').forEach(function (el) {
        if (el.value.trim() && !/^https?:\/\/\S+$/i.test(el.value.trim())) {
          bad = true;
          if (window.NDS && NDS.Forms)
            NDS.Forms.setStatus({
              element: el.closest('.nds-form-container'),
              status: 'error',
              message: 'اكتب رابطًا يبدأ بـ http أو https',
            });
        }
      });
      if (bad) return NdsAlert.toast('error', 'تنبيه', 'يرجى مراجعة الحقول');
      if (isAdd) {
        var p = {};
        new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { year: 'numeric', month: '2-digit', day: '2-digit' })
          .formatToParts(new Date())
          .forEach(function (x) {
            p[x.type] = x.value;
          });
        var now = CFG.shortBase ? p.year + '-' + p.month + '-' + p.day : new Date().toISOString().slice(0, 10),
          id =
            Math.max.apply(
              null,
              [0].concat(
                CFG.rows.map(function (r) {
                  return +r.id;
                }),
              ),
            ) + 1;
        CFG.rows.push(Object.assign(data, { id: id, date: now, count: 0, log: 'إضافة في ' + now }));
      } else Object.assign(current, data);
      form.reset();
      list();
      NdsAlert.toast('success', 'تم', isAdd ? 'تمت إضافة المعلومات بنجاح' : 'تم تحديث المعلومات بنجاح');
    });
  }
  function output(rows, pdf) {
    var cols = CFG.cols.filter(function (c) {
      return c[0] !== 'file';
    });
    var data = [
      cols.map(function (c) {
        return c[1];
      }),
    ].concat(
      rows.map(function (r) {
        return cols.map(function (c) {
          return r[c[0]];
        });
      }),
    );
    if (pdf) {
      var w = window.open('', '_blank');
      if (!w) return;
      w.document.write(
        '<html dir="rtl"><meta charset="utf-8"><title>' +
          CFG.title +
          '</title><style>table{width:100%;border-collapse:collapse}td{border:1px solid #999;padding:6px}</style><h3>' +
          CFG.title +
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
    a.download = CFG.file + '.csv';
    a.click();
  }
  $('dEdit').onclick = edit;
  $('crumb').onclick = function (e) {
    if (e.target.closest('[data-list]')) {
      e.preventDefault();
      list();
    }
  };
  document.querySelectorAll('.btn-cancel-action').forEach(function (b) {
    b.onclick = list;
  });
  save($('editForm'), false);
  if (CFG.canAdd) {
    var openAdd = function () {
      show('add', CFG.addTitle || 'إضافة ملف جديد', CFG.addSub || 'رفع ملف بيانات مفتوحة جديد');
    };
    save($('addForm'), true);
    $('btnAdd').onclick = openAdd;
  }
  {
    $('dDel').onclick = function () {
      remove([current]);
    };
    var bulk = $('bulk-delete');
    tb.addEventListener('change', function () {
      setTimeout(function () {
        bulk.hidden = !tb.querySelector('.nds-check:checked');
      });
    });
    bulk.onclick = function () {
      remove(
        [].map.call(tb.querySelectorAll('.nds-check:checked'), function (c) {
          return CFG.rows[c.closest('tr').dataset.i];
        }),
      );
      bulk.hidden = true;
    };
  }
  if ($('repForm')) {
    var filtered = function () {
      var v = function (k) {
        return $('r_' + k).value.trim();
      };
      return CFG.rows.filter(function (r) {
        var d = r.date.slice(0, 10);
        return (
          ['fileNo', 'title', 'name'].every(function (k) {
            return String(r[k]).indexOf(v(k)) > -1;
          }) &&
          ['gender', 'age', 'job'].every(function (k) {
            return !v(k) || r[k] === v(k);
          }) &&
          (!v('from') || d >= v('from')) &&
          (!v('to') || d <= v('to'))
        );
      });
    };
    $('rCsv').onclick = function () {
      output(filtered(), false);
    };
    $('rPdf').onclick = function () {
      output(filtered(), true);
    };
  }
  var wantsAdd = location.hash === '#add';
  list();
  if (CFG.canAdd && wantsAdd) openAdd();
});
