document.addEventListener('DOMContentLoaded', function () {
  var $ = function (id) {
    return document.getElementById(id);
  };

  var META = [
    { key: 'id', label: 'الرقم المميز', icon: 'hgi-id' },
    { key: 'date', label: 'تاريخ الطلب', icon: 'hgi-calendar-03' },
    { key: 'p1Name', label: 'اسم اللاعب الأول', icon: 'hgi-user' },
    { key: 'p1Age', label: 'عمر اللاعب الأول', icon: 'hgi-calendar-01' },
    { key: 'nationalId', label: 'رقم الهوية/الإقامة', icon: 'hgi-identity-card' },
    { key: 'nationality', label: 'الجنسية', icon: 'hgi-flag-02' },
    { key: 'p1Phone', label: 'جوال اللاعب الأول', icon: 'hgi-call' },
    { key: 'p2Name', label: 'اسم اللاعب الثاني', icon: 'hgi-user-add-01' },
    { key: 'p2Age', label: 'عمر اللاعب الثاني', icon: 'hgi-calendar-01' },
    { key: 'p2Phone', label: 'جوال اللاعب الثاني', icon: 'hgi-call' },
    { key: 'email', label: 'الإيميل', icon: 'hgi-mail-01' },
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

  // بيانات تجريبية: صفّان فقط للعرض
  var RECORDS = load('baloot-records-v1', [
    {
      id: 2,
      date: '2025-09-15 11:26:35',
      dateOnly: '2025-09-15',
      p1Name: 'فهد عبدالله العتيبي',
      p1Age: 28,
      nationalId: '1098765432',
      nationality: 'العربية السعودية',
      p1Phone: '0501122334',
      p2Name: 'سلطان محمد الدوسري',
      p2Age: 26,
      p2Phone: '0554433221',
      email: 'fahad.baloot@example.com',
      log: ['2025-09-15 — تسجيل فريق المشاركة في فعالية البلوت'],
    },
    {
      id: 1,
      date: '2025-09-14 18:10:02',
      dateOnly: '2025-09-14',
      p1Name: 'ناصر سعيد القحطاني',
      p1Age: 31,
      nationalId: '1087654321',
      nationality: 'العربية السعودية',
      p1Phone: '0567788990',
      p2Name: 'عمر خالد الشهري',
      p2Age: 29,
      p2Phone: '0543322110',
      email: 'nasser.baloot@example.com',
      log: ['2025-09-14 — تسجيل فريق المشاركة في فعالية البلوت'],
    },
  ]);

  var selectedNat = '',
    page = 1,
    PER = 6,
    cur = null,
    selectedIds = [],
    tableInitialized = false;
  var balootTableBody = $('balootTableBody'),
    balootTable = $('balootTable'),
    bulkDeleteBtn = $('bulk-delete');

  function refreshTable(force) {
    if (!window.NDS || !NDS.Init || !NDS.Init.refresh) return;
    if (!tableInitialized || force) {
      tableInitialized = true;
      requestAnimationFrame(function () {
        if (window.NDS && NDS.Init && NDS.Init.refresh) NDS.Init.refresh(balootTableBody);
      });
    }
  }

  function reportRows() {
    var v = function (k) {
      return $('r_' + k).value.trim();
    };
    return RECORDS.filter(function (f) {
      return (
        (!v('from') || (f.dateOnly || f.date) >= v('from')) &&
        (!v('to') || (f.dateOnly || f.date) <= v('to')) &&
        (!v('name') || String(f.p1Name || '').indexOf(v('name')) > -1) &&
        (!v('nid') || String(f.nationalId || '').indexOf(v('nid')) > -1) &&
        (!v('nat') || String(f.nationality || '').indexOf(v('nat')) > -1)
      );
    });
  }
  function rep(f) {
    return [f.id, f.date, f.p1Name, f.nationalId, f.nationality, f.p1Phone];
  }

  function renderAppliedFilters() {
    var bar = $('appliedFiltersBar'),
      chips = $('appliedFiltersChips'),
      html = [];
    if (selectedNat) {
      html.push(
        '<span class="nds-chip" data-remove-nat="1"><span class="nds-label">الجنسية: ' +
          esc(selectedNat) +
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
      ? '<li class="nds-truncate" aria-current="page">فعالية البلوت</li>'
      : '<li><a href="baloot-event.html" data-crumb-list>فعالية البلوت</a></li><li class="nds-truncate" aria-current="page">' +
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
    $('balootListSection').hidden = false;
    $('balootDetailsSection').hidden = true;
    $('actionsList').hidden = false;
    $('actionsDetails').hidden = true;
    $('pageHeaderTitle').textContent = 'فعالية البلوت';
    $('pageSubtitle').textContent = 'استعراض وإدارة طلبات التسجيل والمشاركين في فعالية البلوت';
    renderBreadcrumb('');
    window.scrollTo(0, 0);
  }
  function showDetailsView() {
    $('balootListSection').hidden = true;
    $('balootDetailsSection').hidden = false;
    $('actionsList').hidden = true;
    $('actionsDetails').hidden = false;
    $('pageHeaderTitle').textContent = 'تفاصيل السجل';
    $('pageSubtitle').textContent = 'بيانات الفريق المشارك وسجل العمليات';
    renderBreadcrumb('تفاصيل السجل');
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
      esc(f.p1Name) +
      '</td>' +
      '<td class="num">' +
      esc(f.nationalId) +
      '</td>' +
      '<td>' +
      esc(f.nationality) +
      '</td>' +
      '<td class="num">' +
      esc(f.p1Phone) +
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
      '" class="nds-sub" hidden><td colspan="8"><div class="nds-toolbar"><div class="nds-bar-start"><span class="nds-bar-text">فريق السجل رقم: ' +
      esc(f.id) +
      '</span></div><div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white btn-details" data-id="' +
      f.id +
      '"><span class="nds-label">عرض المزيد</span></button></div></div><table class="nds-table nds-compact"><thead><tr><th>اللاعب الأول</th><th>اللاعب الثاني</th><th>الإيميل</th></tr></thead><tbody><tr><td>' +
      esc(f.p1Name) +
      '</td><td>' +
      esc(f.p2Name) +
      '</td><td>' +
      esc(f.email) +
      '</td></tr></tbody></table></td></tr>'
    );
  }

  function draw(forceRefresh) {
    var q = $('fq').value.trim().toLowerCase();
    renderAppliedFilters();

    var list = RECORDS.filter(function (f) {
      var matchNat = !selectedNat || f.nationality === selectedNat;
      var matchQ =
        !q ||
        (f.id + ' ' + f.date + ' ' + f.p1Name + ' ' + f.p2Name + ' ' + f.nationalId).toLowerCase().indexOf(q) > -1;
      return matchNat && matchQ;
    });

    var n = Math.max(1, Math.ceil(list.length / PER));
    page = Math.min(page, n);
    var slice = list.slice((page - 1) * PER, page * PER);

    var nextHtml = slice.map(rowHtml).join('');
    if (balootTableBody.innerHTML !== nextHtml) balootTableBody.innerHTML = nextHtml;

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
    cur = RECORDS.find(function (f) {
      return String(f.id) === String(id);
    });
    if (!cur) return;
    $('detail').innerHTML = META.map(function (m) {
      return (
        '<div class="nds-definition-item"><dt><i class="hgi hgi-stroke ' +
        m.icon +
        '" aria-hidden="true"></i><span class="nds-label">' +
        m.label +
        '</span></dt><dd>' +
        esc(cur[m.key]) +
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

    var t = $('balootLogToggle');
    if (t && t.getAttribute('aria-expanded') === 'true') t.click();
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

  function deleteById(id) {
    var idx = RECORDS.findIndex(function (f) {
      return String(f.id) === String(id);
    });
    if (idx === -1) return;
    var item = RECORDS[idx];
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف السجل رقم («' + item.id + '»)؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      RECORDS.splice(idx, 1);
      keep('baloot-records-v1', RECORDS);
      if (cur && cur.id === item.id) cur = null;
      draw(true);
      showList();
      toast('success', 'تم الحذف', 'تم حذف السجل بنجاح');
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
  $('btnDetailsPrint').addEventListener('click', function () {
    window.print();
  });
  $('btnDetailsDelete').addEventListener('click', function () {
    if (cur) deleteById(cur.id);
  });

  $('pager').addEventListener('click', function (e) {
    var b = e.target.closest('[data-page]');
    if (!b) return;
    page = +b.dataset.page;
    draw();
  });

  $('fltApplyBtn').addEventListener('click', function () {
    selectedNat = $('fnationality').value;
    page = 1;
    draw();
  });
  $('fltClearBtn').addEventListener('click', function () {
    selectedNat = '';
    $('fnationality').value = '';
    syncSelect('fnationality');
    page = 1;
    draw();
  });

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-remove-nat]')) {
      selectedNat = '';
      $('fnationality').value = '';
      syncSelect('fnationality');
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

  balootTable.addEventListener('nds:selection:change', function (e) {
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
      text: 'هل أنت متأكد من حذف ' + count + ' سجل محدد؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      RECORDS = RECORDS.filter(function (f) {
        return selectedIds.indexOf(String(f.id)) === -1;
      });
      keep('baloot-records-v1', RECORDS);
      selectedIds = [];
      bulkDeleteBtn.hidden = true;
      draw(true);
      toast('success', 'تم الحذف', 'تم حذف ' + count + ' سجل بنجاح');
    });
  });

  $('fq').addEventListener('input', function () {
    page = 1;
    draw();
  });
  $('btnSearchBaloot').addEventListener('click', function () {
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
    var rows = [['الرقم', 'تاريخ الطلب', 'الاسم', 'رقم الهوية/الإقامة', 'الجنسية', 'الجوال']].concat(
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
    a.download = 'baloot-event.csv';
    a.click();
    toast('success', 'تم التصدير', 'تم تصدير التقرير بنجاح');
  });

  window.addEventListener('load', function () {
    draw(true);
  });
  draw();
});
