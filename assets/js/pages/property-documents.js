document.addEventListener('DOMContentLoaded', function () {
  var $ = function (id) {
    return document.getElementById(id);
  };

  var META = [
    { key: 'id', label: 'الرقم المميز', icon: 'hgi-id' },
    { key: 'date', label: 'تاريخ الإضافة', icon: 'hgi-calendar-03' },
    { key: 'name', label: 'الاسم', icon: 'hgi-user' },
    { key: 'nationalId', label: 'رقم الهوية', icon: 'hgi-identity-card' },
    { key: 'phone', label: 'رقم الجوال', icon: 'hgi-call' },
    { key: 'email', label: 'البريد الإلكتروني', icon: 'hgi-mail-01' },
    { key: 'applicantRole', label: 'صفة مقدم الطلب', icon: 'hgi-user-check-01' },
    { key: 'noticeNo', label: 'رقم الإشعار التابع للحدود', icon: 'hgi-file-01' },
    { key: 'zoneCode', label: 'رمز المنطقة', icon: 'hgi-location-01' },
    { key: 'district', label: 'الحي', icon: 'hgi-map-pinpoint-01' },
    { key: 'type', label: 'نوع العقار', icon: 'hgi-building-03' },
    { key: 'area', label: 'مساحة العقار (م²)', icon: 'hgi-ruler' },
    { key: 'buildDate', label: 'تاريخ البناء', icon: 'hgi-calendar-01' },
    { key: 'meterNo', label: 'رقم عداد الكهرباء', icon: 'hgi-flash' },
    { key: 'coords', label: 'الإحداثيات', icon: 'hgi-gps-01' },
    { key: 'address', label: 'العنوان بالتفصيل', icon: 'hgi-location-04' },
    { key: 'docType', label: 'نوع الوثيقة المعتمدة', icon: 'hgi-file-verified' },
    { key: 'ehkam', label: 'الطلب في إحكام', icon: 'hgi-legal-document-01' },
    { key: 'st', label: 'الحالة', icon: 'hgi-shield-01' },
    { key: 'note', label: 'ملاحظات', icon: 'hgi-note' },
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
    var cls = s === 'معتمد' ? 'nds-green' : s === 'مرفوض' ? 'nds-red' : 'nds-gray';
    return '<span class="nds-tag nds-sm ' + cls + '"><span class="nds-label">' + esc(s) + '</span></span>';
  }

  // بيانات تجريبية: صفّان فقط للعرض
  var DOCS = load('property-docs-v1', [
    {
      id: 1999,
      date: '2026-12-16 19:26:49',
      dateOnly: '2026-12-16',
      name: 'عبدالله محمد الحربي',
      nationalId: '1084523190',
      phone: '0501234567',
      email: 'a.harbi@example.com',
      applicantRole: 'وكيل',
      noticeNo: '2314267',
      zoneCode: '142',
      district: 'الزهراء الجنوبية',
      type: 'سكني',
      area: '79.8',
      buildDate: '1995-04-12',
      meterNo: '1092837465',
      coords: '21.422510, 39.826168',
      address: 'مكة المكرمة - حي الزهراء الجنوبية - شارع الملك عبدالله',
      docType: 'الصك الشرعي',
      ehkam: 'توجد معاملة في المحكمة، ولم يتم التقديم على إحكام',
      st: 'انتظار',
      note: '',
      attachments: [
        'الهوية',
        'الوكالة الشرعية',
        'صورة من الطبيعة (الأولى)',
        'صورة من الطبيعة (الثانية)',
        'الكروكي',
        'إثبات الملكية',
        'الصك الشرعي',
      ],
      log: ['2026-12-16 — تسجيل الطلب وإرفاق المستندات الثبوتية'],
    },
    {
      id: 1998,
      date: '2026-12-16 17:40:26',
      dateOnly: '2026-12-16',
      name: 'خالد أحمد الزهراني',
      nationalId: '1073348921',
      phone: '0559876543',
      email: 'k.zahrani@example.com',
      applicantRole: 'مالك',
      noticeNo: '2314250',
      zoneCode: '118',
      district: 'العوالي',
      type: 'سكني تجاري',
      area: '140.15',
      buildDate: '2001-08-20',
      meterNo: '2049581736',
      coords: '21.345812, 39.897412',
      address: 'مكة المكرمة - حي العوالي - شارع إبراهيم الجفالي',
      docType: 'الصك الشرعي',
      ehkam: 'رقم الطلب 201230 — 2025-07-27',
      st: 'معتمد',
      note: 'تم التحقق من جميع المستندات الثبوتية ومطابقتها.',
      attachments: ['الهوية', 'صورة من الطبيعة (الأولى)', 'الكروكي', 'الصك الشرعي'],
      log: ['2026-12-16 — اعتماد الطلب بعد استيفاء المرفقات', '2026-12-15 — تسجيل الطلب وإرفاق المستندات الثبوتية'],
    },
  ]);

  var selectedStatuses = [],
    page = 1,
    PER = 6,
    cur = null,
    selectedIds = [],
    tableInitialized = false;
  var docsTableBody = $('docsTableBody'),
    docsTable = $('docsTable'),
    bulkDeleteBtn = $('bulk-delete');

  function refreshTable(force) {
    if (!window.NDS || !NDS.Init || !NDS.Init.refresh) return;
    if (!tableInitialized || force) {
      tableInitialized = true;
      requestAnimationFrame(function () {
        if (window.NDS && NDS.Init && NDS.Init.refresh) NDS.Init.refresh(docsTableBody);
      });
    }
  }

  function reportRows() {
    var v = function (k) {
      return $('r_' + k).value.trim();
    };
    return DOCS.filter(function (f) {
      return (
        (!v('st') || f.st === v('st')) &&
        (!v('type') || f.type === v('type')) &&
        (!v('from') || (f.dateOnly || f.date) >= v('from')) &&
        (!v('to') || (f.dateOnly || f.date) <= v('to')) &&
        (!v('build_from') || (f.buildDate || '') >= v('build_from')) &&
        (!v('build_to') || (f.buildDate || '') <= v('build_to')) &&
        (!v('note') || String(f.note || '').indexOf(v('note')) > -1)
      );
    });
  }
  function rep(f) {
    return [f.id, f.date, f.name, f.type + ' (' + f.area + ' م²)', f.ehkam, f.st];
  }

  function renderKpis() {
    $('kpis').innerHTML = [
      ['جميع الطلبات', '', 'file-01'],
      ['انتظار', 'انتظار', 'clock-01'],
      ['معتمد', 'معتمد', 'file-verified'],
      ['مرفوض', 'مرفوض', 'complaint'],
    ]
      .map(function (k) {
        var c = DOCS.filter(function (f) {
          return !k[1] || f.st === k[1];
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
      typeVal = $('ftype').value,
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
    if (typeVal) {
      html.push(
        '<span class="nds-chip" data-remove-type="1"><span class="nds-label">نوع العقار: ' +
          esc(typeVal) +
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
    var h = '<li><a href="main.html">الرئيسية</a></li>';
    h += !current
      ? '<li class="nds-truncate" aria-current="page">توثيق المستندات الثبوتية للعقارات</li>'
      : '<li><a href="property-documents.html" data-crumb-list>توثيق المستندات الثبوتية للعقارات</a></li><li class="nds-truncate" aria-current="page">' +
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
    $('docsListSection').hidden = false;
    $('docDetailsSection').hidden = true;
    $('actionsList').hidden = false;
    $('actionsDetails').hidden = true;
    $('pageHeaderTitle').textContent = 'توثيق المستندات الثبوتية للعقارات';
    $('pageSubtitle').textContent = 'إدارة ومراجعة طلبات توثيق المستندات الثبوتية للأملاك والعقارات السكنية والتجارية';
    renderBreadcrumb('');
    window.scrollTo(0, 0);
  }
  function showDetailsView() {
    $('docsListSection').hidden = true;
    $('docDetailsSection').hidden = false;
    $('actionsList').hidden = true;
    $('actionsDetails').hidden = false;
    $('pageHeaderTitle').textContent = 'تفاصيل الطلب';
    $('pageSubtitle').textContent = 'مراجعة البيانات الشخصية وبيانات العقار والمرفقات وسجل العمليات';
    renderBreadcrumb('تفاصيل الطلب');
    window.scrollTo(0, 0);
  }

  function rowHtml(f) {
    return (
      '<tr class="nds-page-item" data-id="' +
      f.id +
      '">' +
      '<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
      '<td class="num">' +
      esc(f.id) +
      '</td>' +
      '<td class="num">' +
      esc(f.date) +
      '</td>' +
      '<td>' +
      esc(f.name) +
      '</td>' +
      '<td>' +
      esc(f.type) +
      ' <span class="num">(' +
      esc(f.area) +
      ')</span></td>' +
      '<td>' +
      esc(f.ehkam) +
      '</td>' +
      '<td>' +
      badge(f.st) +
      '</td>' +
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
      '" class="nds-sub" hidden><td colspan="8"><div class="nds-toolbar"><div class="nds-bar-start"><span class="nds-bar-text">ملخص الطلب رقم: ' +
      esc(f.id) +
      ' — ' +
      esc(f.name) +
      '</span></div><div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white btn-details" data-id="' +
      f.id +
      '"><span class="nds-label">عرض المزيد</span></button></div></div><table class="nds-table nds-compact"><thead><tr><th>الحي</th><th>نوع العقار</th><th>المساحة (م²)</th><th>الحالة</th><th>ملاحظات</th></tr></thead><tbody><tr><td>' +
      esc(f.district) +
      '</td><td>' +
      esc(f.type) +
      '</td><td class="num">' +
      esc(f.area) +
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
      typeVal = $('ftype').value;
    renderAppliedFilters();

    var list = DOCS.filter(function (f) {
      var matchSt = !selectedStatuses.length || selectedStatuses.indexOf(f.st) > -1;
      var matchType = !typeVal || f.type === typeVal;
      var matchQ = !q || (f.id + ' ' + f.name + ' ' + f.ehkam + ' ' + f.district).toLowerCase().indexOf(q) > -1;
      return matchSt && matchType && matchQ;
    });

    var n = Math.max(1, Math.ceil(list.length / PER));
    page = Math.min(page, n);
    var slice = list.slice((page - 1) * PER, page * PER);

    var nextHtml = slice.map(rowHtml).join('');
    if (docsTableBody.innerHTML !== nextHtml) docsTableBody.innerHTML = nextHtml;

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
    cur = DOCS.find(function (f) {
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

    $('attachmentsList').innerHTML = (cur.attachments || [])
      .map(function (name) {
        return (
          '<tr><td><i class="hgi hgi-stroke hgi-file-02" aria-hidden="true"></i> ' +
          esc(name) +
          '</td><td><button type="button" class="nds-btn nds-secondary-outline nds-sm nds-lead-icon"><i class="hgi hgi-stroke hgi-view" aria-hidden="true"></i><span class="nds-label">عرض</span></button></td></tr>'
        );
      })
      .join('');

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

    var t1 = $('docFilesToggle');
    if (t1 && t1.getAttribute('aria-expanded') === 'true') t1.click();
    var t2 = $('docLogToggle');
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

  function openStatusModal(id) {
    var rec = DOCS.find(function (f) {
      return String(f.id) === String(id);
    });
    if (!rec) return;
    cur = rec;
    $('dec').value = rec.st || 'انتظار';
    syncSelect('dec');
    $('why').value = rec.note || '';
    var box = $('why').closest('.nds-form-container');
    if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
    openModal('modal-status');
  }

  function deleteById(id) {
    var idx = DOCS.findIndex(function (f) {
      return String(f.id) === String(id);
    });
    if (idx === -1) return;
    var item = DOCS[idx];
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف الطلب رقم («' + item.id + '»)؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      DOCS.splice(idx, 1);
      keep('property-docs-v1', DOCS);
      if (cur && cur.id === item.id) cur = null;
      draw(true);
      showList();
      toast('success', 'تم الحذف', 'تم حذف الطلب بنجاح');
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
  $('btnStatusToggle').addEventListener('click', function () {
    if (cur) openStatusModal(cur.id);
  });
  document.querySelectorAll('#modal-status [data-modal-close], #modal-status .nds-modal-close').forEach(function (b) {
    b.addEventListener('click', function () {
      closeModal('modal-status');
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
    if (s === 'مرفوض' && !w) {
      if (box && window.NDS && NDS.Forms)
        NDS.Forms.setStatus({ element: box, status: 'error', message: 'يرجى كتابة سبب الرفض في حقل الملاحظات.' });
      toast('error', 'تنبيه', 'يرجى كتابة الملاحظات.');
      $('why').focus();
      return;
    }
    cur.st = s;
    cur.note = w;
    cur.log = cur.log || [];
    cur.log.unshift(today() + ' — تغيير الحالة إلى ' + s);
    keep('property-docs-v1', DOCS);
    closeModal('modal-status');
    draw(true);
    openDetails(cur.id);
    toast('success', 'تم التحديث', 'تم تنفيذ الإجراء بنجاح');
  });

  $('pager').addEventListener('click', function (e) {
    var b = e.target.closest('[data-page]');
    if (!b) return;
    page = +b.dataset.page;
    draw();
  });

  $('fltApplyBtn').addEventListener('click', function () {
    selectedStatuses = [].map.call(
      document.querySelectorAll('#docsFilterMenu input[type="checkbox"]:checked'),
      function (cb) {
        return cb.value;
      },
    );
    page = 1;
    draw();
  });
  $('fltClearBtn').addEventListener('click', function () {
    selectedStatuses = [];
    document.querySelectorAll('#docsFilterMenu input[type="checkbox"]').forEach(function (cb) {
      cb.checked = false;
    });
    $('ftype').value = '';
    syncSelect('ftype');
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
      document.querySelectorAll('#docsFilterMenu input[type="checkbox"]').forEach(function (cb) {
        if (cb.value === val) cb.checked = false;
      });
      page = 1;
      draw();
      return;
    }
    if (e.target.closest('[data-remove-type]')) {
      $('ftype').value = '';
      syncSelect('ftype');
      page = 1;
      draw();
      return;
    }

    var btn = e.target.closest('.btn-delete, .btn-details');
    if (!btn) return;
    var id =
      btn.getAttribute('data-id') || (btn.closest('tr[data-id]') && btn.closest('tr[data-id]').getAttribute('data-id'));
    if (!id) return;
    if (btn.classList.contains('btn-delete')) deleteById(id);
    else if (btn.classList.contains('btn-details')) openDetails(id);
  });

  docsTable.addEventListener('nds:selection:change', function (e) {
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
      text: 'هل أنت متأكد من حذف ' + count + ' طلب محدد؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      DOCS = DOCS.filter(function (f) {
        return selectedIds.indexOf(String(f.id)) === -1;
      });
      keep('property-docs-v1', DOCS);
      selectedIds = [];
      bulkDeleteBtn.hidden = true;
      draw(true);
      toast('success', 'تم الحذف', 'تم حذف ' + count + ' طلب بنجاح');
    });
  });

  $('fq').addEventListener('input', function () {
    page = 1;
    draw();
  });
  $('btnSearchDocs').addEventListener('click', function () {
    page = 1;
    draw();
  });
  $('ftype').addEventListener('change', function () {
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
    var rows = [['الرقم', 'تاريخ الإضافة', 'الاسم', 'العقار', 'الطلب في إحكام', 'الحالة']].concat(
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
    a.download = 'property-documents.csv';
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
