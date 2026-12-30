document.addEventListener('DOMContentLoaded', function () {
  var $ = function (id) {
    return document.getElementById(id);
  };
  var selectedStatuses = [],
    page = 1,
    PER = 5,
    cur = null,
    selectedIds = [],
    tableInitialized = false;

  var D = [
    {
      id: 15,
      req: '1448-06-22 10:34:05',
      activityType: 'النظافة العامة',
      subType: 'جمع ونقل النفايات ونظافة الشوارع',
      scope: 'المنطقة المركزية',
      location: 'المنطقة المركزية',
      schedDate: '1448-06-22',
      plannedShift: '6:00 ص - 6:00 م',
      schedFrom: '6:00 ص',
      schedTo: '3:00 م',
      actualHours: '1:00 ص - 3:00 ص',
      plannedRounds: 3,
      actualRounds: 3,
      compliance: 100,
      st: 'تم الإرسال',
      stDate: '2026-12-02 10:25:30',
      note: '',
      by: 'غلا الدوسري',
      log: ['2026-12-02 — إرسال السجل للمنصة'],
    },
    {
      id: 14,
      req: '1448-05-10 13:56:55',
      activityType: 'النظافة العامة',
      subType: 'غسيل وتعقيم الحاويات',
      scope: 'المشاعر المقدسة',
      location: 'منى - عرفات - مزدلفة',
      schedDate: '1448-05-10',
      plannedShift: '4:00 ص - 4:00 م',
      schedFrom: '4:00 ص',
      schedTo: '4:00 م',
      actualHours: '2:00 ص - 4:00 ص',
      plannedRounds: 4,
      actualRounds: 3,
      compliance: 75,
      st: 'يوجد ملاحظات',
      stDate: '2026-10-21 13:59:56',
      note: 'نقص جولة واحدة في مزدلفة',
      by: 'غلا الدوسري',
      log: ['2026-10-21 — تسجيل ملاحظة على الجولة'],
    },
  ];

  function toast(type, title, text) {
    if (window.NdsAlert) NdsAlert.toast(type, title, text);
  }
  function badge(s) {
    var cls = s === 'تم الإرسال' ? 'nds-green' : s === 'فشل الإرسال' ? 'nds-red' : 'nds-gray';
    return '<span class="nds-tag nds-sm ' + cls + '"><span class="nds-label">' + esc(s) + '</span></span>';
  }
  function complianceTone(pct) {
    if (pct >= 85) return { tone: 'high', text: 'ممتاز', tag: 'nds-green' };
    if (pct >= 60) return { tone: 'medium', text: 'متوسط', tag: 'nds-gray' };
    return { tone: 'low', text: 'منخفض', tag: 'nds-red' };
  }
  function calcCompliance() {
    var p = Math.max(0, Number($('plannedRounds').value) || 0);
    var a = Math.max(0, Number($('actualRounds').value) || 0);
    var pct = p ? Math.min(100, Math.round((a / p) * 100)) : 0;
    var info = complianceTone(pct);
    $('complianceBox').setAttribute('data-tone', info.tone);
    $('compliancePct').textContent = pct + '%';
    $('complianceStatusText').textContent = info.text;
    $('complianceBar').style.width = pct + '%';
    return pct;
  }

  function renderKpis() {
    $('kpis').innerHTML = [
      ['جميع السجلات', '', 'file-01'],
      ['تم الإرسال', 'تم الإرسال', 'file-verified'],
      ['يوجد ملاحظات', 'يوجد ملاحظات', 'complaint'],
      ['فشل الإرسال', 'فشل الإرسال', 'file-02'],
    ]
      .map(function (k) {
        var c = D.filter(function (r) {
          return !k[1] || r.st === k[1];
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
      sc = $('fscope').value,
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
    if (sc)
      html.push(
        '<span class="nds-chip" data-remove-scope="1"><span class="nds-label">النطاق: ' + esc(sc) + '</span></span>',
      );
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

  function fillWizard(rec) {
    $('form').reset();
    $('recConfirm').checked = false;
    var isEdit = !!rec;
    $('recMode').value = isEdit ? 'edit' : 'add';
    $('recEditId').value = isEdit ? String(rec.id) : '';
    $('recSubmitLabel').textContent = isEdit ? 'حفظ التعديلات' : 'حفظ وإرسال للمنصة';
    $('recSuccessTitle').textContent = isEdit ? 'تم تحديث السجل بنجاح' : 'تم حفظ السجل وإرساله للمنصة';

    if (rec) {
      $('activityType').value = rec.activityType || '';
      $('subType').value = rec.subType || '';
      $('scope').value = rec.scope || '';
      $('location').value = rec.location || '';
      $('schedDate').value = rec.schedDate || '';
      $('plannedShift').value = rec.plannedShift || '';
      $('schedFrom').value = rec.schedFrom || '';
      $('schedTo').value = rec.schedTo || '';
      $('plannedRounds').value = rec.plannedRounds || 0;
      $('actualRounds').value = rec.actualRounds || 0;
      $('actualHours').value = rec.actualHours || '';
      $('note').value = rec.note || '';
    } else {
      $('plannedRounds').value = 3;
      $('actualRounds').value = 3;
    }
    calcCompliance();
    showWizardStep(1);
    var rst = $('form').querySelector('[data-wizard-reset]');
    if (rst) rst.click();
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

  function draw(opts) {
    opts = opts || {};
    renderKpis();
    var q = $('fq').value.trim().toLowerCase(),
      sc = $('fscope').value;
    var all = D.filter(function (r) {
      return (
        (!selectedStatuses.length || selectedStatuses.indexOf(r.st) > -1) &&
        (!sc || r.scope === sc) &&
        (!q || (r.id + ' ' + r.activityType + ' ' + r.scope + ' ' + r.location).toLowerCase().indexOf(q) > -1)
      );
    });
    renderAppliedFilters();

    var n = Math.max(1, Math.ceil(all.length / PER));
    page = Math.min(page, n);
    var slice = all.slice((page - 1) * PER, page * PER);

    var tbody = $('rows');
    var nextHtml = slice
      .map(function (r) {
        return (
          '<tr class="nds-page-item" data-id="' +
          r.id +
          '">' +
          '<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
          '<td class="num">' +
          r.id +
          '</td>' +
          '<td class="num">' +
          esc(r.req) +
          '</td>' +
          '<td>' +
          esc(r.activityType) +
          '</td>' +
          '<td>' +
          esc(r.scope) +
          '</td>' +
          '<td>' +
          esc(r.location) +
          '</td>' +
          '<td class="num">' +
          esc(r.schedDate) +
          '</td>' +
          '<td>مخطط: ' +
          esc(r.plannedShift) +
          '<br>فعلي: ' +
          esc(r.schedFrom) +
          ' - ' +
          esc(r.schedTo) +
          '</td>' +
          '<td>' +
          badge(r.st) +
          '<br><span class="num">' +
          esc(r.stDate) +
          '</span></td>' +
          '<td class="actions-column"><div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
          '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-view="' +
          r.id +
          '"><i class="hgi hgi-stroke hgi-eye" aria-hidden="true"></i></button>' +
          '<div class="nds-dropmenu" data-portal>' +
          '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" title="الإجراءات" aria-label="إجراءات السجل"><i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i></button>' +
          '<div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">' +
          '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item btn-edit-rec" data-id="' +
          r.id +
          '"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>' +
          '<hr class="nds-divider">' +
          '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item nds-destructive btn-del-rec" data-id="' +
          r.id +
          '"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>' +
          '</div></div>' +
          '</div>' +
          '</div></td></tr>'
        );
      })
      .join('');
    if (tbody.innerHTML !== nextHtml) tbody.innerHTML = nextHtml;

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

    selectedIds = [];
    $('bulk-delete').hidden = true;
    if ((!tableInitialized || opts.forceRefresh) && window.NDS && NDS.Init && NDS.Init.refresh) {
      tableInitialized = true;
      requestAnimationFrame(function () {
        if (window.NDS && NDS.Init && NDS.Init.refresh) NDS.Init.refresh(tbody);
      });
    }
  }

  function detail() {
    var r = cur;
    if (!r) return;
    var info = complianceTone(r.compliance || 0);
    function renderDl(id, items) {
      $(id).innerHTML = items
        .map(function (f) {
          var valHtml = f[0] === 'الحالة' ? badge(r.st) : f[3] ? f[2] : esc(f[1]);
          return (
            '<div class="nds-definition-item"><dt><i class="hgi hgi-stroke ' +
            f[2] +
            '" aria-hidden="true"></i><span class="nds-label">' +
            f[0] +
            '</span></dt><dd>' +
            valHtml +
            '</dd></div>'
          );
        })
        .join('');
    }
    renderDl('detailRequestDl', [
      ['الرقم المميز', r.id, 'hgi-id'],
      ['تاريخ ووقت الطلب', r.req, 'hgi-calendar-03'],
      ['الحالة', r.st, 'hgi-shield-01'],
      ['تاريخ الحالة', r.stDate, 'hgi-clock-01'],
      ['نوع النشاط', r.activityType, 'hgi-file-01'],
      ['التصنيف الفرعي', r.subType, 'hgi-list-view'],
      ['النطاق', r.scope, 'hgi-location-01'],
      ['موقع النطاق', r.location, 'hgi-map-pinpoint-01'],
    ]);
    renderDl('detailExecDl', [
      ['تاريخ الجدولة', r.schedDate, 'hgi-calendar-01'],
      ['الدورية المخططة', r.plannedShift, 'hgi-clock-01'],
      ['وقت الجولة الفعلية', r.schedFrom + ' - ' + r.schedTo, 'hgi-clock-01'],
      ['ساعات الجولات الفعلية', r.actualHours, 'hgi-clock-01'],
      ['عدد الجولات المخططة', r.plannedRounds, 'hgi-layers-01'],
      ['عدد الجولات الفعلية', r.actualRounds, 'hgi-checkmark-circle-02'],
      [
        'نسبة الالتزام بجداول النظافة',
        '<span class="nds-tag nds-sm ' + info.tag + '"><span class="nds-label num">' + r.compliance + '%</span></span>',
        'hgi-chart-line-data-01',
        true,
      ],
      ['معلومات إضافية', r.note, 'hgi-note'],
    ]);
    $('logBody').innerHTML = r.log
      .map(function (l) {
        var p = String(l).split(' — ');
        return (
          '<tr><td>' + esc(p[0] || '-') + '</td><td>' + esc(p[1] || l) + '</td><td>' + esc(r.by || '-') + '</td></tr>'
        );
      })
      .join('');
  }

  function show(editRec) {
    var v = editRec ? 'edit' : location.hash.replace(/^#/, '');
    if (!v || (v === 'view' && !cur)) v = 'list';
    var isWizard = v === 'add' || v === 'edit';
    $('v-list').hidden = v !== 'list';
    $('v-add').hidden = !isWizard;
    $('v-view').hidden = v !== 'view';
    $('acts').hidden = v !== 'list';
    $('actionsDetails').hidden = v !== 'view';

    var mapTitle = { list: 'مؤشرات النظافة', add: 'إضافة سجل', edit: 'تعديل السجل', view: 'تفاصيل السجل' };
    $('title').textContent = (mapTitle[v] || mapTitle.list) + ' | بوابة الحلول الذكية';
    var crumb = '<li><a href="main.html">الرئيسية</a></li>';
    crumb +=
      v === 'list'
        ? '<li class="nds-truncate" aria-current="page">مؤشرات النظافة</li>'
        : '<li><a href="cleanliness-indicators.html" data-crumb-list>مؤشرات النظافة</a></li><li class="nds-truncate" aria-current="page">' +
          esc(mapTitle[v]) +
          '</li>';
    $('pageBreadcrumb').innerHTML = crumb;

    if (isWizard) fillWizard(editRec || null);
    if (v === 'view') detail();
    draw({ forceRefresh: v === 'list' && tableInitialized });
    window.scrollTo(0, 0);
  }

  $('plannedRounds').addEventListener('input', calcCompliance);
  $('actualRounds').addEventListener('input', calcCompliance);

  $('btnToStep2').addEventListener('click', function () {
    var bad = [].find.call(
      $('form').querySelectorAll('[data-form-step="1"] input, [data-form-step="1"] select'),
      function (i) {
        return i.willValidate && !i.checkValidity();
      },
    );
    if (bad) {
      toast('error', 'تنبيه', 'يرجى إكمال الحقول الإلزامية.');
      bad.focus();
      return;
    }
    if (window.NDS && NDS.Stepper) NDS.Stepper.next('cleanStepper');
  });

  $('btnToStep3').addEventListener('click', function () {
    var pct = calcCompliance();
    var info = complianceTone(pct);
    $('rev_activity').textContent = $('activityType').value || '—';
    $('rev_scope').textContent = $('scope').value || '—';
    $('rev_location').textContent = $('location').value || '—';
    $('rev_date').textContent = $('schedDate').value || '—';
    $('rev_shift').textContent = $('plannedShift').value || '—';
    $('rev_compliance').innerHTML =
      '<span class="nds-tag nds-sm ' + info.tag + '"><span class="nds-label num">' + pct + '%</span></span>';
    if (window.NDS && NDS.Stepper) NDS.Stepper.next('cleanStepper');
  });

  document.addEventListener('nds:stepper:change', function (e) {
    if (e.target.id !== 'cleanStepper') return;
    var s = Math.min(e.detail.currentStep, 4);
    showWizardStep(s);
    if (s === 4 && e.detail.currentStep === 4)
      queueMicrotask(function () {
        if (window.NDS && NDS.Stepper) NDS.Stepper.next('cleanStepper');
      });
  });

  $('saveRec').addEventListener('click', function () {
    if (!$('recConfirm').checked) {
      toast('error', 'تنبيه', 'يرجى تأكيد صحة البيانات قبل الحفظ.');
      return;
    }
    var pct = calcCompliance();
    var payload = {
      activityType: $('activityType').value,
      subType: $('subType').value,
      scope: $('scope').value,
      location: $('location').value,
      schedDate: $('schedDate').value,
      plannedShift: $('plannedShift').value,
      schedFrom: $('schedFrom').value || '—',
      schedTo: $('schedTo').value || '—',
      actualHours: $('actualHours').value || '—',
      plannedRounds: Number($('plannedRounds').value) || 0,
      actualRounds: Number($('actualRounds').value) || 0,
      compliance: pct,
      note: $('note').value.trim(),
      st: pct === 100 ? 'تم الإرسال' : 'يوجد ملاحظات',
      stDate: today(),
    };
    var mode = $('recMode').value,
      saved;
    if (mode === 'edit') {
      saved = D.find(function (r) {
        return String(r.id) === $('recEditId').value;
      });
      if (saved) {
        Object.assign(saved, payload);
        saved.log.unshift(today() + ' — تحديث بيانات السجل');
      }
    } else {
      var nextId =
        Math.max.apply(
          null,
          [15].concat(
            D.map(function (r) {
              return r.id;
            }),
          ),
        ) + 1;
      saved = Object.assign(
        { id: nextId, req: today(), by: 'غلا الدوسري', log: [today() + ' — إنشاء وإرسال السجل'] },
        payload,
      );
      D.unshift(saved);
    }
    $('savedRecId').textContent = (saved && saved.id) || '—';
    $('savedRecScope').textContent = (saved && saved.scope) || '—';
    if (window.NDS && NDS.Stepper) NDS.Stepper.next('cleanStepper');
    toast('success', 'تم بنجاح', mode === 'edit' ? 'تم تحديث السجل' : 'تم حفظ السجل وإرساله للمنصة');
  });

  $('btnAddAnotherRec').addEventListener('click', function () {
    show(null);
  });
  $('btnEditCurrent').addEventListener('click', function () {
    if (cur) show(cur);
  });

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
  $('btnShowReports').addEventListener('click', function () {
    openModal('modal-rep');
  });
  $('btnShowImport').addEventListener('click', function () {
    openModal('modal-import');
  });
  document.querySelectorAll('[data-modal-close], .nds-modal-close').forEach(function (b) {
    b.addEventListener('click', function () {
      var m = b.closest('.nds-modal');
      if (m) closeModal(m.id);
    });
  });

  /* سلوك مكون nds-file-upload في نافذة الإضافة عبر إكسل */
  (function () {
    var form = $('importForm'),
      box = form.querySelector('.nds-file-upload'),
      input = $('excelFile');
    var list = box.querySelector('.nds-file-list'),
      remBtn = box.querySelector('.f-rem'),
      viewBtn = box.querySelector('.f-view');
    function renderFileList() {
      var f = input.files && input.files[0];
      remBtn.hidden = !f;
      viewBtn.hidden = !f;
      list.innerHTML = f
        ? '<div class="nds-file-item"><span class="nds-label">' +
          esc(f.name) +
          ' (' +
          Math.max(1, Math.round(f.size / 1024)) +
          ' KB)</span></div>'
        : '';
    }
    input.addEventListener('change', function () {
      var f = input.files && input.files[0];
      if (f && (!/\.xlsx$/i.test(f.name) || f.size > 5242880)) {
        toast('error', 'تنبيه', 'يرجى اختيار ملف XLSX بحجم لا يتجاوز 5 ميغا.');
        input.value = '';
      }
      renderFileList();
    });
    remBtn.addEventListener('click', function () {
      input.value = '';
      renderFileList();
    });
    viewBtn.addEventListener('click', function () {
      var f = input.files && input.files[0];
      if (!f) return;
      var url = URL.createObjectURL(f);
      var a = document.createElement('a');
      a.href = url;
      a.download = f.name;
      a.click();
    });
    $('btnUploadExcel').addEventListener('click', function () {
      var f = input.files && input.files[0];
      if (!f) {
        toast('error', 'تنبيه', 'يرجى اختيار ملف إكسل أولاً.');
        return;
      }
      closeModal('modal-import');
      toast('success', 'تم الرفع', 'تم استلام الملف (' + f.name + ') وجدولة معالجة البيانات.');
    });
  })();

  document.addEventListener('click', function (e) {
    var go = e.target.closest('[data-go]');
    if (go) {
      var t = go.getAttribute('data-go');
      if (!t) {
        history.replaceState(null, '', location.pathname + location.search);
        show();
      } else {
        location.hash = t;
        show();
      }
      return;
    }
    var pg = e.target.closest('[data-page]');
    if (pg) {
      page = +pg.dataset.page;
      draw();
      return;
    }
    var vw = e.target.closest('[data-view]');
    if (vw) {
      cur = D.find(function (r) {
        return String(r.id) === vw.dataset.view;
      });
      if (cur) {
        location.hash = 'view';
        show();
      }
      return;
    }
    var ed = e.target.closest('.btn-edit-rec[data-id]');
    if (ed) {
      var rec = D.find(function (r) {
        return String(r.id) === ed.dataset.id;
      });
      if (rec) show(rec);
      return;
    }
    var dl = e.target.closest('.btn-del-rec[data-id]');
    if (dl) {
      var id = Number(dl.dataset.id);
      NdsAlert.confirm({
        title: 'تأكيد الحذف',
        text: 'هل أنت متأكد من حذف السجل رقم ' + id + '؟',
        danger: true,
        icon: 'hgi-delete-02',
        confirmText: 'حذف',
        cancelText: 'إلغاء',
      }).then(function (ok) {
        if (!ok) return;
        D = D.filter(function (r) {
          return r.id !== id;
        });
        draw({ forceRefresh: true });
        toast('success', 'تم الحذف', 'تم حذف السجل بنجاح');
      });
    }
  });

  $('del').addEventListener('click', function () {
    if (!cur) return;
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف السجل رقم ' + cur.id + '؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      D = D.filter(function (r) {
        return r.id !== cur.id;
      });
      cur = null;
      history.replaceState(null, '', location.pathname + location.search);
      show();
      toast('success', 'تم الحذف', 'تم حذف السجل بنجاح');
    });
  });

  $('fltApplyBtn').addEventListener('click', function () {
    selectedStatuses = [].map.call(
      document.querySelectorAll('#cleanFilterMenu input[type="checkbox"]:checked'),
      function (c) {
        return c.value;
      },
    );
    page = 1;
    draw();
  });
  $('fltClearBtn').addEventListener('click', function () {
    selectedStatuses = [];
    document.querySelectorAll('#cleanFilterMenu input[type="checkbox"]').forEach(function (c) {
      c.checked = false;
    });
    $('fscope').value = '';
    page = 1;
    draw();
  });
  $('fq').addEventListener('input', function () {
    page = 1;
    draw();
  });
  $('btnSearchClean').addEventListener('click', function () {
    page = 1;
    draw();
  });
  $('fscope').addEventListener('change', function () {
    page = 1;
    draw();
  });

  $('cleanTable').addEventListener('nds:selection:change', function (e) {
    selectedIds = (e.detail.items || []).map(function (r) {
      return Number(r.dataset.id);
    });
    $('bulk-delete').hidden = selectedIds.length === 0;
    $('bulk-delete').querySelector('.nds-label').textContent = 'حذف ' + selectedIds.length + ' محدد';
  });
  $('bulk-delete').addEventListener('click', function () {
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
      D = D.filter(function (r) {
        return selectedIds.indexOf(r.id) === -1;
      });
      draw({ forceRefresh: true });
      toast('success', 'تم الحذف', 'تم حذف ' + count + ' سجل بنجاح');
    });
  });

  $('rCsv').addEventListener('click', function () {
    var rows = [
      ['الرقم', 'تاريخ الطلب', 'نوع النشاط', 'النطاق', 'الموقع', 'تاريخ الجدولة', 'نسبة الالتزام', 'الحالة'],
    ].concat(
      D.map(function (r) {
        return [r.id, r.req, r.activityType, r.scope, r.location, r.schedDate, r.compliance + '%', r.st];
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
                  return '"' + String(v).replace(/"/g, '""') + '"';
                })
                .join(',');
            })
            .join('\r\n'),
      ]),
    );
    a.download = 'cleanliness-indicators.csv';
    a.click();
    toast('success', 'تم التصدير', 'تم تصدير التقرير بنجاح');
  });
  $('rPdf').addEventListener('click', function () {
    closeModal('modal-rep');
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
