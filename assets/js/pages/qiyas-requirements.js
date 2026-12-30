document.addEventListener('DOMContentLoaded', function () {
  var $ = function (id) {
    return document.getElementById(id);
  };
  var DT = 'وكالة التحول الرقمي',
    PL = 'وكالة التخطيط والاستدامة المالية',
    HR = 'وكالة رأس المال البشري';
  var KEYS = ['agency', 'dept', 'deptNo', 'main', 'mainNo', 'view', 'sub', 'subNo', 'req', 'proof', 'shared'];
  var META = [
    { key: 'id', label: 'الرقم المميز', icon: 'hgi-id' },
    { key: 'agency', label: 'الوكالة', icon: 'hgi-building-03' },
    { key: 'dept', label: 'الإدارة', icon: 'hgi-layers-01' },
    { key: 'deptNo', label: 'رقم الإدارة', icon: 'hgi-layers-01' },
    { key: 'main', label: 'اسم المعيار الأساسي', icon: 'hgi-checkmark-badge-01' },
    { key: 'mainNo', label: 'رقم المعيار الأساسي', icon: 'hgi-file-01' },
    { key: 'view', label: 'المنظور', icon: 'hgi-eye' },
    { key: 'sub', label: 'اسم المعيار الفرعي', icon: 'hgi-list-view' },
    { key: 'subNo', label: 'رقم المعيار الفرعي', icon: 'hgi-file-02' },
    { key: 'req', label: 'متطلبات المعيار', icon: 'hgi-file-edit' },
    { key: 'proof', label: 'مستند الإثبات', icon: 'hgi-file-01' },
    { key: 'shared', label: 'مشترك/غير مشترك', icon: 'hgi-user-group' },
  ];

  function esc(v) {
    return String(v == null || v === '' ? '—' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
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

  function statusBadgeHtml(st) {
    var tone = 'nds-neutral';
    if (st === 'التزام') tone = 'nds-success';
    else if (st === 'التزام جزئي') tone = 'nds-info';
    else if (st === 'عدم التزام') tone = 'nds-warning';
    return '<span class="nds-badge ' + tone + '">' + esc(st) + '</span>';
  }

  var FILES = load(
    'qiyas-files',
    [
      [26, '5.13.6', 'توحيد ودمج منصات الجهة', DT, 'تقرير دمج المنصات', 1],
      [27, '5.13.5', 'حوكمة وتسجيل المنصات الحكومية الرقمية', DT, 'تقرير منصة نسيج', 0],
    ].map(function (a) {
      return {
        id: a[0],
        no: a[1],
        std: a[2],
        dept: a[3],
        name: a[4],
        desc: a[4],
        st: ['قيد المراجعة', 'التزام', 'التزام جزئي', 'عدم التزام'][a[5]],
        date: '2026-01-' + (40 - a[0]),
        note: a[5] > 1 ? 'ملاحظة تجريبية' : '',
        log: ['تم إرسال الملف'],
      };
    }),
  );

  var D = load(
    'qiyas-stds',
    [
      [
        22,
        '5.13.6',
        'توحيد ودمج منصات الجهة',
        DT,
        '29',
        'إرفاق ما يثبت موافقة هيئة الحكومة الرقمية على تقرير حالة تقدم أعمال دمج المنصات',
        'دمج المنصات',
      ],
      [
        19,
        '5.13.5',
        'حوكمة وتسجيل المنصات الحكومية الرقمية',
        DT,
        '29',
        'إرفاق تقرير يثبت تسجيل منصات الجهة القائمة',
        'تقرير إثبات رفع الطلبات',
      ],
    ].map(function (a) {
      return {
        id: a[0],
        mainNo: a[1],
        subNo: a[1],
        main: a[2],
        sub: a[2],
        agency: a[3],
        dept: 'إدارة رقم ' + a[4],
        deptNo: a[4],
        view: a[3] === DT ? 'منصات الحكومة الشاملة' : 'العمليات والتشغيل',
        req: a[5],
        proof: a[6],
        shared: '',
        replies: [],
        log: ['بيانات تجريبية'],
      };
    }),
  );

  var cur = null;
  var selectedIds = [];
  var reqTableBody = $('reqTableBody');
  var reqTable = $('reqTable');
  var bulkDeleteBtn = $('bulk-delete');

  function refreshTable() {
    if (window.NDS && NDS.Init) NDS.Init.refresh(reqTableBody);
  }
  function filesOf(s) {
    return FILES.filter(function (f) {
      return f.no === s.subNo;
    });
  }
  function level(s) {
    var f = filesOf(s);
    if (!f.length) return 'قيد المراجعة';
    return ['قيد المراجعة', 'عدم التزام', 'التزام جزئي', 'التزام'].find(function (x) {
      return f.some(function (y) {
        return y.st === x;
      });
    });
  }
  function rep(s) {
    return [s.subNo, s.sub, s.agency, s.dept, level(s), s.approved ? 'معتمد' : 'غير معتمد'];
  }
  function reportRows() {
    var v = function (k) {
      return $('r_' + k).value.trim();
    };
    return D.filter(function (s) {
      return (
        (!v('agency') || s.agency === v('agency')) &&
        s.dept.indexOf(v('dept')) > -1 &&
        (s.main + s.sub).indexOf(v('main')) > -1 &&
        s.req.indexOf(v('req')) > -1 &&
        (!v('level') || level(s) === v('level')) &&
        (!v('appr') || (v('appr') === 'معتمد') === !!s.approved)
      );
    });
  }

  var views = {
    list: {
      el: 'reqListSection',
      actions: 'actionsList',
      title: 'المعايير والمتطلبات',
      sub: 'متابعة معايير قياس الحوكمة الرقمية والوثائق الداعمة وردود الإدارات',
      crumb: '',
    },
    add: {
      el: 'addReqFormSection',
      actions: null,
      title: 'إضافة معيار',
      sub: 'إدخال بيانات معيار قياس جديد ومتطلباته',
      crumb: 'إضافة معيار',
    },
    edit: {
      el: 'editReqFormSection',
      actions: null,
      title: 'تعديل المعيار',
      sub: 'تحديث بيانات المعيار ومتطلباته',
      crumb: 'تعديل المعيار',
    },
    details: {
      el: 'reqDetailsSection',
      actions: 'actionsDetails',
      title: 'تفاصيل المعيار',
      sub: 'عرض تفاصيل المعيار والملفات الداعمة ورد الإدارة وسجل العمليات',
      crumb: 'تفاصيل المعيار',
    },
  };

  function renderBreadcrumb(current) {
    var h = '<li><a href="main.html">الرئيسية</a></li><li><a href="qiyas-dashboard.html">متابعة متطلبات قياس</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">المعايير والمتطلبات</li>';
    else
      h +=
        '<li><a href="qiyas-requirements.html" data-crumb-list>المعايير والمتطلبات</a></li><li class="nds-truncate" aria-current="page">' +
        esc(current) +
        '</li>';
    $('pageBreadcrumb').innerHTML = h;
  }

  $('pageBreadcrumb').addEventListener('click', function (e) {
    if (e.target.closest('[data-crumb-list]')) {
      e.preventDefault();
      showView('list');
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

  function rowHtml(s) {
    return (
      '<tr class="nds-page-item" data-id="' +
      s.id +
      '">' +
      '<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
      '<td class="num">' +
      esc(s.id) +
      '</td>' +
      '<td class="num">' +
      esc(s.subNo) +
      '</td>' +
      '<td>' +
      esc(s.view) +
      '</td>' +
      '<td>' +
      esc(s.main) +
      '</td>' +
      '<td>' +
      esc(s.agency + ' - ' + s.dept) +
      '</td>' +
      '<td class="q-long">' +
      esc(s.req) +
      '</td>' +
      '<td>' +
      esc(s.proof) +
      '</td>' +
      '<td>' +
      esc(s.shared) +
      '</td>' +
      '<td class="actions-column">' +
      '<div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="detail-' +
      s.id +
      '" aria-expanded="false"><i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i></button>' +
      '<div class="nds-dropmenu" data-portal>' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" title="الإجراءات" aria-label="إجراءات السجل"><i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i></button>' +
      '<div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">' +
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item btn-edit" data-id="' +
      s.id +
      '"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>' +
      '<hr class="nds-divider">' +
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item nds-destructive btn-delete" data-id="' +
      s.id +
      '"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>' +
      '</div></div>' +
      '</div>' +
      '</div>' +
      '</td>' +
      '</tr>' +
      '<tr id="detail-' +
      s.id +
      '" class="nds-sub" hidden>' +
      '<td colspan="10">' +
      '<div class="nds-toolbar">' +
      '<div class="nds-bar-start"><span class="nds-bar-text">تفاصيل المعيار: ' +
      esc(s.sub) +
      '</span></div>' +
      '<div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white btn-details" data-id="' +
      s.id +
      '"><span class="nds-label">عرض المزيد</span></button></div>' +
      '</div>' +
      '<table class="nds-table nds-compact">' +
      '<thead><tr><th>الرقم المميز</th><th>المعيار الأساسي</th><th>الوكالة</th><th>الإدارة</th><th>مستند الإثبات</th></tr></thead>' +
      '<tbody><tr><td>' +
      esc(s.id) +
      '</td><td>' +
      esc(s.main) +
      '</td><td>' +
      esc(s.agency) +
      '</td><td>' +
      esc(s.dept) +
      '</td><td>' +
      esc(s.proof) +
      '</td></tr></tbody>' +
      '</table>' +
      '</td>' +
      '</tr>'
    );
  }

  function draw() {
    var q = $('fq').value.trim();
    var a = $('fa').value;
    var list = D.filter(function (s) {
      return (!a || s.agency === a) && (!q || (s.subNo + ' ' + s.sub + ' ' + s.dept + ' ' + s.agency).indexOf(q) > -1);
    });
    reqTableBody.innerHTML = list.map(rowHtml).join('');
    $('empty').hidden = list.length > 0;
    refreshTable();
  }

  function collapseAccordion(btnId) {
    var btn = $(btnId);
    if (btn && btn.getAttribute('aria-expanded') === 'true') btn.click();
  }

  function openDetails(id) {
    cur = D.find(function (s) {
      return String(s.id) === String(id);
    });
    if (!cur) return;

    $('detail').innerHTML = META.map(function (m) {
      var cls = m.key === 'id' || m.key === 'deptNo' || m.key === 'mainNo' || m.key === 'subNo' ? ' class="num"' : '';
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
        esc(cur[m.key]) +
        '</dd>' +
        '</div>'
      );
    }).join('');

    var fs = filesOf(cur);
    $('fileRows').innerHTML = fs.length
      ? fs
          .map(function (f) {
            return (
              '<tr>' +
              '<td>' +
              esc(f.name) +
              '</td>' +
              '<td>' +
              statusBadgeHtml(f.st) +
              '</td>' +
              '<td><button type="button" class="nds-btn nds-secondary-outline nds-destructive nds-sm btn-file-del" data-file="' +
              f.id +
              '"><span class="nds-label">حذف</span></button></td>' +
              '</tr>'
            );
          })
          .join('')
      : '<tr><td colspan="3">لم ترفق ملفات بعد. استخدم «اتخاذ إجراء» لإرفاقها.</td></tr>';

    $('replyRows').innerHTML = (cur.replies || []).length
      ? cur.replies
          .map(function (r) {
            return '<tr><td class="num">' + esc(r.d) + '</td><td>' + esc(r.t) + '</td><td>غلا الدوسري</td></tr>';
          })
          .join('')
      : '<tr><td colspan="3">لا يوجد رد بعد</td></tr>';

    $('log').innerHTML = (cur.log || [])
      .map(function (l, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + esc(l) + '</td></tr>';
      })
      .join('');

    collapseAccordion('filesAccordionToggle');
    collapseAccordion('repliesAccordionToggle');
    collapseAccordion('auditLogToggle');

    showView('details');
  }

  function openEdit(id) {
    var rec = D.find(function (s) {
      return String(s.id) === String(id);
    });
    if (!rec) return;
    cur = rec;
    KEYS.forEach(function (k) {
      var el = $('edit_' + k);
      if (!el) return;
      el.value = rec[k] || '';
      if (el.tagName === 'SELECT') syncSelect('edit_' + k);
    });
    showView('edit');
  }

  function deleteById(id) {
    var idx = D.findIndex(function (s) {
      return String(s.id) === String(id);
    });
    if (idx === -1) return;
    var item = D[idx];
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف المعيار («' + item.sub + '»)؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      D.splice(idx, 1);
      keep('qiyas-stds', D);
      if (cur && cur.id === item.id) cur = null;
      draw();
      showView('list');
      toast('success', 'تم الحذف', 'تم حذف المعيار بنجاح');
    });
  }

  function validateReqForm(prefix) {
    var g = function (k) {
      return $(prefix ? prefix + '_' + k : k);
    };
    var reqKeys = ['agency', 'dept', 'main', 'mainNo', 'view', 'sub', 'subNo', 'req'];
    var first = null;
    reqKeys.forEach(function (k) {
      var el = g(k);
      if (!el) return;
      var box = el.closest('.nds-form-container');
      if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
      if (!(el.value || '').trim()) {
        if (box && window.NDS && NDS.Forms)
          NDS.Forms.setStatus({ element: box, status: 'error', message: 'هذا الحقل إلزامي' });
        first = first || box;
      }
    });
    if (first) {
      toast('error', 'تنبيه', 'يرجى إكمال الحقول الإلزامية.');
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  }

  function openModal(id) {
    var modal = $(id);
    if (!modal) return;
    if (window.NDS && NDS.Modal && typeof NDS.Modal.open === 'function') NDS.Modal.open(modal);
    else {
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
    }
  }
  function closeModal(id) {
    var modal = $(id);
    if (!modal) return;
    if (window.NDS && NDS.Modal && typeof NDS.Modal.close === 'function') NDS.Modal.close(modal);
    else {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  /* ---------- NDS File Upload (#modal-action) ---------- */
  var actionFiles = [];
  var MAX_ACTION_FILE_SIZE = 3 * 1024 * 1024;
  var ALLOWED_ACTION_EXT = /\.(png|jpe?g|heic|pdf)$/i;

  function renderActionFiles() {
    var listEl = $('actionFileList');
    var prevBtn = $('files_prev');
    var remBtn = $('files_rem');
    if (!listEl) return;

    if (!actionFiles.length) {
      listEl.innerHTML = '';
      if (prevBtn) prevBtn.hidden = true;
      if (remBtn) remBtn.hidden = true;
      return;
    }

    listEl.innerHTML = actionFiles
      .map(function (item, idx) {
        return (
          '<div class="nds-file-item">' +
          '<span class="nds-label">' +
          esc(item.name) +
          '</span>' +
          '<button type="button" class="nds-btn nds-subtle nds-sm nds-destructive action-file-remove" data-idx="' +
          idx +
          '" aria-label="إزالة الملف">حذف</button>' +
          '</div>'
        );
      })
      .join('');

    var firstImg = actionFiles.find(function (x) {
      return !!x.previewUrl;
    });
    if (prevBtn) prevBtn.hidden = !firstImg;
    if (remBtn) remBtn.hidden = false;
  }

  function resetActionFiles() {
    actionFiles = [];
    var input = $('files');
    if (input) input.value = '';
    var box = $('actionFileUpload');
    if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
    renderActionFiles();
  }

  function readActionPreview(file) {
    return new Promise(function (resolve) {
      if (!/^image\//i.test(file.type) || /heic/i.test(file.name)) return resolve('');
      var fr = new FileReader();
      fr.onerror = function () {
        resolve('');
      };
      fr.onload = function () {
        resolve(fr.result || '');
      };
      fr.readAsDataURL(file);
    });
  }

  $('actionBrowseBtn').addEventListener('click', function () {
    var input = $('files');
    if (input) input.click();
  });

  $('files').addEventListener('change', function () {
    var picked = [].slice.call(this.files || []);
    if (!picked.length) return;

    var box = $('actionFileUpload');
    var rejected = [];
    var valid = [];

    picked.forEach(function (file) {
      if (!ALLOWED_ACTION_EXT.test(file.name) || file.size > MAX_ACTION_FILE_SIZE) rejected.push(file.name);
      else valid.push(file);
    });

    if (rejected.length) {
      var msg = 'تم استبعاد ملفات غير مدعومة أو تتجاوز 3 ميغا: ' + rejected.join('، ');
      if (box && window.NDS && NDS.Forms) NDS.Forms.setStatus({ element: box, status: 'error', message: msg });
      toast('error', 'تنبيه', msg);
    } else if (box && window.NDS && NDS.Forms) {
      NDS.Forms.clearStatus(box);
    }

    Promise.all(
      valid.map(function (file) {
        return readActionPreview(file).then(function (previewUrl) {
          return { file: file, name: file.name, previewUrl: previewUrl };
        });
      }),
    ).then(function (items) {
      actionFiles = actionFiles.concat(items);
      renderActionFiles();
    });

    this.value = '';
  });

  $('actionFileList').addEventListener('click', function (e) {
    var btn = e.target.closest('.action-file-remove');
    if (!btn) return;
    var idx = Number(btn.getAttribute('data-idx'));
    if (!Number.isNaN(idx)) {
      actionFiles.splice(idx, 1);
      renderActionFiles();
    }
  });

  $('files_prev').addEventListener('click', function () {
    var firstImg = actionFiles.find(function (x) {
      return !!x.previewUrl;
    });
    if (!firstImg) return;
    $('imgDialogTitle').textContent = firstImg.name;
    $('imgDialogBody').innerHTML =
      '<img src="' + esc(firstImg.previewUrl) + '" alt="' + esc(firstImg.name) + '" style="max-width:100%">';
    openModal('modal-img');
  });

  $('files_rem').addEventListener('click', resetActionFiles);

  document.querySelectorAll('#modal-img [data-modal-close], #modal-img .nds-modal-close').forEach(function (b) {
    b.addEventListener('click', function () {
      closeModal('modal-img');
    });
  });

  $('btnShowReports').addEventListener('click', function () {
    openModal('modal-rep');
  });
  document.querySelectorAll('#modal-rep [data-modal-close], #modal-rep .nds-modal-close').forEach(function (b) {
    b.addEventListener('click', function () {
      closeModal('modal-rep');
    });
  });

  $('btnActionToggle').addEventListener('click', function () {
    $('reply').value = '';
    resetActionFiles();
    openModal('modal-action');
  });
  document.querySelectorAll('#modal-action [data-modal-close], #modal-action .nds-modal-close').forEach(function (b) {
    b.addEventListener('click', function () {
      closeModal('modal-action');
    });
  });

  $('btnShowAddReq').addEventListener('click', function () {
    $('addReqForm').reset();
    ['agency', 'shared'].forEach(syncSelect);
    showView('add');
  });
  document.querySelectorAll('.btn-cancel-action').forEach(function (b) {
    b.addEventListener('click', function () {
      showView('list');
    });
  });

  $('btnDetailsEdit').addEventListener('click', function () {
    if (cur) openEdit(cur.id);
  });
  $('btnDetailsPrint').addEventListener('click', function () {
    window.print();
  });
  $('btnDetailsDelete').addEventListener('click', function () {
    if (cur) deleteById(cur.id);
  });

  $('run').addEventListener('click', function () {
    var t = $('reply').value.trim();
    if (!t && !actionFiles.length) {
      $('reply').focus();
      return;
    }
    cur.replies = cur.replies || [];
    cur.log = cur.log || [];
    if (t) {
      cur.replies.push({ d: today(), t: t });
      cur.log.push(today() + ' — إضافة رد');
    }
    actionFiles.forEach(function (item) {
      var nextId =
        Math.max.apply(
          null,
          [25].concat(
            FILES.map(function (x) {
              return x.id;
            }),
          ),
        ) + 1;
      FILES.unshift({
        id: nextId,
        no: cur.subNo,
        std: cur.sub,
        dept: cur.agency,
        name: item.name,
        desc: t || item.name,
        st: 'قيد المراجعة',
        date: today(),
        note: '',
        log: ['تم إرسال الملف'],
      });
      cur.log.push(today() + ' — إرفاق ملف: ' + item.name);
    });
    keep('qiyas-files', FILES);
    keep('qiyas-stds', D);
    $('reply').value = '';
    resetActionFiles();
    closeModal('modal-action');
    openDetails(cur.id);
    toast('success', 'تم التنفيذ', 'تم تحديث الرد والملفات بنجاح');
  });

  reqTable.addEventListener('nds:selection:change', function (e) {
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
      text: 'هل أنت متأكد من حذف ' + count + ' معيار محدد؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      D = D.filter(function (s) {
        return selectedIds.indexOf(String(s.id)) === -1;
      });
      keep('qiyas-stds', D);
      selectedIds = [];
      bulkDeleteBtn.hidden = true;
      draw();
      toast('success', 'تم الحذف', 'تم حذف ' + count + ' معيار بنجاح');
    });
  });

  document.addEventListener('click', function (e) {
    var fileDel = e.target.closest('.btn-file-del');
    if (fileDel) {
      var fid = fileDel.getAttribute('data-file');
      NdsAlert.confirm({
        title: 'تأكيد الحذف',
        text: 'هل أنت متأكد من حذف الملف المرفق؟',
        danger: true,
        icon: 'hgi-delete-02',
        confirmText: 'حذف',
        cancelText: 'إلغاء',
      }).then(function (ok) {
        if (!ok) return;
        FILES = FILES.filter(function (f) {
          return String(f.id) !== String(fid);
        });
        keep('qiyas-files', FILES);
        openDetails(cur.id);
        toast('success', 'تم الحذف', 'تم حذف الملف بنجاح');
      });
      return;
    }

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
    syncSelect('fa');
    draw();
  });

  $('clear').addEventListener('click', function () {
    $('rf')
      .querySelectorAll('input,select')
      .forEach(function (i) {
        i.value = '';
        if (i.tagName === 'SELECT') i.dispatchEvent(new Event('change', { bubbles: true }));
      });
    toast('success', 'تم التنظيف', 'تمت إعادة تعيين حقول التقرير');
  });
  $('pdfPrint').addEventListener('click', function () {
    window.print();
  });
  $('csv').addEventListener('click', function () {
    var rows = [['رقم المعيار', 'المعيار', 'الوكالة', 'الإدارة', 'مدى الالتزام', 'حالة الاعتماد']].concat(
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
    a.download = 'qiyas-standards.csv';
    a.click();
  });

  $('addReqForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validateReqForm('')) return;
    var nextId =
      Math.max.apply(
        null,
        [0].concat(
          D.map(function (x) {
            return x.id;
          }),
        ),
      ) + 1;
    var rec = { id: nextId, replies: [], log: [today() + ' — إضافة المعيار'] };
    KEYS.forEach(function (k) {
      rec[k] = $(k).value.trim();
    });
    D.unshift(rec);
    keep('qiyas-stds', D);
    draw();
    showView('list');
    toast('success', 'تم الحفظ', 'تمت إضافة المعيار بنجاح');
  });

  $('editReqForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!cur || !validateReqForm('edit')) return;
    KEYS.forEach(function (k) {
      cur[k] = $('edit_' + k).value.trim();
    });
    cur.log = cur.log || [];
    cur.log.push(today() + ' — تعديل المعيار');
    keep('qiyas-stds', D);
    draw();
    openDetails(cur.id);
    toast('success', 'تم التحديث', 'تم تحديث بيانات المعيار بنجاح');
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
