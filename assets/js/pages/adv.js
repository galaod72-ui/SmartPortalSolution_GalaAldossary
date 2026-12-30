document.addEventListener('DOMContentLoaded', function () {
  const $ = (i) => document.getElementById(i);
  const esc = (t) =>
    String(t == null ? '' : t).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const tb = $('adsTableBody');
  const S = new Map(),
    L = new Map();
  let cur = null,
    removeImg = false,
    currentAddFileUrl = '',
    currentEditFileUrl = '';

  /* الصورة الموحدة (نفس صورة الأخبار) + عارض الصور NDS.Ipv */
  const DEFAULT_IMG = '../assets/img/card_img.webp';
  const pic = (m) => (m && m.avatar) || DEFAULT_IMG;
  let ipvViewer = null;

  function ipvOpen(el) {
    if (!(window.NDS && NDS.Ipv && el)) return;
    ipvViewer = ipvViewer || NDS.Ipv.create();
    ipvViewer.open(el);
  }
  function ipvShow(prefix, url) {
    const box = $(prefix + 'IpvCard'),
      img = $(prefix + 'IpvThumb');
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
  function syncSelect(id) {
    const el = $(id);
    if (el) el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const views = {
    list: {
      el: 'adsListSection',
      actions: 'actionsList',
      title: 'الإعلانات',
      sub: 'إدارة وعرض الإعلانات في بوابة الحلول الذكية',
      crumb: '',
    },
    add: {
      el: 'addAdSection',
      actions: null,
      title: 'إضافة إعلان جديد',
      sub: 'نموذج إضافة إعلان جديد في النظام',
      crumb: 'إضافة إعلان جديد',
    },
    edit: {
      el: 'editAdSection',
      actions: null,
      title: 'تعديل الإعلان',
      sub: 'نموذج تعديل بيانات الإعلان',
      crumb: 'تعديل الإعلان',
    },
    details: {
      el: 'adDetailsSection',
      actions: 'actionsDetails',
      title: 'تفاصيل الإعلان',
      sub: 'عرض تفاصيل الإعلان وسجل العمليات',
      crumb: 'تفاصيل الإعلان',
    },
  };

  function renderBreadcrumb(current) {
    let h = '<li><a href="main.html">الرئيسية</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">الإعلانات</li>';
    else
      h +=
        '<li><a href="adv.html" data-crumb-list>الإعلانات</a></li><li class="nds-truncate" aria-current="page">' +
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
    if (k === 'details') {
      setAccordion($('auditLogToggle'), false);
    }
    if (k === 'list' && location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo(0, 0);
  }

  const stamp = () => {
    const d = new Date(),
      p = (n) => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  const todayIso = () => {
    const d = new Date(),
      p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  function log(id, op) {
    if (!L.has(id)) L.set(id, []);
    L.get(id).unshift({ t: stamp(), op, u: 'غلا الدوسري' });
  }
  function refresh() {
    if (window.NDS && NDS.Init) NDS.Init.refresh(tb);
    ipvRefresh();
  }

  function rowEl(m) {
    const tr = document.createElement('tr');
    tr.className = 'nds-page-item';
    tr.dataset.id = m.id;
    const badgeStatus = m.status === 'مفعل' ? 'success' : 'error';
    const imgThumb = `<img class="cp-news-thumb" src="${esc(pic(m))}" data-ipv-full="${esc(pic(m))}" alt="${esc(m.name)}">`;
    tr.innerHTML = `
          <td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>
          <td data-sort-value="${m.id}">${m.id}</td>
          <td>${esc(m.name)}</td>
          <td>${imgThumb}</td>
          <td data-sort-value="${m.order}">${esc(m.order)}</td>
          <td><span class="nds-tag nds-sm" data-status="${cpStatus(m.status, badgeStatus)}"><span class="nds-label">${esc(m.status)}</span></span></td>
          <td>${esc(m.type)}</td>
          <td class="actions-column">
            <div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">
              <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="detail-${m.id}" aria-expanded="false"><i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i></button>
              <div class="nds-dropmenu" data-portal>
                <button class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" type="button" title="الإجراءات" aria-label="إجراءات السجل"><i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i></button>
                <div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">
                  <button class="nds-btn nds-subtle nds-dropmenu-item" type="button" data-a="edit" data-id="${m.id}"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>
                  <hr class="nds-divider">
                  <button class="nds-btn nds-subtle nds-dropmenu-item nds-destructive" type="button" data-a="delete" data-id="${m.id}"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>
                </div></div>
              </div>
            </div>
          </td>`;
    return tr;
  }

  function subEl(m) {
    const tr = document.createElement('tr');
    tr.id = 'detail-' + m.id;
    tr.className = 'nds-sub';
    tr.hidden = true;
    tr.innerHTML = `<td colspan="8">
          <div class="nds-toolbar">
            <div class="nds-bar-start"><span class="nds-bar-text">بيانات الإعلان: ${esc(m.name)}</span></div>
            <div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white" data-a="details" data-id="${m.id}"><span class="nds-label">عرض المزيد</span></button></div>
          </div>
          <table class="nds-table nds-compact">
            <thead><tr><th>الرقم المميز</th><th>تاريخ ووقت الاضافة</th><th>الرابط عند الضغط</th><th>تاريخ بداية الاعلان</th><th>تاريخ نهاية الاعلان</th></tr></thead>
            <tbody><tr><td>${esc(m.id)}</td><td>${esc(m.createdAt)}</td><td>${esc(m.url || '-')}</td><td>${esc(m.startDate || '-')}</td><td>${esc(m.endDate || '-')}</td></tr></tbody>
          </table>
        </td>`;
    return tr;
  }

  function render(m) {
    const oldRow = tb.querySelector(`tr[data-id="${m.id}"]`),
      oldSub = $('detail-' + m.id);
    const r = rowEl(m),
      sub = subEl(m);
    if (oldRow) {
      oldRow.replaceWith(r);
      oldSub ? oldSub.replaceWith(sub) : r.after(sub);
    } else {
      tb.prepend(sub);
      tb.prepend(r);
    }
    S.set(m.id, m);
    refresh();
  }

  function dropQuiet(id) {
    const r = tb.querySelector(`tr[data-id="${id}"]`),
      sub = $('detail-' + id);
    if (r) r.remove();
    if (sub) sub.remove();
    S.delete(id);
  }
  function drop(id) {
    dropQuiet(id);
    refresh();
  }

  const bulkBtn = $('bulk-delete');
  let selectedRows = [];
  $('adsTable').addEventListener('nds:selection:change', (e) => {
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
      text: `هل أنت متأكد من حذف ${n} إعلان محدد؟`,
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
      toast('success', 'تم بنجاح', `تم حذف ${n} إعلان بنجاح`);
    });
  });

  function del(id) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف هذا الإعلان؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then((ok) => {
      if (!ok) return;
      drop(id);
      if (!$('adDetailsSection').hidden) show('list');
      toast('success', 'تم بنجاح', 'تم حذف الإعلان بنجاح');
    });
  }

  function validate(rules) {
    let first = null;
    rules.forEach((r) => {
      const box = $(r.id).closest('.nds-form-container');
      if (window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
      if (!($(r.id).value || '').trim()) {
        if (window.NDS && NDS.Forms) NDS.Forms.setStatus({ element: box, status: 'error', message: r.msg });
        first = first || box;
      }
    });
    if (first) {
      toast('error', 'تنبيه', 'يرجى تعبئة كافة الحقول المطلوبة بشكل صحيح.');
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  }

  document.querySelectorAll('.cp-form').forEach((form) => {
    const clear = (e) => {
      const box = e.target.closest && e.target.closest('.nds-form-container[data-status="error"]');
      if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
    };
    form.addEventListener('input', clear, true);
    form.addEventListener('change', clear, true);
  });

  function updateImageControls(prefix) {
    const old = S.get(cur);
    const url =
      prefix === 'add' ? currentAddFileUrl : currentEditFileUrl || (old && old.avatar && !removeImg ? old.avatar : '');
    $(prefix + 'PreviewImageBtn').hidden = !url;
    $(prefix + 'RemoveImageBtn').hidden = !url;
    ipvShow(prefix, url);
  }
  function readImg(file) {
    return new Promise((res) => {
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
  }
  function setupFileControl(prefix) {
    const input = $(prefix + 'AdImage'),
      prevBtn = $(prefix + 'PreviewImageBtn'),
      remBtn = $(prefix + 'RemoveImageBtn');
    input.addEventListener('change', function () {
      const file = this.files[0];
      if (file)
        readImg(file).then((url) => {
          if (prefix === 'add') currentAddFileUrl = url;
          else {
            currentEditFileUrl = url;
            removeImg = false;
          }
          updateImageControls(prefix);
        });
    });
    prevBtn.addEventListener('click', () => ipvOpen($(prefix + 'IpvThumb')));
    remBtn.addEventListener('click', () => {
      input.value = '';
      if (prefix === 'add') currentAddFileUrl = '';
      else {
        currentEditFileUrl = '';
        removeImg = true;
      }
      updateImageControls(prefix);
    });
  }
  setupFileControl('add');
  setupFileControl('edit');

  function openAdd() {
    $('addAdForm').reset();
    syncSelect('addAdStatus');
    syncSelect('addAdType');
    cur = null;
    currentAddFileUrl = '';
    updateImageControls('add');
    show('add');
  }

  function openEdit(id) {
    const m = S.get(id);
    cur = id;
    removeImg = false;
    currentEditFileUrl = '';
    $('editAdForm').reset();
    $('editAdName').value = m.name;
    $('editAdUrl').value = m.url || '';
    $('editAdOrder').value = m.order || '';
    $('editAdStatus').value = m.status;
    syncSelect('editAdStatus');
    $('editAdType').value = m.type;
    syncSelect('editAdType');
    updateImageControls('edit');
    show('edit');
  }

  function openDetails(id) {
    const m = S.get(id);
    cur = id;
    $('dId').textContent = m.id;
    $('dCreatedAt').textContent = m.createdAt || '-';
    $('dName').textContent = m.name;
    $('dImg').innerHTML =
      '<div class="nds-ipv-image-card"><img class="nds-ipv-thumbnail" src="' +
      esc(pic(m)) +
      '" data-ipv-full="' +
      esc(pic(m)) +
      '" alt="' +
      esc(m.name) +
      '"></div>';
    ipvRefresh();
    $('dUrl').textContent = m.url || '-';
    $('dOrder').textContent = m.order || '-';
    $('dStatus').textContent = m.status;
    $('dType').textContent = m.type;
    $('dStartDate').textContent = m.startDate || '-';
    $('dEndDate').textContent = m.endDate || '-';

    const logs = L.get(id) || [{ t: '2026-11-18 11:00:00', op: 'إضافة', u: 'غلا الدوسري' }];
    $('logDate').textContent = logs[0].t;
    $('logOperation').textContent = logs[0].op;
    $('logUser').textContent = logs[0].u;
    show('details');
  }

  const actions = {
    details: openDetails,
    edit: (id) => openEdit(id),
    delete: (id) => del(id),
    back: () => show('list'),
    print: () => window.print(),
  };

  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const act = b.dataset.a;
      const id = +b.dataset.id || cur;
      if (actions[act]) actions[act](id);
    },
    true,
  );

  $('btnShowAddAd').addEventListener('click', () => {
    location.hash = 'add';
  });
  window.addEventListener('hashchange', () => {
    if (location.hash === '#add') openAdd();
    else show('list');
  });

  function bindAdForm(p) {
    $(p + 'AdForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (
        !validate([
          { id: p + 'AdName', msg: 'الرجاء كتابة اسم الإعلان' },
          { id: p + 'AdStatus', msg: 'الرجاء اختيار الحالة' },
          { id: p + 'AdType', msg: 'الرجاء اختيار نوع الإعلان' },
        ])
      )
        return;

      const file = $(p + 'AdImage').files[0];
      if (file && (!/\.(png|jpe?g|heic)$/i.test(file.name) || file.size > 3 * 1024 * 1024)) {
        toast('error', 'تنبيه', 'الصورة غير مدعومة: الصيغ المسموحة PNG وJPG وJPEG وHEIC وبحد أقصى 3 ميغا.');
        return;
      }

      readImg(file).then((img) => {
        const old = p === 'edit' ? S.get(cur) : null;
        const finalImg =
          img ||
          (p === 'add' ? currentAddFileUrl : removeImg ? '' : currentEditFileUrl || (old ? old.avatar : '')) ||
          DEFAULT_IMG;
        const m = {
          id: old ? old.id : Math.max(0, ...S.keys()) + 1,
          createdAt: old ? old.createdAt : stamp(),
          name: $(p + 'AdName').value.trim(),
          avatar: finalImg,
          url: $(p + 'AdUrl').value.trim(),
          order: $(p + 'AdOrder').value || '1',
          status: $(p + 'AdStatus').value,
          type: $(p + 'AdType').value,
          startDate: old ? old.startDate : todayIso(),
          endDate: old ? old.endDate : '-',
        };
        render(m);
        log(m.id, old ? 'تعديل' : 'إضافة');
        show('list');
        toast('success', 'تم بنجاح', old ? 'تم تحديث بيانات الإعلان بنجاح' : 'تمت إضافة الإعلان بنجاح');
      });
    });
  }
  bindAdForm('add');
  bindAdForm('edit');

  L.set(1, [{ t: '2026-11-18 11:00:00', op: 'إضافة', u: 'غلا الدوسري' }]);
  render({
    id: 1,
    createdAt: '2026-11-18 11:00:00',
    name: 'حملة تحسين المشهد الحضري',
    avatar: DEFAULT_IMG,
    url: 'https://hmm.gov.sa/campaigns/urban-landscape',
    order: '1',
    status: 'مفعل',
    type: 'بانر رئيسي',
    startDate: '2026-11-18',
    endDate: '2026-12-30',
  });

  if (location.hash === '#add') openAdd();
});
