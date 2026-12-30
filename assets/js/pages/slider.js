document.addEventListener('DOMContentLoaded', function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ===== الصور: نفس أسلوب صفحة الأخبار (صورة موحدة + عارض NDS.Ipv) ===== */
  var DEFAULT_IMG = '../assets/img/card_img.webp';
  var IMG_FIELDS = [
    { key: 'web', add: 'inputImgWeb', edit: 'editImgWeb' },
    { key: 'mob', add: 'inputImgMob', edit: 'editImgMob' },
    { key: 'webNew', add: 'inputImgWebNew', edit: 'editImgWebNew' },
    { key: 'mobNew', add: 'inputImgMobNew', edit: 'editImgMobNew' },
    { key: 'detailsNew', add: 'inputImgDetailsNew', edit: 'editImgDetailsNew' },
  ];
  var imgStore = {};
  var pendImg = { add: {}, edit: {} };
  var removedImg = { add: {}, edit: {} };
  var ipvViewer = null;

  function ipvOpen(el) {
    if (!(window.NDS && NDS.Ipv && el)) return;
    ipvViewer = ipvViewer || NDS.Ipv.create();
    ipvViewer.open(el);
  }
  function ipvShow(prefix, key, url) {
    var box = $(prefix + 'IpvCard_' + key),
      img = $(prefix + 'IpvThumb_' + key);
    if (!box || !img) return;
    if (!url) {
      box.hidden = true;
      img.removeAttribute('src');
      img.removeAttribute('data-ipv-full');
      return;
    }
    img.src = url;
    img.setAttribute('data-ipv-full', url);
    box.hidden = false;
    ipvRefresh();
  }
  function imgOf(id, key) {
    return (imgStore[id] && imgStore[id][key]) || DEFAULT_IMG;
  }
  function thumbHtml(url, alt) {
    return '<img class="cp-news-thumb" src="' + esc(url) + '" data-ipv-full="' + esc(url) + '" alt="' + esc(alt) + '">';
  }
  function imgCardHtml(url, alt) {
    return (
      '<div class="nds-ipv-image-card"><img class="nds-ipv-thumbnail" src="' +
      esc(url) +
      '" data-ipv-full="' +
      esc(url) +
      '" alt="' +
      esc(alt) +
      '"></div>'
    );
  }
  function currentImgUrl(prefix, key) {
    if (prefix === 'add') return pendImg.add[key] || '';
    if (pendImg.edit[key]) return pendImg.edit[key];
    if (removedImg.edit[key] || !activeEditingRow) return '';
    return imgOf(activeEditingRow.getAttribute('data-id'), key);
  }
  function updateImg(prefix, key) {
    var url = currentImgUrl(prefix, key);
    var pv = $(prefix + 'PrevBtn_' + key),
      rm = $(prefix + 'RemBtn_' + key);
    if (pv) pv.hidden = !url;
    if (rm) rm.hidden = !url;
    ipvShow(prefix, key, url);
  }
  function resetImgState(prefix) {
    pendImg[prefix] = {};
    removedImg[prefix] = {};
    IMG_FIELDS.forEach(function (f) {
      updateImg(prefix, f.key);
    });
  }
  function collectImgs(prefix, id) {
    var out = {};
    IMG_FIELDS.forEach(function (f) {
      out[f.key] =
        pendImg[prefix][f.key] || (prefix === 'edit' && !removedImg.edit[f.key] ? imgOf(id, f.key) : DEFAULT_IMG);
    });
    return out;
  }
  function readImg(file) {
    return new Promise(function (res) {
      if (!file) return res('');
      var fr = new FileReader();
      fr.onerror = function () {
        res('');
      };
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          res(fr.result);
        };
        im.onerror = function () {
          res('');
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function setupImgControls(prefix) {
    IMG_FIELDS.forEach(function (f) {
      var input = $(f[prefix]),
        pv = $(prefix + 'PrevBtn_' + f.key),
        rm = $(prefix + 'RemBtn_' + f.key);
      if (!input || !pv || !rm) return;
      input.addEventListener('change', function () {
        var file = this.files[0];
        if (!file) return;
        readImg(file).then(function (url) {
          if (!url) return;
          pendImg[prefix][f.key] = url;
          removedImg[prefix][f.key] = false;
          updateImg(prefix, f.key);
        });
      });
      pv.addEventListener('click', function () {
        ipvOpen($(prefix + 'IpvThumb_' + f.key));
      });
      rm.addEventListener('click', function () {
        input.value = '';
        var box = input.closest('.nds-file-upload');
        var list = box && box.querySelector('.nds-file-list');
        if (list) list.innerHTML = '';
        delete pendImg[prefix][f.key];
        if (prefix === 'edit') removedImg.edit[f.key] = true;
        updateImg(prefix, f.key);
      });
    });
  }
  function refreshTables() {
    setTimeout(ipvRefresh, 0);
    if (window.NDS && NDS.Init) {
      NDS.Init.refresh(sliderTableBody);
      NDS.Init.refresh(disabledSliderTableBody);
    }
  }

  var sliderTableBody = $('sliderTableBody');
  var sliderTable = $('sliderTable');
  var disabledSliderTableBody = $('disabledSliderTableBody');
  var disabledSliderTable = $('disabledSliderTable');
  var bulkDeleteBtn = $('bulk-delete');
  var bulkDeleteDisabledBtn = $('bulk-delete-disabled');
  var pageTitle = $('pageHeaderTitle');
  var pageSubtitle = $('pageSubtitle');
  var selectedRows = [];
  var selectedDisabledRows = [];
  var activeEditingRow = null;
  var activeDetailsRow = null;

  var views = {
    list: {
      el: 'sliderListSection',
      actions: 'actionsList',
      title: 'السلايدر',
      sub: 'إدارة الصور الترويجية وعناصر السلايدر المتحركة في الواجهة الرئيسية',
      crumb: '',
    },
    add: {
      el: 'addSliderFormSection',
      actions: null,
      title: 'إضافة سلايدر جديد',
      sub: 'إدخال بيانات السلايدر الجديد ورفع الصور المطلوبة',
      crumb: 'إضافة سلايدر جديد',
    },
    edit: {
      el: 'editSliderFormSection',
      actions: null,
      title: 'تعديل سلايدر',
      sub: 'تحديث بيانات السلايدر والصور والروابط الخاصة به',
      crumb: 'تعديل سلايدر',
    },
    details: {
      el: 'sliderDetailsSection',
      actions: 'actionsDetails',
      title: 'تفاصيل السلايدر',
      sub: 'عرض تفاصيل ومعلومات السلايدر',
      crumb: 'تفاصيل السلايدر',
    },
    disabled: {
      el: 'disabledSection',
      actions: 'actionsDisabled',
      title: 'السلايدرات المعطلة',
      sub: 'إدارة وعرض السلايدرات التي تم إيقاف تفعيلها في النظام',
      crumb: 'السلايدرات المعطلة',
    },
  };

  function renderBreadcrumb(current) {
    var h = '<li><a href="main.html">الرئيسية</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">السلايدر</li>';
    else
      h +=
        '<li><a href="slider.html" data-crumb-list>السلايدر</a></li><li class="nds-truncate" aria-current="page">' +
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

  var currentView = 'list';

  function showView(name) {
    var v = views[name];
    var prevView = currentView;
    currentView = name;
    Object.keys(views).forEach(function (k) {
      var el = $(views[k].el);
      if (el) el.hidden = k !== name;

      var act = views[k].actions ? $(views[k].actions) : null;
      if (act) act.hidden = k !== name;
    });
    pageTitle.textContent = v.title;
    pageSubtitle.textContent = v.sub;
    renderBreadcrumb(v.crumb);
    clearStatuses();
    if (name === 'add' && prevView !== 'add') resetWizard('addStepper');
    window.scrollTo(0, 0);
  }

  function showMainList() {
    showView('list');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }

  function syncSectionWithHash() {
    var h = location.hash.replace(/^#/, '');
    if (h === 'add') showView('add');
    else if (h === 'disabled') showView('disabled');
    else showMainList();
  }
  $('btnShowAddSlider').addEventListener('click', function () {
    location.hash = 'add';
  });
  $('btnShowAddSliderFromDisabled').addEventListener('click', function () {
    location.hash = 'add';
  });
  $('btnShowDisabled').addEventListener('click', function () {
    location.hash = 'disabled';
  });
  $('btnShowActive').addEventListener('click', showMainList);
  window.addEventListener('hashchange', syncSectionWithHash);

  document.querySelectorAll('.btn-cancel-action').forEach(function (btn) {
    btn.addEventListener('click', showMainList);
  });

  sliderTable.addEventListener('nds:selection:change', function (event) {
    selectedRows = event.detail.items;
    bulkDeleteBtn.hidden = selectedRows.length === 0;
    var label = bulkDeleteBtn.querySelector('.nds-label');
    if (label) label.textContent = 'حذف ' + selectedRows.length + ' محدد';
  });

  disabledSliderTable.addEventListener('nds:selection:change', function (event) {
    selectedDisabledRows = event.detail.items;
    bulkDeleteDisabledBtn.hidden = selectedDisabledRows.length === 0;
    var label = bulkDeleteDisabledBtn.querySelector('.nds-label');
    if (label) label.textContent = 'حذف ' + selectedDisabledRows.length + ' محدد';
  });

  function validate(rules) {
    var first = null;
    rules.forEach(function (r) {
      var input = $(r.id);
      var box = input ? input.closest('.nds-form-container') : null;
      if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
      if (!input || !(input.value || '').trim()) {
        if (box && window.NDS && NDS.Forms) NDS.Forms.setStatus({ element: box, status: 'error', message: r.msg });
        first = first || box;
      }
    });
    if (first) {
      toast('error', 'تنبيه', 'يرجى تعبئة الحقول المطلوبة.');
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  }

  function sliderFromRow(row) {
    return {
      id: row.getAttribute('data-id'),
      created: row.getAttribute('data-created'),
      name: row.getAttribute('data-name'),
      text: row.getAttribute('data-text'),
      url: row.getAttribute('data-url'),
      order: row.getAttribute('data-order'),
      status: row.getAttribute('data-status'),
      type: row.getAttribute('data-type'),
      startdate: row.getAttribute('data-startdate'),
      enddate: row.getAttribute('data-enddate'),
      pubagency: row.getAttribute('data-pubagency'),
      hasdetails: row.getAttribute('data-hasdetails'),
      details: row.getAttribute('data-details'),
      external: row.getAttribute('data-external'),
    };
  }

  function setRowData(row, s) {
    row.setAttribute('data-id', s.id);
    row.setAttribute('data-created', s.created);
    row.setAttribute('data-name', s.name);
    row.setAttribute('data-text', s.text);
    row.setAttribute('data-url', s.url);
    row.setAttribute('data-order', s.order);
    row.setAttribute('data-status', s.status);
    row.setAttribute('data-type', s.type);
    row.setAttribute('data-startdate', s.startdate);
    row.setAttribute('data-enddate', s.enddate);
    row.setAttribute('data-pubagency', s.pubagency);
    row.setAttribute('data-hasdetails', s.hasdetails);
    row.setAttribute('data-details', s.details);
    row.setAttribute('data-external', s.external);
  }

  function subInner(s) {
    return (
      '<td colspan="8">' +
      '<div class="nds-toolbar">' +
      '<div class="nds-bar-start"><span class="nds-bar-text">سجل البيانات التفصيلية للسلايدر: ' +
      esc(s.name) +
      '</span></div>' +
      '<div class="nds-bar-end">' +
      '<button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white btn-details"><span class="nds-label">المزيد</span></button>' +
      '</div>' +
      '</div>' +
      '<table class="nds-table nds-compact">' +
      '<thead><tr><th>الرقم المميز</th><th>اسم السلايدر</th><th>الترتيب</th><th>الحالة</th><th>نوع السلايدر</th><th>الرابط عند الضغط</th></tr></thead>' +
      '<tbody><tr><td>' +
      esc(s.id) +
      '</td><td>' +
      esc(s.name) +
      '</td><td>' +
      esc(s.order) +
      '</td><td>' +
      esc(s.status) +
      '</td><td>' +
      esc(s.type) +
      '</td><td>' +
      esc(s.url) +
      '</td></tr></tbody>' +
      '</table>' +
      '</td>'
    );
  }

  function rowInner(s) {
    var statusBadge =
      s.status === 'مفعل'
        ? '<span class="nds-tag nds-sm" data-status="success"><span class="nds-label">مفعل</span></span>'
        : '<span class="nds-tag nds-sm" data-status="error"><span class="nds-label">معطل</span></span>';
    return (
      '<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
      '<td>' +
      esc(s.id) +
      '</td>' +
      '<td data-sort-value="' +
      esc(s.created) +
      '">' +
      esc(s.created) +
      '</td>' +
      '<td>' +
      esc(s.name) +
      '</td>' +
      '<td>' +
      thumbHtml(imgOf(s.id, 'web'), s.name) +
      '</td>' +
      '<td>' +
      esc(s.order) +
      '</td>' +
      '<td>' +
      statusBadge +
      '</td>' +
      '<td class="actions-column">' +
      '<div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="detail-' +
      esc(s.id) +
      '" aria-expanded="false"><i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i></button>' +
      '<div class="nds-dropmenu" data-portal>' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" title="الإجراءات" aria-label="إجراءات السجل"><i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i></button>' +
      '<div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">' +
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item btn-details"><i class="hgi hgi-stroke hgi-eye" aria-hidden="true"></i><span class="nds-label">التفاصيل الكاملة</span></button>' +
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item btn-edit"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>' +
      '<hr class="nds-divider">' +
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item nds-destructive btn-delete"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>' +
      '</div></div>' +
      '</div>' +
      '</div>' +
      '</td>'
    );
  }

  function openDetails(row) {
    activeDetailsRow = row;
    activeEditingRow = row;
    var s = sliderFromRow(row);
    $('detId').textContent = s.id || '-';
    $('detCreated').textContent = s.created || '-';
    $('detName').textContent = s.name || '-';
    $('detImgWeb').innerHTML = imgCardHtml(imgOf(s.id, 'web'), 'صورة السلايدر - ويب');
    $('detImgMob').innerHTML = imgCardHtml(imgOf(s.id, 'mob'), 'صورة السلايدر - جوال');
    $('detUrl').textContent = s.url || '-';
    $('detImgWebNew').innerHTML = imgCardHtml(imgOf(s.id, 'webNew'), 'صورة السلايدر - ويب الموقع الجديد');
    $('detImgMobNew').innerHTML = imgCardHtml(imgOf(s.id, 'mobNew'), 'صورة السلايدر - جوال الموقع الجديد');
    $('detText').textContent = s.text || '-';
    $('detPubAgency').textContent = s.pubagency || '-';
    $('detHasDetails').textContent = s.hasdetails || '-';
    $('detDetailsText').textContent = s.details || '-';
    $('detImgDetailsNew').innerHTML = imgCardHtml(imgOf(s.id, 'detailsNew'), 'صورة التفاصيل - الموقع الجديد');
    $('detAttachmentsNew').textContent = 'قائمة المرفقات - الموقع الجديد';
    ipvRefresh();
    $('detStatus').textContent = s.status || '-';
    $('detType').textContent = s.type || '-';
    $('detStartDate').textContent = s.startdate || '-';
    $('detEndDate').textContent = s.enddate || '-';
    $('detExternal').textContent = s.external || '-';

    /* بطاقة الملخص */
    var statusTag = $('detBannerStatusTag');
    if (statusTag) statusTag.setAttribute('data-status', s.status === 'معطل' ? 'error' : 'success');

    showView('details');

    /* القسم الأول مفتوح والبقية مغلقة */
    setAccordion($('sliderBasicToggle'), true);
    setAccordion($('sliderMediaToggle'), false);
    setAccordion($('sliderPublishToggle'), false);
  }

  function openEdit(row) {
    activeEditingRow = row;
    resetWizard('editStepper');
    var s = sliderFromRow(row);
    $('editSliderName').value = s.name || '';
    $('editSliderText').value = s.text || '';
    $('editUrl').value = s.url || '';
    $('editOrder').value = s.order || '1';
    $('editStartDate').value = s.startdate || '';
    $('editEndDate').value = s.enddate || '';
    $('editPubAgency').value = s.pubagency || '';
    $('editDetailsText').value = s.details || '';

    $('editStatusValue').value = s.status || 'مفعل';
    $('custom-select-edit-status').value = s.status || 'مفعل';

    $('editTypeValue').value = s.type || 'دائم';
    $('custom-select-edit-type').value = s.type || 'دائم';

    $('editHasDetailsValue').value = s.hasdetails || 'لا';
    $('custom-select-edit-hasdetails').value = s.hasdetails || 'لا';

    $('editExternalValue').value = s.external || 'لا';
    $('custom-select-edit-external').value = s.external || 'لا';

    showView('edit');
  }

  function deleteRow(row) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف هذا السلايدر؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      removeRow(row);
      refreshTables();
      toast('success', 'تم بنجاح', 'تم حذف السلايدر بنجاح');
    });
  }

  function attachRowEvents(row) {
    var sub = $('detail-' + row.getAttribute('data-id'));
    row.querySelectorAll('.btn-details').forEach(function (b) {
      b.onclick = function () {
        openDetails(row);
      };
    });
    if (sub)
      sub.querySelectorAll('.btn-details').forEach(function (b) {
        b.onclick = function () {
          openDetails(row);
        };
      });
    var edit = row.querySelector('.btn-edit');
    if (edit)
      edit.onclick = function () {
        openEdit(row);
      };
    var del = row.querySelector('.btn-delete');
    if (del)
      del.onclick = function () {
        deleteRow(row);
      };
  }
  document.querySelectorAll('tr.nds-page-item').forEach(attachRowEvents);

  const actions = {
    edit: () => {
      if (activeDetailsRow) openEdit(activeDetailsRow);
    },
    print: () => window.print(),
    delete: () => {
      if (activeDetailsRow) {
        deleteRow(activeDetailsRow);
        showMainList();
      }
    },
  };

  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const action = b.dataset.a;
      if (actions[action]) actions[action]();
    },
    true,
  );

  /* =====================================================================
         معالج الخطوات (إضافة / تعديل) — نفس آلية form-template.html:
         nds-stepper + لوحات data-form-step + NDS.Forms.validateForm + NDS.Stepper.next
         ===================================================================== */
  var wizards = {};

  function valueOf(id) {
    var el = $(id);
    return el ? (el.value || '').trim() : '';
  }

  function fileNames(id) {
    var el = $(id);
    if (!el) return '';
    var names = [];
    if (el.files && el.files.length) {
      for (var i = 0; i < el.files.length; i++) names.push(el.files[i].name);
    } else {
      var box = el.closest('.nds-file-upload');
      if (box)
        box.querySelectorAll('.nds-file-list .nds-label').forEach(function (l) {
          var t = (l.textContent || '').trim();
          if (t) names.push(t);
        });
    }
    return names.join('، ');
  }

  /* يعرض نص الخيار المختار داخل حقل القائمة المنسدلة (القيمة الافتراضية المخزنة في الحقل المخفي) */
  function syncSelects(form) {
    form.querySelectorAll('.nds-form-container.nds-select').forEach(function (box) {
      var hid = box.querySelector('.nds-select-value');
      var vis = box.querySelector('.nds-select-input');
      if (!hid || !vis) return;
      var opt = hid.value ? box.querySelector('.nds-select-option[data-value="' + hid.value + '"]') : null;
      vis.value = opt ? (opt.textContent || '').trim() : hid.value || '';
    });
  }

  function populateReview(form) {
    form.querySelectorAll('[data-review-source]').forEach(function (t) {
      t.textContent = valueOf(t.dataset.reviewSource) || '—';
    });
    form.querySelectorAll('[data-review-files]').forEach(function (t) {
      t.textContent = fileNames(t.dataset.reviewFiles) || '—';
    });
  }

  function resetWizard(stepperId) {
    var w = wizards[stepperId];
    if (!w) return;
    resetImgState(stepperId === 'addStepper' ? 'add' : 'edit');
    w.silent = true;
    w.form.reset();
    w.form.querySelectorAll('.nds-file-list').forEach(function (l) {
      l.innerHTML = '';
    });
    w.form.querySelectorAll('input[type="file"]').forEach(function (f) {
      try {
        f.value = '';
      } catch (e) {}
    });
    syncSelects(w.form);
    if (window.NDS && NDS.Forms) {
      w.form.querySelectorAll('.nds-form-container[data-status="error"]').forEach(function (box) {
        NDS.Forms.clearStatus(box);
      });
    }
    w.showPanel(1);
    var goto1 = w.form.querySelector('[data-wizard-reset]');
    if (goto1) goto1.click();
    setTimeout(function () {
      w.silent = false;
    }, 150);
  }

  function stepIsValid(w, btn) {
    var ok = true;
    if (window.NDS && NDS.Forms && NDS.Forms.validateForm) {
      ok = NDS.Forms.validateForm(btn).valid;
    } else {
      var panel = btn.closest('[data-form-step]');
      if (panel && panel.dataset.formStep === '1') ok = validate([{ id: w.nameId, msg: 'الرجاء كتابة اسم السلايدر' }]);
      return ok;
    }
    if (!ok) toast('error', 'تنبيه', 'يرجى تعبئة الحقول المطلوبة.');
    return ok;
  }

  function initWizard(cfg) {
    var section = $(cfg.section);
    var form = $(cfg.form);
    var panels = form.querySelectorAll('[data-form-step]');
    var notice = section.querySelector('.nds-note[data-status="error"]');
    var w = {
      stepper: cfg.stepper,
      section: section,
      form: form,
      nameId: cfg.nameId,
      reviewStep: 4,
      successStep: 5,
      silent: false,
      busy: false,
      saved: null,
    };
    wizards[cfg.stepper] = w;

    w.showPanel = function (step) {
      panels.forEach(function (p) {
        p.hidden = parseInt(p.dataset.formStep, 10) !== step;
      });
      if (notice) notice.hidden = step === w.successStep;
      if (w.silent || section.hidden) return;
      if (window.NDS && NDS.scrollBelowNav) NDS.scrollBelowNav(section, { offsetVar: '--ft-scroll-offset' });
      var panel = form.querySelector('[data-form-step]:not([hidden])');
      if (panel) focusFirstField(panel);
    };

    /* «متابعة» خطوة مشروطة بالتحقق، لذلك نحركها من JS وليس بـ data-stepper-control */
    form.querySelectorAll('[data-ft-continue]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (stepIsValid(w, btn)) NDS.Stepper.next(cfg.stepper);
      });
    });

    /* الحفظ: ننتقل للخطوة الأخيرة من نتيجة الحفظ لا من الضغطة */
    function submitFlow() {
      if (w.busy) return;
      w.busy = true;
      var btn = form.querySelector('[data-wizard-submit]');
      if (btn && window.NDS && NDS.State) NDS.State.add(btn, 'loading');
      Promise.resolve()
        .then(function () {
          return cfg.save();
        })
        .then(function (s) {
          w.saved = s;
          var n = form.querySelector('[data-saved-name]');
          if (n) n.textContent = s.name || '—';
          var i = form.querySelector('[data-saved-id]');
          if (i) i.textContent = s.id || '—';
          NDS.Stepper.next(cfg.stepper);
          toast('success', 'تم بنجاح', cfg.successToast);
        })
        .catch(function () {
          toast('error', 'تعذر الحفظ', 'تحقق من البيانات وحاول مرة أخرى.');
        })
        .then(function () {
          w.busy = false;
          if (btn && window.NDS && NDS.State) NDS.State.remove(btn, 'loading');
        });
    }
    form.addEventListener('nds:formValid', submitFlow);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!(window.NDS && NDS.Forms)) submitFlow();
    });

    /* أزرار شاشة النجاح */
    var done = form.querySelector('[data-wizard-done]');
    if (done)
      done.addEventListener('click', function () {
        if (w.saved && w.saved.status === 'معطل') location.hash = 'disabled';
        else showMainList();
      });
    var again = form.querySelector('[data-wizard-again]');
    if (again)
      again.addEventListener('click', function () {
        resetWizard(cfg.stepper);
      });
    var det = form.querySelector('[data-wizard-details]');
    if (det)
      det.addEventListener('click', function () {
        if (activeEditingRow) openDetails(activeEditingRow);
      });

    syncSelects(form);
  }

  document.addEventListener('nds:stepper:change', function (e) {
    var w = wizards[e.target.id];
    if (!w) return;
    var step = e.detail.currentStep;
    var panelStep = Math.min(step, w.successStep);
    w.showPanel(panelStep);
    if (panelStep === w.reviewStep) populateReview(w.form);
    /* next() إضافية في آخر خطوة تضع علامة «مكتمل» على كل الخطوات */
    if (panelStep === w.successStep && step === w.successStep) {
      queueMicrotask(function () {
        NDS.Stepper.next(w.stepper);
      });
    }
  });

  /* ---------- حفظ سلايدر جديد ---------- */
  function saveNewSlider() {
    var maxId = 0;
    document.querySelectorAll('tr.nds-page-item').forEach(function (r) {
      maxId = Math.max(maxId, parseInt(r.getAttribute('data-id'), 10) || 0);
    });

    var now = new Date();
    var pad = function (n) {
      return (n < 10 ? '0' : '') + n;
    };
    var dateTimeStr =
      now.getFullYear() +
      '-' +
      pad(now.getMonth() + 1) +
      '-' +
      pad(now.getDate()) +
      ' ' +
      pad(now.getHours()) +
      ':' +
      pad(now.getMinutes()) +
      ':' +
      pad(now.getSeconds());

    var s = {
      id: String(maxId + 1),
      created: dateTimeStr,
      name: $('inputSliderName').value.trim(),
      text: $('inputSliderText').value.trim(),
      url: $('inputUrl').value.trim(),
      order: $('inputOrder').value.trim() || '1',
      status: $('addStatusValue').value || 'مفعل',
      type: $('addTypeValue').value || 'دائم',
      startdate: $('inputStartDate').value.trim(),
      enddate: $('inputEndDate').value.trim(),
      pubagency: $('inputPubAgency').value.trim(),
      hasdetails: $('addHasDetailsValue').value || 'لا',
      details: $('inputDetailsText').value.trim(),
      external: $('addExternalValue').value || 'لا',
    };
    imgStore[s.id] = collectImgs('add', s.id);

    var newTr = document.createElement('tr');
    newTr.className = 'nds-page-item';
    setRowData(newTr, s);
    newTr.innerHTML = rowInner(s);

    var newSubTr = document.createElement('tr');
    newSubTr.id = 'detail-' + s.id;
    newSubTr.className = 'nds-sub';
    newSubTr.hidden = true;
    newSubTr.innerHTML = subInner(s);

    var targetBody = s.status === 'معطل' ? disabledSliderTableBody : sliderTableBody;
    targetBody.insertBefore(newSubTr, targetBody.firstChild);
    targetBody.insertBefore(newTr, newSubTr);
    attachRowEvents(newTr);
    refreshTables();
    return s;
  }

  /* ---------- حفظ تعديلات سلايدر ---------- */
  function saveEditedSlider() {
    if (!activeEditingRow) throw new Error('no-row');

    var old = sliderFromRow(activeEditingRow);
    var s = {
      id: old.id,
      created: old.created,
      name: $('editSliderName').value.trim(),
      text: $('editSliderText').value.trim(),
      url: $('editUrl').value.trim(),
      order: $('editOrder').value.trim() || '1',
      status: $('editStatusValue').value || 'مفعل',
      type: $('editTypeValue').value || 'دائم',
      startdate: $('editStartDate').value.trim(),
      enddate: $('editEndDate').value.trim(),
      pubagency: $('editPubAgency').value.trim(),
      hasdetails: $('editHasDetailsValue').value || 'لا',
      details: $('editDetailsText').value.trim(),
      external: $('editExternalValue').value || 'لا',
    };
    imgStore[s.id] = collectImgs('edit', s.id);

    setRowData(activeEditingRow, s);
    activeEditingRow.cells[3].textContent = s.name;
    activeEditingRow.cells[4].innerHTML = thumbHtml(imgOf(s.id, 'web'), s.name);
    activeEditingRow.cells[5].textContent = s.order;
    activeEditingRow.cells[6].innerHTML =
      s.status === 'مفعل'
        ? '<span class="nds-tag nds-sm" data-status="success"><span class="nds-label">مفعل</span></span>'
        : '<span class="nds-tag nds-sm" data-status="error"><span class="nds-label">معطل</span></span>';

    var subTr = $('detail-' + s.id);
    if (subTr) subTr.innerHTML = subInner(s);

    var targetBody = s.status === 'معطل' ? disabledSliderTableBody : sliderTableBody;
    if (activeEditingRow.parentElement !== targetBody) {
      targetBody.insertBefore(activeEditingRow, targetBody.firstChild);
      if (subTr) targetBody.insertBefore(subTr, activeEditingRow.nextSibling);
    }

    attachRowEvents(activeEditingRow);
    refreshTables();
    return s;
  }

  setupImgControls('add');
  setupImgControls('edit');

  initWizard({
    section: 'addSliderFormSection',
    form: 'addSliderForm',
    stepper: 'addStepper',
    nameId: 'inputSliderName',
    save: saveNewSlider,
    successToast: 'تمت إضافة السلايدر الجديد بنجاح',
  });
  initWizard({
    section: 'editSliderFormSection',
    form: 'editSliderForm',
    stepper: 'editStepper',
    nameId: 'editSliderName',
    save: saveEditedSlider,
    successToast: 'تم تحديث بيانات السلايدر بنجاح',
  });

  ipvRefresh();
  if (location.hash) syncSectionWithHash();
});
