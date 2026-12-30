document.addEventListener('DOMContentLoaded', function () {
  const $ = (i) => document.getElementById(i);
  const esc = (t) =>
    String(t == null ? '' : t).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const tb = $('slidesTableBody');
  const S = new Map(),
    L = new Map(),
    FS = {};
  let cur = null,
    mode = 'add',
    ipvViewer = null;

  const DEFAULT_IMG = '../assets/img/card_img.webp';
  const pic = (m, k) => (m && m[k]) || DEFAULT_IMG;

  function ipvOpen(el) {
    if (!(window.NDS && NDS.Ipv && el)) return;
    ipvViewer = ipvViewer || NDS.Ipv.create();
    ipvViewer.open(el);
  }
  function ipvShow(id, url) {
    const box = $(id + '_ipvc'),
      img = $(id + '_ipv');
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
  function imgCard(url, alt) {
    if (!url) return '-';
    return `<div class="nds-ipv-image-card"><img class="nds-ipv-thumbnail" src="${esc(url)}" data-ipv-full="${esc(url)}" alt="${esc(alt)}"></div>`;
  }

  function statusBadge(status) {
    const s = status || 'مفعل';
    const st = s.includes('غير') ? 'error' : 'success';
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
        ['repShowText', 'repClickAction', 'repStatus'].forEach(function (id) {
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
      title: 'سلايدر التطبيق',
      sub: 'عرض صور سلايدر التطبيق وترتيبها وحالتها',
      crumb: '',
    },
    form: {
      el: 'formSection',
      actions: null,
      title: 'إضافة سلايدر جديد',
      sub: 'نموذج إضافة سلايدر جديد للتطبيق',
      crumb: 'إضافة سلايدر جديد',
    },
    details: {
      el: 'detailsSection',
      actions: 'actionsDetails',
      title: 'تفاصيل السلايد',
      sub: 'تفاصيل السلايد وإعداداته وسجل العمليات',
      crumb: 'تفاصيل السلايد',
    },
  };

  function renderBreadcrumb(current) {
    let h = '<li><a href="main.html">الرئيسية</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">سلايدر التطبيق</li>';
    else
      h +=
        '<li><a href="app-slider.html" data-crumb-list>سلايدر التطبيق</a></li><li class="nds-truncate" aria-current="page">' +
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

  /* ---------- NDS File Upload Helpers ---------- */
  const FILE_IDS = ['fMobileImage', 'fTabletImage', 'fPopupImage'];
  const readImg = (file) =>
    new Promise((res) => {
      if (!file) return res('');
      const fr = new FileReader();
      fr.onerror = () => res('');
      fr.onload = () => {
        const im = new Image();
        im.onload = () => res(fr.result);
        im.onerror = () => res('');
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });

  function ctl(id) {
    const url = FS[id];
    const prevBtn = $(id + '_prev');
    const remBtn = $(id + '_rem');
    if (prevBtn) prevBtn.hidden = !url;
    if (remBtn) remBtn.hidden = !url;
    ipvShow(id, url);
  }

  FILE_IDS.forEach((id) => {
    const input = $(id);
    FS[id] = '';
    input.addEventListener('change', function () {
      const file = this.files[0];
      if (!file) return;
      if (!/\.(png|jpe?g|heic)$/i.test(file.name) || file.size > 3 * 1024 * 1024) {
        const msg = 'الملف غير مدعوم: الصيغ المسموحة PNG وJPG وJPEG وHEIC وبحد أقصى 3 ميغا.';
        if (window.NDS && NDS.Forms)
          NDS.Forms.setStatus({ element: input.closest('.nds-form-container'), status: 'error', message: msg });
        toast('error', 'تنبيه', msg);
        this.value = '';
        return;
      }
      readImg(file).then((u) => {
        FS[id] = u;
        ctl(id);
      });
    });
    $(id + '_prev').addEventListener('click', () => ipvOpen($(id + '_ipv')));
    $(id + '_rem').addEventListener('click', () => {
      input.value = '';
      const list = input.closest('.nds-file-upload')?.querySelector('.nds-file-list');
      if (list) list.innerHTML = '';
      FS[id] = '';
      ctl(id);
    });
  });

  /* ---------- Table Row & Sub Row ---------- */
  function rowEl(r) {
    const tr = document.createElement('tr');
    tr.className = 'nds-page-item';
    tr.dataset.id = r.id;
    const thumbSrc = pic(r, 'mobileImage');
    tr.innerHTML = `
          <td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>
          <td data-sort-value="${r.id}">${r.id}</td>
          <td><bdi dir="ltr">${esc(r.createdAt || '-')}</bdi></td>
          <td>${esc(r.name)}</td>
          <td><img class="cp-news-thumb" src="${esc(thumbSrc)}" data-ipv-full="${esc(thumbSrc)}" alt="${esc(r.name)}"></td>
          <td data-sort-value="${r.order}">${esc(r.order)}</td>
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
    return `<td colspan="8">
          <div class="nds-toolbar">
            <div class="nds-bar-start"><span class="nds-bar-text">إعدادات السلايد: ${esc(r.name)}</span></div>
            <div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white btn-details" data-a="details" data-id="${r.id}"><span class="nds-label">عرض المزيد</span></button></div>
          </div>
          <table class="nds-table nds-compact">
            <thead>
              <tr>
                <th>الرقم المميز</th>
                <th>إظهار النص؟</th>
                <th>الإجراء عند الضغط</th>
                <th>الرابط</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${esc(r.id)}</td>
                <td>${esc(r.showText || '-')}</td>
                <td>${esc(r.clickAction || '-')}</td>
                <td dir="ltr">${esc(r.url || '-')}</td>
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
    ipvRefresh();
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
  $('slidesTable').addEventListener('nds:selection:change', (e) => {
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
      text: `هل أنت متأكد من حذف ${n} سلايد محدد؟`,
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
      toast('success', 'تم بنجاح', `تم حذف ${n} سلايد بنجاح`);
    });
  });

  /* ---------- Actions ---------- */
  function openAdd() {
    mode = 'add';
    cur = null;
    $('slideForm').reset();
    FILE_IDS.forEach((id) => {
      $(id).value = '';
      const list = $(id).closest('.nds-file-upload')?.querySelector('.nds-file-list');
      if (list) list.innerHTML = '';
      FS[id] = '';
      ctl(id);
    });
    ['fShowText', 'fShowButton', 'fClickAction', 'fExternalLink', 'fStatus'].forEach((id) => {
      $(id).dispatchEvent(new Event('change', { bubbles: true }));
    });
    $('formSubmitLabel').textContent = 'إضافة المعلومات';
    views.form.title = 'إضافة سلايدر جديد';
    views.form.crumb = 'إضافة سلايدر جديد';
    show('form');
  }

  function openEdit(id) {
    const r = S.get(id);
    if (!r) return;
    mode = 'edit';
    cur = id;
    $('fName').value = r.name || '';
    FILE_IDS.forEach((k) => {
      $(k).value = '';
      const list = $(k).closest('.nds-file-upload')?.querySelector('.nds-file-list');
      if (list) list.innerHTML = '';
    });
    FS.fMobileImage = r.mobileImage || DEFAULT_IMG;
    FS.fTabletImage = r.tabletImage || '';
    FS.fPopupImage = r.popupImage || '';
    FILE_IDS.forEach(ctl);

    $('fShowText').value = r.showText || '';
    $('fTitle').value = r.title || '';
    $('fDescription').value = r.description || '';
    $('fShowButton').value = r.showButton || '';
    $('fButtonText').value = r.buttonText || '';
    $('fClickAction').value = r.clickAction || '';
    $('fUrl').value = r.url || '';
    $('fExternalLink').value = r.externalLink || '';
    $('fPopupText').value = r.popupText || '';
    $('fOrder').value = r.order || '';
    $('fStatus').value = r.status || '';
    ['fShowText', 'fShowButton', 'fClickAction', 'fExternalLink', 'fStatus'].forEach((k) => {
      $(k).dispatchEvent(new Event('change', { bubbles: true }));
    });
    $('formSubmitLabel').textContent = 'حفظ التعديلات';
    views.form.title = 'تعديل السلايد';
    views.form.crumb = 'تعديل السلايد';
    show('form');
  }

  function openDetails(id) {
    const r = S.get(id);
    if (!r) return;
    cur = id;
    $('dId').textContent = r.id;
    $('dCreatedAt').innerHTML = r.createdAt ? `<bdi dir="ltr">${esc(r.createdAt)}</bdi>` : '-';
    $('dMobileImage').innerHTML = imgCard(r.mobileImage || DEFAULT_IMG, 'صورة السلايد - الجوال');
    $('dTabletImage').innerHTML = imgCard(r.tabletImage, 'صورة السلايد - الأيباد');
    $('dShowText').textContent = r.showText || '-';
    $('dTitle').textContent = r.title || '-';
    $('dDescription').textContent = r.description || '-';
    $('dShowButton').textContent = r.showButton || '-';
    $('dButtonText').textContent = r.buttonText || '-';
    $('dClickAction').textContent = r.clickAction || '-';
    $('dUrl').innerHTML = r.url
      ? `<a class="nds-link nds-external" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.url)}</a>`
      : '-';
    $('dExternalLink').textContent = r.externalLink || '-';
    $('dPopupImage').innerHTML = imgCard(r.popupImage, 'صورة النافذة المنبثقة');
    $('dPopupText').textContent = r.popupText || '-';
    $('dOrder').textContent = r.order || '-';
    $('dStatus').innerHTML = statusBadge(r.status);
    ipvRefresh();
    const logs = L.get(id) || [{ t: r.createdAt || '2026-06-28 06:59:39', op: 'إضافة', u: 'غلا الدوسري' }];
    $('logDate').textContent = logs[0].t;
    $('logOperation').textContent = logs[0].op;
    $('logUser').textContent = logs[0].u;
    show('details');
  }

  function del(id) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف هذا السلايد؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then((ok) => {
      if (!ok) return;
      dropQuiet(id);
      refresh();
      if (!$('detailsSection').hidden) show('list');
      toast('success', 'تم بنجاح', 'تم حذف السلايد بنجاح');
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
  $('slideForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const prev = mode === 'edit' && cur ? S.get(cur) : null;
    const name = $('fName').value.trim();
    const mobileImage = FS.fMobileImage || DEFAULT_IMG;
    const tabletImage = FS.fTabletImage || '';
    const popupImage = FS.fPopupImage || '';
    const showText = $('fShowText').value.trim();
    const order = $('fOrder').value.trim();
    const status = $('fStatus').value.trim();

    if (!name || !showText || !order || !status) {
      toast('error', 'تنبيه', 'يرجى تعبئة الحقول الإلزامية المطلوبة.');
      return;
    }

    const nowStr = '2026-12-28 ' + new Date().toTimeString().slice(0, 8);
    const r = {
      id: mode === 'edit' && cur ? cur : Math.max(0, ...S.keys()) + 1,
      createdAt: prev ? prev.createdAt : nowStr,
      name,
      mobileImage,
      tabletImage,
      showText,
      title: $('fTitle').value.trim(),
      description: $('fDescription').value.trim(),
      showButton: $('fShowButton').value.trim(),
      buttonText: $('fButtonText').value.trim(),
      clickAction: $('fClickAction').value.trim(),
      url: $('fUrl').value.trim(),
      externalLink: $('fExternalLink').value.trim(),
      popupImage,
      popupText: $('fPopupText').value.trim(),
      order: +order,
      status,
    };

    if (!L.has(r.id)) L.set(r.id, []);
    L.get(r.id).unshift({ t: nowStr, op: mode === 'edit' ? 'تعديل' : 'إضافة', u: 'غلا الدوسري' });
    render(r);
    show('list');
    toast('success', 'تم بنجاح', mode === 'edit' ? 'تم تحديث بيانات السلايد بنجاح' : 'تمت إضافة السلايد الجديد بنجاح');
  });

  /* ---------- Seed Data (صفان تجريبيان فقط) ---------- */
  render({
    id: 7,
    createdAt: '2026-07-05 13:44:47',
    name: 'عدم إيقافك يمتثل أسرع',
    mobileImage: DEFAULT_IMG,
    tabletImage: DEFAULT_IMG,
    showText: 'نعم',
    title: 'قدم إجازتك بشكل أسرع',
    description: 'انقر على الصورة',
    showButton: 'لا',
    buttonText: '',
    clickAction: 'رابط',
    url: 'https://hmm.gov.sa',
    externalLink: 'لا',
    popupImage: '',
    popupText: '',
    order: 1,
    status: 'مفعل',
  });
  render({
    id: 6,
    createdAt: '2026-06-28 09:37:54',
    name: 'تصميم عام',
    mobileImage: DEFAULT_IMG,
    tabletImage: DEFAULT_IMG,
    showText: 'لا',
    title: '',
    description: '',
    showButton: 'لا',
    buttonText: '',
    clickAction: 'نافذة منبثقة',
    url: '',
    externalLink: 'لا',
    popupImage: DEFAULT_IMG,
    popupText: 'تحديثات البوابة',
    order: 2,
    status: 'مفعل',
  });
});
