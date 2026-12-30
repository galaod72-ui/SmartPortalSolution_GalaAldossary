document.addEventListener('DOMContentLoaded', function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ===== الصور: نفس أسلوب صفحة الأخبار (صورة موحدة + عارض NDS.Ipv) ===== */
  var DEFAULT_IMG = '../assets/img/card_img.webp';
  var IMG_FIELDS = [{ key: 'icon', add: 'inputIconImg', edit: 'editIconImg' }];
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
      NDS.Init.refresh(iconsTableBody);
      NDS.Init.refresh(disabledIconsTableBody);
    }
  }

  var iconsTableBody = $('iconsTableBody');
  var iconsTable = $('iconsTable');
  var disabledIconsTableBody = $('disabledIconsTableBody');
  var disabledIconsTable = $('disabledIconsTable');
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
      el: 'iconsListSection',
      actions: 'actionsList',
      title: 'أيقونات فرعية',
      sub: 'إدارة الأيقونات الفرعية والخدمات المرتبطة بها في البوابة',
      crumb: '',
    },
    add: {
      el: 'addIconFormSection',
      actions: null,
      title: 'إضافة أيقونة فرعية جديدة',
      sub: 'إدخال بيانات الأيقونة الفرعية الجديدة ورفع الصور المطلوبة',
      crumb: 'إضافة أيقونة فرعية جديدة',
    },
    edit: {
      el: 'editIconFormSection',
      actions: null,
      title: 'تعديل الأيقونة الفرعية',
      sub: 'تحديث بيانات الأيقونة الفرعية والرابط والترتيب',
      crumb: 'تعديل الأيقونة الفرعية',
    },
    details: {
      el: 'iconDetailsSection',
      actions: 'actionsDetails',
      title: 'تفاصيل الأيقونة الفرعية',
      sub: 'عرض تفاصيل ومعلومات الأيقونة الفرعية وسجل العمليات',
      crumb: 'تفاصيل الأيقونة الفرعية',
    },
    disabled: {
      el: 'disabledSection',
      actions: 'actionsDisabled',
      title: 'الأيقونات المعطلة',
      sub: 'إدارة وعرض الأيقونات الفرعية التي تم إيقاف تفعيلها في النظام',
      crumb: 'الأيقونات المعطلة',
    },
  };

  function renderBreadcrumb(current) {
    var h = '<li><a href="main.html">الرئيسية</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">أيقونات فرعية</li>';
    else
      h +=
        '<li><a href="sub-icons.html" data-crumb-list>أيقونات فرعية</a></li><li class="nds-truncate" aria-current="page">' +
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

  function syncSelects(form) {
    form.querySelectorAll('.nds-form-container.nds-select').forEach(function (box) {
      var hid = box.querySelector('.nds-select-value');
      var vis = box.querySelector('.nds-select-input');
      if (!hid || !vis) return;
      var opt = hid.value ? box.querySelector('.nds-select-option[data-value="' + hid.value + '"]') : null;
      vis.value = opt ? (opt.textContent || '').trim() : hid.value || '';
    });
  }

  function resetFormState(form, prefix) {
    resetImgState(prefix);
    form.reset();
    form.querySelectorAll('.nds-file-list').forEach(function (l) {
      l.innerHTML = '';
    });
    form.querySelectorAll('input[type="file"]').forEach(function (f) {
      try {
        f.value = '';
      } catch (e) {}
    });
    syncSelects(form);
    if (window.NDS && NDS.Forms) {
      form.querySelectorAll('.nds-form-container[data-status="error"]').forEach(function (box) {
        NDS.Forms.clearStatus(box);
      });
    }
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
    if (name === 'add' && prevView !== 'add') resetFormState($('addIconForm'), 'add');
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
  $('btnShowAddIcon').addEventListener('click', function () {
    location.hash = 'add';
  });
  $('btnShowAddIconFromDisabled').addEventListener('click', function () {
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

  iconsTable.addEventListener('nds:selection:change', function (event) {
    selectedRows = event.detail.items;
    bulkDeleteBtn.hidden = selectedRows.length === 0;
    var label = bulkDeleteBtn.querySelector('.nds-label');
    if (label) label.textContent = 'حذف ' + selectedRows.length + ' محدد';
  });

  disabledIconsTable.addEventListener('nds:selection:change', function (event) {
    selectedDisabledRows = event.detail.items;
    bulkDeleteDisabledBtn.hidden = selectedDisabledRows.length === 0;
    var label = bulkDeleteDisabledBtn.querySelector('.nds-label');
    if (label) label.textContent = 'حذف ' + selectedDisabledRows.length + ' محدد';
  });

  bulkDeleteBtn.addEventListener('click', function () {
    if (!selectedRows.length) return;
    var count = selectedRows.length;
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف ' + count + ' أيقونة محددة؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      selectedRows.forEach(removeRow);
      selectedRows = [];
      bulkDeleteBtn.hidden = true;
      refreshTables();
      toast('success', 'تم بنجاح', 'تم حذف ' + count + ' أيقونة بنجاح');
    });
  });

  bulkDeleteDisabledBtn.addEventListener('click', function () {
    if (!selectedDisabledRows.length) return;
    var count = selectedDisabledRows.length;
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف ' + count + ' أيقونة محددة؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      selectedDisabledRows.forEach(removeRow);
      selectedDisabledRows = [];
      bulkDeleteDisabledBtn.hidden = true;
      refreshTables();
      toast('success', 'تم بنجاح', 'تم حذف ' + count + ' أيقونة بنجاح');
    });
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

  function iconFromRow(row) {
    return {
      id: row.getAttribute('data-id'),
      created: row.getAttribute('data-created'),
      title: row.getAttribute('data-title'),
      desc: row.getAttribute('data-desc'),
      img: row.getAttribute('data-img'),
      svg: row.getAttribute('data-svg'),
      url: row.getAttribute('data-url'),
      order: row.getAttribute('data-order'),
      status: row.getAttribute('data-status'),
      logDate: row.getAttribute('data-log-date'),
      logAction: row.getAttribute('data-log-action'),
      logUser: row.getAttribute('data-log-user'),
    };
  }

  function setRowData(row, ic) {
    row.setAttribute('data-id', ic.id);
    row.setAttribute('data-created', ic.created);
    row.setAttribute('data-title', ic.title);
    row.setAttribute('data-desc', ic.desc);
    row.setAttribute('data-img', ic.img);
    row.setAttribute('data-svg', ic.svg);
    row.setAttribute('data-url', ic.url);
    row.setAttribute('data-order', ic.order);
    row.setAttribute('data-status', ic.status);
    row.setAttribute('data-log-date', ic.logDate);
    row.setAttribute('data-log-action', ic.logAction);
    row.setAttribute('data-log-user', ic.logUser);
  }

  function subInner(ic) {
    return (
      '<td colspan="8">' +
      '<div class="nds-toolbar">' +
      '<div class="nds-bar-start"><span class="nds-bar-text">سجل البيانات التفصيلية للأيقونة: ' +
      esc(ic.title) +
      '</span></div>' +
      '<div class="nds-bar-end">' +
      '<button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white btn-details"><span class="nds-label">عرض المزيد</span></button>' +
      '</div>' +
      '</div>' +
      '<table class="nds-table nds-compact">' +
      '<thead><tr><th>الرقم المميز</th><th>عنوان الايقونة</th><th>ترتيب الايقونة</th><th>حالة الايقونة</th><th>رابط الايقونة</th></tr></thead>' +
      '<tbody><tr><td>' +
      esc(ic.id) +
      '</td><td>' +
      esc(ic.title) +
      '</td><td>' +
      esc(ic.order) +
      '</td><td>' +
      esc(ic.status) +
      '</td><td>' +
      esc(ic.url) +
      '</td></tr></tbody>' +
      '</table>' +
      '</td>'
    );
  }

  function rowInner(ic) {
    var statusBadge =
      ic.status === 'مفعل'
        ? '<span class="nds-tag nds-sm" data-status="success"><span class="nds-label">مفعل</span></span>'
        : '<span class="nds-tag nds-sm" data-status="error"><span class="nds-label">معطل</span></span>';
    var imgCell = thumbHtml(imgOf(ic.id, 'icon'), ic.title);

    return (
      '<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
      '<td>' +
      esc(ic.id) +
      '</td>' +
      '<td data-sort-value="' +
      esc(ic.created) +
      '">' +
      esc(ic.created) +
      '</td>' +
      '<td>' +
      esc(ic.title) +
      '</td>' +
      '<td>' +
      imgCell +
      '</td>' +
      '<td>' +
      esc(ic.order) +
      '</td>' +
      '<td>' +
      statusBadge +
      '</td>' +
      '<td class="actions-column">' +
      '<div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="detail-' +
      esc(ic.id) +
      '" aria-expanded="false"><i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i></button>' +
      '<div class="nds-dropmenu" data-portal>' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" title="الإجراءات" aria-label="إجراءات السجل"><i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i></button>' +
      '<div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">' +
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
    var ic = iconFromRow(row);
    $('detId').textContent = ic.id || '-';
    $('detCreated').textContent = ic.created || '-';
    $('detTitle').textContent = ic.title || '-';
    $('detDesc').textContent = ic.desc || '-';
    $('detImg').innerHTML = imgCardHtml(imgOf(ic.id, 'icon'), ic.title);
    $('detSvg').textContent = ic.svg ? 'كود SVG مرفق' : '-';
    ipvRefresh();
    $('detUrl').textContent = ic.url || '-';
    $('detOrder').textContent = ic.order || '-';
    $('detStatus').textContent = ic.status || '-';

    $('logDate').textContent = ic.logDate || ic.created || '-';
    $('logAction').textContent = ic.logAction || 'إضافة';
    $('logUser').textContent = ic.logUser || ic.id + '-مدير النظام';

    var tLog = $('auditLogToggle');
    if (tLog && tLog.getAttribute('aria-expanded') === 'true') tLog.click();

    showView('details');
  }

  function openEdit(row) {
    activeEditingRow = row;
    var editForm = $('editIconForm');
    resetFormState(editForm, 'edit');
    var ic = iconFromRow(row);
    $('editIconTitle').value = ic.title || '';
    $('editIconDesc').value = ic.desc || '';
    $('editIconSvg').value = ic.svg || '';
    $('editIconUrl').value = ic.url || '';
    $('editIconOrder').value = ic.order || '1';

    $('editStatusValue').value = ic.status || 'مفعل';
    $('custom-select-edit-status').value = ic.status || 'مفعل';
    updateImg('edit', 'icon');

    showView('edit');
  }

  function deleteRow(row) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف هذه الأيقونة الفرعية؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      removeRow(row);
      refreshTables();
      toast('success', 'تم بنجاح', 'تم حذف الأيقونة الفرعية بنجاح');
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

  var actions = {
    edit: function () {
      if (activeDetailsRow) openEdit(activeDetailsRow);
    },
    print: function () {
      window.print();
    },
    delete: function () {
      if (activeDetailsRow) {
        var target = activeDetailsRow;
        var wasDisabled = target.getAttribute('data-status') === 'معطل';
        NdsAlert.confirm({
          title: 'تأكيد الحذف',
          text: 'هل أنت متأكد من حذف هذه الأيقونة الفرعية؟',
          danger: true,
          icon: 'hgi-delete-02',
          confirmText: 'حذف',
          cancelText: 'إلغاء',
        }).then(function (ok) {
          if (!ok) return;
          removeRow(target);
          refreshTables();
          if (wasDisabled) {
            location.hash = 'disabled';
          } else {
            showMainList();
          }
          toast('success', 'تم بنجاح', 'تم حذف الأيقونة الفرعية بنجاح');
        });
      }
    },
  };

  document.addEventListener(
    'click',
    function (e) {
      var b = e.target.closest('[data-a]');
      if (!b) return;
      var action = b.dataset.a;
      if (actions[action]) actions[action]();
    },
    true,
  );

  /* ============Add new icon (single page)============ */
  function saveNewIcon() {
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

    var hasFile = $('inputIconImg').files && $('inputIconImg').files.length > 0;
    var newId = String(maxId + 1);

    var ic = {
      id: newId,
      created: dateTimeStr,
      title: $('inputIconTitle').value.trim(),
      desc: $('inputIconDesc').value.trim() || '-',
      img: hasFile ? 'صورة الايقونة' : '-',
      svg: $('inputIconSvg').value.trim(),
      url: $('inputIconUrl').value.trim() || '-',
      order: $('inputIconOrder').value.trim() || '1',
      status: $('addStatusValue').value || 'مفعل',
      logDate: dateTimeStr,
      logAction: 'إضافة',
      logUser: newId + '-غلا الدوسري',
    };
    imgStore[ic.id] = collectImgs('add', ic.id);

    var newTr = document.createElement('tr');
    newTr.className = 'nds-page-item';
    setRowData(newTr, ic);
    newTr.innerHTML = rowInner(ic);

    var newSubTr = document.createElement('tr');
    newSubTr.id = 'detail-' + ic.id;
    newSubTr.className = 'nds-sub';
    newSubTr.hidden = true;
    newSubTr.innerHTML = subInner(ic);

    var targetBody = ic.status === 'معطل' ? disabledIconsTableBody : iconsTableBody;
    targetBody.insertBefore(newSubTr, targetBody.firstChild);
    targetBody.insertBefore(newTr, newSubTr);
    attachRowEvents(newTr);
    refreshTables();
    return ic;
  }

  /* ============ Edit icon (single page)============ */
  function saveEditedIcon() {
    if (!activeEditingRow) throw new Error('no-row');

    var old = iconFromRow(activeEditingRow);
    var hasNewFile = $('editIconImg').files && $('editIconImg').files.length > 0;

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

    var ic = {
      id: old.id,
      created: old.created,
      title: $('editIconTitle').value.trim(),
      desc: $('editIconDesc').value.trim() || '-',
      img: hasNewFile ? 'صورة الايقونة' : removedImg.edit.icon ? '-' : old.img,
      svg: $('editIconSvg').value.trim(),
      url: $('editIconUrl').value.trim() || '-',
      order: $('editIconOrder').value.trim() || '1',
      status: $('editStatusValue').value || 'مفعل',
      logDate: dateTimeStr,
      logAction: 'تعديل',
      logUser: old.id + '-غلا الدوسري',
    };
    imgStore[ic.id] = collectImgs('edit', ic.id);

    setRowData(activeEditingRow, ic);
    activeEditingRow.cells[3].textContent = ic.title;
    activeEditingRow.cells[4].innerHTML = thumbHtml(imgOf(ic.id, 'icon'), ic.title);
    activeEditingRow.cells[5].textContent = ic.order;
    activeEditingRow.cells[6].innerHTML =
      ic.status === 'مفعل'
        ? '<span class="nds-tag nds-sm" data-status="success"><span class="nds-label">مفعل</span></span>'
        : '<span class="nds-tag nds-sm" data-status="error"><span class="nds-label">معطل</span></span>';

    var subTr = $('detail-' + ic.id);
    if (subTr) subTr.innerHTML = subInner(ic);

    var targetBody = ic.status === 'معطل' ? disabledIconsTableBody : iconsTableBody;
    if (activeEditingRow.parentElement !== targetBody) {
      targetBody.insertBefore(activeEditingRow, targetBody.firstChild);
      if (subTr) targetBody.insertBefore(subTr, activeEditingRow.nextSibling);
    }

    attachRowEvents(activeEditingRow);
    refreshTables();
    return ic;
  }

  function bindSingleForm(cfg) {
    var form = $(cfg.form);
    var busy = false;

    function handleSave() {
      if (busy) return;
      busy = true;
      var btn = $(cfg.submitBtn);
      if (btn && window.NDS && NDS.State) NDS.State.add(btn, 'loading');

      Promise.resolve()
        .then(function () {
          return cfg.save();
        })
        .then(function (ic) {
          toast('success', 'تم بنجاح', cfg.successToast);
          if (ic.status === 'معطل') location.hash = 'disabled';
          else showMainList();
        })
        .catch(function () {
          toast('error', 'تعذر الحفظ', 'تحقق من البيانات وحاول مرة أخرى.');
        })
        .then(function () {
          busy = false;
          if (btn && window.NDS && NDS.State) NDS.State.remove(btn, 'loading');
        });
    }

    form.addEventListener('nds:formValid', handleSave);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (window.NDS && NDS.Forms && NDS.Forms.validateForm) {
        if (!NDS.Forms.validateForm(form).valid) {
          toast('error', 'تنبيه', 'يرجى تعبئة الحقول المطلوبة.');
        }
      } else {
        if (validate([{ id: cfg.nameId, msg: 'الرجاء كتابة عنوان الأيقونة' }])) handleSave();
      }
    });

    syncSelects(form);
  }

  setupImgControls('add');
  setupImgControls('edit');

  bindSingleForm({
    form: 'addIconForm',
    submitBtn: 'btnSubmitAddIcon',
    nameId: 'inputIconTitle',
    save: saveNewIcon,
    successToast: 'تمت إضافة الأيقونة الفرعية بنجاح',
  });

  bindSingleForm({
    form: 'editIconForm',
    submitBtn: 'btnSubmitEditIcon',
    nameId: 'editIconTitle',
    save: saveEditedIcon,
    successToast: 'تم تحديث بيانات الأيقونة الفرعية بنجاح',
  });

  ipvRefresh();
  if (location.hash) syncSectionWithHash();
});
