document.addEventListener('DOMContentLoaded', function () {
  var $ = function (id) {
    return document.getElementById(id);
  };
  var META = [
    { key: 'id', label: 'الرقم المميز', icon: 'hgi-id' },
    { key: 'date', label: 'تاريخ الإرسال', icon: 'hgi-calendar-03' },
    { key: 'dept', label: 'الإدارة المعنية', icon: 'hgi-building-03' },
    { key: 'no', label: 'رقم المعيار', icon: 'hgi-file-01' },
    { key: 'std', label: 'اسم المعيار', icon: 'hgi-checkmark-badge-01' },
    { key: 'doc', label: 'الوثيقة الداعمة', icon: 'hgi-file-02' },
    { key: 'st', label: 'الحالة', icon: 'hgi-shield-01' },
    { key: 'note', label: 'الملاحظات', icon: ' hgi-note' },
  ];

  function load(k, d) {
    try {
      return JSON.parse(localStorage.getItem(k)) || d;
    } catch (e) {
      return d;
    }
  }
  function keep(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  }
  function toast(type, title, text) {
    if (window.NdsAlert && NdsAlert.toast) NdsAlert.toast(type, title, text);
  }

  function syncSelect(id) {
    var el = $(id);
    if (el) el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function badge(s) {
    var cls = s === 'التزام' || s === 'معتمد' ? 'nds-green' : s === 'مرفوض مع ملاحظات' ? 'nds-red' : 'nds-gray';
    return '<span class="nds-tag nds-sm ' + cls + '"><span class="nds-label">' + esc(s) + '</span></span>';
  }

  var FILES = load('qiyas-approvals', [
    {
      id: 1,
      no: '4.2',
      std: 'إجراءات العمل',
      dept: 'وكالة التخطيط والاستدامة المالية - 6',
      doc: 'وثيقة إجراءات العمل',
      st: 'التزام',
      date: '2026-01-14',
      note: '',
      log: ['2026-01-14 — إرسال الملف للاعتماد'],
    },
    {
      id: 2,
      no: '5.5.1',
      std: 'تطوير قيادات التحول الرقمي',
      dept: 'وكالة رأس المال البشري - 4',
      doc: 'تقرير تطوير القيادات',
      st: 'التزام',
      date: '2026-01-15',
      note: '',
      log: ['2026-01-15 — إرسال الملف للاعتماد'],
    },
    {
      id: 3,
      no: '9.5',
      std: 'تغيير الإدارة',
      dept: 'وكالة الخدمات المساندة - 4',
      doc: 'وثيقة تغيير الإدارة',
      st: 'معتمد',
      date: '2026-01-16',
      note: '',
      log: ['2026-01-16 — اعتماد الملف'],
    },
  ]);

  var selectedStatuses = [],
    page = 1,
    PER = 6,
    cur = null,
    selectedIds = [],
    tableInitialized = false;
  var approvalTableBody = $('approvalTableBody'),
    approvalTable = $('approvalTable'),
    bulkDeleteBtn = $('bulk-delete');

  function refreshTable(force) {
    if (!window.NDS || !NDS.Init || !NDS.Init.refresh) return;
    if (!tableInitialized || force) {
      tableInitialized = true;
      requestAnimationFrame(function () {
        if (window.NDS && NDS.Init && NDS.Init.refresh) NDS.Init.refresh(approvalTableBody);
      });
    }
  }

  function reportRows() {
    var v = function (k) {
      return $('r_' + k).value.trim();
    };
    return FILES.filter(function (f) {
      return (
        String(f.no || '').indexOf(v('no')) > -1 &&
        String(f.dept || '').indexOf(v('dept')) > -1 &&
        (!v('st') || f.st === v('st')) &&
        (!v('from') || f.date >= v('from')) &&
        (!v('to') || f.date <= v('to'))
      );
    });
  }
  function rep(f) {
    return [f.no, f.std, f.dept, f.doc, f.date, f.st];
  }

  function renderKpis() {
    $('kpis').innerHTML = [
      ['الكل', null, 'file-01'],
      ['التزام', ['التزام'], 'file-verified'],
      ['معتمد', ['معتمد'], 'checkmark-badge-01'],
      ['مرفوض مع ملاحظات', ['مرفوض مع ملاحظات'], 'complaint'],
    ]
      .map(function (k) {
        var c = FILES.filter(function (f) {
          return !k[1] || k[1].indexOf(f.st) > -1;
        }).length;
        return (
          '<div class="nds-card nds-shadow nds-statistic"><div class="nds-card-header"><div class="nds-card-featured-icon"><span class="nds-featured-icon nds-circle nds-xl"><i class="hgi hgi-stroke hgi-' +
          k[2] +
          '" aria-hidden="true"></i></span></div></div><div class="nds-card-content"><div class="nds-card-text"><span class="nds-card-number nds-md num">' +
          c +
          '</span><p class="nds-card-description">' +
          k[0] +
          '</p></div></div></div>'
        );
      })
      .join('');
  }

  function renderAppliedFilters() {
    var bar = $('appliedFiltersBar'),
      chips = $('appliedFiltersChips'),
      deptVal = $('fdept').value,
      html = [];
    selectedStatuses.forEach(function (st) {
      html.push(
        '<span class="nds-chip" data-remove-status="' +
          esc(st) +
          '"><span class="nds-label">الحالة: ' +
          esc(st) +
          '</span></span>',
      );
    });
    if (deptVal) {
      html.push(
        '<span class="nds-chip" data-remove-dept="1"><span class="nds-label">الإدارة: ' +
          esc(deptVal) +
          '</span></span>',
      );
    }
    chips.innerHTML = html.join('');
    bar.hidden = html.length === 0;
  }

  function updateCounters(total) {
    var from = total ? (page - 1) * PER + 1 : 0;
    var to = Math.min(page * PER, total);
    document.querySelectorAll('[data-paged-from]').forEach(function (el) {
      el.textContent = from;
    });
    document.querySelectorAll('[data-paged-to]').forEach(function (el) {
      el.textContent = to;
    });
    document.querySelectorAll('[data-paged-count]').forEach(function (el) {
      el.textContent = total;
    });
  }

  function renderBreadcrumb(current) {
    var h = '<li><a href="main.html">الرئيسية</a></li><li><a href="qiyas-dashboard.html">متابعة متطلبات قياس</a></li>';
    h += !current
      ? '<li class="nds-truncate" aria-current="page">الاعتماد</li>'
      : '<li><a href="qiyas-approval.html" data-crumb-list>الاعتماد</a></li><li class="nds-truncate" aria-current="page">' +
        esc(current) +
        '</li>';
    $('pageBreadcrumb').innerHTML = h;
  }
  $('pageBreadcrumb').addEventListener('click', function (e) {
    if (e.target.closest('[data-crumb-list]')) {
      e.preventDefault();
      showList();
    }
  });

  function showList() {
    $('approvalListSection').hidden = false;
    $('approvalDetailsSection').hidden = true;
    $('actionsList').hidden = false;
    $('actionsDetails').hidden = true;
    $('pageHeaderTitle').textContent = 'الاعتماد';
    $('pageSubtitle').textContent = 'اعتماد الملفات الداعمة ومراجعة حالتها وفق متطلبات قياس الحوكمة الرقمية';
    renderBreadcrumb('');
    window.scrollTo(0, 0);
  }
  function showDetailsView() {
    $('approvalListSection').hidden = true;
    $('approvalDetailsSection').hidden = false;
    $('actionsList').hidden = true;
    $('actionsDetails').hidden = false;
    $('pageHeaderTitle').textContent = 'تفاصيل الاعتماد';
    $('pageSubtitle').textContent = 'مراجعة بيانات المعيار والوثيقة الداعمة وسجل العمليات';
    renderBreadcrumb('تفاصيل الاعتماد');
    window.scrollTo(0, 0);
  }

  function rowHtml(f) {
    return (
      '<tr class="nds-page-item" data-id="' +
      f.id +
      '">' +
      '<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
      '<td class="num">' +
      esc(f.no) +
      '</td>' +
      '<td>' +
      esc(f.std) +
      '</td>' +
      '<td>' +
      esc(f.dept) +
      '</td>' +
      '<td><i class="hgi hgi-stroke hgi-file-02" aria-hidden="true"></i> ' +
      esc(f.doc) +
      '</td>' +
      '<td>' +
      badge(f.st) +
      '</td>' +
      '<td><button type="button" class="nds-btn nds-primary nds-sm btn-approve" data-id="' +
      f.id +
      '"><span class="nds-label">الاعتماد</span></button></td>' +
      '<td class="actions-column"><div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="detail-' +
      f.id +
      '" aria-expanded="false"><i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i></button>' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-destructive nds-tooltip btn-delete" data-tooltip-hover="500" title="حذف" aria-label="حذف" data-id="' +
      f.id +
      '"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i></button>' +
      '</div></td></tr>' +
      '<tr id="detail-' +
      f.id +
      '" class="nds-sub" hidden><td colspan="8"><div class="nds-toolbar"><div class="nds-bar-start"><span class="nds-bar-text">تفاصيل الاعتماد: ' +
      esc(f.std) +
      '</span></div><div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white btn-details" data-id="' +
      f.id +
      '"><span class="nds-label">عرض المزيد</span></button></div></div><table class="nds-table nds-compact"><thead><tr><th>رقم المعيار</th><th>الإدارة المعنية</th><th>تاريخ الإرسال</th><th>الحالة</th><th>الملاحظات</th></tr></thead><tbody><tr><td class="num">' +
      esc(f.no) +
      '</td><td>' +
      esc(f.dept) +
      '</td><td class="num">' +
      esc(f.date) +
      '</td><td>' +
      badge(f.st) +
      '</td><td>' +
      esc(f.note) +
      '</td></tr></tbody></table></td></tr>'
    );
  }

  function draw(forceRefresh) {
    renderKpis();
    var q = $('fq').value.trim().toLowerCase(),
      deptVal = $('fdept').value;
    renderAppliedFilters();

    var list = FILES.filter(function (f) {
      var matchSt = !selectedStatuses.length || selectedStatuses.indexOf(f.st) > -1;
      var matchDept = !deptVal || f.dept === deptVal;
      var matchQ = !q || (f.no + ' ' + f.std + ' ' + f.dept + ' ' + f.doc).toLowerCase().indexOf(q) > -1;
      return matchSt && matchDept && matchQ;
    });

    var n = Math.max(1, Math.ceil(list.length / PER));
    page = Math.min(page, n);
    var slice = list.slice((page - 1) * PER, page * PER);

    var nextHtml = slice.map(rowHtml).join('');
    if (approvalTableBody.innerHTML !== nextHtml) approvalTableBody.innerHTML = nextHtml;

    updateCounters(list.length);
    $('empty').hidden = list.length > 0;
    $('pager').innerHTML =
      n > 1
        ? Array.from({ length: n }, function (_, i) {
            return (
              '<button type="button" class="nds-btn nds-md ' +
              (i + 1 === page ? 'nds-primary' : 'nds-subtle') +
              '" data-page="' +
              (i + 1) +
              '">' +
              (i + 1) +
              '</button>'
            );
          }).join('')
        : '';

    selectedIds = [];
    bulkDeleteBtn.hidden = true;
    refreshTable(forceRefresh);
  }

  function openDetails(id) {
    cur = FILES.find(function (f) {
      return String(f.id) === String(id);
    });
    if (!cur) return;
    $('detail').innerHTML = META.map(function (m) {
      var content = m.key === 'st' ? badge(cur[m.key]) : esc(cur[m.key]);
      return (
        '<div class="nds-definition-item"><dt><i class="hgi hgi-stroke ' +
        m.icon +
        '" aria-hidden="true"></i><span class="nds-label">' +
        m.label +
        '</span></dt><dd>' +
        content +
        '</dd></div>'
      );
    }).join('');
    $('log').innerHTML = (cur.log || [])
      .map(function (l) {
        var parts = String(l).split(' — ');
        return (
          '<tr><td class="num">' +
          esc(parts[0] || '—') +
          '</td><td>' +
          esc(parts[1] || l) +
          '</td><td>غلا الدوسري</td></tr>'
        );
      })
      .join('');
    var t2 = $('approvalLogToggle');
    if (t2 && t2.getAttribute('aria-expanded') === 'true') t2.click();
    showDetailsView();
  }

  function openModal(id) {
    var m = $(id);
    if (!m) return;
    if (window.NDS && NDS.Modal && NDS.Modal.open) NDS.Modal.open(m);
    else {
      m.hidden = false;
      m.setAttribute('aria-hidden', 'false');
    }
  }
  function closeModal(id) {
    var m = $(id);
    if (!m) return;
    if (window.NDS && NDS.Modal && NDS.Modal.close) NDS.Modal.close(m);
    else {
      m.hidden = true;
      m.setAttribute('aria-hidden', 'true');
    }
  }

  function openApproveModal(id) {
    var rec = FILES.find(function (f) {
      return String(f.id) === String(id);
    });
    if (!rec) return;
    cur = rec;
    $('dec').value = rec.st || 'معتمد';
    syncSelect('dec');
    $('why').value = rec.note || '';
    var box = $('why').closest('.nds-form-container');
    if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
    openModal('modal-approve');
  }

  function deleteById(id) {
    var idx = FILES.findIndex(function (f) {
      return String(f.id) === String(id);
    });
    if (idx === -1) return;
    var item = FILES[idx];
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف الملف («' + item.doc + '»)؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      FILES.splice(idx, 1);
      keep('qiyas-approvals', FILES);
      if (cur && cur.id === item.id) cur = null;
      draw(true);
      showList();
      toast('success', 'تم الحذف', 'تم حذف الملف بنجاح');
    });
  }

  $('btnShowReports').addEventListener('click', function () {
    openModal('modal-rep');
  });
  document.querySelectorAll('#modal-rep [data-modal-close], #modal-rep .nds-modal-close').forEach(function (b) {
    b.addEventListener('click', function () {
      closeModal('modal-rep');
    });
  });
  $('btnApproveToggle').addEventListener('click', function () {
    if (cur) openApproveModal(cur.id);
  });
  document.querySelectorAll('#modal-approve [data-modal-close], #modal-approve .nds-modal-close').forEach(function (b) {
    b.addEventListener('click', function () {
      closeModal('modal-approve');
    });
  });
  $('btnDetailsPrint').addEventListener('click', function () {
    window.print();
  });
  $('btnDetailsDelete').addEventListener('click', function () {
    if (cur) deleteById(cur.id);
  });

  $('run').addEventListener('click', function () {
    if (!cur) return;
    var s = $('dec').value,
      w = $('why').value.trim(),
      box = $('why').closest('.nds-form-container');
    if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
    if (s === 'مرفوض مع ملاحظات' && !w) {
      if (box && window.NDS && NDS.Forms)
        NDS.Forms.setStatus({
          element: box,
          status: 'error',
          message: 'اكتب الملاحظات حتى تعرف الإدارة المطلوب منها.',
        });
      toast('error', 'تنبيه', 'يرجى كتابة الملاحظات.');
      $('why').focus();
      return;
    }
    cur.st = s;
    cur.note = w;
    cur.log = cur.log || [];
    cur.log.unshift(today() + ' — إجراء الاعتماد: ' + s);
    keep('qiyas-approvals', FILES);
    closeModal('modal-approve');
    draw(true);
    if (!$('approvalDetailsSection').hidden) openDetails(cur.id);
    toast('success', 'تم التحديث', 'تم تحديث حالة الاعتماد بنجاح');
  });

  $('pager').addEventListener('click', function (e) {
    var b = e.target.closest('[data-page]');
    if (!b) return;
    page = +b.dataset.page;
    draw();
  });

  $('fltApplyBtn').addEventListener('click', function () {
    selectedStatuses = [].map.call(
      document.querySelectorAll('#approvalFilterMenu input[type="checkbox"]:checked'),
      function (cb) {
        return cb.value;
      },
    );
    page = 1;
    draw();
  });
  $('fltClearBtn').addEventListener('click', function () {
    selectedStatuses = [];
    document.querySelectorAll('#approvalFilterMenu input[type="checkbox"]').forEach(function (cb) {
      cb.checked = false;
    });
    $('fdept').value = '';
    syncSelect('fdept');
    page = 1;
    draw();
  });

  document.addEventListener('click', function (e) {
    var remSt = e.target.closest('[data-remove-status]');
    if (remSt) {
      var val = remSt.getAttribute('data-remove-status');
      selectedStatuses = selectedStatuses.filter(function (x) {
        return x !== val;
      });
      document.querySelectorAll('#approvalFilterMenu input[type="checkbox"]').forEach(function (cb) {
        if (cb.value === val) cb.checked = false;
      });
      page = 1;
      draw();
      return;
    }
    if (e.target.closest('[data-remove-dept]')) {
      $('fdept').value = '';
      syncSelect('fdept');
      page = 1;
      draw();
      return;
    }

    var btn = e.target.closest('.btn-approve, .btn-delete, .btn-details');
    if (!btn) return;
    var id =
      btn.getAttribute('data-id') || (btn.closest('tr[data-id]') && btn.closest('tr[data-id]').getAttribute('data-id'));
    if (!id) return;
    if (btn.classList.contains('btn-approve')) openApproveModal(id);
    else if (btn.classList.contains('btn-delete')) deleteById(id);
    else if (btn.classList.contains('btn-details')) openDetails(id);
  });

  approvalTable.addEventListener('nds:selection:change', function (e) {
    selectedIds = (e.detail.items || [])
      .map(function (tr) {
        return tr.getAttribute('data-id');
      })
      .filter(Boolean);
    bulkDeleteBtn.hidden = selectedIds.length === 0;
    bulkDeleteBtn.querySelector('.nds-label').textContent = 'حذف ' + selectedIds.length + ' محدد';
  });

  bulkDeleteBtn.addEventListener('click', function () {
    if (!selectedIds.length) return;
    var count = selectedIds.length;
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف ' + count + ' ملف محدد؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      FILES = FILES.filter(function (f) {
        return selectedIds.indexOf(String(f.id)) === -1;
      });
      keep('qiyas-approvals', FILES);
      selectedIds = [];
      bulkDeleteBtn.hidden = true;
      draw(true);
      toast('success', 'تم الحذف', 'تم حذف ' + count + ' ملف بنجاح');
    });
  });

  $('fq').addEventListener('input', function () {
    page = 1;
    draw();
  });
  $('btnSearchApproval').addEventListener('click', function () {
    page = 1;
    draw();
  });
  $('fdept').addEventListener('change', function () {
    page = 1;
    draw();
  });
  $('rf').addEventListener('reset', function () {
    setTimeout(function () {
      toast('success', 'تم التنظيف', 'تمت إعادة تعيين حقول التقرير');
    }, 0);
  });
  $('pdfPrint').addEventListener('click', function () {
    closeModal('modal-rep');
    setTimeout(function () {
      window.print();
    }, 200);
  });
  $('csv').addEventListener('click', function () {
    var rows = [['رقم المعيار', 'اسم المعيار', 'الإدارة المعنية', 'الوثيقة الداعمة', 'تاريخ الإرسال', 'الحالة']].concat(
      reportRows().map(rep),
    );
    var t = rows
      .map(function (l) {
        return l
          .map(function (v) {
            v = String(v == null ? '' : v);
            if (/^[=+\-@]/.test(v)) v = "'" + v;
            return '"' + v.replace(/"/g, '""') + '"';
          })
          .join(',');
      })
      .join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'qiyas-approval.csv';
    a.click();
    toast('success', 'تم التصدير', 'تم تصدير التقرير بنجاح');
  });

  document.querySelectorAll('.cp-form').forEach(function (form) {
    form.addEventListener('input', clearBox, true);
    form.addEventListener('change', clearBox, true);
  });

  window.addEventListener('load', function () {
    draw(true);
  });
  draw();
});
