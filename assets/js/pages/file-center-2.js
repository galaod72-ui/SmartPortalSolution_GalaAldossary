/* البيانات تجريبية: استبدلها ببيانات النظام */
var CFG = {
  title: 'مركز الملفات',
  sub: 'عرض جميع الملفات المرفوعة في جدول مع البحث والتصدير',
  addTitle: 'إضافة مركز ملفات جديد',
  addSub: 'رفع ملف جديد',
  editTitle: 'تعديل السجل',
  det: 'تفاصيل السجل',
  linkBase: 'https://hmm.gov.sa/files/',
  cols: [
    ['id', 'الرقم'],
    ['created', 'تاريخ الاضافة'],
    ['title', 'عنوان الملف'],
    ['desc', 'وصف الملف'],
    ['file', 'الملف'],
  ],
  extra: [
    ['desc', 'وصف الملف'],
    ['link', 'رابط الملف'],
    ['user', 'المستخدم'],
  ],
  detail: [
    ['id', 'الرقم المميز'],
    ['created', 'تاريخ الاضافة'],
    ['title', 'عنوان الملف'],
    ['desc', 'وصف الملف'],
    ['file', 'الملف'],
    ['link', 'رابط الملف'],
    ['user', 'المستخدم'],
  ],
  rows: [
    {
      id: 509,
      created: '1448-06-26 15:53:56',
      title: 'ملف تجريبي 1',
      desc: 'وصف تجريبي للملف الأول',
      ext: 'pdf',
      user: 'مستخدم تجريبي',
    },
    {
      id: 508,
      created: '1448-06-26 15:44:58',
      title: 'ملف تجريبي 2',
      desc: 'وصف تجريبي للملف الثاني',
      ext: 'doc',
      user: 'مستخدم تجريبي',
    },
  ],
};
CFG.rows.forEach(function (r) {
  r.log = 'إضافة في ' + r.created;
});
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
    if (k === 'link')
      return (
        '<a class="nds-link" dir="ltr" target="_blank" rel="noopener" href="' +
        esc(r.link) +
        '">' +
        esc(r.link) +
        '</a>'
      );
    if (k === 'file')
      return r.ext
        ? '<a href="#" class="nds-btn nds-subtle nds-md nds-icon-only" aria-label="تحميل الملف">' +
            icon(r.ext === 'pdf' ? 'pdf-01' : 'file-02') +
            '</a>'
        : '';
    return esc(r[k]);
  }

  function refresh() {
    if (window.NDS && NDS.Init) NDS.Init.refresh(tb);
  }
  function render() {
    CFG.rows.forEach(function (r) {
      r.link = CFG.linkBase + r.id;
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
              return '<td>' + (cell(r, c[0]) || '-') + '</td>';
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
      tr.querySelector('.a-del').onclick = function () {
        remove([r]);
      };
    });
    refresh();
  }
  function show(name, title, sub) {
    ['list', 'add', 'edit', 'det'].forEach(function (k) {
      $(k + 'Section').hidden = k !== name;
    });
    $('listActions').hidden = name !== 'list';
    $('detActions').hidden = name !== 'det';
    $('pTitle').textContent = title;
    $('pSub').textContent = sub;
    $('crumb').innerHTML =
      '<li><a href="main.html">الرئيسية</a></li>' +
      (name === 'list' ? '' : '<li><a href="#" data-list>' + CFG.title + '</a></li>') +
      '<li class="nds-truncate" aria-current="page">' +
      (name === 'list' ? CFG.title : title) +
      '</li>';
    window.scrollTo(0, 0);
  }
  function list() {
    render();
    show('list', CFG.title, CFG.sub);
  }
  function details() {
    var ic = {
      id: 'id',
      created: 'calendar-03',
      title: 'file-02',
      desc: 'file-02',
      file: 'file-01',
      link: 'link-04',
      user: 'user',
    };
    $('dl').innerHTML = CFG.detail
      .map(function (c) {
        return (
          '<div class="nds-definition-item"' +
          (c[0] === 'link' ? ' data-short' : '') +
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
      q.addData(current.link);
      q.make();
      box.insertAdjacentHTML(
        'beforeend',
        '<div role="img" aria-label="رمز QR لرابط الملف" style="margin-top:8px;background:#fff;width:max-content">' +
          q.createSvgTag(4, 16) +
          '</div>',
      );
    }
    $('logDate').textContent = current.created;
    $('logOp').textContent = current.log;
    $('logUser').textContent = current.user || '-';
    show('det', CFG.det, 'عرض التفاصيل وسجل العمليات');
  }
  function edit() {
    document.querySelectorAll('#editForm .nds-input, #editForm textarea').forEach(function (el) {
      el.value = current[el.id.slice(5)] || '';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    document.querySelectorAll('#editForm .nds-file-upload').forEach(function (box) {
      box.querySelector('.nds-file-input').value = '';
      delete box.dataset.removed;
      box.dataset.existing = current.ext ? '1' : '';
      syncFile(box);
    });
    show('edit', CFG.editTitle, 'حفظ التعديلات');
  }
  /* مكون رفع الملف (من صفحة الأمناء السابقون) */
  var ipvViewer = null;

  function isImg(f) {
    return f && /\.(png|jpe?g)$/i.test(f.name);
  }
  function syncFile(box) {
    var input = box.querySelector('.nds-file-input'),
      f = input.files[0],
      card = box.querySelector('.nds-ipv-image-card'),
      img = box.querySelector('.nds-ipv-thumbnail');
    var has = !!f || (box.dataset.existing === '1' && !box.dataset.removed);
    box.querySelectorAll('.f-view, .f-rem').forEach(function (b) {
      b.hidden = !has;
    });
    if (isImg(f)) {
      var fr = new FileReader();
      fr.onload = function () {
        img.src = fr.result;
        img.setAttribute('data-ipv-full', fr.result);
        card.hidden = false;
        ipvRefresh();
      };
      fr.readAsDataURL(f);
    } else {
      card.hidden = true;
      img.removeAttribute('src');
      img.removeAttribute('data-ipv-full');
    }
  }
  document.querySelectorAll('.nds-file-upload').forEach(function (box) {
    var input = box.querySelector('.nds-file-input');
    input.addEventListener('change', function () {
      if (input.files.length) delete box.dataset.removed;
      syncFile(box);
    });
    box.querySelector('.f-rem').onclick = function () {
      input.value = '';
      box.dataset.removed = '1';
      syncFile(box);
    };
    box.querySelector('.f-view').onclick = function () {
      var f = input.files[0];
      if (!f) return NdsAlert.toast('info', 'ملف تجريبي', 'لا يوجد ملف فعلي للعرض');
      if (isImg(f) && window.NDS && NDS.Ipv) {
        ipvViewer = ipvViewer || NDS.Ipv.create();
        return ipvViewer.open(box.querySelector('.nds-ipv-thumbnail'));
      }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(f);
      a.target = '_blank';
      a.rel = 'noopener';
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
  function extOf(f) {
    return /\.pdf$/i.test(f.name) ? 'pdf' : /\.docx?$/i.test(f.name) ? 'doc' : 'img';
  }
  function save(form, isAdd) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = false,
        data = {},
        fi = form.querySelector('.nds-file-input'),
        fbox = fi.closest('.nds-form-container');
      form.querySelectorAll('.nds-input, textarea').forEach(function (el) {
        var box = el.closest('.nds-form-container');
        if (window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
        if (box.classList.contains('cp-required') && !el.value.trim()) {
          bad = true;
          if (window.NDS && NDS.Forms)
            NDS.Forms.setStatus({ element: box, status: 'error', message: 'هذا الحقل إلزامي' });
        }
        data[el.id.split('_')[1]] = el.value.trim();
      });
      var file = fi.files[0];
      if (file && (!/\.(pdf|docx?|png|jpe?g)$/i.test(file.name) || file.size > 5 * 1024 * 1024)) {
        var msg = 'الملف غير مدعوم: الصيغ المسموحة PDF وDOC وDOCX وPNG وJPG وJPEG وبحد أقصى 5 ميغا.';
        if (window.NDS && NDS.Forms) NDS.Forms.setStatus({ element: fbox, status: 'error', message: msg });
        return NdsAlert.toast('error', 'تنبيه', msg);
      }
      if (bad) return NdsAlert.toast('error', 'تنبيه', 'يرجى مراجعة الحقول');
      if (file) data.ext = extOf(file);
      else if (!isAdd && fbox.dataset.removed) data.ext = '';
      if (isAdd) {
        var p = {};
        new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { year: 'numeric', month: '2-digit', day: '2-digit' })
          .formatToParts(new Date())
          .forEach(function (x) {
            p[x.type] = x.value;
          });
        var now = p.year + '-' + p.month + '-' + p.day + ' ' + new Date().toTimeString().slice(0, 8),
          id =
            Math.max.apply(
              null,
              [0].concat(
                CFG.rows.map(function (r) {
                  return +r.id;
                }),
              ),
            ) + 1;
        CFG.rows.unshift(
          Object.assign({ ext: '' }, data, { id: id, created: now, user: 'مستخدم تجريبي', log: 'إضافة في ' + now }),
        );
      } else Object.assign(current, data);
      form.reset();
      delete fbox.dataset.removed;
      fbox.dataset.existing = '';
      syncFile(fbox);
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
    a.download = 'file-center.csv';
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
    return CFG.rows.filter(function (r) {
      var d = r.created.slice(0, 10);
      return (
        ['title', 'desc', 'user'].every(function (k) {
          return String(r[k] || '').indexOf(v(k)) > -1;
        }) &&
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
  };
  $('btnAdd').onclick = function () {
    $('addForm').reset();
    document.querySelectorAll('#addForm .nds-file-upload').forEach(function (b) {
      delete b.dataset.removed;
      b.dataset.existing = '';
      syncFile(b);
    });
    show('add', CFG.addTitle, CFG.addSub);
  };
  $('dEdit').onclick = edit;
  $('dDel').onclick = function () {
    remove([current]);
  };
  $('crumb').onclick = function (e) {
    if (e.target.closest('[data-list]')) {
      e.preventDefault();
      list();
    }
  };
  document.querySelectorAll('.btn-cancel-action').forEach(function (b) {
    b.onclick = list;
  });
  save($('addForm'), true);
  save($('editForm'), false);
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
  list();
});
