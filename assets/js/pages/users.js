function cpUserToggle(name) {
  NdsAlert.confirm({
    title: 'تأكيد الإيقاف',
    text: 'هل ترغب بإيقاف الحساب («' + (name || 'المستخدم') + '»)؟ لن يتمكن من الدخول، وتبقى بياناته وسجله.',
    danger: true,
    icon: 'hgi-cancel-circle',
    confirmText: 'إيقاف',
    cancelText: 'إلغاء',
    input: {
      label: 'سبب الإيقاف',
      placeholder: 'اكتب سبب إيقاف الحساب',
      required: true,
      maxlength: 250,
      requiredText: 'الرجاء كتابة سبب الإيقاف',
    },
  }).then(function (reason) {
    if (!reason) return;
    NdsAlert.toast('success', 'تم الإيقاف', 'تم إيقاف المستخدم بنجاح');
  });
}

document.addEventListener('DOMContentLoaded', function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function refreshTable() {
    if (window.NDS && NDS.Init) NDS.Init.refresh(usersTableBody);
  }

  var usersTableBody = $('usersTableBody');
  var usersTable = $('usersTable');
  var bulkDeleteBtn = $('bulk-delete');
  var pageTitle = $('pageHeaderTitle');
  var pageSubtitle = $('pageSubtitle');
  var selectedRows = [];
  var activeEditingRow = null;
  var activeDetailsRow = null;

  /* ============ Sections ============ */
  var views = {
    list: {
      el: 'usersListSection',
      actions: 'actionsList',
      title: 'المستخدمون',
      sub: 'إدارة المستخدمين والصلاحيات الخاصة ببوابة الحلول الذكية',
      crumb: '',
    },
    add: {
      el: 'addUserFormSection',
      actions: null,
      title: 'إضافة مستخدم جديد',
      sub: 'إدخال بيانات المستخدم الجديد وتحديد الصلاحيات',
      crumb: 'إضافة مستخدم جديد',
    },
    edit: {
      el: 'editUserFormSection',
      actions: null,
      title: 'تعديل مستخدم',
      sub: 'تحديث بيانات المستخدم والصلاحيات الخاصة به في النظام',
      crumb: 'تعديل مستخدم',
    },
    details: {
      el: 'userDetailsSection',
      actions: 'actionsDetails',
      title: 'تفاصيل المستخدم',
      sub: 'عرض تفاصيل ومعلومات المستخدم وسجل العمليات',
      crumb: 'تفاصيل المستخدم',
    },
  };

  function renderBreadcrumb(current) {
    var h = '<li><a href="main.html">الرئيسية</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">المستخدمون</li>';
    else
      h +=
        '<li><a href="users.html" data-crumb-list>المستخدمون</a></li><li class="nds-truncate" aria-current="page">' +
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
    pageTitle.textContent = v.title;
    pageSubtitle.textContent = v.sub;
    renderBreadcrumb(v.crumb);
    clearStatuses();
    window.scrollTo(0, 0);
  }

  function showMainList() {
    showView('list');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }

  /* ============ Reports Modal ============ */
  function openReportsModal() {
    var modal = $('modal-rep');
    if (!modal) return;
    if (window.NDS && NDS.Modal && typeof NDS.Modal.open === 'function') {
      NDS.Modal.open(modal);
    } else {
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
    }
  }

  function closeReportsModal() {
    var modal = $('modal-rep');
    if (!modal) return;
    if (window.NDS && NDS.Modal && typeof NDS.Modal.close === 'function') {
      NDS.Modal.close(modal);
    } else {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function syncSectionWithHash() {
    var h = location.hash.replace(/^#/, '');
    if (h === 'add') showAddUserSection();
    else if (h === 'reports') {
      showMainList();
      openReportsModal();
    } else showMainList();
  }
  $('btnShowReports').addEventListener('click', function () {
    openReportsModal();
  });
  $('btnShowAddUser').addEventListener('click', function () {
    location.hash = 'add';
  });
  window.addEventListener('hashchange', syncSectionWithHash);

  document.querySelectorAll('#modal-rep [data-modal-close], #modal-rep .nds-modal-close').forEach(function (btn) {
    btn.addEventListener('click', closeReportsModal);
  });

  var repForm = $('frm_rep');
  if (repForm) {
    repForm.addEventListener('reset', function () {
      setTimeout(function () {
        toast('success', 'تم التنظيف', 'تمت إعادة تعيين حقول التقرير');
      }, 0);
    });
  }

  document.querySelectorAll('.btn-cancel-action').forEach(function (btn) {
    btn.addEventListener('click', showMainList);
  });

  /* ============ Row selection & group delete============ */
  usersTable.addEventListener('nds:selection:change', function (event) {
    selectedRows = event.detail.items;
    bulkDeleteBtn.hidden = selectedRows.length === 0;
    var label = bulkDeleteBtn.querySelector('.nds-label');
    if (label) label.textContent = 'حذف ' + selectedRows.length + ' محدد';
  });

  bulkDeleteBtn.addEventListener('click', function () {
    if (!selectedRows.length) return;
    var count = selectedRows.length;
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف ' + count + ' مستخدم محدد؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      selectedRows.forEach(removeRow);
      selectedRows = [];
      bulkDeleteBtn.hidden = true;
      refreshTable();
      toast('success', 'تم بنجاح', 'تم حذف ' + count + ' مستخدم بنجاح');
    });
  });

  /* NDS.Forms.setStatus */
  var RE_NID = /^\d{10}$/;
  var RE_PHONE = /^05\d{8}$/;
  var RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var BAD_NID = 'رقم الهوية لازم يكون 10 أرقام';
  var BAD_PHONE = 'الرجاء كتابة رقم الجوال بهذا النمط: 05XXXXXXXX';
  var BAD_EMAIL = 'صيغة البريد الإلكتروني غير صحيحة';

  function validate(rules) {
    var first = null;
    rules.forEach(function (r) {
      var input = $(r.id);
      var box = input ? input.closest('.nds-form-container') : null;
      if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
      var v = input ? (input.value || '').trim() : '';
      var msg = '';
      if (!v) msg = r.msg;
      else if (r.re && !r.re.test(v)) msg = r.bad;
      if (msg) {
        if (box && window.NDS && NDS.Forms) NDS.Forms.setStatus({ element: box, status: 'error', message: msg });
        first = first || box;
      }
    });

    if (first) {
      toast('error', 'تنبيه', 'يرجى مراجعة الحقول');
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  }

  function syncSelect(id) {
    var el = $(id);
    if (el) el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  document.querySelectorAll('.cp-form').forEach(function (form) {
    function clear(e) {
      var box = e.target.closest && e.target.closest('.nds-form-container[data-status="error"]');
      if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
    }
    form.addEventListener('input', clear, true);
    form.addEventListener('change', clear, true);
  });

  function userFromRow(row) {
    return {
      id: row.getAttribute('data-id'),
      name: row.getAttribute('data-name'),
      username: row.getAttribute('data-username'),
      dept: row.getAttribute('data-dept'),
      phone: row.getAttribute('data-phone'),
      nationalId: row.getAttribute('data-nationalid'),
      email: row.getAttribute('data-email'),
      created: row.getAttribute('data-created'),
      lastLogin: row.getAttribute('data-lastlogin'),
      role: row.getAttribute('data-role') || 'مدير النظام',
      permlist: row.getAttribute('data-permlist') || 'التحكم الكامل وإدارة النظام',
      status: row.getAttribute('data-status') || 'فعال',
    };
  }

  function subInner(u) {
    return (
      '<td colspan="7">' +
      '<div class="nds-toolbar">' +
      '<div class="nds-bar-start"><span class="nds-bar-text">سجل البيانات التفصيلية ومعلومات التواصل للمستخدم: ' +
      esc(u.name) +
      '</span></div>' +
      '<div class="nds-bar-end">' +
      '<button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white btn-details"><span class="nds-label">عرض المزيد</span></button>' +
      '</div>' +
      '</div>' +
      '<table class="nds-table nds-compact">' +
      '<thead><tr><th>الرقم المميز</th><th>نوع الصلاحيات</th><th>الإدارة التابعة</th><th>رقم الجوال</th><th>رقم الهوية</th><th>البريد الإلكتروني</th></tr></thead>' +
      '<tbody><tr><td>' +
      esc(u.id) +
      '</td><td>' +
      esc(u.role) +
      '</td><td>' +
      esc(u.dept) +
      '</td><td>' +
      esc(u.phone) +
      '</td><td>' +
      esc(u.nationalId) +
      '</td><td>' +
      esc(u.email) +
      '</td></tr></tbody>' +
      '</table>' +
      '</td>'
    );
  }

  function rowInner(u, createdSort, loginSort) {
    return (
      '<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
      '<td>' +
      esc(u.id) +
      '</td>' +
      '<td>' +
      esc(u.name) +
      '</td>' +
      '<td>' +
      esc(u.username) +
      '</td>' +
      '<td data-sort-value="' +
      esc(createdSort) +
      '">' +
      esc(u.created) +
      '</td>' +
      '<td data-sort-value="' +
      esc(loginSort) +
      '">' +
      esc(u.lastLogin) +
      '</td>' +
      '<td class="actions-column">' +
      '<div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="detail-' +
      esc(u.id) +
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

  function setRowData(row, u) {
    row.setAttribute('data-name', u.name);
    row.setAttribute('data-username', u.username);
    row.setAttribute('data-id', u.id);
    row.setAttribute('data-dept', u.dept);
    row.setAttribute('data-phone', u.phone);
    row.setAttribute('data-nationalid', u.nationalId);
    row.setAttribute('data-email', u.email);
    row.setAttribute('data-created', u.created);
    row.setAttribute('data-lastlogin', u.lastLogin);
    row.setAttribute('data-role', u.role);
    row.setAttribute('data-permlist', u.permlist);
    row.setAttribute('data-status', u.status);
  }

  function todayStamp() {
    var now = new Date();
    var pad = function (n) {
      return (n < 10 ? '0' : '') + n;
    };
    var iso = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    var hijri = iso.replace(/-/g, '/');
    try {
      var p = {};
      new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
        .formatToParts(now)
        .forEach(function (x) {
          p[x.type] = x.value;
        });
      hijri = p.year + '/' + p.month + '/' + p.day;
    } catch (e) {}
    return { iso: iso, hijri: hijri };
  }

  function initials(name) {
    var parts = (name || '').trim().split(/\s+/);
    return parts.length > 1 ? parts[0].charAt(0) + ' ' + parts[1].charAt(0) : (parts[0] || '-').charAt(0);
  }

  function openDetails(row) {
    activeDetailsRow = row;
    var u = userFromRow(row);
    $('detId').textContent = u.id || '-';
    $('detUsernameVal').textContent = u.username || '-';
    $('detNationalId').textContent = u.nationalId || '-';
    $('detEmail').textContent = u.email || '-';
    $('detPhone').textContent = u.phone || '-';
    $('detRoleDD').textContent = u.role || '-';
    $('detDept').textContent = u.dept || '-';
    $('detCreated').textContent = u.created || '1447/05/12';
    $('detLastLogin').textContent = u.lastLogin || 'الآن';
    $('detPermList').textContent = u.permlist || '-';

    $('detInitials').textContent = initials(u.name);
    $('detPersonaName').textContent = u.name || '-';
    $('detPersonaUser').textContent = u.username || '-';
    $('detRole').textContent = u.role || 'مدير النظام';

    $('logDate').textContent = (u.created || '2026-11-02') + ' 10:12:40';
    $('logUser').textContent = u.id + '-' + u.name;

    var toggleBtn = $('btnDetailsToggle');
    if (toggleBtn) {
      toggleBtn.onclick = function () {
        cpUserToggle(u.name);
      };
    }

    var t1 = $('userDetailsToggle'),
      t2 = $('auditLogToggle');
    if (t1 && t1.getAttribute('aria-expanded') !== 'true') t1.click();
    if (t2 && t2.getAttribute('aria-expanded') === 'true') t2.click();

    showView('details');
  }

  function openEdit(row) {
    activeEditingRow = row;
    var u = userFromRow(row);
    $('editFullName').value = u.name || '';
    $('editUsername').value = u.username || '';
    $('editPassword').value = '';
    $('editDepartment').value = u.dept || '';
    syncSelect('editDepartment');
    $('editPhone').value = u.phone || '';
    $('editNationalId').value = u.nationalId || '';
    $('editEmail').value = u.email || '';
    showView('edit');
  }

  function deleteRow(row) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف هذا المستخدم؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      removeRow(row);
      refreshTable();
      toast('success', 'تم بنجاح', 'تم حذف المستخدم بنجاح');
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
  document.querySelectorAll('#usersTableBody tr.nds-page-item').forEach(attachRowEvents);

  $('btnDetailsEdit').addEventListener('click', function () {
    if (activeDetailsRow) openEdit(activeDetailsRow);
  });
  $('btnDetailsPrint').addEventListener('click', function () {
    window.print();
  });

  var addUserForm = $('addUserForm');

  function showAddUserSection() {
    showView('add');
  }

  addUserForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = validate([
      { id: 'inputFullName', msg: 'الرجاء كتابة الاسم الكامل' },
      { id: 'inputUsername', msg: 'الرجاء كتابة اسم المستخدم' },
      { id: 'inputPassword', msg: 'الرجاء كتابة كلمة المرور' },
      { id: 'inputDept', msg: 'الرجاء اختيار الإدارة' },
      { id: 'inputPhone', msg: 'الرجاء كتابة رقم الجوال', re: RE_PHONE, bad: BAD_PHONE },
      { id: 'inputNationalId', msg: 'الرجاء كتابة رقم الهوية الوطنية', re: RE_NID, bad: BAD_NID },
      { id: 'inputEmail', msg: 'الرجاء كتابة البريد الإلكتروني', re: RE_EMAIL, bad: BAD_EMAIL },
    ]);
    if (!ok) return;

    var maxId = 0;
    document.querySelectorAll('#usersTableBody tr.nds-page-item').forEach(function (r) {
      maxId = Math.max(maxId, parseInt(r.getAttribute('data-id'), 10) || 0);
    });
    var today = todayStamp();
    var u = {
      id: String(maxId + 1),
      name: $('inputFullName').value.trim(),
      username: $('inputUsername').value.trim(),
      dept: $('inputDept').value.trim(),
      phone: $('inputPhone').value.trim(),
      nationalId: $('inputNationalId').value.trim(),
      email: $('inputEmail').value.trim(),
      created: today.hijri,
      lastLogin: 'الآن',
      role: 'مدير النظام',
      permlist: 'التحكم الكامل وإدارة النظام',
      status: 'فعال',
    };

    var newTr = document.createElement('tr');
    newTr.className = 'nds-page-item';
    setRowData(newTr, u);
    newTr.innerHTML = rowInner(u, today.iso, today.iso);

    var newSubTr = document.createElement('tr');
    newSubTr.id = 'detail-' + u.id;
    newSubTr.className = 'nds-sub';
    newSubTr.hidden = true;
    newSubTr.innerHTML = subInner(u);

    usersTableBody.insertBefore(newSubTr, usersTableBody.firstChild);
    usersTableBody.insertBefore(newTr, newSubTr);
    attachRowEvents(newTr);
    refreshTable();

    addUserForm.reset();
    syncSelect('inputDept');
    showMainList();
    toast('success', 'تم بنجاح', 'تمت إضافة المستخدم الجديد بنجاح');
  });

  $('editUserForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = validate([
      { id: 'editFullName', msg: 'الرجاء كتابة الاسم الكامل' },
      { id: 'editUsername', msg: 'الرجاء كتابة اسم المستخدم' },
      { id: 'editDepartment', msg: 'الرجاء اختيار الإدارة' },
      { id: 'editPhone', msg: 'الرجاء كتابة رقم الجوال', re: RE_PHONE, bad: BAD_PHONE },
      { id: 'editNationalId', msg: 'الرجاء كتابة رقم الهوية الوطنية', re: RE_NID, bad: BAD_NID },
      { id: 'editEmail', msg: 'الرجاء كتابة البريد الإلكتروني', re: RE_EMAIL, bad: BAD_EMAIL },
    ]);
    if (!ok) return;

    if (!activeEditingRow) {
      showMainList();
      return;
    }

    var old = userFromRow(activeEditingRow);
    var u = {
      id: old.id,
      name: $('editFullName').value.trim(),
      username: $('editUsername').value.trim(),
      dept: $('editDepartment').value.trim(),
      phone: $('editPhone').value.trim(),
      nationalId: $('editNationalId').value.trim(),
      email: $('editEmail').value.trim(),
      created: old.created,
      lastLogin: old.lastLogin,
      role: old.role,
      permlist: old.permlist,
      status: old.status,
    };
    setRowData(activeEditingRow, u);
    activeEditingRow.cells[2].textContent = u.name;
    activeEditingRow.cells[3].textContent = u.username;

    var subTr = $('detail-' + u.id);
    if (subTr) subTr.innerHTML = subInner(u);
    attachRowEvents(activeEditingRow);

    showMainList();
    refreshTable();
    toast('success', 'تم بنجاح', 'تم تحديث بيانات المستخدم بنجاح');
  });

  if (location.hash) syncSectionWithHash();
});
