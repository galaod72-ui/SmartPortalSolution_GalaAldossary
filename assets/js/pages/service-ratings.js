document.addEventListener('DOMContentLoaded', function () {
  const $ = (i) => document.getElementById(i);
  const esc = (t) =>
    String(t == null ? '' : t).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const tb = $('ratingsTableBody');
  const S = new Map(),
    L = new Map();
  let cur = null,
    mode = 'add';

  const CRITERIA = [
    { key: 'c1', label: '1. الرضا العام عن الخدمة الإلكترونية؟' },
    { key: 'c2', label: '2. وضوح معلومات الخدمة والإجراءات المتعلقة بها؟' },
    { key: 'c3', label: '3. سهولة استخدام الخدمة الإلكترونية؟' },
    { key: 'c4', label: '4. التصميم والمظهر العام للخدمة الإلكترونية؟' },
    { key: 'c5', label: '5. تقييمك للدعم الفني المتاح للخدمة؟' },
  ];

  function starsHtml(val, size) {
    const s = size || 'nds-xs';
    return `<div class="nds-rating ${s} nds-brand" data-rating="${val}">
          <span class="nds-rating-star" aria-hidden="true"></span>
          <span class="nds-rating-star" aria-hidden="true"></span>
          <span class="nds-rating-star" aria-hidden="true"></span>
          <span class="nds-rating-star" aria-hidden="true"></span>
          <span class="nds-rating-star" aria-hidden="true"></span>
        </div>`;
  }

  function calcAvg(r) {
    return (+r.c1 + +r.c2 + +r.c3 + +r.c4 + +r.c5) / 5;
  }

  function calcPct(r) {
    return Math.round((calcAvg(r) / 5) * 100);
  }

  function statusForPct(pct) {
    if (pct >= 80) return 'success';
    if (pct >= 60) return 'warning';
    return 'error';
  }

  function updateKPIs() {
    const items = Array.from(S.values());
    $('kpiTotal').textContent = items.length;
    if (!items.length) {
      $('kpiAvgScore').textContent = '0.0';
      $('kpiSatisfaction').textContent = '0%';
      $('kpiServicesCount').textContent = '0';
      return;
    }
    const avg = items.reduce((a, b) => a + calcAvg(b), 0) / items.length;
    $('kpiAvgScore').textContent = avg.toFixed(1);
    $('kpiSatisfaction').textContent = Math.round((avg / 5) * 100) + '%';
    $('kpiServicesCount').textContent = new Set(items.map((x) => x.service)).size;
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
        $('reportService').dispatchEvent(new Event('change', { bubbles: true }));
        $('reportMinScore').dispatchEvent(new Event('change', { bubbles: true }));
        toast('success', 'تم التنظيف', 'تمت إعادة تعيين حقول التقرير');
      }, 0);
    });
  }

  /* ---------- Views ---------- */
  const views = {
    list: {
      el: 'listSec',
      actions: 'actionsList',
      title: 'تقييم الخدمات',
      sub: 'متابعة وتحليل تقييمات المستفيدين للخدمات الإلكترونية ومؤشرات الرضا',
      crumb: '',
    },
    form: {
      el: 'formSection',
      actions: null,
      title: 'إضافة تقييم جديد',
      sub: 'إدخال تقييم جديد لخدمة إلكترونية عبر المحاور الخمسة المعتمدة',
      crumb: 'إضافة تقييم جديد',
    },
    details: {
      el: 'detailsSection',
      actions: 'actionsDetails',
      title: 'تفاصيل التقييم',
      sub: 'عرض جميع محاور التقييم والملاحظات وسجل العمليات',
      crumb: 'تفاصيل التقييم',
    },
  };

  function renderBreadcrumb(current) {
    let h = '<li><a href="main.html">الرئيسية</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">تقييم الخدمات</li>';
    else
      h +=
        '<li><a href="service-ratings.html" data-crumb-list>تقييم الخدمات</a></li><li class="nds-truncate" aria-current="page">' +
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

  /* ---------- Table Row & Sub Row ---------- */
  function rowEl(r) {
    const avg = calcAvg(r).toFixed(1);
    const pct = calcPct(r);
    const tr = document.createElement('tr');
    tr.className = 'nds-page-item';
    tr.dataset.id = r.id;
    tr.innerHTML = `
          <td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>
          <td data-sort-value="${r.id}">${r.id}</td>
          <td data-sort-value="${esc(r.date)}">${esc(r.date)}</td>
          <td>${esc(r.service)}</td>
          <td data-sort-value="${avg}">
            <div class="sr-rating-cell">
              ${starsHtml(avg, 'nds-xs')}
              <span>${avg}</span>
            </div>
          </td>
          <td data-sort-value="${pct}">
            <span class="nds-tag nds-sm" data-status="${statusForPct(pct)}"><span class="nds-label">${pct}%</span></span>
          </td>
          <td class="actions-column">
            <div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">
              <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض المحاور" aria-label="عرض المحاور" data-sub-toggle aria-controls="detail-${r.id}" aria-expanded="false">
                <i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i>
              </button>
              <div class="nds-dropmenu" data-portal>
                <button class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" type="button" title="الإجراءات" aria-label="إجراءات السجل">
                  <i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i>
                </button>
                <div class="nds-dropmenu-menu nds-record-menu" hidden>
                  <div class="nds-dropmenu-scroll">
                    <button class="nds-btn nds-subtle nds-dropmenu-item" type="button" data-a="edit" data-id="${r.id}"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>
                    <hr class="nds-divider">
                    <button class="nds-btn nds-subtle nds-dropmenu-item nds-destructive" type="button" data-a="delete" data-id="${r.id}"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>
                  </div>
                </div>
              </div>
            </div>
          </td>`;
    return tr;
  }

  function subEl(r) {
    const tr = document.createElement('tr');
    tr.id = 'detail-' + r.id;
    tr.className = 'nds-sub';
    tr.hidden = true;
    tr.innerHTML = `<td colspan="7">
          <div class="nds-toolbar">
            <div class="nds-bar-start"><span class="nds-bar-text">محاور تقييم الخدمة: ${esc(r.service)}</span></div>
            <div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white" data-a="details" data-id="${r.id}"><span class="nds-label">عرض المزيد</span></button></div>
          </div>
          <table class="nds-table nds-compact sr-criteria-grid">
            <thead>
              <tr>
                <th>المحور</th>
                <th>التقييم</th>
                <th>النسبة</th>
              </tr>
            </thead>
            <tbody>
              ${CRITERIA.map((c) => {
                const v = +r[c.key];
                const p = Math.round((v / 5) * 100);
                return `<tr>
                  <td>${c.label}</td>
                  <td><div class="sr-rating-cell">${starsHtml(v, 'nds-xs')}<span>${v} / 5</span></div></td>
                  <td>${p}%</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </td>`;
    return tr;
  }

  function refresh() {
    if (window.NDS && NDS.Init) NDS.Init.refresh(tb);
    updateKPIs();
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

  /* ---------- Interactive Star Inputs ---------- */
  function setFormCriteria(key, val) {
    const v = +val || 0;
    $(key).value = v;
    const lbl = $('lbl-' + key);
    if (lbl) lbl.textContent = v + ' / 5';
    const wrap = document.querySelector(`.nds-rating[data-criteria="${key}"]`);
    if (wrap) wrap.setAttribute('data-rating', v);
    updateFormTotal();
  }

  function updateFormTotal() {
    const sum = CRITERIA.reduce((a, c) => a + (+$(c.key).value || 0), 0);
    $('fTotal').value = Math.round((sum / 25) * 100) + '%';
  }

  document.querySelectorAll('.nds-rating[data-criteria] .nds-rating-star').forEach((btn) => {
    btn.addEventListener('click', function () {
      const parent = this.closest('.nds-rating[data-criteria]');
      setFormCriteria(parent.dataset.criteria, this.dataset.val);
    });
  });

  $('fService').addEventListener('change', function () {
    const opt = this.options[this.selectedIndex];
    $('fServiceCode').value = (opt && opt.dataset.code) || '';
  });

  /* ---------- Bulk Delete ---------- */
  const bulkBtn = $('bulk-delete');
  let selectedRows = [];
  $('ratingsTable').addEventListener('nds:selection:change', (e) => {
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
      text: `هل أنت متأكد من حذف ${n} تقييم محدد؟`,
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
      toast('success', 'تم بنجاح', `تم حذف ${n} تقييم بنجاح`);
    });
  });

  /* ---------- Actions ---------- */
  function openAdd() {
    mode = 'add';
    cur = null;
    $('ratingForm').reset();
    $('fServiceCode').value = '';
    $('fService').dispatchEvent(new Event('change', { bubbles: true }));
    CRITERIA.forEach((c) => setFormCriteria(c.key, 0));
    $('formSubmitLabel').textContent = 'إضافة المعلومات';
    views.form.title = 'إضافة تقييم جديد';
    views.form.crumb = 'إضافة تقييم جديد';
    show('form');
  }

  function openEdit(id) {
    const r = S.get(id);
    if (!r) return;
    mode = 'edit';
    cur = id;
    $('fDate').value = r.date;
    $('fService').value = r.service;
    $('fService').dispatchEvent(new Event('change', { bubbles: true }));
    $('fNotes').value = r.notes || '';
    CRITERIA.forEach((c) => setFormCriteria(c.key, r[c.key]));
    $('formSubmitLabel').textContent = 'حفظ التعديلات';
    views.form.title = 'تعديل تقييم الخدمة';
    views.form.crumb = 'تعديل تقييم الخدمة';
    show('form');
  }

  function openDetails(id) {
    const r = S.get(id);
    if (!r) return;
    cur = id;
    const pct = calcPct(r);
    $('dId').textContent = r.id;
    $('dDate').textContent = r.date;
    $('dService').textContent = r.service;
    $('dTotal').innerHTML =
      `<span class="nds-tag nds-sm" data-status="${statusForPct(pct)}"><span class="nds-label">${pct}%</span></span> (${calcAvg(r).toFixed(1)} / 5)`;
    CRITERIA.forEach((c) => {
      const v = +r[c.key];
      $('d' + c.key.toUpperCase()).innerHTML =
        `<div class="sr-rating-cell">${starsHtml(v, 'nds-sm')}<span>${v} / 5</span></div>`;
    });
    $('dNotes').textContent = r.notes || 'لا توجد ملاحظات';
    const logs = L.get(id) || [{ t: r.date + ' 09:30:00', op: 'إضافة', u: 'غلا الدوسري' }];
    $('logDate').textContent = logs[0].t;
    $('logOperation').textContent = logs[0].op;
    $('logUser').textContent = logs[0].u;
    show('details');
  }

  function del(id) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف هذا التقييم؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then((ok) => {
      if (!ok) return;
      dropQuiet(id);
      refresh();
      if (!$('detailsSection').hidden) show('list');
      toast('success', 'تم بنجاح', 'تم حذف التقييم بنجاح');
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
  $('ratingForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const date = $('fDate').value.trim();
    const service = $('fService').value.trim();
    if (!date || !service) {
      toast('error', 'تنبيه', 'يرجى تحديد تاريخ التقييم واسم الخدمة.');
      return;
    }
    if (CRITERIA.some((c) => (+$(c.key).value || 0) === 0)) {
      toast('error', 'تنبيه', 'يرجى تقييم جميع المحاور الخمسة قبل الحفظ.');
      return;
    }
    const r = {
      id: mode === 'edit' && cur ? cur : Math.max(0, ...S.keys()) + 1,
      date,
      service,
      serviceCode: $('fServiceCode').value.trim(),
      c1: +$('c1').value,
      c2: +$('c2').value,
      c3: +$('c3').value,
      c4: +$('c4').value,
      c5: +$('c5').value,
      notes: $('fNotes').value.trim(),
    };
    if (!L.has(r.id)) L.set(r.id, []);
    L.get(r.id).unshift({
      t: date + ' ' + new Date().toTimeString().slice(0, 8),
      op: mode === 'edit' ? 'تعديل' : 'إضافة',
      u: 'غلا الدوسري',
    });
    render(r);
    show('list');
    toast('success', 'تم بنجاح', mode === 'edit' ? 'تم تحديث التقييم بنجاح' : 'تمت إضافة التقييم الجديد بنجاح');
  });

  /* ---------- Seed Data ---------- */
  render({
    id: 10,
    date: '2026-11-19',
    service: 'إصدار تصريح إسكان الحجاج',
    serviceCode: '101',
    c1: 5,
    c2: 5,
    c3: 5,
    c4: 5,
    c5: 5,
    notes: 'الخدمة سريعة وواضحة وممتازة.',
  });
  render({
    id: 9,
    date: '2026-11-17',
    service: 'إصدار رخصة بناء',
    serviceCode: '102',
    c1: 4,
    c2: 4,
    c3: 5,
    c4: 4,
    c5: 4,
    notes: 'تجربة ممتازة، يمكن تحسين زمن رد الدعم الفني.',
  });
  render({
    id: 8,
    date: '2026-11-14',
    service: 'إصدار شهادة صحية',
    serviceCode: '104',
    c1: 5,
    c2: 4,
    c3: 4,
    c4: 5,
    c5: 4,
    notes: '',
  });
});
