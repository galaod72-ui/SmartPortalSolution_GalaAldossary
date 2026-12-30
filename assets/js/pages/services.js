document.addEventListener('DOMContentLoaded', function () {
  const $ = (i) => document.getElementById(i);
  const esc = (t) =>
    String(t == null ? '' : t).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const tb = $('servicesTableBody');
  const S = new Map(),
    L = new Map();
  let cur = null,
    removeImg = false,
    currentAddFileUrl = '',
    currentEditFileUrl = '';
  let currentView = 'electronic';

  function syncSelect(id) {
    const el = $(id);
    if (el) el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const views = {
    electronic: {
      el: 'eListSection',
      actions: 'actionsEList',
      title: 'الخدمات الإلكترونية',
      sub: 'عرض جميع الخدمات الإلكترونية في جدول مع البحث والتصدير',
      parent: 'services',
      crumb: 'الخدمات الإلكترونية',
    },
    eAdd: {
      el: 'eAddSection',
      actions: null,
      title: 'إضافة خدمة إلكترونية جديدة',
      sub: 'نموذج إضافة خدمة إلكترونية جديدة',
      parent: 'electronic',
      crumb: 'إضافة خدمة إلكترونية جديدة',
    },
    eEdit: {
      el: 'eEditSection',
      actions: null,
      title: 'تعديل خدمة إلكترونية',
      sub: 'نموذج تعديل بيانات الخدمة الإلكترونية',
      parent: 'electronic',
      crumb: 'تعديل خدمة إلكترونية',
    },
    eDetails: {
      el: 'eDetailsSection',
      actions: 'actionsEDetails',
      title: 'تفاصيل خدمة إلكترونية',
      sub: 'تفاصيل الخدمة الإلكترونية وسجل العمليات',
      parent: 'electronic',
      crumb: 'تفاصيل خدمة إلكترونية',
    },
    external: {
      el: 'extSection',
      actions: null,
      title: 'الخدمات الخارجية',
      sub: 'نموذج تعديل محتوى الخدمات الخارجية',
      parent: 'services',
      crumb: 'الخدمات الخارجية',
    },
  };

  function renderBreadcrumb(k) {
    const v = views[k];
    let h = '<li><a href="main.html">الرئيسية</a></li>';
    if (v.parent === 'services') {
      h += '<li><a href="services.html#electronic" data-nav="electronic">الخدمات</a></li>';
      h += '<li class="nds-truncate" aria-current="page">' + esc(v.crumb) + '</li>';
    } else {
      h += '<li><a href="services.html#electronic" data-nav="electronic">الخدمات</a></li>';
      h += '<li><a href="services.html#electronic" data-nav="electronic">الخدمات الإلكترونية</a></li>';
      h += '<li class="nds-truncate" aria-current="page">' + esc(v.crumb) + '</li>';
    }
    $('pageBreadcrumb').innerHTML = h;
  }

  function showView(k) {
    const prevView = currentView;
    currentView = k;
    Object.keys(views).forEach((x) => {
      $(views[x].el).hidden = x !== k;
      if (views[x].actions) $(views[x].actions).hidden = x !== k;
    });
    $('pageTitle').textContent = views[k].title;
    $('pageSubtitle').textContent = views[k].sub;
    renderBreadcrumb(k);
    clearStatuses();
    if (k === 'eAdd' && prevView !== 'eAdd') resetWizard('addServiceStepper');
    if (k === 'eDetails') {
      setAccordion($('serviceDetailsToggle'), true);
      setAccordion($('auditLogToggle'), false);
    }
    window.scrollTo(0, 0);
  }

  function navigate(target) {
    if (target === 'external') {
      location.hash = 'external';
      showView('external');
    } else {
      location.hash = 'electronic';
      showView('electronic');
    }
  }

  document.addEventListener('click', (e) => {
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) {
      e.preventDefault();
      navigate(navBtn.dataset.nav);
    }
  });

  function syncHash() {
    const h = location.hash.replace(/^#/, '');
    if (h === 'external') showView('external');
    else showView('electronic');
  }
  window.addEventListener('hashchange', syncHash);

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
  }

  function rowEl(m) {
    const tr = document.createElement('tr');
    tr.className = 'nds-page-item';
    tr.dataset.id = m.id;
    const badgeStatus = m.status === 'مفعل' ? 'success' : 'error';
    tr.innerHTML = `
          <td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>
          <td data-sort-value="${m.id}">${m.id}</td>
          <td>${esc(m.createdAt)}</td>
          <td>${esc(m.category)}</td>
          <td>${esc(m.classification)}</td>
          <td>${esc(m.title)}</td>
          <td data-sort-value="${m.order}">${esc(m.order)}</td>
          <td><span class="nds-tag nds-sm" data-status="${cpStatus(m.status, badgeStatus)}"><span class="nds-label">${esc(m.status)}</span></span></td>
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
    tr.innerHTML = `<td colspan="9">
          <div class="nds-toolbar">
            <div class="nds-bar-start"><span class="nds-bar-text">معلومات عن الخدمة: ${esc(m.title)}</span></div>
            <div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white" data-a="details" data-id="${m.id}"><span class="nds-label">عرض المزيد</span></button></div>
          </div>
          <table class="nds-table nds-compact">
            <thead><tr><th>الرقم المميز</th><th>قنوات الخدمة</th><th>رسوم الخدمة</th><th>وقت التنفيذ</th><th>معلومات عن الخدمة</th></tr></thead>
            <tbody><tr><td>${esc(m.id)}</td><td>${esc(m.channels || '-')}</td><td>${esc(m.fees || '-')}</td><td>${esc(m.execTime || '-')}</td><td>${esc(m.info || '-')}</td></tr></tbody>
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
  $('servicesTable').addEventListener('nds:selection:change', (e) => {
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
      text: `هل أنت متأكد من حذف ${n} خدمة محددة؟`,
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
      toast('success', 'تم بنجاح', `تم حذف ${n} خدمة بنجاح`);
    });
  });

  function del(id) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف هذه الخدمة؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then((ok) => {
      if (!ok) return;
      drop(id);
      if (!$('eDetailsSection').hidden) showView('electronic');
      toast('success', 'تم بنجاح', 'تم حذف الخدمة بنجاح');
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
    const hasImg = !!(prefix === 'add'
      ? currentAddFileUrl
      : currentEditFileUrl || (S.get(cur) && S.get(cur).avatar && !removeImg));
    $(prefix + 'PreviewImageBtn').hidden = !hasImg;
    $(prefix + 'RemoveImageBtn').hidden = !hasImg;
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
  function setPhoto(url) {
    $('imgDialogBody').innerHTML = url ? `<img src="${esc(url)}" alt="" style="max-width:100%">` : '';
  }
  function setupFileControl(prefix) {
    const input = $(prefix + 'Image'),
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
    prevBtn.addEventListener('click', () =>
      setPhoto(
        prefix === 'add'
          ? currentAddFileUrl
          : currentEditFileUrl || (S.get(cur) && !removeImg ? S.get(cur).avatar : ''),
      ),
    );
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

  /* =====================================================================
         معالج الخطوات (إضافة / تعديل) — نفس آلية slider.html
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
    w.form.querySelectorAll('select').forEach(function (sel) {
      if (sel.id) syncSelect(sel.id);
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
    if (panel && panel.dataset.formStep === '1') {
      var p = w.prefix;
      return validate([
        { id: p + 'Category', msg: 'الرجاء اختيار فئة الخدمة' },
        { id: p + 'Title', msg: 'الرجاء كتابة عنوان الخدمة' },
        { id: p + 'Status', msg: 'الرجاء اختيار الحالة' },
        { id: p + 'Info', msg: 'الرجاء كتابة معلومات عن الخدمة' },
      ]);
    }
    if (panel && panel.dataset.formStep === '2') {
      var file = $(w.prefix + 'Image').files[0];
      if (file && (!/\.(png|jpe?g|heic)$/i.test(file.name) || file.size > 3 * 1024 * 1024)) {
        toast('error', 'تنبيه', 'الصورة غير مدعومة: الصيغ المسموحة PNG وJPG وJPEG وHEIC وبحد أقصى 3 ميغا.');
        return false;
      }
    }
    if (window.NDS && NDS.Forms && NDS.Forms.validateForm) {
      var res = NDS.Forms.validateForm(btn);
      if (!res.valid) {
        toast('error', 'تنبيه', 'يرجى تعبئة كافة الحقول المطلوبة بشكل صحيح.');
        return false;
      }
    }
    return true;
  }

  function initWizard(cfg) {
    var section = $(cfg.section);
    var form = $(cfg.form);
    var panels = form.querySelectorAll('[data-form-step]');
    var notice = section.querySelector('.nds-note[data-status="error"]');
    var w = {
      prefix: cfg.prefix,
      stepper: cfg.stepper,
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
        if (stepIsValid(w, btn)) NDS.Stepper.next(cfg.stepper);
      });
    });

    function submitFlow() {
      if (w.busy) return;
      var p = w.prefix;
      if (
        !validate([
          { id: p + 'Category', msg: 'الرجاء اختيار فئة الخدمة' },
          { id: p + 'Title', msg: 'الرجاء كتابة عنوان الخدمة' },
          { id: p + 'Info', msg: 'الرجاء كتابة معلومات عن الخدمة' },
          { id: p + 'Status', msg: 'الرجاء اختيار الحالة' },
        ])
      )
        return;

      var confirmBox = form.querySelector('input[name="confirm"]');
      if (confirmBox && !confirmBox.checked) {
        var cContainer = confirmBox.closest('.nds-form-container');
        if (cContainer && window.NDS && NDS.Forms) {
          NDS.Forms.setStatus({
            element: cContainer,
            status: 'error',
            message: 'يرجى تأكيد صحة واكتمال المعلومات قبل الحفظ.',
          });
        }
        toast('error', 'تنبيه', 'يرجى تأكيد صحة واكتمال المعلومات قبل الحفظ.');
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
        showView('electronic');
      });
    var again = form.querySelector('[data-wizard-again]');
    if (again)
      again.addEventListener('click', function () {
        openAdd();
      });
    var det = form.querySelector('[data-wizard-details]');
    if (det)
      det.addEventListener('click', function () {
        if (cur != null) openDetails(cur);
      });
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

  function saveServiceRecord(p) {
    const file = $(p + 'Image').files[0];
    return readImg(file).then((img) => {
      const old = p === 'edit' ? S.get(cur) : null;
      const finalImg =
        img || (p === 'add' ? currentAddFileUrl : removeImg ? '' : currentEditFileUrl || (old ? old.avatar : ''));
      const m = {
        id: old ? old.id : Math.max(0, ...S.keys()) + 1,
        createdAt: old ? old.createdAt : todayIso(),
        category: $(p + 'Category').value,
        classification: $(p + 'Classification').value || 'بدون تصنيف',
        channels: $(p + 'Channels').value.trim(),
        title: $(p + 'Title').value.trim(),
        info: $(p + 'Info').value.trim(),
        avatar: finalImg,
        url: $(p + 'Url').value.trim(),
        feesUrl: $(p + 'FeesUrl').value.trim(),
        order: $(p + 'Order').value || '1',
        status: $(p + 'Status').value,
        showNewPortal: $(p + 'ShowNewPortal').value || 'نعم',
        newPortalUrl: p === 'edit' ? $('editNewPortalUrl').value.trim() : old ? old.newPortalUrl : '',
        startDate: old ? old.startDate : todayIso(),
        endDate: old ? old.endDate : '-',
        fees: $(p + 'Fees').value.trim(),
        execTime: $(p + 'ExecTime').value.trim(),
        steps: $(p + 'Steps').value.trim(),
        requirements: $(p + 'Requirements').value.trim(),
        approvals: $(p + 'Approvals').value.trim(),
        notes: $(p + 'Notes').value.trim(),
        samePage: p === 'edit' ? $('editSamePage').value : 'نعم',
        externalLink: p === 'edit' ? $('editExternalLink').value : 'لا',
        visibleBtns: p === 'edit' ? $('editVisibleBtns').value.trim() : 'بدء الخدمة',
      };
      cur = m.id;
      render(m);
      log(m.id, old ? 'تعديل' : 'إضافة');
      return m;
    });
  }

  initWizard({
    section: 'eAddSection',
    form: 'addServiceForm',
    stepper: 'addServiceStepper',
    prefix: 'add',
    save: function () {
      return saveServiceRecord('add');
    },
    successToast: 'تمت إضافة الخدمة الإلكترونية بنجاح',
  });

  initWizard({
    section: 'eEditSection',
    form: 'editServiceForm',
    stepper: 'editServiceStepper',
    prefix: 'edit',
    save: function () {
      return saveServiceRecord('edit');
    },
    successToast: 'تم تحديث بيانات الخدمة الإلكترونية بنجاح',
  });

  function openAdd() {
    cur = null;
    currentAddFileUrl = '';
    resetWizard('addServiceStepper');
    syncSelect('addCategory');
    syncSelect('addClassification');
    syncSelect('addStatus');
    syncSelect('addShowNewPortal');
    updateImageControls('add');
    showView('eAdd');
  }

  function openEdit(id) {
    const m = S.get(id);
    cur = id;
    removeImg = false;
    currentEditFileUrl = '';
    resetWizard('editServiceStepper');
    $('editCategory').value = m.category || '';
    syncSelect('editCategory');
    $('editClassification').value = m.classification || 'بدون تصنيف';
    syncSelect('editClassification');
    $('editChannels').value = m.channels || '';
    $('editTitle').value = m.title || '';
    $('editInfo').value = m.info || '';
    $('editUrl').value = m.url || '';
    $('editFeesUrl').value = m.feesUrl || '';
    $('editOrder').value = m.order || '';
    $('editStatus').value = m.status || '';
    syncSelect('editStatus');
    $('editShowNewPortal').value = m.showNewPortal || '';
    syncSelect('editShowNewPortal');
    $('editNewPortalUrl').value = m.newPortalUrl || '';
    $('editFees').value = m.fees || '';
    $('editExecTime').value = m.execTime || '';
    $('editSteps').value = m.steps || '';
    $('editRequirements').value = m.requirements || '';
    $('editApprovals').value = m.approvals || '';
    $('editNotes').value = m.notes || '';
    $('editSamePage').value = m.samePage || 'نعم';
    syncSelect('editSamePage');
    $('editExternalLink').value = m.externalLink || 'لا';
    syncSelect('editExternalLink');
    $('editVisibleBtns').value = m.visibleBtns || '';
    updateImageControls('edit');
    showView('eEdit');
  }

  function openDetails(id) {
    const m = S.get(id);
    cur = id;

    $('dId').textContent = m.id;
    $('dCreatedAt').textContent = m.createdAt || '-';
    $('dCategory').textContent = m.category || '-';
    $('dClassification').textContent = m.classification || '-';
    $('dTitle').textContent = m.title || '-';
    $('dChannels').textContent = m.channels || '-';
    $('dInfo').textContent = m.info || '-';
    $('dImg').innerHTML = m.avatar
      ? cpImage(m.avatar, 'صورة الخدمة')
      : 'لا توجد صورة';
    $('dUrl').textContent = m.url || '-';
    $('dOrder').textContent = m.order || '-';
    $('dStatus').textContent = m.status || '-';
    $('dShowNewPortal').textContent = m.showNewPortal || '-';
    $('dNewPortalUrl').textContent = m.newPortalUrl || '-';
    $('dStartDate').textContent = m.startDate || '-';
    $('dEndDate').textContent = m.endDate || '-';
    $('dFees').textContent = m.fees || '-';
    $('dUserGuide').textContent = m.userGuide || 'لا يوجد مرفق';
    $('dPenalties').textContent = m.penalties || 'لا يوجد مرفق';
    $('dExecTime').textContent = m.execTime || '-';
    $('dSteps').textContent = m.steps || '-';
    $('dRequirements').textContent = m.requirements || '-';
    $('dApprovals').textContent = m.approvals || '-';
    $('dNotes').textContent = m.notes || '-';
    $('dSamePage').textContent = m.samePage || '-';
    $('dExternalLink').textContent = m.externalLink || '-';
    $('dVisibleBtns').textContent = m.visibleBtns || '-';

    const logs = L.get(id) || [{ t: '2026-11-15 09:30:00', op: 'إضافة', u: 'غلا الدوسري' }];
    $('logDate').textContent = logs[0].t;
    $('logOperation').textContent = logs[0].op;
    $('logUser').textContent = logs[0].u;
    showView('eDetails');
  }

  const actions = {
    details: openDetails,
    edit: (id) => openEdit(id),
    delete: (id) => del(id),
    backList: () => showView('electronic'),
    print: () => window.print(),
    image: () => setPhoto(S.get(cur) && S.get(cur).avatar),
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

  $('btnShowAddService').addEventListener('click', openAdd);
  $('btnShowReports').addEventListener('click', () => {
    $('reportsForm').reset();
    syncSelect('repCategory');
    syncSelect('repClassification');
    syncSelect('repStatus');
  });
  $('btnClearReport').addEventListener('click', () => {
    $('reportsForm').reset();
    syncSelect('repCategory');
    syncSelect('repClassification');
    syncSelect('repStatus');
  });
  $('btnExportRepPdf').addEventListener('click', () =>
    toast('success', 'تقرير PDF', 'جاري استخراج وعرض تقرير الخدمات بصيغة PDF'),
  );
  $('btnExportRepExcel').addEventListener('click', () =>
    toast('success', 'تقرير Excel', 'جاري تصدير تقرير الخدمات بصيغة Excel'),
  );

  $('externalServicesForm').addEventListener('submit', function (e) {
    e.preventDefault();
    toast('success', 'تم التحديث', 'تم تحديث محتوى الخدمات الخارجية بنجاح');
  });

  // بيانات تجريبية أولية
  L.set(101, [{ t: '2026-11-20 10:15:00', op: 'إضافة', u: 'غلا الدوسري' }]);
  render({
    id: 101,
    createdAt: '2026-11-20',
    category: 'خدمات الأعمال',
    classification: 'الرخص الإنشائية',
    channels: 'البوابة الإلكترونية، منصة بلدي',
    title: 'إصدار رخصة بناء إلكترونية',
    info: 'خدمة إلكترونية تتيح للمستفيدين والمكاتب الهندسية إصدار رخص البناء إلكترونياً وفق الاشتراطات البلدية.',
    avatar: '',
    url: 'https://hmm.gov.sa/services/building-permit',
    feesUrl: 'https://hmm.gov.sa/fees',
    order: '1',
    status: 'مفعل',
    showNewPortal: 'نعم',
    newPortalUrl: 'https://new.hmm.gov.sa/services/building-permit',
    startDate: '2026-01-01',
    endDate: '-',
    fees: 'حسب مساحة البناء والتصنيف',
    execTime: '3 أيام عمل',
    steps: '1. تسجيل الدخول عبر النفاذ الوطني\n2. اختيار المكتب الهندسي\n3. رفع المخططات وسداد الرسوم',
    requirements: 'صك الملكية الإلكتروني، القرار المساحي، المخططات الهندسية المعتمدة',
    approvals: 'موافقة الدفاع المدني وشركة الكهرباء',
    notes: 'يرجى التأكد من مطابقة الصك للمخطط المعتمد',
    samePage: 'لا',
    externalLink: 'نعم',
    visibleBtns: 'ابدأ الخدمة، دليل المستخدم',
  });

  syncHash();
});
