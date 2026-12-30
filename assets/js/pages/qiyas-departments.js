document.addEventListener('DOMContentLoaded', function () {
  var $ = function (id) {
    return document.getElementById(id);
  };
  var KEYS = ['agency', 'dept', 'support', 'manager', 'phone', 'rep', 'repPhone', 'mail', 'note'];
  var META = [
    { key: 'no', label: 'الرقم المميز', icon: 'hgi-id' },
    { key: 'agency', label: 'الوكالة', icon: 'hgi-building-03' },
    { key: 'dept', label: 'الإدارة', icon: 'hgi-layers-01' },
    { key: 'support', label: 'الإدارة الداعمة', icon: 'hgi-checkmark-badge-01' },
    { key: 'manager', label: 'مدير الإدارة', icon: 'hgi-user-account' },
    { key: 'phone', label: 'جوال المدير', icon: 'hgi-smart-phone-01' },
    { key: 'rep', label: 'ممثل قياس', icon: 'hgi-shield-01' },
    { key: 'repPhone', label: 'جوال ممثل قياس', icon: 'hgi-call-02' },
    { key: 'mail', label: 'البريد الإلكتروني', icon: 'hgi-mail-01' },
    { key: 'note', label: 'معلومات إضافية', icon: 'hgi-file-edit' },
  ];
  var PL = 'وكالة التخطيط والاستدامة المالية';

  var D = [
    [45, PL, 'الإدارة العامة للدعم المؤسسي', 'الإدارة العامة للحوكمة الرقمية'],
    [44, PL, 'الإدارة العامة لتجربة العميل', 'الإدارة العامة لخدمات بلدي'],
  ].map(function (a, i) {
    return {
      no: a[0],
      agency: a[1],
      dept: a[2],
      support: a[3] || '',
      manager: 'مدير تجريبي ' + (i + 1),
      phone: '050000000' + i,
      rep: 'ممثل تجريبي ' + (i + 1),
      repPhone: '055000000' + i,
      mail: '',
      note: '',
      log: ['بيانات تجريبية'],
    };
  });

  var cur = null;
  var selectedIds = [];
  var deptTableBody = $('deptTableBody');
  var deptTable = $('deptTable');
  var bulkDeleteBtn = $('bulk-delete');

  var RE_PHONE = /^05\d{8}$/;
  var RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function esc(v) {
    return String(v == null || v === '' ? '—' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(type, title, text) {
    if (window.NdsAlert && NdsAlert.toast) NdsAlert.toast(type, title, text);
  }
  function refreshTable() {
    if (window.NDS && NDS.Init) NDS.Init.refresh(deptTableBody);
  }
  function cells(r) {
    return [r.no, r.agency, r.dept, r.support, r.manager, r.phone, r.rep, r.repPhone];
  }
  function reportRows() {
    return D.filter(function (r) {
      return KEYS.every(function (k) {
        var f = $('r_' + k);
        return !f || String(r[k] || '').indexOf(f.value.trim()) > -1;
      });
    });
  }

  var views = {
    list: {
      el: 'deptListSection',
      actions: 'actionsList',
      title: 'الإدارات المعنية',
      sub: 'إدارة الإدارات المعنية وممثلي قياس وبيانات التواصل الخاصة ببوابة الحلول الذكية',
      crumb: '',
    },
    add: {
      el: 'addDeptFormSection',
      actions: null,
      title: 'إضافة إدارة معنية',
      sub: 'إدخال بيانات الإدارة المعنية وممثل قياس',
      crumb: 'إضافة إدارة معنية',
    },
    edit: {
      el: 'editDeptFormSection',
      actions: null,
      title: 'تعديل الإدارة',
      sub: 'تحديث بيانات الإدارة المعنية وممثل قياس',
      crumb: 'تعديل الإدارة',
    },
    details: {
      el: 'deptDetailsSection',
      actions: 'actionsDetails',
      title: 'تفاصيل الإدارة',
      sub: 'عرض تفاصيل الإدارة المعنية وسجل العمليات',
      crumb: 'تفاصيل الإدارة',
    },
  };

  function renderBreadcrumb(current) {
    var h = '<li><a href="main.html">الرئيسية</a></li><li><a href="qiyas-dashboard.html">متابعة متطلبات قياس</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">الإدارات المعنية</li>';
    else
      h +=
        '<li><a href="qiyas-departments.html" data-crumb-list>الإدارات المعنية</a></li><li class="nds-truncate" aria-current="page">' +
        esc(current) +
        '</li>';
    $('pageBreadcrumb').innerHTML = h;
  }

  $('pageBreadcrumb').addEventListener('click', function (e) {
    if (e.target.closest('[data-crumb-list]')) {
      e.preventDefault();
      showMainList();
    }
  });

  function clearStatuses() {
    if (!(window.NDS && NDS.Forms)) return;
    document.querySelectorAll('.cp-form .nds-form-container[data-status="error"]').forEach(function (box) {
      NDS.Forms.clearStatus(box);
    });
  }

  function showView(name) {
    var v = views[name];
    Object.keys(views).forEach(function (k) {
      $(views[k].el).hidden = k !== name;
      if (views[k].actions) $(views[k].actions).hidden = k !== name;
    });
    $('pageHeaderTitle').textContent = v.title;
    $('pageSubtitle').textContent = v.sub;
    renderBreadcrumb(v.crumb);
    clearStatuses();
    window.scrollTo(0, 0);
  }

  function showMainList() {
    showView('list');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }

  function syncAgencySelect() {
    var sel = $('fa');
    var prev = sel.value;
    var agencies = D.map(function (r) {
      return r.agency;
    }).filter(function (v, i, a) {
      return v && a.indexOf(v) === i;
    });
    sel.innerHTML =
      '<option value="">كل الوكالات</option>' +
      agencies
        .map(function (a) {
          return '<option value="' + esc(a) + '"' + (a === prev ? ' selected' : '') + '>' + esc(a) + '</option>';
        })
        .join('');
    if (window.cpEnhanceSelects) cpEnhanceSelects(sel.parentElement);
  }

  function rowHtml(r) {
    return (
      '<tr class="nds-page-item" data-id="' +
      r.no +
      '">' +
      '<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
      '<td class="num">' +
      esc(r.no) +
      '</td>' +
      '<td>' +
      esc(r.agency) +
      '</td>' +
      '<td>' +
      esc(r.dept) +
      '</td>' +
      '<td>' +
      esc(r.support) +
      '</td>' +
      '<td>' +
      esc(r.manager) +
      '</td>' +
      '<td class="num">' +
      esc(r.phone) +
      '</td>' +
      '<td>' +
      esc(r.rep) +
      '</td>' +
      '<td class="num">' +
      esc(r.repPhone) +
      '</td>' +
      '<td class="actions-column">' +
      '<div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="detail-' +
      r.no +
      '" aria-expanded="false"><i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i></button>' +
      '<div class="nds-dropmenu" data-portal>' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" title="الإجراءات" aria-label="إجراءات السجل"><i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i></button>' +
      '<div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">' +
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item btn-edit" data-a="edit" data-id="' +
      r.no +
      '"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>' +
      '<hr class="nds-divider">' +
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item nds-destructive btn-delete" data-a="delete" data-id="' +
      r.no +
      '"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>' +
      '</div></div>' +
      '</div>' +
      '</div>' +
      '</td>' +
      '</tr>' +
      '<tr id="detail-' +
      r.no +
      '" class="nds-sub" hidden>' +
      '<td colspan="10">' +
      '<div class="nds-toolbar">' +
      '<div class="nds-bar-start"><span class="nds-bar-text">البيانات التفصيلية للإدارة: ' +
      esc(r.dept) +
      '</span></div>' +
      '<div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white btn-details" data-a="details" data-id="' +
      r.no +
      '"><span class="nds-label">عرض المزيد</span></button></div>' +
      '</div>' +
      '<table class="nds-table nds-compact">' +
      '<thead><tr><th>الرقم</th><th>الوكالة</th><th>الإدارة الداعمة</th><th>البريد الإلكتروني</th><th>معلومات إضافية</th></tr></thead>' +
      '<tbody><tr><td>' +
      esc(r.no) +
      '</td><td>' +
      esc(r.agency) +
      '</td><td>' +
      esc(r.support) +
      '</td><td>' +
      esc(r.mail) +
      '</td><td>' +
      esc(r.note) +
      '</td></tr></tbody>' +
      '</table>' +
      '</td>' +
      '</tr>'
    );
  }

  function draw() {
    syncAgencySelect();
    var q = $('fq').value.trim();
    var ag = $('fa').value.trim();
    var list = D.filter(function (r) {
      return (
        (!ag || r.agency === ag) && (!q || (r.agency + ' ' + r.dept + ' ' + r.manager + ' ' + r.rep).indexOf(q) > -1)
      );
    });
    deptTableBody.innerHTML = list.map(rowHtml).join('');
    $('empty').hidden = list.length > 0;
    refreshTable();
  }

  function openReportsModal() {
    var modal = $('modal-rep');
    if (!modal) return;
    if (window.NDS && NDS.Modal && typeof NDS.Modal.open === 'function') NDS.Modal.open(modal);
    else {
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
    }
  }

  function closeReportsModal() {
    var modal = $('modal-rep');
    if (!modal) return;
    if (window.NDS && NDS.Modal && typeof NDS.Modal.close === 'function') NDS.Modal.close(modal);
    else {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function openDetails(id) {
    cur = D.find(function (r) {
      return String(r.no) === String(id);
    });
    if (!cur) return;

    $('detail').innerHTML = META.map(function (m) {
      var val = cur[m.key];
      var cls = m.key === 'no' || m.key === 'phone' || m.key === 'repPhone' ? ' class="num"' : '';
      return (
        '<div class="nds-definition-item">' +
        '<dt><i class="hgi hgi-stroke ' +
        m.icon +
        '" aria-hidden="true"></i><span class="nds-label">' +
        m.label +
        '</span></dt>' +
        '<dd' +
        cls +
        '>' +
        esc(val) +
        '</dd>' +
        '</div>'
      );
    }).join('');

    $('log').innerHTML = (cur.log || [])
      .map(function (l, idx) {
        return '<tr><td>' + (idx + 1) + '</td><td>' + esc(l) + '</td></tr>';
      })
      .join('');

    var t2 = $('auditLogToggle');
    if (t2 && t2.getAttribute('aria-expanded') === 'true') t2.click();

    showView('details');
  }

  function openEdit(id) {
    var rec = D.find(function (r) {
      return String(r.no) === String(id);
    });
    if (!rec) return;
    cur = rec;
    KEYS.forEach(function (k) {
      var el = $('edit_' + k);
      if (el) el.value = rec[k] || '';
    });
    showView('edit');
  }

  function deleteById(id) {
    var idx = D.findIndex(function (r) {
      return String(r.no) === String(id);
    });
    if (idx === -1) return;
    var item = D[idx];
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف الإدارة («' + item.dept + '»)؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      D.splice(idx, 1);
      if (cur && cur.no === item.no) cur = null;
      draw();
      showMainList();
      toast('success', 'تم الحذف', 'تم حذف الإدارة بنجاح');
    });
  }

  function validateDeptForm(prefix) {
    var g = function (k) {
      return $(prefix ? prefix + '_' + k : k);
    };
    var rules = [
      { k: 'agency', required: true, msg: 'الرجاء كتابة الوكالة' },
      { k: 'dept', required: true, msg: 'الرجاء كتابة الإدارة' },
      { k: 'manager', required: true, msg: 'الرجاء كتابة مدير الإدارة' },
      {
        k: 'phone',
        required: true,
        msg: 'الرجاء كتابة جوال المدير',
        re: RE_PHONE,
        bad: 'صيغة الجوال يجب أن تكون 05XXXXXXXX',
      },
      { k: 'repPhone', required: false, re: RE_PHONE, bad: 'صيغة جوال ممثل قياس يجب أن تكون 05XXXXXXXX' },
      { k: 'mail', required: false, re: RE_EMAIL, bad: 'صيغة البريد الإلكتروني غير صحيحة' },
    ];
    var first = null;
    rules.forEach(function (r) {
      var el = g(r.k);
      if (!el) return;
      var box = el.closest('.nds-form-container');
      if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
      var val = (el.value || '').trim();
      var errMsg = '';
      if (r.required && !val) errMsg = r.msg;
      else if (val && r.re && !r.re.test(val)) errMsg = r.bad;
      if (errMsg) {
        if (box && window.NDS && NDS.Forms) NDS.Forms.setStatus({ element: box, status: 'error', message: errMsg });
        first = first || box;
      }
    });
    if (first) {
      toast('error', 'تنبيه', 'يرجى مراجعة الحقول المطلوبة');
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  }

  $('btnShowReports').addEventListener('click', openReportsModal);
  $('btnShowAddDept').addEventListener('click', function () {
    $('addDeptForm').reset();
    showView('add');
  });
  document.querySelectorAll('#modal-rep [data-modal-close], #modal-rep .nds-modal-close').forEach(function (btn) {
    btn.addEventListener('click', closeReportsModal);
  });
  document.querySelectorAll('.btn-cancel-action').forEach(function (btn) {
    btn.addEventListener('click', showMainList);
  });

  $('btnDetailsEdit').addEventListener('click', function () {
    if (cur) openEdit(cur.no);
  });
  $('btnDetailsPrint').addEventListener('click', function () {
    window.print();
  });
  $('btnDetailsDelete').addEventListener('click', function () {
    if (cur) deleteById(cur.no);
  });

  deptTable.addEventListener('nds:selection:change', function (e) {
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
      text: 'هل أنت متأكد من حذف ' + count + ' إدارة محددة؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      D = D.filter(function (r) {
        return selectedIds.indexOf(String(r.no)) === -1;
      });
      selectedIds = [];
      bulkDeleteBtn.hidden = true;
      draw();
      toast('success', 'تم الحذف', 'تم حذف ' + count + ' إدارة بنجاح');
    });
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.btn-edit, .btn-delete, .btn-details');
    if (!btn) return;
    var id = btn.getAttribute('data-id');
    if (!id) {
      var tr = btn.closest('tr[data-id]');
      if (tr) id = tr.getAttribute('data-id');
    }
    if (!id) return;

    var menu = btn.closest('.nds-dropmenu-menu');
    if (menu) {
      menu.hidden = true;
      var trigger = document.querySelector('[aria-controls="' + menu.id + '"]');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }

    if (btn.classList.contains('btn-edit')) openEdit(id);
    else if (btn.classList.contains('btn-delete')) deleteById(id);
    else if (btn.classList.contains('btn-details')) openDetails(id);
  });

  $('fq').addEventListener('input', draw);
  $('filterApply').addEventListener('click', draw);
  $('filterReset').addEventListener('click', function () {
    $('fa').value = '';
    if (window.cpEnhanceSelects) cpEnhanceSelects($('fa').parentElement);
    draw();
  });

  $('clear').addEventListener('click', function () {
    $('rf')
      .querySelectorAll('input')
      .forEach(function (i) {
        i.value = '';
      });
    toast('success', 'تم التنظيف', 'تمت إعادة تعيين حقول التقرير');
  });
  $('pdfPrint').addEventListener('click', function () {
    window.print();
  });

  $('csv').addEventListener('click', function () {
    var header = [
      'الرقم',
      'الوكالة',
      'الإدارة',
      'الإدارة الداعمة',
      'مدير الإدارة',
      'جوال المدير',
      'ممثل قياس',
      'جوال الممثل',
    ];
    var rows = [header].concat(reportRows().map(cells));
    var csv = rows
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
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'qiyas-departments.csv';
    a.click();
  });

  $('addDeptForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validateDeptForm('')) return;
    var nextNo =
      Math.max.apply(
        null,
        [0].concat(
          D.map(function (x) {
            return x.no;
          }),
        ),
      ) + 1;
    var rec = { no: nextNo, log: ['إضافة الإدارة'] };
    KEYS.forEach(function (k) {
      rec[k] = $(k).value.trim();
    });
    D.unshift(rec);
    draw();
    showMainList();
    toast('success', 'تم الحفظ', 'تمت إضافة الإدارة المعنية بنجاح');
  });

  $('editDeptForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!cur || !validateDeptForm('edit')) return;
    KEYS.forEach(function (k) {
      cur[k] = $('edit_' + k).value.trim();
    });
    cur.log = cur.log || [];
    cur.log.push('تعديل البيانات');
    draw();
    openDetails(cur.no);
    toast('success', 'تم التحديث', 'تم تحديث بيانات الإدارة بنجاح');
  });

  document.querySelectorAll('.cp-form').forEach(function (form) {
    function clearBox(e) {
      var box = e.target.closest && e.target.closest('.nds-form-container[data-status="error"]');
      if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
    }
    form.addEventListener('input', clearBox, true);
    form.addEventListener('change', clearBox, true);
  });

  draw();
});
