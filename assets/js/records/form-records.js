/* محرك صفحات السجلات ذات النماذج: cpFormRecords(C) حيث C إعدادات الصفحة */
function cpFormRecords(C) {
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
  let cur = null;
  const toast = (t, a, b) => NdsAlert.toast(t, a, b);
  const FILES = C.fields.filter((f) => f.type === 'file');
  const USER = 'test1';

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

  var currentView = 'list';
  function show(k) {
    var prevView = currentView;
    currentView = k;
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
    if (k === 'add' && prevView !== 'add') resetWizard('addStepper');
    if (k === 'details') {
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
  const fileBtn = (m, k) => (m[k] ? cpImage(m[k], 'معاينة الصورة') : '-');
  function cell(m, c) {
    if (c.type === 'file') return fileBtn(m, c.key);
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
    var fromEl = $(prefix + 'from');
    var toEl = $(prefix + 'to');
    if (!fromEl || !toEl) return true;
    var fromVal = (fromEl.value || '').trim();
    var toVal = (toEl.value || '').trim();
    if (fromVal && toVal && toVal < fromVal) {
      var box = toEl.closest('.nds-form-container');
      if (box && window.NDS && NDS.Forms) {
        NDS.Forms.setStatus({
          element: box,
          status: 'error',
          message: 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية أو مساوياً له',
        });
      }
      toast('error', 'تنبيه', 'تاريخ نهاية الفعالية يجب أن يكون بعد تاريخ البداية أو مساوياً له.');
      return false;
    }
    return true;
  }

  function validateFields(prefix, fieldsList) {
    let first = null;
    fieldsList
      .filter((f) => f.req)
      .forEach((f) => {
        const el = $(prefix + f.key),
          box = el ? el.closest('.nds-form-container') : null;
        if (!el || !box) return;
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
    if (
      fieldsList.some(function (f) {
        return f.key === 'from' || f.key === 'to';
      })
    ) {
      if (!validateDateRange(prefix)) return false;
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
  const setPhoto = (url) => {
    $('imgDialogBody').innerHTML = url ? `<img src="${esc(url)}" alt="" style="max-width:100%">` : '';
  };
  function ctl(id) {
    const has = !!FS[id];
    const prev = $(id + '_prev'),
      rem = $(id + '_rem');
    if (prev) prev.hidden = !has;
    if (rem) rem.hidden = !has;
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
      $(id + '_prev').addEventListener('click', () => setPhoto(FS[id]));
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
    resetWizard('addStepper');
  }
  function openEdit(id) {
    const m = S.get(id);
    cur = id;
    resetWizard('editStepper');
    $('editForm').reset();
    C.fields.forEach((f) => {
      if (f.type === 'file') {
        FS['edit' + f.key] = m[f.key] || '';
        ctl('edit' + f.key);
      } else setVal('edit' + f.key, m[f.key]);
    });
    show('edit');
  }
  function openDetails(id) {
    const m = S.get(id);
    cur = id;
    const item = (ic, l, v) =>
      `<div class="nds-definition-item"><dt><i class="hgi hgi-stroke hgi-${ic}" aria-hidden="true"></i><span class="nds-label">${l}</span></dt><dd>${v}</dd></div>`;
    $('detDl').innerHTML =
      item('id', 'الرقم المميز', m.id) +
      item('calendar-03', 'تاريخ ووقت الإضافة', esc(m.added || '-')) +
      C.fields
        .map((f) =>
          item(
            f.ic || 'file-02',
            f.label,
            f.type === 'file'
              ? fileBtn(m, f.key)
              : f.type === 'select' && C.tagMap[m[f.key]]
                ? tag(m[f.key])
                : esc(m[f.key] || '-'),
          ),
        )
        .join('');
    const lg = (L.get(id) || [{}])[0];
    $('logDate').textContent = lg.t || '-';
    $('logOp').textContent = lg.op || '-';
    $('logUser').textContent = lg.u || '-';
    show('details');
  }
  const actions = {
    details: (id) => openDetails(id || cur),
    edit: (id) => openEdit(id || cur),
    delete: (id) => del(id || cur),
    back: () => show('list'),
    print: () => window.print(),
    image: (id, b) => {
      const m = S.get(id);
      setPhoto(m && m[b.dataset.k]);
    },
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
         معالج الخطوات (إضافة / تعديل) — نفس آلية slider.html
         ===================================================================== */
  var wizards = {};

  function valueOf(id) {
    var el = $(id);
    return el ? (el.value || '').trim() : '';
  }

  function fileLabelText(prefix, id) {
    var input = $(id);
    if (input && input.files && input.files.length) {
      return Array.prototype.map
        .call(input.files, function (f) {
          return f.name;
        })
        .join('، ');
    }
    var key = id.replace(new RegExp('^' + prefix), '');
    if (FS[id]) return 'صورة مرفقة (' + (key || 'ملف') + ')';
    return '';
  }

  function populateReview(form, prefix) {
    form.querySelectorAll('[data-review-source]').forEach(function (t) {
      t.textContent = valueOf(t.dataset.reviewSource) || '—';
    });
    form.querySelectorAll('[data-review-files]').forEach(function (t) {
      t.textContent = fileLabelText(prefix, t.dataset.reviewFiles) || '—';
    });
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
    var stepNum = panel ? parseInt(panel.dataset.formStep, 10) : 0;
    var stepFields = C.fields.filter(function (f) {
      return f.step === stepNum;
    });
    var ok = validateFields(w.prefix, stepFields);
    if (ok && window.NDS && NDS.Forms && NDS.Forms.validateForm) {
      var res = NDS.Forms.validateForm(btn);
      if (res && res.valid === false) ok = false;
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
      prefix: cfg.prefix,
      section: section,
      form: form,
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
        if (stepIsValid(w, btn) && window.NDS && NDS.Stepper) NDS.Stepper.next(cfg.stepper);
      });
    });

    function submitFlow() {
      if (w.busy) return;
      if (!validateFields(cfg.prefix, C.fields)) return;
      var confirmBox = form.querySelector('input[type="checkbox"][required]');
      if (confirmBox && !confirmBox.checked) {
        var cWrap = confirmBox.closest('.nds-form-container');
        if (cWrap && window.NDS && NDS.Forms) {
          NDS.Forms.setStatus({
            element: cWrap,
            status: 'error',
            message: 'يرجى تأكيد صحة واكتمال المعلومات قبل الحفظ.',
          });
        }
        toast('error', 'تنبيه', 'يرجى تأكيد صحة المعلومات قبل الحفظ.');
        return;
      }
      w.busy = true;
      var btn = form.querySelector('[data-wizard-submit]');
      if (btn && window.NDS && NDS.State) NDS.State.add(btn, 'loading');
      Promise.resolve()
        .then(function () {
          return cfg.save();
        })
        .then(function (m) {
          w.saved = m;
          var n = form.querySelector('[data-saved-name]');
          if (n) n.textContent = m.title || '—';
          var i = form.querySelector('[data-saved-id]');
          if (i) i.textContent = m.id || '—';
          if (window.NDS && NDS.Stepper) NDS.Stepper.next(cfg.stepper);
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
      submitFlow();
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
        if (w.saved) openDetails(w.saved.id);
      });
  }

  document.addEventListener('nds:stepper:change', function (e) {
    var w = wizards[e.target.id];
    if (!w) return;
    var step = e.detail.currentStep;
    var panelStep = Math.min(step, w.successStep);
    w.showPanel(panelStep);
    if (panelStep === w.reviewStep) populateReview(w.form, w.prefix);
    if (panelStep === w.successStep && step === w.successStep && window.NDS && NDS.Stepper) {
      queueMicrotask(function () {
        NDS.Stepper.next(w.stepper);
      });
    }
  });

  function buildRecordFromForm(prefix, existing) {
    const m = {
      id: existing ? existing.id : Math.max(0, ...S.keys()) + 1,
      added: existing ? existing.added : stamp(),
    };
    C.fields.forEach((f) => {
      m[f.key] = f.type === 'file' ? FS[prefix + f.key] || '' : $(prefix + f.key).value.trim();
    });
    return m;
  }

  initWizard({
    section: 'addSec',
    form: 'addForm',
    stepper: 'addStepper',
    prefix: 'add',
    successToast: 'تمت الإضافة بنجاح',
    save: function () {
      const m = buildRecordFromForm('add', null);
      render(m);
      log(m.id, 'إضافة');
      return m;
    },
  });

  initWizard({
    section: 'editSec',
    form: 'editForm',
    stepper: 'editStepper',
    prefix: 'edit',
    successToast: 'تم تحديث المعلومات بنجاح',
    save: function () {
      const old = S.get(cur);
      if (!old) throw new Error('no-record');
      const m = buildRecordFromForm('edit', old);
      render(m);
      log(m.id, 'تعديل');
      return m;
    },
  });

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
}
