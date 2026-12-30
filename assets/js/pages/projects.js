document.addEventListener('DOMContentLoaded', function () {
  const C = {
      title: 'المشاريع',
      sub: 'إدارة المشاريع وبياناتها وحالتها وتواريخ تسليمها',
      fields: [
        {
          key: 'name',
          label: 'اسم المشروع',
          type: 'text',
          req: true,
          ph: 'أدخل اسم المشروع...',
          ic: 'archive-02',
          msg: 'الرجاء كتابة اسم المشروع',
        },
        {
          key: 'desc',
          label: 'تفاصيل المشروع',
          type: 'textarea',
          req: true,
          ph: 'أدخل تفاصيل المشروع...',
          ic: 'file-02',
          msg: 'الرجاء كتابة تفاصيل المشروع',
        },
        { key: 'img1', label: 'صورة المشروع 1', type: 'file', ic: 'image-01' },
        { key: 'img2', label: 'صورة المشروع 2', type: 'file', ic: 'image-01' },
        { key: 'img3', label: 'صورة المشروع 3', type: 'file', ic: 'image-01' },
        { key: 'pdate', label: 'تاريخ المشروع', type: 'date', ph: 'YYYY-MM-DD', ic: 'calendar-03' },
        {
          key: 'status',
          label: 'حالة المشروع',
          type: 'select',
          opts: ['جديد', 'قيد التنفيذ', 'مكتمل', 'متوقف'],
          req: true,
          ic: 'checkmark-circle-02',
          msg: 'الرجاء اختيار حالة المشروع',
        },
        { key: 'ddate', label: 'تاريخ التسليم', type: 'date', ph: 'YYYY-MM-DD', ic: 'calendar-03' },
        { key: 'consultant', label: 'الاستشاري', type: 'text', ph: 'اسم الاستشاري', ic: 'mentoring' },
        { key: 'contractor', label: 'المقاول', type: 'text', ph: 'اسم المقاول', ic: 'user-account' },
      ],
      cols: [
        { key: 'name', label: 'اسم المشروع', type: 'text' },
        { key: 'desc', label: 'تفاصيل المشروع', type: 'long' },
        { key: 'img1', label: 'صورة المشروع 1', type: 'file' },
        { key: 'pdate', label: 'تاريخ المشروع', type: 'text' },
        { key: 'status', label: 'حالة المشروع', type: 'tag' },
        { key: 'ddate', label: 'تاريخ التسليم', type: 'text' },
      ],
      seed: [
        {
          id: 2,
          name: 'test2',
          desc: 'test',
          img1: '../assets/img/card_img.webp',
          img2: '../assets/img/card_img.webp',
          img3: '../assets/img/card_img.webp',
          pdate: '',
          status: 'قيد التنفيذ',
          ddate: '',
          consultant: 'test',
          contractor: 'test',
        },
        {
          id: 1,
          name: 'test1',
          desc: 'test',
          img1: '../assets/img/card_img.webp',
          img2: '../assets/img/card_img.webp',
          img3: '../assets/img/card_img.webp',
          pdate: '',
          status: 'جديد',
          ddate: '',
          consultant: 'test',
          contractor: 'test',
        },
      ],
      tagMap: { مكتمل: 'green', متوقف: 'red' },
      unit: 'مشروع',
      add: { t: 'إضافة مشروع جديد', s: 'إدخال بيانات مشروع جديد' },
      edit: { t: 'تعديل المشروع', s: 'تحديث بيانات المشروع المحدد' },
      det: { t: 'تفاصيل المشروع', s: 'عرض السجل الكامل للمشروع' },
      delMsg: 'هل أنت متأكد من حذف هذا المشروع؟',
      file: 'projects',
    },
    HAS_REP = true;
  const $ = (i) => document.getElementById(i);
  const esc = (t) =>
    String(t == null ? '' : t).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const tb = $('tbody'),
    S = new Map(),
    L = new Map(),
    FS = {};
  let cur = null,
    prevView = 'list',
    savedProj = null;
  const toast = (t, a, b) => NdsAlert.toast(t, a, b);
  const FILES = C.fields.filter((f) => f.type === 'file');
  const USER = 'test1';

  /* الصورة الموحدة (نفس صورة الأخبار) + عارض الصور NDS.Ipv */
  const DEFAULT_IMG = '../assets/img/card_img.webp';
  const pic = (m, k) => (m && m[k]) || DEFAULT_IMG;
  let ipvViewer = null;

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

  /* ---------- Views ---------- */
  const views = {
    list: { el: 'listSec', actions: 'actionsList', title: C.title, sub: C.sub, crumb: '' },
    add: { el: 'addSec', actions: null, title: C.add.t, sub: C.add.s, crumb: C.add.t },
    edit: { el: 'editSec', actions: null, title: C.edit.t, sub: C.edit.s, crumb: C.edit.t },
    details: { el: 'detailsSec', actions: 'actionsDetails', title: C.det.t, sub: C.det.s, crumb: C.det.t },
  };

  function renderBreadcrumb(c) {
    let h = '<li><a href="main.html">الرئيسية</a></li>';
    h += c
      ? '<li><a href="' +
        C.file +
        '.html" data-crumb-list>' +
        esc(C.title) +
        '</a></li><li class="nds-truncate" aria-current="page">' +
        esc(c) +
        '</li>'
      : '<li class="nds-truncate" aria-current="page">' + esc(C.title) + '</li>';
    $('pageBreadcrumb').innerHTML = h;
  }
  $('pageBreadcrumb').addEventListener('click', (e) => {
    if (e.target.closest('[data-crumb-list]')) {
      e.preventDefault();
      show('list');
    }
  });
  function setAcc(btn, open) {
    if (btn && btn.getAttribute('aria-expanded') !== String(open)) btn.click();
  }
  function show(k) {
    const oldView = prevView;
    prevView = k;
    Object.keys(views).forEach((x) => {
      $(views[x].el).hidden = x !== k;
      if (views[x].actions) $(views[x].actions).hidden = x !== k;
    });
    $('pageTitle').textContent = views[k].title;
    $('pageSubtitle').textContent = views[k].sub;
    renderBreadcrumb(views[k].crumb);
    if (window.NDS && NDS.Forms)
      document
        .querySelectorAll('.cp-form .nds-form-container[data-status="error"]')
        .forEach((b) => NDS.Forms.clearStatus(b));
    if (k === 'add' && oldView !== 'add') resetWizard('addStepper');
    if (k === 'details') {
      setAcc($('projDataToggle'), true);
      setAcc($('projImgToggle'), false);
      setAcc($('auditLogToggle'), false);
    }
    if (k === 'list' && location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo(0, 0);
  }

  /* ---------- Helpers ---------- */
  const stamp = () => {
    const d = new Date(),
      p = (n) => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  const log = (id, op) => {
    if (!L.has(id)) L.set(id, []);
    L.get(id).unshift({ t: stamp(), op, u: id + '-' + USER });
  };
  const tag = (v) =>
    v
      ? `<span class="nds-tag nds-sm" data-status="${cpStatus(v, { green: 'success', red: 'error' }[C.tagMap[v]])}"><span class="nds-label">${esc(v)}</span></span>`
      : '-';
  const cut = (v, n) => {
    v = String(v || '');
    return v.length > n ? v.slice(0, n) + '…' : v;
  };
  const fileThumb = (m, k) =>
    `<img class="cp-news-thumb" src="${esc(pic(m, k))}" data-ipv-full="${esc(pic(m, k))}" alt="${esc(m.name)}">`;
  const imgCard = (m, k, alt) =>
    `<div class="nds-ipv-image-card"><img class="nds-ipv-thumbnail" src="${esc(pic(m, k))}" data-ipv-full="${esc(pic(m, k))}" alt="${esc(alt)}"></div>`;
  function cell(m, c) {
    if (c.type === 'file') return fileThumb(m, c.key);
    if (c.type === 'tag') return tag(m[c.key]);
    if (c.type === 'evtitle') return 'لاتوجد فعالية برقم ' + esc(m.event);
    if (c.type === 'dates') return `${esc(m.from)}<br>${esc(m.to)}<br>${esc(m.time)}`;
    if (c.type === 'long') return esc(cut(m[c.key], 70) || '-');
    return esc(m[c.key] || '-');
  }
  const subFields = C.fields.filter(
    (f) =>
      f.type !== 'file' &&
      !C.cols.some((c) => c.key === f.key || (c.type === 'dates' && ['from', 'to', 'time'].includes(f.key))),
  );

  function rowEl(m) {
    const tr = document.createElement('tr');
    tr.className = 'nds-page-item';
    tr.dataset.id = m.id;
    tr.innerHTML =
      `<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td><td data-sort-value="${m.id}">${m.id}</td>` +
      C.cols.map((c) => `<td>${cell(m, c)}</td>`).join('') +
      `<td class="actions-column"><div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">
      <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="detail-${m.id}" aria-expanded="false"><i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i></button>
      <div class="nds-dropmenu" data-portal><button class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" type="button" title="الإجراءات" aria-label="إجراءات السجل"><i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i></button>
        <div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">
          <button class="nds-btn nds-subtle nds-dropmenu-item" type="button" data-a="edit" data-id="${m.id}"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>
          <hr class="nds-divider">
          <button class="nds-btn nds-subtle nds-dropmenu-item nds-destructive" type="button" data-a="delete" data-id="${m.id}"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>
        </div></div></div></div></td>`;
    return tr;
  }
  function subEl(m) {
    const tr = document.createElement('tr');
    tr.id = 'detail-' + m.id;
    tr.className = 'nds-sub';
    tr.hidden = true;
    tr.innerHTML = `<td colspan="${C.cols.length + 3}"><div class="nds-toolbar"><div class="nds-bar-start"><span class="nds-bar-text">${esc(C.det.t)}: ${esc(m[C.cols[0].key] || m.id)}</span></div>
      <div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white" data-a="details" data-id="${m.id}"><span class="nds-label">عرض المزيد</span></button></div></div>
      <table class="nds-table nds-compact"><thead><tr><th>الرقم المميز</th>${subFields.map((f) => `<th>${f.label}</th>`).join('')}</tr></thead>
      <tbody><tr><td>${m.id}</td>${subFields.map((f) => `<td>${esc(cut(m[f.key], 60) || '-')}</td>`).join('')}</tr></tbody></table></td>`;
    return tr;
  }
  const find = (id) => tb.querySelector(`tr[data-id="${id}"]`);
  function refresh() {
    if (window.NDS && NDS.Init) NDS.Init.refresh(tb);
    ipvRefresh();
  }
  function render(m) {
    const f = find(m.id),
      r = rowEl(m),
      sub = subEl(m),
      old = $('detail-' + m.id);
    if (f) {
      f.replaceWith(r);
      old ? old.replaceWith(sub) : r.after(sub);
    } else {
      tb.prepend(sub);
      tb.prepend(r);
    }
    S.set(m.id, m);
    refresh();
  }
  function dropQuiet(id) {
    const f = find(id),
      s = $('detail-' + id);
    if (f) f.remove();
    if (s) s.remove();
    S.delete(id);
  }

  /* ---------- Delete ---------- */
  const bulk = $('bulk-delete');
  let sel = [];
  $('dataTable').addEventListener('nds:selection:change', (e) => {
    sel = e.detail.items;
    bulk.hidden = !sel.length;
    const l = bulk.querySelector('.nds-label');
    if (l) l.textContent = 'حذف ' + sel.length + ' محدد';
  });
  const confirmDel = (text) =>
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text,
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    });
  bulk.addEventListener('click', () => {
    if (!sel.length) return;
    const n = sel.length;
    confirmDel(`هل أنت متأكد من حذف ${n} سجل محدد؟`).then((ok) => {
      if (!ok) return;
      sel.forEach((r) => dropQuiet(+r.dataset.id));
      sel = [];
      bulk.hidden = true;
      refresh();
      toast('success', 'تم بنجاح', `تم حذف ${n} سجل بنجاح`);
    });
  });
  function del(id) {
    confirmDel(C.delMsg).then((ok) => {
      if (!ok) return;
      dropQuiet(id);
      refresh();
      if (!$('detailsSec').hidden) show('list');
      toast('success', 'تم بنجاح', 'تم الحذف بنجاح');
    });
  }

  /* ---------- Validation ---------- */
  function validateDateRange(prefix) {
    const pEl = $(prefix + 'pdate'),
      dEl = $(prefix + 'ddate');
    if (!pEl || !dEl) return true;
    const pVal = (pEl.value || '').trim(),
      dVal = (dEl.value || '').trim();
    if (pVal && dVal && dVal < pVal) {
      const box = dEl.closest('.nds-form-container');
      if (box && window.NDS && NDS.Forms) {
        NDS.Forms.setStatus({
          element: box,
          status: 'error',
          message: 'تاريخ التسليم يجب أن يكون بعد تاريخ المشروع أو مساوياً له',
        });
      }
      toast('error', 'تنبيه', 'تاريخ التسليم يجب أن يكون بعد تاريخ المشروع أو مساوياً له.');
      return false;
    }
    return true;
  }

  function validate(p, scope) {
    let first = null;
    C.fields
      .filter((f) => f.req)
      .forEach((f) => {
        const el = $(p + f.key);
        if (!el || (scope && !scope.contains(el))) return;
        const box = el.closest('.nds-form-container');
        if (window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
        if (!(el.value || '').trim()) {
          if (window.NDS && NDS.Forms)
            NDS.Forms.setStatus({ element: box, status: 'error', message: f.msg || 'الرجاء تعبئة ' + f.label });
          first = first || box;
        }
      });
    if (first) {
      toast('error', 'تنبيه', 'يرجى تعبئة كافة الحقول المطلوب تعبئتها بشكل صحيح.');
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    if (!scope || scope.contains($(p + 'pdate')) || scope.contains($(p + 'ddate'))) {
      if (!validateDateRange(p)) return false;
    }
    return true;
  }
  document.querySelectorAll('.cp-form').forEach((form) => {
    const clear = (e) => {
      const b = e.target.closest && e.target.closest('.nds-form-container[data-status="error"]');
      if (b && window.NDS && NDS.Forms) NDS.Forms.clearStatus(b);
    };
    form.addEventListener('input', clear, true);
    form.addEventListener('change', clear, true);
  });

  /* ---------- Files ---------- */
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
    $(id + '_prev').hidden = !url;
    $(id + '_rem').hidden = !url;
    ipvShow(id, url);
  }
  ['add', 'edit'].forEach((p) =>
    FILES.forEach((f) => {
      const id = p + f.key,
        input = $(id);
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
        FS[id] = '';
        ctl(id);
      });
    }),
  );

  /* ---------- Open views ---------- */
  const setVal = (id, v) => {
    $(id).value = v || '';
    const h = $(id + '_v');
    if (h) h.value = v || '';
  };
  function openAdd() {
    $('addForm').reset();
    C.fields.forEach((f) => {
      if (f.type === 'select') setVal('add' + f.key, '');
      if (f.type === 'file') {
        FS['add' + f.key] = '';
        ctl('add' + f.key);
      }
    });
    cur = null;
    show('add');
  }
  function openEdit(id) {
    const m = S.get(id);
    cur = id;
    show('edit');
    resetWizard('editStepper');
    C.fields.forEach((f) => {
      if (f.type === 'file') {
        FS['edit' + f.key] = m[f.key] || '';
        ctl('edit' + f.key);
      } else setVal('edit' + f.key, m[f.key]);
    });
  }
  function openDetails(id) {
    const m = S.get(id);
    cur = id;
    const item = (ic, l, v, full) =>
      `<div class="nds-definition-item"${full ? ' style="grid-column: 1 / -1;"' : ''}><dt><i class="hgi hgi-stroke hgi-${ic}" aria-hidden="true"></i><span class="nds-label">${l}</span></dt><dd>${v}</dd></div>`;
    const data = C.fields.filter((f) => f.type !== 'file');
    const ordered = data.filter((f) => f.type !== 'textarea').concat(data.filter((f) => f.type === 'textarea'));
    $('detDl').innerHTML =
      item('id', 'الرقم المميز', m.id) +
      item('calendar-03', 'تاريخ ووقت الإضافة', esc(m.added || '-')) +
      ordered
        .map((f) =>
          item(
            f.ic || 'file-02',
            f.label,
            f.type === 'select' && C.tagMap[m[f.key]] ? tag(m[f.key]) : esc(m[f.key] || '-'),
            f.type === 'textarea',
          ),
        )
        .join('');
    $('detImgDl').innerHTML = FILES.map((f) => item(f.ic || 'image-01', f.label, imgCard(m, f.key, f.label))).join('');
    ipvRefresh();
    const lg = (L.get(id) || [{}])[0];
    $('logDate').textContent = lg.t || '-';
    $('logOp').textContent = lg.op || '-';
    $('logUser').textContent = lg.u || '-';
    show('details');
  }
  const actions = {
    details: openDetails,
    edit: openEdit,
    delete: del,
    back: () => show('list'),
    print: () => window.print(),
  };
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const a = b.dataset.a,
        id = +b.dataset.id || cur;
      if (actions[a]) actions[a](id, b);
    },
    true,
  );

  /* =====================================================================
     معالج الخطوات (إضافة / تعديل) — نفس آلية slider.html:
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
    } else if (FS[id]) {
      names.push('صورة مرفقة');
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

  function populateReview(form) {
    form.querySelectorAll('[data-review-source]').forEach(function (t) {
      t.textContent = valueOf(t.dataset.reviewSource) || '—';
    });
    form.querySelectorAll('[data-review-files]').forEach(function (t) {
      t.textContent = fileNames(t.dataset.reviewFiles) || '—';
    });
  }

  function focusFirstField(panel) {
    var target = panel.querySelector(
      'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
    );
    if (!target) {
      target = panel.querySelector('h1, h2, h3, .nds-card-title, .nds-section-title');
      if (target && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    }
    if (target) target.focus({ preventScroll: true });
  }

  function resetWizard(stepperId) {
    var w = wizards[stepperId];
    if (!w) return;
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
    var panel = btn.closest('[data-form-step]');
    var ok = validate(w.prefix, panel);
    if (ok && window.NDS && NDS.Forms && NDS.Forms.validateForm) {
      ok = NDS.Forms.validateForm(btn).valid;
      if (!ok) toast('error', 'تنبيه', 'يرجى تعبئة كافة الحقول المطلوب تعبئتها بشكل صحيح.');
    }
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
      prefix: cfg.prefix,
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

    form.querySelectorAll('[data-ft-continue]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (stepIsValid(w, btn)) NDS.Stepper.next(cfg.stepper);
      });
    });

    function submitFlow() {
      if (w.busy) return;
      if (!validate(w.prefix)) return;
      w.busy = true;
      var btn = form.querySelector('[data-wizard-submit]');
      if (btn && window.NDS && NDS.State) NDS.State.add(btn, 'loading');
      Promise.resolve()
        .then(function () {
          return cfg.save();
        })
        .then(function (m) {
          w.saved = m;
          savedProj = m;
          var n = form.querySelector('[data-saved-name]');
          if (n) n.textContent = m.name || '—';
          var i = form.querySelector('[data-saved-id]');
          if (i) i.textContent = m.id || '—';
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

    var done = form.querySelector('[data-wizard-done]');
    if (done)
      done.addEventListener('click', function () {
        show('list');
      });
    var again = form.querySelector('[data-wizard-again]');
    if (again)
      again.addEventListener('click', function () {
        openAdd();
      });
    var det = form.querySelector('[data-wizard-details]');
    if (det)
      det.addEventListener('click', function () {
        if (savedProj) openDetails(savedProj.id);
        else if (cur) openDetails(cur);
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
    if (panelStep === w.successStep && step === w.successStep) {
      queueMicrotask(function () {
        NDS.Stepper.next(w.stepper);
      });
    }
  });

  function saveProject(p) {
    const old = p === 'edit' ? S.get(cur) : null;
    const m = { id: old ? old.id : Math.max(0, ...S.keys()) + 1, added: old ? old.added : stamp() };
    C.fields.forEach((f) => {
      m[f.key] = f.type === 'file' ? FS[p + f.key] || DEFAULT_IMG : $(p + f.key).value.trim();
    });
    render(m);
    log(m.id, old ? 'تعديل' : 'إضافة');
    return m;
  }

  initWizard({
    section: 'addSec',
    form: 'addForm',
    stepper: 'addStepper',
    prefix: 'add',
    save: function () {
      return saveProject('add');
    },
    successToast: 'تمت الإضافة بنجاح',
  });
  initWizard({
    section: 'editSec',
    form: 'editForm',
    stepper: 'editStepper',
    prefix: 'edit',
    save: function () {
      return saveProject('edit');
    },
    successToast: 'تم تحديث المعلومات بنجاح',
  });

  /* ---------- Reports Modal ---------- */
  if (HAS_REP) {
    const repModal = $('modal-rep');
    const repForm = $('reportsForm');
    const closeRepModal = () => {
      const closeBtn = repModal ? repModal.querySelector('[data-modal-close]') : null;
      if (closeBtn) closeBtn.click();
    };
    const openRepModal = () => {
      if (!repModal) return;
      if (window.NDS && NDS.Modal && typeof NDS.Modal.open === 'function') NDS.Modal.open(repModal);
      else {
        repModal.hidden = false;
        repModal.setAttribute('aria-hidden', 'false');
      }
    };
    const done = (fmt) => {
      toast('success', 'تم بنجاح', 'تم تجهيز التقرير بصيغة ' + fmt);
      closeRepModal();
    };
    repForm.addEventListener('click', (e) => {
      const b = e.target.closest('[data-fmt]');
      if (b) done(b.dataset.fmt);
    });
    repForm.addEventListener('reset', () => {
      setTimeout(() => {
        setVal('rep_status', '');
      }, 0);
    });
    repForm.addEventListener('submit', (e) => {
      e.preventDefault();
    });
    window.addEventListener('hashchange', () => {
      if (location.hash === '#reports') openRepModal();
    });
    if (location.hash === '#reports') openRepModal();
  }

  /* ---------- Hash routing ---------- */
  const route = () => {
    if (location.hash === '#add') openAdd();
    else show('list');
  };
  $('btnShowAdd').addEventListener('click', () => {
    location.hash = 'add';
  });
  window.addEventListener('hashchange', route);

  /* ---------- Seed ---------- */
  C.seed
    .slice()
    .reverse()
    .forEach((m) => {
      m.added = m.added || '2026-10-29 11:00:50';
      render(m);
      log(m.id, 'إضافة');
    });
  if (location.hash) route();
});
