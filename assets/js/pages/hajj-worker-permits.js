document.addEventListener('DOMContentLoaded', function () {
  var $ = function (id) {
    return document.getElementById(id);
  };
  var ST = ['مصدر', 'يوجد ملاحظات', 'ملغي'];
  var selectedStatuses = [];
  var page = 1,
    PER = 5,
    cur = null;
  var selectedNos = [];
  var tableInitialized = false;

  var D = [
    {
      no: 1207,
      req: '2027-05-07',
      type: 'متطوع',
      lang: 'العربية',
      org: 'منشأة تجريبية 1',
      orgNo: '7000000000',
      name: 'متطوع تجريبي 1',
      nid: '2000000000',
      phone: '0500000000',
      start: '2027-05-10',
      end: '2027-05-25',
      places: 'منى (دخول ميداني، إشراف وتشغيل)، عرفات (دخول ميداني)',
      note: '',
      st: ST[0],
      stDate: '2027-05-07',
      uni: 'HJ-1207',
      by: 'غلا الدوسري',
      reason: '',
      op: '—',
      ip: '—',
      log: ['2027-05-07 — تسجيل الطلب'],
    },
    {
      no: 1206,
      req: '2027-05-06',
      type: 'عامل',
      lang: 'العربية',
      org: 'منشأة تجريبية 2',
      orgNo: '7000000001',
      name: 'عامل تجريبي 2',
      nid: '2000000001',
      phone: '0500000001',
      start: '2027-05-10',
      end: '2027-05-25',
      places: 'منى (خدمات مساندة)',
      note: 'مراجعة بيانات الهوية',
      st: ST[1],
      stDate: '2027-05-06',
      uni: '',
      by: 'مستخدم تجريبي',
      reason: '',
      op: '—',
      ip: '—',
      log: ['2027-05-06 — تسجيل الطلب'],
    },
    {
      no: 1205,
      req: '2027-05-05',
      type: 'عامل',
      lang: 'English',
      org: 'منشأة تجريبية 3',
      orgNo: '7000000002',
      name: 'عامل تجريبي 3',
      nid: '2000000002',
      phone: '0500000002',
      start: '2027-05-10',
      end: '2027-05-25',
      places: 'عرفات (دخول ميداني)',
      note: '',
      st: ST[2],
      stDate: '2027-05-05',
      uni: '',
      by: 'مستخدم تجريبي',
      reason: 'سبب تجريبي',
      op: '—',
      ip: '—',
      log: ['2027-05-05 — إلغاء التصريح'],
    },
  ];

  function esc(v) {
    return String(v == null ? '—' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function today() {
    var d = new Date();
    return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  }
  function toast(type, title, text) {
    if (window.NdsAlert) NdsAlert.toast(type, title, text);
  }
  function badge(s) {
    var cls = s === ST[0] ? 'nds-green' : s === ST[2] ? 'nds-red' : 'nds-gray';
    return '<span class="nds-tag nds-sm ' + cls + '"><span class="nds-label">' + esc(s) + '</span></span>';
  }
  function count(s) {
    return D.filter(function (r) {
      return !s || r.st === s;
    }).length;
  }
  function statusFilterLabel(st) {
    if (st === 'مصدر') return 'مصدرة';
    if (st === 'ملغي') return 'ملغية';
    return st;
  }

  function syncPlaceRow(placeName) {
    var row = $('form').querySelector('[data-place-row="' + placeName + '"]');
    if (!row) return;
    var master = row.querySelector('.place-master');
    var subs = [].slice.call(row.querySelectorAll('.place-sub'));
    var checked = subs.filter(function (cb) {
      return cb.checked;
    }).length;
    if (master) {
      master.checked = checked === subs.length;
      master.indeterminate = checked > 0 && checked < subs.length;
    }
  }

  function getSelectedPlacesSummary() {
    var parts = [];
    [].slice.call($('form').querySelectorAll('[data-place-row]')).forEach(function (row) {
      var placeName = row.getAttribute('data-place-row');
      var subs = [].slice.call(row.querySelectorAll('.place-sub:checked')).map(function (cb) {
        return cb.value;
      });
      var master = row.querySelector('.place-master');
      if (subs.length) {
        parts.push(placeName + ' (' + subs.join('، ') + ')');
      } else if (master && master.checked) {
        parts.push(placeName);
      }
    });
    return parts;
  }

  function renderKpis() {
    $('kpis').innerHTML = [
      ['جميع التصاريح', '', 'id'],
      ['تصاريح مصدرة', ST[0], 'file-verified'],
      ['يوجد ملاحظات', ST[1], 'complaint'],
      ['تصاريح ملغية', ST[2], 'file-02'],
    ]
      .map(function (k) {
        return (
          '<div class="nds-card nds-shadow nds-statistic"><div class="nds-card-header"><div class="nds-card-featured-icon"><span class="nds-featured-icon nds-circle nds-xl"><i class="hgi hgi-stroke hgi-' +
          k[2] +
          '" aria-hidden="true"></i></span></div></div><div class="nds-card-content"><div class="nds-card-text"><span class="nds-card-number nds-md num">' +
          count(k[1]) +
          '</span><p class="nds-card-description">' +
          k[0] +
          '</p></div></div></div>'
        );
      })
      .join('');
  }

  function renderAppliedFilters() {
    var bar = $('appliedFiltersBar');
    var chips = $('appliedFiltersChips');
    var typeVal = $('ftype').value;
    var html = [];
    selectedStatuses.forEach(function (st) {
      html.push(
        '<span class="nds-chip" data-remove-status="' +
          esc(st) +
          '"><span class="nds-label">الحالة: ' +
          esc(statusFilterLabel(st)) +
          '</span></span>',
      );
    });
    if (typeVal) {
      html.push(
        '<span class="nds-chip" data-remove-type="1"><span class="nds-label">النوع: ' + esc(typeVal) + '</span></span>',
      );
    }
    chips.innerHTML = html.join('');
    bar.hidden = html.length === 0;
  }

  function showWizardStep(step) {
    $('form')
      .querySelectorAll('[data-form-step]')
      .forEach(function (el) {
        el.hidden = parseInt(el.dataset.formStep, 10) !== step;
      });
    var noteEl = $('v-add').querySelector('.nds-note[data-status="error"]');
    if (noteEl) noteEl.hidden = step === 4;
  }

  function fillWizard(p) {
    $('form').reset();
    $('err').textContent = '';
    $('permitConfirm').checked = false;
    var isEdit = !!p;
    $('permitMode').value = isEdit ? 'edit' : 'add';
    $('permitEditNo').value = isEdit ? String(p.no) : '';
    $('permitSubmitLabel').textContent = isEdit ? 'تحديث التصريح' : 'إصدار التصريح';
    $('permitSuccessTitle').textContent = isEdit ? 'تم تحديث التصريح بنجاح' : 'تم إصدار التصريح بنجاح';

    if (p) {
      $('type').value = p.type || '';
      $('lang').value = p.lang || 'العربية';
      $('org').value = p.org || '';
      $('orgNo').value = p.orgNo || '';
      $('name').value = p.name || '';
      $('nid').value = p.nid || '';
      $('phone').value = p.phone || '';
      $('st').value = p.st || ST[0];
      $('start').value = p.start || '';
      $('end').value = p.end || '';
      $('note').value = p.note || '';

      var placesStr = p.places || '';
      [].slice.call($('form').querySelectorAll('[data-place-row]')).forEach(function (row) {
        var placeName = row.getAttribute('data-place-row');
        var master = row.querySelector('.place-master');
        var subs = [].slice.call(row.querySelectorAll('.place-sub'));
        var match = placesStr.match(
          new RegExp(placeName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:\\s*\\(([^)]+)\\))?'),
        );
        if (match) {
          if (match[1]) {
            var chosen = match[1].split('،').map(function (s) {
              return s.trim();
            });
            subs.forEach(function (cb) {
              cb.checked = chosen.indexOf(cb.value) > -1;
            });
          } else {
            subs.forEach(function (cb) {
              cb.checked = true;
            });
          }
          if (master) master.checked = true;
        }
        syncPlaceRow(placeName);
      });
    } else {
      $('lang').value = 'العربية';
      $('st').value = ST[0];
      [].slice.call($('form').querySelectorAll('[data-place-row]')).forEach(function (row) {
        syncPlaceRow(row.getAttribute('data-place-row'));
      });
    }

    showWizardStep(1);
    var rst = $('form').querySelector('[data-wizard-reset]');
    if (rst) rst.click();
  }

  function updateCounters(totalFiltered) {
    var from = totalFiltered ? (page - 1) * PER + 1 : 0;
    var to = Math.min(page * PER, totalFiltered);
    document.querySelectorAll('[data-paged-from]').forEach(function (el) {
      el.textContent = from;
    });
    document.querySelectorAll('[data-paged-to]').forEach(function (el) {
      el.textContent = to;
    });
    document.querySelectorAll('[data-paged-count]').forEach(function (el) {
      el.textContent = totalFiltered;
    });
  }

  function draw(options) {
    var opts = options || {};
    renderKpis();

    var q = $('fq').value.trim().toLowerCase();
    var typeVal = $('ftype').value;
    var all = D.filter(function (r) {
      var matchStatus = !selectedStatuses.length || selectedStatuses.indexOf(r.st) > -1;
      var matchType = !typeVal || r.type === typeVal;
      var matchQuery = !q || (r.no + ' ' + r.name + ' ' + r.org + ' ' + r.nid).toLowerCase().indexOf(q) > -1;
      return matchStatus && matchType && matchQuery;
    });

    renderAppliedFilters();

    var n = Math.max(1, Math.ceil(all.length / PER));
    page = Math.min(page, n);
    var slice = all.slice((page - 1) * PER, page * PER);

    var tbody = $('rows');
    var nextHtml = slice
      .map(function (r) {
        var subId = 'detail-permit-' + r.no;
        return (
          '<tr class="nds-page-item" data-id="' +
          r.no +
          '">' +
          '<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
          '<td class="num">' +
          r.no +
          '</td>' +
          '<td class="num" data-sort-value="' +
          esc(r.req) +
          '">' +
          esc(r.req) +
          '</td>' +
          '<td>' +
          esc(r.type) +
          '</td>' +
          '<td>' +
          esc(r.org) +
          '</td>' +
          '<td>' +
          esc(r.name) +
          '</td>' +
          '<td class="num">' +
          esc(r.start) +
          '<br>' +
          esc(r.end) +
          '</td>' +
          '<td>' +
          badge(r.st) +
          '</td>' +
          '<td class="num">' +
          esc(r.uni) +
          '</td>' +
          '<td class="actions-column">' +
          '<div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
          '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="' +
          subId +
          '" aria-expanded="false"><i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i></button>' +
          '<div class="nds-dropmenu" data-portal>' +
          '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" title="الإجراءات" aria-label="إجراءات السجل"><i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i></button>' +
          '<div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">' +
          '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item btn-edit-permit" data-no="' +
          r.no +
          '"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>' +
          '<hr class="nds-divider">' +
          '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item nds-destructive btn-del-permit" data-no="' +
          r.no +
          '"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>' +
          '</div></div>' +
          '</div>' +
          '</div>' +
          '</td>' +
          '</tr>' +
          '<tr id="' +
          subId +
          '" class="nds-sub" hidden>' +
          '<td colspan="10">' +
          '<div class="nds-toolbar">' +
          '<div class="nds-bar-start"><span class="nds-bar-text">سجل البيانات التفصيلية للتصريح: ' +
          esc(r.name) +
          '</span></div>' +
          '<div class="nds-bar-end">' +
          '<button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white" data-view="' +
          r.no +
          '"><span class="nds-label">عرض المزيد</span></button>' +
          '</div>' +
          '</div>' +
          '<table class="nds-table nds-compact">' +
          '<thead><tr><th>الرقم المميز</th><th>رقم الهوية</th><th>الجوال</th><th>نطاق التصريح</th><th>المصدر</th></tr></thead>' +
          '<tbody><tr><td>' +
          r.no +
          '</td><td>' +
          esc(r.nid) +
          '</td><td>' +
          esc(r.phone) +
          '</td><td>' +
          esc(r.places) +
          '</td><td>' +
          esc(r.by) +
          '</td></tr></tbody>' +
          '</table>' +
          '</td>' +
          '</tr>'
        );
      })
      .join('');

    if (tbody.innerHTML !== nextHtml) {
      tbody.innerHTML = nextHtml;
    }

    updateCounters(all.length);
    $('empty').hidden = !!all.length;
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

    selectedNos = [];
    $('bulk-delete').hidden = true;

    if (!tableInitialized && window.NDS && NDS.Init) {
      tableInitialized = true;
      requestAnimationFrame(function () {
        if (window.NDS && NDS.Init && NDS.Init.refresh) NDS.Init.refresh(tbody);
      });
    } else if (opts.forceRefresh && window.NDS && NDS.Init && NDS.Init.refresh) {
      requestAnimationFrame(function () {
        if (window.NDS && NDS.Init && NDS.Init.refresh) NDS.Init.refresh(tbody);
      });
    }
  }

  function detail() {
    var r = cur;
    if (!r) return;

    function renderDl(id, items) {
      $(id).innerHTML = items
        .map(function (f) {
          return (
            '<div class="nds-definition-item">' +
            '<dt><i class="hgi hgi-stroke ' +
            f[2] +
            '" aria-hidden="true"></i><span class="nds-label">' +
            f[0] +
            '</span></dt>' +
            '<dd>' +
            (f[0] === 'الحالة' ? badge(r.st) : esc(f[1])) +
            '</dd>' +
            '</div>'
          );
        })
        .join('');
    }

    renderDl('detailRequestDl', [
      ['الرقم المميز', r.no, 'hgi-id'],
      ['تاريخ الطلب', r.req, 'hgi-calendar-03'],
      ['نوع التصريح', r.type, 'hgi-user-account'],
      ['اللغة', r.lang, 'hgi-translate'],
      ['اسم المنشأة', r.org, 'hgi-building-06'],
      ['رقم المنشأة', r.orgNo, 'hgi-building-06'],
      ['اسم العامل/المتطوع', r.name, 'hgi-user-account'],
      ['رقم الهوية/الإقامة', r.nid, 'hgi-identity-card'],
      ['رقم الجوال', r.phone, 'hgi-smart-phone-01'],
    ]);
    renderDl('detailPermitDl', [
      ['رقم التصريح الموحد', r.uni, 'hgi-id'],
      ['تاريخ البداية', r.start, 'hgi-calendar-03'],
      ['تاريخ النهاية', r.end, 'hgi-calendar-03'],
      ['نطاق التصريح', r.places, 'hgi-location-01'],
      ['معلومات إضافية', r.note, 'hgi-file-01'],
    ]);
    renderDl('detailStatusDl', [
      ['الحالة', r.st, 'hgi-shield-01'],
      ['تاريخ الحالة', r.stDate, 'hgi-clock-01'],
      ['سبب الإلغاء', r.reason, 'hgi-cancel-circle'],
      ['المستخدم المصدر', r.by, 'hgi-user-account'],
    ]);

    $('logBody').innerHTML = r.log
      .map(function (l) {
        var parts = String(l).split(' — ');
        return (
          '<tr><td>' +
          esc(parts[0] || '-') +
          '</td><td>' +
          esc(parts[1] || l) +
          '</td><td>' +
          esc(r.by || '-') +
          '</td></tr>'
        );
      })
      .join('');

    setAccordion($('permitDataToggle'), false);
    setAccordion($('permitStatusToggle'), false);
    setAccordion($('permitLogToggle'), false);
  }

  function show(editPermit) {
    var v = editPermit ? 'edit' : location.hash.replace(/^#/, '');
    if (!v || (v === 'view' && !cur)) v = 'list';
    if (v === 'reports') {
      openReportsModal();
      v = 'list';
    }

    var isWizard = v === 'add' || v === 'edit';
    $('v-list').hidden = v !== 'list';
    $('v-add').hidden = !isWizard;
    $('v-view').hidden = v !== 'view';
    $('acts').hidden = v !== 'list';
    $('actionsDetails').hidden = v !== 'view';

    var headDivider = document.querySelector('.cp-page-head + hr.nds-divider');
    if (headDivider) headDivider.hidden = false;

    var mapTitle = {
      list: 'تصاريح العاملين بالحج',
      add: 'إضافة تصريح جديد',
      edit: 'تعديل تصريح',
      view: 'تفاصيل التصريح',
    };
    $('title').textContent = mapTitle[v] || mapTitle.list;

    var crumb = '<li><a href="main.html">الرئيسية</a></li>';
    if (v === 'list') crumb += '<li class="nds-truncate" aria-current="page">تصاريح العاملين بالحج</li>';
    else
      crumb +=
        '<li><a href="hajj-worker-permits.html" data-crumb-list>تصاريح العاملين بالحج</a></li><li class="nds-truncate" aria-current="page">' +
        esc(mapTitle[v]) +
        '</li>';
    $('pageBreadcrumb').innerHTML = crumb;

    if (isWizard) fillWizard(editPermit || null);
    if (v === 'view') detail();
    draw({ forceRefresh: v === 'list' && tableInitialized });
    window.scrollTo(0, 0);
  }

  $('form').addEventListener('change', function (e) {
    var master = e.target.closest('.place-master');
    if (master) {
      var row = master.closest('[data-place-row]');
      if (row) {
        row.querySelectorAll('.place-sub').forEach(function (cb) {
          cb.checked = master.checked;
        });
        master.indeterminate = false;
      }
      return;
    }
    var sub = e.target.closest('.place-sub');
    if (sub && sub.dataset.place) {
      syncPlaceRow(sub.dataset.place);
    }
  });

  $('pageBreadcrumb').addEventListener('click', function (e) {
    if (e.target.closest('[data-crumb-list]')) {
      e.preventDefault();
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      show();
    }
  });

  document.addEventListener('click', function (e) {
    var goBtn = e.target.closest('[data-go]');
    if (goBtn) {
      var target = goBtn.getAttribute('data-go');
      if (!target) {
        if (location.hash) history.replaceState(null, '', location.pathname + location.search);
        show();
      } else {
        if (location.hash === '#' + target) show();
        else location.hash = target;
      }
      return;
    }
    var pgBtn = e.target.closest('[data-page]');
    if (pgBtn) {
      page = +pgBtn.dataset.page;
      draw();
      return;
    }

    var viewBtn = e.target.closest('[data-view]');
    if (viewBtn) {
      cur = D.find(function (r) {
        return r.no == viewBtn.dataset.view;
      });
      if (cur) {
        location.hash = 'view';
        show();
      }
      return;
    }

    var editBtn = e.target.closest('.btn-edit-permit[data-no]');
    if (editBtn) {
      var pEdit = D.find(function (r) {
        return r.no == editBtn.dataset.no;
      });
      if (pEdit) show(pEdit);
      return;
    }

    var delBtn = e.target.closest('.btn-del-permit[data-no]');
    if (delBtn) {
      var noDel = Number(delBtn.dataset.no);
      NdsAlert.confirm({
        title: 'تأكيد الحذف',
        text: 'هل أنت متأكد من حذف التصريح رقم ' + noDel + '؟',
        danger: true,
        icon: 'hgi-delete-02',
        confirmText: 'حذف',
        cancelText: 'إلغاء',
      }).then(function (ok) {
        if (!ok) return;
        D = D.filter(function (r) {
          return r.no !== noDel;
        });
        draw({ forceRefresh: true });
        toast('success', 'تم الحذف', 'تم حذف التصريح بنجاح');
      });
      return;
    }

    var remSt = e.target.closest('[data-remove-status]');
    if (remSt) {
      var val = remSt.getAttribute('data-remove-status');
      selectedStatuses = selectedStatuses.filter(function (x) {
        return x !== val;
      });
      document.querySelectorAll('#permitsFilterMenu input[type="checkbox"]').forEach(function (cb) {
        if (cb.value === val) cb.checked = false;
      });
      page = 1;
      draw();
      return;
    }

    if (e.target.closest('[data-remove-type]')) {
      $('ftype').value = '';
      $('ftype').dispatchEvent(new Event('change', { bubbles: true }));
      page = 1;
      draw();
    }
  });

  $('fltApplyBtn').addEventListener('click', function () {
    selectedStatuses = [].map.call(
      document.querySelectorAll('#permitsFilterMenu input[type="checkbox"]:checked'),
      function (cb) {
        return cb.value;
      },
    );
    page = 1;
    draw();
  });

  $('fltClearBtn').addEventListener('click', function () {
    selectedStatuses = [];
    document.querySelectorAll('#permitsFilterMenu input[type="checkbox"]').forEach(function (cb) {
      cb.checked = false;
    });
    $('ftype').value = '';
    $('ftype').dispatchEvent(new Event('change', { bubbles: true }));
    page = 1;
    draw();
  });

  $('btnEditCurrent').addEventListener('click', function () {
    if (cur) show(cur);
  });

  $('permitsTable').addEventListener('nds:selection:change', function (e) {
    selectedNos = (e.detail.items || []).map(function (r) {
      return Number(r.dataset.id);
    });
    $('bulk-delete').hidden = selectedNos.length === 0;
    $('bulk-delete').querySelector('.nds-label').textContent = 'حذف ' + selectedNos.length + ' محدد';
  });

  $('bulk-delete').addEventListener('click', function () {
    if (!selectedNos.length) return;
    var count = selectedNos.length;
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف ' + count + ' تصريح محدد؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      D = D.filter(function (r) {
        return selectedNos.indexOf(r.no) === -1;
      });
      draw({ forceRefresh: true });
      toast('success', 'تم الحذف', 'تم حذف ' + count + ' تصريح بنجاح');
    });
  });

  $('fq').addEventListener('input', function () {
    page = 1;
    draw();
  });
  $('btnSearchPermits').addEventListener('click', function () {
    page = 1;
    draw();
  });
  $('ftype').addEventListener('change', function () {
    page = 1;
    draw();
  });

  $('btnToStep2').addEventListener('click', function () {
    var f = $('form');
    var bad = [].find.call(f.querySelectorAll('[data-form-step="1"] input, [data-form-step="1"] select'), function (i) {
      return i.willValidate && !i.checkValidity();
    });
    if (bad) {
      toast('error', 'تنبيه', 'أكمل الحقول الإلزامية وتأكد من صيغة الهوية والجوال.');
      bad.focus();
      return;
    }
    if ($('end').value && $('start').value && $('end').value < $('start').value) {
      toast('error', 'تنبيه', 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية.');
      return;
    }
    if (window.NDS && NDS.Stepper) NDS.Stepper.next('permitStepper');
  });

  $('btnToStep3').addEventListener('click', function () {
    var pl = getSelectedPlacesSummary();
    if (!pl.length) {
      $('err').textContent = 'اختر نطاقًا واحدًا على الأقل.';
      toast('error', 'تنبيه', 'اختر نطاقًا واحدًا على الأقل.');
      return;
    }
    $('err').textContent = '';
    $('rev_type').textContent = $('type').value || '—';
    $('rev_org').textContent = $('org').value || '—';
    $('rev_name').textContent = $('name').value || '—';
    $('rev_nid').textContent = $('nid').value || '—';
    $('rev_dates').textContent = ($('start').value || '—') + ' إلى ' + ($('end').value || '—');
    $('rev_places').textContent = pl.join('، ');
    if (window.NDS && NDS.Stepper) NDS.Stepper.next('permitStepper');
  });

  document.addEventListener('nds:stepper:change', function (e) {
    if (e.target.id !== 'permitStepper') return;
    var s = Math.min(e.detail.currentStep, 4);
    showWizardStep(s);
    if (s === 4 && e.detail.currentStep === 4) {
      queueMicrotask(function () {
        if (window.NDS && NDS.Stepper) NDS.Stepper.next('permitStepper');
      });
    }
  });

  $('issue').addEventListener('click', function () {
    if (!$('permitConfirm').checked) {
      toast('error', 'تنبيه', 'يرجى تأكيد صحة البيانات قبل الحفظ.');
      return;
    }
    var pl = getSelectedPlacesSummary();
    var mode = $('permitMode').value;
    var payload = {
      type: $('type').value.trim(),
      lang: $('lang').value.trim(),
      org: $('org').value.trim(),
      orgNo: $('orgNo').value.trim(),
      name: $('name').value.trim(),
      nid: $('nid').value.trim(),
      phone: $('phone').value.trim(),
      start: $('start').value.trim(),
      end: $('end').value.trim(),
      places: pl.join('، '),
      note: $('note').value.trim(),
      st: $('st').value || ST[0],
      stDate: today(),
    };

    var saved;
    if (mode === 'edit') {
      var noEdit = Number($('permitEditNo').value);
      saved = D.find(function (r) {
        return r.no === noEdit;
      });
      if (saved) {
        Object.assign(saved, payload);
        saved.log.unshift(today() + ' — تحديث بيانات التصريح');
      }
    } else {
      var no =
        Math.max.apply(
          null,
          [1200].concat(
            D.map(function (r) {
              return r.no;
            }),
          ),
        ) + 1;
      saved = Object.assign(
        {
          no: no,
          req: today(),
          uni: payload.st === ST[0] ? 'HJ-' + no : '',
          by: 'غلا الدوسري',
          reason: '',
          op: '—',
          ip: '—',
          log: [today() + ' — إصدار التصريح'],
        },
        payload,
      );
      D.unshift(saved);
    }

    $('savedPermitName').textContent = (saved && saved.name) || '—';
    $('savedPermitNo').textContent = (saved && saved.no) || '—';
    if (window.NDS && NDS.Stepper) NDS.Stepper.next('permitStepper');
    toast('success', 'تم بنجاح', mode === 'edit' ? 'تم تحديث التصريح بنجاح' : 'تم إصدار التصريح بنجاح');
  });

  $('btnAddAnotherPermit').addEventListener('click', function () {
    show(null);
  });

  $('del').addEventListener('click', function () {
    if (!cur) return;
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف التصريح رقم ' + cur.no + '؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      D = D.filter(function (r) {
        return r.no !== cur.no;
      });
      cur = null;
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      show();
      toast('success', 'تم الحذف', 'تم حذف التصريح بنجاح');
    });
  });

  function openReportsModal() {
    var m = $('modal-rep');
    if (!m) return;
    if (window.NDS && NDS.Modal && NDS.Modal.open) NDS.Modal.open(m);
    else {
      m.hidden = false;
      m.setAttribute('aria-hidden', 'false');
    }
  }
  function closeReportsModal() {
    var m = $('modal-rep');
    if (!m) return;
    if (window.NDS && NDS.Modal && NDS.Modal.close) NDS.Modal.close(m);
    else {
      m.hidden = true;
      m.setAttribute('aria-hidden', 'true');
    }
  }
  $('btnShowReports').addEventListener('click', openReportsModal);
  document.querySelectorAll('#modal-rep [data-modal-close], #modal-rep .nds-modal-close').forEach(function (b) {
    b.addEventListener('click', closeReportsModal);
  });

  $('repForm').addEventListener('reset', function () {
    setTimeout(function () {
      toast('success', 'تم التنظيف', 'تمت إعادة تعيين حقول التقرير');
    }, 0);
  });

  function filterReport() {
    var org = $('r_org').value.trim();
    var nm = $('r_name').value.trim();
    var nid = $('r_nid').value.trim();
    var ph = $('r_phone').value.trim();
    var st = $('r_st').value;
    var tp = $('r_type').value;
    var fr = $('r_from').value.trim();
    var to = $('r_to').value.trim();
    return D.filter(function (r) {
      return (
        (!org || r.org.indexOf(org) > -1) &&
        (!nm || r.name.indexOf(nm) > -1) &&
        (!nid || r.nid.indexOf(nid) > -1) &&
        (!ph || r.phone.indexOf(ph) > -1) &&
        (!st || r.st === st) &&
        (!tp || r.type === tp) &&
        (!fr || r.req >= fr) &&
        (!to || r.req <= to)
      );
    });
  }
  $('rCsv').addEventListener('click', function () {
    var rows = [
      ['الرقم', 'تاريخ الطلب', 'النوع', 'المنشأة', 'العامل', 'البداية', 'النهاية', 'الحالة', 'الرقم الموحد'],
    ].concat(
      filterReport().map(function (r) {
        return [r.no, r.req, r.type, r.org, r.name, r.start, r.end, r.st, r.uni];
      }),
    );
    var a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([
        '\ufeff' +
          rows
            .map(function (l) {
              return l
                .map(function (v) {
                  v = String(v);
                  if (/^[=+\-@]/.test(v)) v = "'" + v;
                  return '"' + v.replace(/"/g, '""') + '"';
                })
                .join(',');
            })
            .join('\r\n'),
      ]),
    );
    a.download = 'hajj-permits.csv';
    a.click();
    toast('success', 'تم التصدير', 'تم تصدير التقرير بنجاح');
  });
  $('rPdf').addEventListener('click', function () {
    closeReportsModal();
    setTimeout(function () {
      window.print();
    }, 200);
  });

  window.addEventListener('hashchange', function () {
    show();
  });
  window.addEventListener('load', function () {
    draw({ forceRefresh: true });
  });
  show();
});
