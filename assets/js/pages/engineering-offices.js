document.addEventListener('DOMContentLoaded', function () {
  const $ = (i) => document.getElementById(i);
  const esc = (t) =>
    String(t == null ? '' : t).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const tb = $('officesTableBody');
  const S = new Map(),
    L = new Map();
  let cur = null,
    mode = 'add';

  function statusBadge(status) {
    const s = status || 'مفعل';
    let st = 'success';
    if (s.includes('ملاحظات')) st = 'warning';
    else if (s.includes('غير')) st = 'error';
    return `<span class="nds-tag nds-sm" data-status="${cpStatus(s, st)}"><span class="nds-label">${esc(s)}</span></span>`;
  }

  /* ---------- Reports Modal ---------- */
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

  $('btnShowReports').addEventListener('click', openReportsModal);
  document.querySelectorAll('#modal-rep [data-modal-close], #modal-rep .nds-modal-close').forEach(function (btn) {
    btn.addEventListener('click', closeReportsModal);
  });

  var repForm = $('frm_rep');
  if (repForm) {
    repForm.addEventListener('reset', function () {
      setTimeout(function () {
        ['repType', 'repQualification', 'repSpecialty', 'repStatus'].forEach(function (id) {
          $(id).dispatchEvent(new Event('change', { bubbles: true }));
        });
        toast('success', 'تم التنظيف', 'تمت إعادة تعيين حقول التقرير');
      }, 0);
    });
  }

  /* ---------- Views ---------- */
  const views = {
    list: {
      el: 'listSec',
      actions: 'actionsList',
      title: 'المكاتب الهندسية',
      sub: 'عرض المكاتب الهندسية المسجلة وتأهيلاتها وحالات الاعتماد',
      crumb: '',
    },
    form: {
      el: 'formSection',
      actions: null,
      title: 'إضافة مكتب جديد',
      sub: 'إدخال بيانات مكتب هندسي أو مساحي جديد',
      crumb: 'إضافة مكتب جديد',
    },
    details: {
      el: 'detailsSection',
      actions: 'actionsDetails',
      title: 'تفاصيل المكتب',
      sub: 'عرض جميع بيانات المكتب الهندسي وسجل العمليات',
      crumb: 'تفاصيل المكتب',
    },
  };

  function renderBreadcrumb(current) {
    let h = '<li><a href="main.html">الرئيسية</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">المكاتب الهندسية</li>';
    else
      h +=
        '<li><a href="engineering-offices.html" data-crumb-list>المكاتب الهندسية</a></li><li class="nds-truncate" aria-current="page">' +
        esc(current) +
        '</li>';
    $('pageBreadcrumb').innerHTML = h;
  }

  $('pageBreadcrumb').addEventListener('click', (e) => {
    if (e.target.closest('[data-crumb-list]')) {
      e.preventDefault();
      show('list');
    }
  });

  function show(k) {
    Object.keys(views).forEach((x) => {
      $(views[x].el).hidden = x !== k;
      if (views[x].actions) $(views[x].actions).hidden = x !== k;
    });
    $('pageTitle').textContent = views[k].title;
    $('pageSubtitle').textContent = views[k].sub;
    renderBreadcrumb(views[k].crumb);
    clearStatuses();
    if (k === 'details') setAccordion($('auditLogToggle'), false);
    window.scrollTo(0, 0);
  }

  /* ---------- Table Row & Sub Row (users_2.html compact table pattern) ---------- */
  function rowEl(r) {
    const tr = document.createElement('tr');
    tr.className = 'nds-page-item';
    tr.dataset.id = r.id;
    tr.innerHTML = `
          <td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>
          <td data-sort-value="${r.id}">${r.id}</td>
          <td>${esc(r.nameAr)}</td>
          <td>${esc(r.type)}</td>
          <td>${esc(r.qualification)}</td>
          <td>${esc(r.specialty)}</td>
          <td>${esc(r.address)}</td>
          <td>${statusBadge(r.status)}</td>
          <td class="actions-column">
            <div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">
              <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="detail-${r.id}" aria-expanded="false">
                <i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i>
              </button>
              <div class="nds-dropmenu" data-portal>
                <button class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" type="button" title="الإجراءات" aria-label="إجراءات السجل">
                  <i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i>
                </button>
                <div class="nds-dropmenu-menu nds-record-menu" hidden>
                  <div class="nds-dropmenu-scroll">
                    <button class="nds-btn nds-subtle nds-dropmenu-item btn-edit" type="button" data-a="edit" data-id="${r.id}"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>
                    <hr class="nds-divider">
                    <button class="nds-btn nds-subtle nds-dropmenu-item nds-destructive btn-delete" type="button" data-a="delete" data-id="${r.id}"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>
                  </div>
                </div>
              </div>
            </div>
          </td>`;
    return tr;
  }

  function subInner(r) {
    return `<td colspan="9">
          <div class="nds-toolbar">
            <div class="nds-bar-start"><span class="nds-bar-text">سجل البيانات التفصيلية ومعلومات التواصل للمكتب: ${esc(r.nameAr)}</span></div>
            <div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white btn-details" data-a="details" data-id="${r.id}"><span class="nds-label">عرض المزيد</span></button></div>
          </div>
          <table class="nds-table nds-compact">
            <thead>
              <tr>
                <th>الرقم المميز</th>
                <th>الاسم بالإنجليزية</th>
                <th>رقم الجوال</th>
                <th>البريد الإلكتروني</th>
                <th>ملاحظات الإدارة</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${esc(r.id)}</td>
                <td dir="ltr">${esc(r.nameEn || '-')}</td>
                <td dir="ltr">${esc(r.phone || '-')}</td>
                <td dir="ltr">${esc(r.email || '-')}</td>
                <td>${esc(r.notes || 'لا توجد ملاحظات')}</td>
              </tr>
            </tbody>
          </table>
        </td>`;
  }

  function subEl(r) {
    const tr = document.createElement('tr');
    tr.id = 'detail-' + r.id;
    tr.className = 'nds-sub';
    tr.hidden = true;
    tr.innerHTML = subInner(r);
    return tr;
  }

  function attachRowEvents(row) {
    const id = +row.dataset.id;
    const sub = $('detail-' + id);
    row.querySelectorAll('.btn-details').forEach((b) => {
      b.onclick = () => openDetails(id);
    });
    if (sub)
      sub.querySelectorAll('.btn-details').forEach((b) => {
        b.onclick = () => openDetails(id);
      });
  }

  function refresh() {
    if (window.NDS && NDS.Init) NDS.Init.refresh(tb);
  }

  function render(r) {
    const oldRow = tb.querySelector(`tr[data-id="${r.id}"]`);
    const oldSub = $('detail-' + r.id);
    const nr = rowEl(r);
    const ns = subEl(r);
    if (oldRow) {
      oldRow.replaceWith(nr);
      oldSub ? oldSub.replaceWith(ns) : nr.after(ns);
    } else {
      tb.prepend(ns);
      tb.prepend(nr);
    }
    attachRowEvents(nr);
    S.set(r.id, r);
    refresh();
  }

  function dropQuiet(id) {
    const r = tb.querySelector(`tr[data-id="${id}"]`);
    const s = $('detail-' + id);
    if (r) r.remove();
    if (s) s.remove();
    S.delete(id);
  }

  /* ---------- Bulk Delete ---------- */
  const bulkBtn = $('bulk-delete');
  let selectedRows = [];
  $('officesTable').addEventListener('nds:selection:change', (e) => {
    selectedRows = e.detail.items;
    bulkBtn.hidden = selectedRows.length === 0;
    const l = bulkBtn.querySelector('.nds-label');
    if (l) l.textContent = 'حذف ' + selectedRows.length + ' محدد';
  });
  bulkBtn.addEventListener('click', () => {
    if (!selectedRows.length) return;
    const n = selectedRows.length;
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: `هل أنت متأكد من حذف ${n} مكتب محدد؟`,
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then((ok) => {
      if (!ok) return;
      selectedRows.forEach((r) => dropQuiet(+r.dataset.id));
      selectedRows = [];
      bulkBtn.hidden = true;
      refresh();
      toast('success', 'تم بنجاح', `تم حذف ${n} مكتب بنجاح`);
    });
  });

  /* ---------- Actions ---------- */
  function openAdd() {
    mode = 'add';
    cur = null;
    $('officeForm').reset();
    ['fType', 'fQualification', 'fSpecialty', 'fStatus'].forEach((id) => {
      $(id).dispatchEvent(new Event('change', { bubbles: true }));
    });
    $('formSubmitLabel').textContent = 'إضافة المعلومات';
    views.form.title = 'إضافة مكتب جديد';
    views.form.crumb = 'إضافة مكتب جديد';
    show('form');
  }

  function openEdit(id) {
    const r = S.get(id);
    if (!r) return;
    mode = 'edit';
    cur = id;
    $('fNameAr').value = r.nameAr || '';
    $('fNameEn').value = r.nameEn || '';
    $('fType').value = r.type || '';
    $('fQualification').value = r.qualification || '';
    $('fSpecialty').value = r.specialty || '';
    $('fAddress').value = r.address || '';
    $('fLocation').value = r.location || '';
    $('fPhone').value = r.phone || '';
    $('fEmail').value = r.email || '';
    $('fWebsite').value = r.website || '';
    $('fStatus').value = r.status || '';
    $('fNotes').value = r.notes || '';
    ['fType', 'fQualification', 'fSpecialty', 'fStatus'].forEach((k) => {
      $(k).dispatchEvent(new Event('change', { bubbles: true }));
    });
    $('formSubmitLabel').textContent = 'حفظ التعديلات';
    views.form.title = 'تعديل المكتب';
    views.form.crumb = 'تعديل المكتب';
    show('form');
  }

  function openDetails(id) {
    const r = S.get(id);
    if (!r) return;
    cur = id;
    $('dId').textContent = r.id;
    $('dName').textContent = r.nameAr + (r.nameEn ? ' — ' + r.nameEn : '');
    $('dType').textContent = r.type || '-';
    $('dQualification').textContent = r.qualification || '-';
    $('dSpecialty').textContent = r.specialty || '-';
    $('dAddress').textContent = r.address || '-';
    $('dLocation').innerHTML = r.location
      ? `<a class="nds-link nds-external" href="${esc(r.location)}" target="_blank" rel="noopener">${esc(r.location)}</a>`
      : '-';
    $('dPhone').innerHTML = r.phone ? `<bdi dir="ltr">${esc(r.phone)}</bdi>` : '-';
    $('dEmail').innerHTML = r.email ? `<bdi dir="ltr">${esc(r.email)}</bdi>` : '-';
    $('dWebsite').innerHTML = r.website
      ? `<a class="nds-link nds-external" href="${esc(r.website)}" target="_blank" rel="noopener">${esc(r.website)}</a>`
      : '-';
    $('dStatus').innerHTML = statusBadge(r.status);
    $('dNotes').textContent = r.notes || 'لا توجد ملاحظات';
    const logs = L.get(id) || [{ t: '2026-11-18 10:15:00', op: 'إضافة', u: 'غلا الدوسري' }];
    $('logDate').textContent = logs[0].t;
    $('logOperation').textContent = logs[0].op;
    $('logUser').textContent = logs[0].u;
    show('details');
  }

  function del(id) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف هذا المكتب الهندسي؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then((ok) => {
      if (!ok) return;
      dropQuiet(id);
      refresh();
      if (!$('detailsSection').hidden) show('list');
      toast('success', 'تم بنجاح', 'تم حذف المكتب بنجاح');
    });
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    const id = +b.dataset.id || cur;
    if (a === 'details') openDetails(id);
    else if (a === 'edit') openEdit(id);
    else if (a === 'delete') del(id);
    else if (a === 'back') show('list');
  });

  $('btnShowAdd').addEventListener('click', openAdd);
  $('btnDetailsEdit').addEventListener('click', () => openEdit(cur));
  $('btnDetailsPrint').addEventListener('click', () => window.print());
  $('btnDetailsDelete').addEventListener('click', () => del(cur));

  /* ---------- Form Submit ---------- */
  $('officeForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const nameAr = $('fNameAr').value.trim();
    const type = $('fType').value.trim();
    const qualification = $('fQualification').value.trim();
    const specialty = $('fSpecialty').value.trim();
    const address = $('fAddress').value.trim();
    const status = $('fStatus').value.trim();
    if (!nameAr || !type || !qualification || !specialty || !address || !status) {
      toast('error', 'تنبيه', 'يرجى تعبئة الحقول الإلزامية المطلوبة.');
      return;
    }
    const r = {
      id: mode === 'edit' && cur ? cur : Math.max(0, ...S.keys()) + 1,
      nameAr,
      nameEn: $('fNameEn').value.trim(),
      type,
      qualification,
      specialty,
      address,
      location: $('fLocation').value.trim(),
      phone: $('fPhone').value.trim(),
      email: $('fEmail').value.trim(),
      website: $('fWebsite').value.trim(),
      status,
      notes: $('fNotes').value.trim(),
    };
    if (!L.has(r.id)) L.set(r.id, []);
    L.get(r.id).unshift({
      t: '2026-12-24 ' + new Date().toTimeString().slice(0, 8),
      op: mode === 'edit' ? 'تعديل' : 'إضافة',
      u: 'غلا الدوسري',
    });
    render(r);
    show('list');
    toast('success', 'تم بنجاح', mode === 'edit' ? 'تم تحديث بيانات المكتب بنجاح' : 'تمت إضافة المكتب الجديد بنجاح');
  });

  /* ---------- Seed Data ---------- */
  render({
    id: 137,
    nameAr: 'مكتب الأفق للاستشارات الهندسية',
    nameEn: 'Al-Ufuq Engineering Consultants',
    type: 'مساحي',
    qualification: 'مؤهل',
    specialty: 'مدني',
    address: 'العزيزية - مكة المكرمة',
    location: 'https://maps.app.goo.gl/NoD54E2LwheWRI2A',
    phone: '0501234567',
    email: 'info@alufuq-eng.sa',
    website: 'https://alufuq-eng.sa',
    status: 'مفعل',
    notes: '',
  });
  render({
    id: 136,
    nameAr: 'مكتب البنيان للتصميم والهندسة',
    nameEn: 'Al-Bunyan Design & Engineering',
    type: 'هندسي',
    qualification: 'مؤهل',
    specialty: 'مدني و معماري',
    address: 'الشوقية - مكة المكرمة',
    location: '',
    phone: '0559876543',
    email: 'contact@albunyan.sa',
    website: '',
    status: 'مفعل',
    notes: '',
  });
  render({
    id: 135,
    nameAr: 'مكتب الرواق المعماري',
    nameEn: 'Al-Riwaq Architectural Office',
    type: 'هندسي',
    qualification: 'غير مؤهل',
    specialty: 'معماري',
    address: 'الرصيفة - مكة المكرمة',
    location: '',
    phone: '0543219876',
    email: 'office@alriwaq.sa',
    website: '',
    status: 'مفعل مع ملاحظات',
    notes: 'يلزم تحديث شهادة التأهيل المساحي.',
  });
});
