/* منطق صفحات السجلات المشترك. الإعدادات في window.CP_RECORDS */
document.addEventListener('DOMContentLoaded', function () {
  const P = window.CP_RECORDS;
  const $ = (i) => document.getElementById(i);
  const esc = (t) =>
    String(t == null ? '' : t).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const tb = $('mayorsTableBody'),
    grid = $('cardsGrid');
  const S = new Map(),
    L = new Map();
  let cur = null,
    removeImg = false;
  let currentAddFileUrl = '',
    currentEditFileUrl = '';

  /* الصورة الموحدة للتيست (نفس صورة الأخبار) */
  const DEFAULT_IMG = '../assets/img/card_img.webp';
  const pic = (m) => (m && m.avatar) || DEFAULT_IMG;

  /* NDS Image Popup Viewer — نفس طريقة صفحة الأخبار */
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

  /* ---------- Content Switcher---------- */
  const tabBtns = document.querySelectorAll('#mayorsSwitcher .nds-tab'),
    tabPanels = document.querySelectorAll('#mayorsSwitcher .nds-tab-panel');
  tabBtns.forEach((btn, i) =>
    btn.addEventListener('click', () => {
      tabBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
        b.setAttribute('tabindex', '-1');
      });
      tabPanels.forEach((p) => {
        p.classList.remove('active');
        p.setAttribute('aria-hidden', 'true');
        p.hidden = true;
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      btn.setAttribute('tabindex', '0');
      tabPanels[i].classList.add('active');
      tabPanels[i].setAttribute('aria-hidden', 'false');
      tabPanels[i].hidden = false;
    }),
  );

  /* ---------- Sections---------- */
  const views = {
    list: {
      el: 'listSec',
      actions: 'actionsList',
      title: P.t.title,
      sub: P.t.sub,
      crumb: '',
    },
    add: {
      el: 'addMayorFormSection',
      actions: null,
      title: P.t.addTitle,
      sub: P.t.addSub,
      crumb: P.t.addTitle,
    },
    edit: {
      el: 'editMayorFormSection',
      actions: null,
      title: P.t.editTitle,
      sub: P.t.editSub,
      crumb: P.t.editTitle,
    },
    details: {
      el: 'mayorDetailsSection',
      actions: 'actionsDetails',
      title: P.t.viewTitle,
      sub: P.t.viewSub,
      crumb: P.t.viewTitle,
    },
  };

  function renderBreadcrumb(current) {
    let h = '<li><a href="main.html">الرئيسية</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">' + P.t.title + '</li>';
    else
      h +=
        '<li><a href="' + P.page + '" data-crumb-list>' + P.t.title + '</a></li><li class="nds-truncate" aria-current="page">' +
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

  function setAccordion(btn, open) {
    if (btn && btn.getAttribute('aria-expanded') !== String(open)) btn.click();
  }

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
      setAccordion($('mayorDetailsToggle'), true);
      setAccordion($('auditLogToggle'), false);
    }
    if (k === 'list' && location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo(0, 0);
  }

  /* ---------- helpers ---------- */
  const stamp = () => {
    const d = new Date(),
      p = (n) => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  function log(id, op) {
    if (!L.has(id)) L.set(id, []);
    L.get(id).unshift({ t: stamp(), op, u: 'غلا الدوسري' });
  }
  const av = (m, size) =>
    `<div class="nds-avatar nds-${size}">${m.avatar ? `<img src="${esc(m.avatar)}" alt="">` : '<i class="nds-icon nds-icon-avatar" aria-hidden="true"></i>'}</div>`;
  const q = document.querySelector('#listSec .nds-search-input');
  function filterCards() {
    const v = ((q && q.value) || '').trim().toLowerCase();
    grid.querySelectorAll('.nds-card').forEach((c) => {
      c.hidden = !!v && c.textContent.toLowerCase().indexOf(v) < 0;
    });
  }
  function refresh() {
    if (window.NDS && NDS.Init) NDS.Init.refresh(tb);
    ipvRefresh();
    $('cardsEmpty').hidden = grid.children.length > 0;
    filterCards();
  }

  function rowEl(m) {
    const tr = document.createElement('tr');
    tr.className = 'nds-page-item';
    tr.dataset.id = m.id;
    tr.innerHTML = `<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td><td data-sort-value="${m.id}">${m.id}</td><td>${esc(m.name)}</td><td>${esc(m.role)}</td><td><img class="cp-news-thumb" src="${esc(pic(m))}" data-ipv-full="${esc(pic(m))}" alt="${esc(m.name)}"></td>${P.fields.filter((f) => f.inTable).map((f) => `<td>${esc(m[f.key])}</td>`).join('')}
    <td class="actions-column"><div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">
      <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="detail-${m.id}" aria-expanded="false"><i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i></button>
      <div class="nds-dropmenu" data-portal><button class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" type="button" title="الإجراءات" aria-label="إجراءات السجل"><i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i></button>
        <div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">
          <button class="nds-btn nds-subtle nds-dropmenu-item" type="button" data-a="edit" data-id="${m.id}"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>
          <hr class="nds-divider">
          <button class="nds-btn nds-subtle nds-dropmenu-item nds-destructive" type="button" data-a="delete" data-id="${m.id}"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>
        </div></div></div></div></td>`;
    return tr;
  }

  function cardEl(m) {
    const d = document.createElement('div');
    d.className = 'nds-card nds-stroke';
    d.style.setProperty('--card-width', '100%');
    d.dataset.id = m.id;
    d.innerHTML = `
    <div class="nds-card-header">
      <div class="nds-card-image">
        <img src="${esc(pic(m))}" width="650" height="371" alt="${esc(m.name)}" loading="lazy" decoding="async">
      </div>
    </div>
    <div class="nds-card-content">
      <div class="nds-card-text">
        <span class="nds-card-title nds-truncate" style="--truncate: 2;">${esc(m.name)}</span>
        <p class="nds-card-description">${esc(m.role)}</p>
        ${m[P.cardKey] ? `<p class="nds-card-description nds-truncate" style="--truncate: 3;">${esc(m[P.cardKey])}</p>` : ''}
      </div>
      ${P.tagKey ? `<div class="nds-card-tags"><span class="nds-tag nds-sm" data-status="success"><span class="nds-label">${esc(m[P.tagKey])}</span></span></div>` : ''}
    </div>
    <div class="nds-card-actions">
      <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only" data-a="details" data-id="${m.id}" aria-label="عرض التفاصيل" title="عرض التفاصيل"><i class="hgi hgi-stroke hgi-eye" aria-hidden="true"></i></button>
      <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only" data-a="edit" data-id="${m.id}" aria-label="تعديل" title="تعديل"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i></button>
      <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-destructive" data-a="delete" data-id="${m.id}" aria-label="حذف" title="حذف"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i></button>
    </div>`;
    return d;
  }

  function subEl(m) {
    const tr = document.createElement('tr');
    tr.id = 'detail-' + m.id;
    tr.className = 'nds-sub';
    tr.hidden = true;
    tr.innerHTML = `<td colspan="${6 + P.fields.filter((f) => f.inTable).length}">
    <div class="nds-toolbar">
      <div class="nds-bar-start"><span class="nds-bar-text">${P.t.rowTitle}: ${esc(m.name)}</span></div>
      <div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white" data-a="details" data-id="${m.id}"><span class="nds-label">عرض المزيد</span></button></div>
    </div>
    <table class="nds-table nds-compact">
      <thead><tr><th>الرقم المميز</th>${P.fields.filter((f) => f.inRow).map((f) => `<th>${f.label}</th>`).join('')}</tr></thead>
        <tbody><tr><td>${esc(m.id)}</td>${P.fields.filter((f) => f.inRow).map((f) => `<td>${esc(m[f.key] || '-')}</td>`).join('')}</tr></tbody>
    </table>
  </td>`;
    return tr;
  }
  const find = (id) => [tb.querySelector(`tr[data-id="${id}"]`), grid.querySelector(`[data-id="${id}"]`)];
  function render(m) {
    const f = find(m.id),
      r = rowEl(m),
      sub = subEl(m),
      c = cardEl(m),
      oldSub = $('detail-' + m.id);
    if (f[0]) {
      f[0].replaceWith(r);
      oldSub ? oldSub.replaceWith(sub) : r.after(sub);
    } else {
      tb.prepend(sub);
      tb.prepend(r);
    }
    f[1] ? f[1].replaceWith(c) : grid.prepend(c);
    S.set(m.id, m);
    refresh();
  }
  function dropQuiet(id) {
    const f = find(id),
      sub = $('detail-' + id);
    if (f[0]) f[0].remove();
    if (sub) sub.remove();
    if (f[1]) f[1].remove();
    S.delete(id);
  }
  function drop(id) {
    dropQuiet(id);
    refresh();
  }

  const bulkBtn = $('bulk-delete');
  let selectedRows = [];
  $('mayorsTable').addEventListener('nds:selection:change', (e) => {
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
      text: P.t.confirmMany.replace("{n}", n),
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
      toast('success', 'تم بنجاح', P.t.deletedMany.replace("{n}", n));
    });
  });

  function del(id) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: P.t.confirmOne,
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then((ok) => {
      if (!ok) return;
      drop(id);
      if (!$('mayorDetailsSection').hidden) show('list');
      toast('success', 'تم بنجاح', P.t.deletedOne);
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
      toast('error', 'تنبيه', 'يرجى تعبئة كافة الحقول المطلوب تعبئتها بشكل صحيح.');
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
    const input = $(prefix + 'Image'),
      prevBtn = $(prefix + 'PreviewImageBtn'),
      remBtn = $(prefix + 'RemoveImageBtn');
    input.addEventListener('change', function () {
      const file = this.files[0];
      if (file) {
        readImg(file).then((url) => {
          if (prefix === 'add') currentAddFileUrl = url;
          else {
            currentEditFileUrl = url;
            removeImg = false;
          }
          updateImageControls(prefix);
        });
      }
    });
    prevBtn.addEventListener('click', function () {
      ipvOpen($(prefix + 'IpvThumb'));
    });
    remBtn.addEventListener('click', function () {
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
    $('addMayorForm').reset();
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
    $('editMayorForm').reset();
    $('editName').value = m.name;
    $('editRole').value = m.role;
    P.fields.forEach((f) => ($('edit' + f.id).value = m[f.key] || ''));
    updateImageControls('edit');
    show('edit');
  }

  function openDetails(id) {
    const m = S.get(id);
    cur = id;
    $('dId').textContent = m.id;
    $('dName').textContent = m.name;
    $('dRole').textContent = m.role;
    $('dPersonaName').textContent = m.name;
    $('dPersonaRole').textContent = m.role;
    if (P.tagKey) $('dPersonaPeriod').textContent = m[P.tagKey];
    $('dPersonaAvatar').innerHTML = '<img src="' + esc(pic(m)) + '" alt="">';
    P.fields.forEach((f) => ($('d' + f.id).textContent = m[f.key] || '-'));
    $('dImg').innerHTML =
      '<div class="nds-ipv-image-card"><img class="nds-ipv-thumbnail" src="' +
      esc(pic(m)) +
      '" data-ipv-full="' +
      esc(pic(m)) +
      '" alt="' +
      esc(m.name) +
      '"></div>';
    ipvRefresh();

    const logs = L.get(id) || [{ t: '2026-11-02 10:12:40', op: 'إضافة', u: m.id + '-' + m.name }];
    const latestLog = logs[0] || {};
    $('logDate').textContent = latestLog.t || '-';
    $('logOperation').textContent = latestLog.op || 'إضافة';
    $('logUser').textContent = latestLog.u || 'غلا الدوسري';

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
      const action = b.dataset.a;
      const id = +b.dataset.id || cur;
      if (actions[action]) actions[action](id);
    },
    true,
  );

  $('btnShowAdd').addEventListener('click', function () {
    location.hash = 'add';
  });
  window.addEventListener('hashchange', function () {
    if (location.hash === '#add') openAdd();
    else show('list');
  });
  if (q) q.addEventListener('input', filterCards);
  const clearBtn = document.querySelector('#listSec .nds-clear');
  if (clearBtn) clearBtn.addEventListener('click', () => setTimeout(filterCards, 0));

  function bindForm(p) {
    $(p + 'MayorForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (
        !validate([
          { id: p + 'Name', msg: P.t.nameMsg },
          { id: p + 'Role', msg: 'الرجاء كتابة المسمى الوظيفي' },
          ...P.fields.filter((f) => f.required).map((f) => ({ id: p + f.id, msg: f.required })),
        ])
      )
        return;

      const name = $(p + 'Name').value.trim(),
        role = $(p + 'Role').value.trim();
      const values = Object.fromEntries(P.fields.map((f) => [f.key, $(p + f.id).value.trim()]));
      const fileInput = $(p + 'Image');
      const file =
        fileInput.files[0] ||
        (window.NDS && NDS.Upload ? NDS.Upload.getInstance(`#${p}UploadRowsDemo`)?.getAllFiles()[0]?.file : null);

      if (file && (!/\.(png|jpe?g|heic)$/i.test(file.name) || file.size > 3 * 1024 * 1024)) {
        const box = $(p + 'UploadRowsDemo');
        const msg = 'الصورة غير مدعومة: الصيغ المسموحة PNG وJPG وJPEG وHEIC وبحد أقصى 3 ميغا.';
        if (window.NDS && NDS.Forms) NDS.Forms.setStatus({ element: box, status: 'error', message: msg });
        toast('error', 'تنبيه', msg);
        return;
      }
      readImg(file).then((img) => {
        const old = p === 'edit' ? S.get(cur) : null;
        const finalImg =
          img ||
          (p === 'add' ? currentAddFileUrl : removeImg ? '' : currentEditFileUrl || (old ? old.avatar : '')) ||
          DEFAULT_IMG;
        const m = { id: old ? old.id : Math.max(0, ...S.keys()) + 1, name, role, ...values, avatar: finalImg };
        render(m);
        log(m.id, old ? 'تعديل' : 'إضافة');
        show('list');
        if (old) toast('success', 'تم بنجاح', P.t.updated);
        else toast('success', 'تم بنجاح', P.t.added);
      });
    });
  }
  bindForm('add');
  bindForm('edit');

  P.seed.forEach((row) => {
    L.set(row.id, [{ t: '2026-10-29 11:00:50', op: 'إضافة', u: row.id + '-غلا الدوسري' }]);
    render({ ...row, avatar: DEFAULT_IMG });
  });
  if (location.hash === '#add') openAdd();
});
