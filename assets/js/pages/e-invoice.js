document.addEventListener('DOMContentLoaded', function () {
  var SENT = 'مرسلة للهيئة',
    WAIT = 'بانتظار الإرسال';

  var invoices = [
    {
      no: 38,
      name: 'مؤسسة تجريبية أ',
      date: '2026-12-20',
      total: 1.15,
      st: SENT,
      vat: '300000000000003',
      city: 'مكة المكرمة',
      dist: 'العزيزية',
      street: 'الملك فهد',
      bno: '12',
      zip: '24242',
      phone: '',
      mail: '',
      items: [{ n: 'خدمة رقمية', q: 1, p: 1.0 }],
    },
    {
      no: 37,
      name: 'شركة تجريبية ب',
      date: '2026-12-18',
      total: 1.15,
      st: WAIT,
      vat: '300000000000013',
      city: 'جدة',
      dist: 'الروضة',
      street: 'الأمير سلطان',
      bno: '8',
      zip: '23434',
      phone: '',
      mail: '',
      items: [{ n: 'خدمة رقمية', q: 1, p: 1.0 }],
    },
    {
      no: 36,
      name: 'عميل تجريبي ج',
      date: '2026-12-15',
      total: 5.75,
      st: 'مرفوضة',
      vat: '300000000000023',
      city: 'مكة المكرمة',
      dist: 'الشوقية',
      street: 'أم القرى',
      bno: '5',
      zip: '24351',
      phone: '',
      mail: '',
      items: [{ n: 'خدمة رقمية', q: 1, p: 5.0 }],
    },
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    return Number(n || 0).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function toast(type, title, text) {
    if (window.NdsAlert) NdsAlert.toast(type, title, text);
  }

  var invoicesTableBody = $('invoicesTableBody');
  var invoicesTable = $('invoicesTable');
  var bulkDeleteBtn = $('bulk-delete');
  var selectedNos = [];
  var wizardBusy = false;
  var savedInvoice = null;

  function statusTag(st) {
    var type = st === SENT ? 'success' : st === 'مرفوضة' ? 'error' : 'neutral';
    return '<span class="nds-tag nds-sm" data-status="' + type + '"><span class="nds-label">' + esc(st) + '</span></span>';
  }

  function renderKPIs() {
    var sum = invoices.reduce(function (acc, r) {
      return acc + Number(r.total || 0);
    }, 0);
    var sentCount = invoices.filter(function (r) {
      return r.st === SENT;
    }).length;
    var followCount = invoices.filter(function (r) {
      return r.st !== SENT;
    }).length;
    var kpis = [
      ['إجمالي الفواتير', invoices.length, 'invoice-01'],
      ['المبالغ الإجمالية', money(sum) + ' <i class="nds-icon nds-icon-riyal" aria-label="ريال سعودي"></i>', 'riyal'],
      ['المرسلة للهيئة', sentCount, 'file-verified'],
      ['تتطلب متابعة', followCount, 'complaint'],
    ];
    $('kpis').innerHTML = kpis
      .map(function (c) {
        return (
          '<div class="nds-card nds-shadow nds-statistic">' +
          '<div class="nds-card-header"><div class="nds-card-featured-icon"><span class="nds-featured-icon nds-circle nds-xl"><i class="hgi hgi-stroke hgi-' +
          c[2] +
          '" aria-hidden="true"></i></span></div></div>' +
          '<div class="nds-card-content"><div class="nds-card-text"><span class="nds-card-number nds-md num">' +
          c[1] +
          '</span><p class="nds-card-description">' +
          c[0] +
          '</p></div></div>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderRows() {
    invoicesTableBody.innerHTML = invoices
      .map(function (r) {
        return (
          '<tr class="nds-page-item" data-id="' +
          r.no +
          '" data-name="' +
          esc(r.name) +
          '" data-total="' +
          r.total +
          '" data-status="' +
          esc(r.st) +
          '">' +
          '<td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
          '<td class="num">' +
          r.no +
          '</td>' +
          '<td>' +
          esc(r.name) +
          '</td>' +
          '<td class="num" data-sort-value="' +
          r.total +
          '">' +
          money(r.total) +
          '</td>' +
          '<td>' +
          statusTag(r.st) +
          '</td>' +
          '<td class="actions-column">' +
          '<div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
          '<div class="nds-dropmenu" data-portal>' +
          '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" title="الإجراءات" aria-label="إجراءات السجل"><i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i></button>' +
          '<div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">' +
          '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item btn-view" data-no="' +
          r.no +
          '"><i class="hgi hgi-stroke hgi-eye" aria-hidden="true"></i><span class="nds-label">عرض التفاصيل</span></button>' +
          '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item btn-edit" data-no="' +
          r.no +
          '"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>' +
          '<hr class="nds-divider">' +
          '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item nds-destructive btn-delete" data-no="' +
          r.no +
          '"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>' +
          '</div></div>' +
          '</div>' +
          '</div>' +
          '</td>' +
          '</tr>'
        );
      })
      .join('');

    if (window.NDS && NDS.Init) NDS.Init.refresh(invoicesTableBody);
  }

  function refreshAll() {
    renderKPIs();
    renderRows();
    selectedNos = [];
    bulkDeleteBtn.hidden = true;
  }

  /* ---------- سجل العمليات ---------- */
  function addLog(inv, operation) {
    inv.log = inv.log || [];
    inv.log.push({ t: new Date().toLocaleString('en-CA', { hour12: false }), op: operation, u: 'غلا الدوسري' });
  }
  function tableRows(rows) {
    return rows
      .map(function (cells) {
        return '<tr>' + cells.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
      })
      .join('');
  }

  /* ---------- صفحة التفاصيل ---------- */
  function fillDetails(inv) {
    var values = { No: inv.no, Date: inv.date, Cn: inv.name, Vat: inv.vat, City: inv.city, Dist: inv.dist, Street: inv.street,
      Bno: inv.bno, Zip: inv.zip, Phone: inv.phone, Mail: inv.mail, Total: money(inv.total) };
    Object.keys(values).forEach(function (key) {
      $('ei' + key).textContent = values[key] || '-';
    });
    $('eiSt').innerHTML = statusTag(inv.st);
    $('eiItemsBody').innerHTML = tableRows(inv.items.map(function (i) { return [i.n, i.q, money(i.p)]; }));
    $('eiLogBody').innerHTML = tableRows(
      (inv.log || [{ t: inv.date, op: 'إضافة', u: 'غلا الدوسري' }]).map(function (l) { return [l.t, l.op, l.u]; }),
    );
    document.querySelectorAll('#actionsInvoice .btn-edit, #actionsInvoice .btn-delete').forEach(function (b) {
      b.setAttribute('data-no', inv.no);
    });
  }

  function setView(mode, editInv) {
    var isWizard = mode === 'add' || mode === 'edit';
    var isDetails = mode === 'details';
    $('invoicesListSection').hidden = isWizard || isDetails;
    $('actionsList').hidden = isWizard || isDetails;
    $('invoiceDetailsSection').hidden = !isDetails;
    $('actionsInvoice').hidden = !isDetails;
    $('invoiceWizardSection').hidden = !isWizard;

    var title = mode === 'edit' ? 'تعديل فاتورة' : mode === 'add' ? 'إضافة فاتورة جديدة' : 'الفاتورة الإلكترونية';
    var sub = isWizard
      ? 'إدخال بيانات العميل وبنود الفاتورة ومراجعتها قبل الحفظ'
      : 'إدارة الفواتير الإلكترونية ومتابعة حالتها لدى هيئة الزكاة والضريبة والجمارك';
    if (isDetails) {
      title = 'تفاصيل الفاتورة';
      sub = 'عرض بيانات الفاتورة وبنودها وسجل العمليات';
      fillDetails(editInv);
    }
    $('pageHeaderTitle').textContent = title;
    $('pageSubtitle').textContent = sub;

    var crumb = '<li><a href="main.html">الرئيسية</a></li>';
    if (!isWizard && !isDetails) crumb += '<li class="nds-truncate" aria-current="page">الفاتورة الإلكترونية</li>';
    else
      crumb +=
        '<li><a href="e-invoice.html" data-crumb-list>الفاتورة الإلكترونية</a></li><li class="nds-truncate" aria-current="page">' +
        esc(title) +
        '</li>';
    $('pageBreadcrumb').innerHTML = crumb;

    $('invoiceMode').value = mode;
    $('invoiceEditNo').value = editInv ? String(editInv.no) : '';
    $('wizardSubmitLabel').textContent = mode === 'edit' ? 'تحديث الفاتورة' : 'حفظ الفاتورة';
    $('wizardSuccessTitle').textContent = mode === 'edit' ? 'تم تحديث الفاتورة بنجاح' : 'تم حفظ الفاتورة بنجاح';

    if (isWizard) resetWizardPanels(editInv || null);
    window.scrollTo(0, 0);
  }

  function showMainList() {
    setView('list');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }

  function syncSectionWithHash() {
    var h = location.hash.replace(/^#/, '');
    if (h === 'add') setView('add');
    else if (h === 'reports') {
      setView('list');
      openReportsModal();
    } else setView('list');
  }

  $('pageBreadcrumb').addEventListener('click', function (e) {
    if (e.target.closest('[data-crumb-list]')) {
      e.preventDefault();
      showMainList();
    }
  });
  document.querySelectorAll('.btn-cancel-action').forEach(function (b) {
    b.addEventListener('click', showMainList);
  });
  $('btnShowAddInvoice').addEventListener('click', function () {
    if (location.hash === '#add') setView('add');
    else location.hash = 'add';
  });
  window.addEventListener('hashchange', syncSectionWithHash);

  /* Selection & Bulk Delete */
  invoicesTable.addEventListener('nds:selection:change', function (e) {
    var rows = e.detail.items || [];
    selectedNos = rows.map(function (r) {
      return Number(r.getAttribute('data-id'));
    });
    bulkDeleteBtn.hidden = selectedNos.length === 0;
    var lbl = bulkDeleteBtn.querySelector('.nds-label');
    if (lbl) lbl.textContent = 'حذف ' + selectedNos.length + ' محدد';
  });

  bulkDeleteBtn.addEventListener('click', function () {
    if (!selectedNos.length) return;
    var count = selectedNos.length;
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف ' + count + ' فاتورة محددة؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      invoices = invoices.filter(function (r) {
        return selectedNos.indexOf(r.no) === -1;
      });
      refreshAll();
      toast('success', 'تم بنجاح', 'تم حذف ' + count + ' فاتورة بنجاح');
    });
  });

  /* Row Edit & Delete (on document to support data-portal menus) */
  document.addEventListener('click', function (e) {
    var viewBtn = e.target.closest('.btn-view[data-no]');
    if (viewBtn) {
      var shown = invoices.find(function (r) {
        return r.no === Number(viewBtn.getAttribute('data-no'));
      });
      if (shown) setView('details', shown);
      return;
    }
    if (e.target.closest('.btn-print')) {
      window.print();
      return;
    }
    var editBtn = e.target.closest('.btn-edit[data-no]');
    if (editBtn) {
      var noEdit = Number(editBtn.getAttribute('data-no'));
      var inv = invoices.find(function (r) {
        return r.no === noEdit;
      });
      if (inv) setView('edit', inv);
      return;
    }
    var delBtn = e.target.closest('.btn-delete[data-no]');
    if (delBtn) {
      var noDel = Number(delBtn.getAttribute('data-no'));
      NdsAlert.confirm({
        title: 'تأكيد الحذف',
        text: 'هل أنت متأكد من حذف الفاتورة رقم ' + noDel + '؟',
        danger: true,
        icon: 'hgi-delete-02',
        confirmText: 'حذف',
        cancelText: 'إلغاء',
      }).then(function (ok) {
        if (!ok) return;
        invoices = invoices.filter(function (r) {
          return r.no !== noDel;
        });
        refreshAll();
        if (!$('invoiceDetailsSection').hidden) showMainList();
        toast('success', 'تم بنجاح', 'تم حذف الفاتورة بنجاح');
      });
    }
  });

  /* Wizard & Items Cards */
  var form = $('invoiceWizardForm');
  var panels = form.querySelectorAll('[data-form-step]');

  function showStepPanel(step) {
    panels.forEach(function (p) {
      p.hidden = parseInt(p.dataset.formStep, 10) !== step;
    });
    var notice = $('invoiceWizardSection').querySelector('.nds-note[data-status="error"]');
    if (notice) notice.hidden = step === 5;
  }

  function renumberItemCards() {
    var cards = $('items').querySelectorAll('.ei-item-card');
    cards.forEach(function (card, idx) {
      card.querySelector('.ei-item-title').textContent = 'بند رقم ' + (idx + 1);
      var delBtn = card.querySelector('[data-del]');
      if (delBtn) delBtn.disabled = cards.length <= 1;
    });
  }

  function addItemCard(item) {
    var card = document.createElement('div');
    card.className = 'nds-card nds-stroke ei-item-card';
    card.innerHTML =
      '<div class="ei-item-head">' +
      '<span class="nds-card-title ei-item-title">بند</span>' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-destructive" data-del title="حذف البند" aria-label="حذف البند">' +
      '<i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i>' +
      '</button>' +
      '</div>' +
      '<div class="nds-grid nds-form-grid" style="--min-col: 1; --max-col: 3;">' +
      '<div class="nds-form-container">' +
      '<div class="nds-form-header"><label><span class="nds-label">المنتج</span></label></div>' +
      '<div class="nds-form-control"><input class="nds-input" data-k="n" placeholder="اسم المنتج أو الخدمة" value="' +
      esc((item && item.n) || '') +
      '"></div>' +
      '</div>' +
      '<div class="nds-form-container">' +
      '<div class="nds-form-header"><label><span class="nds-label">الكمية</span></label></div>' +
      '<div class="nds-form-control"><input class="nds-input" type="number" min="1" data-k="q" value="' +
      ((item && item.q) || 1) +
      '"></div>' +
      '</div>' +
      '<div class="nds-form-container">' +
      '<div class="nds-form-header"><label><span class="nds-label">السعر</span></label></div>' +
      '<div class="nds-form-control"><input class="nds-input" type="number" min="0" step="0.01" data-k="p" placeholder="0.00" value="' +
      ((item && item.p) || '') +
      '"></div>' +
      '</div>' +
      '</div>' +
      '<div class="ei-item-calc">' +
      '<span>الضريبة 15%: <b class="num" data-o="v">0.00</b></span>' +
      '<span>المجموع الفرعي: <b class="num" data-o="t">0.00</b></span>' +
      '</div>';
    $('items').appendChild(card);
    renumberItemCards();
    calcItems();
  }

  function calcItems() {
    var sub = 0;
    $('items')
      .querySelectorAll('.ei-item-card')
      .forEach(function (card) {
        var q = Math.max(0, +card.querySelector('[data-k=q]').value || 0);
        var p = Math.max(0, +card.querySelector('[data-k=p]').value || 0);
        var line = Math.round(q * p * 100) / 100;
        var vat = Math.round(line * 15) / 100;
        sub += line;
        card.querySelector('[data-o=v]').textContent = money(vat);
        card.querySelector('[data-o=t]').textContent = money(line + vat);
      });
    var tax = Math.round(sub * 15) / 100;
    $('sub').textContent = money(sub);
    $('tax').textContent = money(tax);
    $('tot').textContent = money(sub + tax);
    return sub + tax;
  }

  $('more').addEventListener('click', function () {
    addItemCard();
  });
  $('items').addEventListener('input', calcItems);
  $('items').addEventListener('click', function (e) {
    var del = e.target.closest('[data-del]');
    if (!del || del.disabled) return;
    var cards = $('items').querySelectorAll('.ei-item-card');
    if (cards.length > 1) {
      del.closest('.ei-item-card').remove();
      renumberItemCards();
      calcItems();
    }
  });

  function resetWizardPanels(inv) {
    form.reset();
    $('errItems').textContent = '';
    $('invConfirm').checked = false;

    if (inv) {
      $('cn').value = inv.name || '';
      $('vat').value = inv.vat || '300000000000003';
      $('city').value = inv.city || 'مكة المكرمة';
      $('dist').value = inv.dist || '';
      $('street').value = inv.street || '';
      $('bno').value = inv.bno || '';
      $('zip').value = inv.zip || '';
      $('phone').value = inv.phone || '';
      $('mail').value = inv.mail || '';
      $('invStatusValue').value = inv.st || WAIT;
      $('custom-select-inv-status').value = inv.st || WAIT;
      $('items').innerHTML = '';
      (inv.items && inv.items.length ? inv.items : [{ n: 'بند فاتورة', q: 1, p: inv.total / 1.15 }]).forEach(
        addItemCard,
      );
    } else {
      $('invStatusValue').value = WAIT;
      $('custom-select-inv-status').value = WAIT;
      $('items').innerHTML = '';
      addItemCard({ n: '', q: 1, p: '' });
    }

    showStepPanel(1);
    var goto1 = form.querySelector('[data-wizard-reset]');
    if (goto1) goto1.click();
  }

  form.querySelectorAll('[data-ft-continue]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var valid = true;
      if (window.NDS && NDS.Forms && NDS.Forms.validateForm) valid = NDS.Forms.validateForm(btn).valid;
      if (!valid) {
        toast('error', 'تنبيه', 'يرجى تعبئة الحقول الإلزامية.');
        return;
      }
      if (window.NDS && NDS.Stepper) NDS.Stepper.next('invoiceStepper');
    });
  });

  $('btnToSummary').addEventListener('click', function () {
    var total = calcItems();
    var cards = $('items').querySelectorAll('.ei-item-card');
    var hasName = Array.prototype.every.call(cards, function (c) {
      return c.querySelector('[data-k=n]').value.trim();
    });
    if (!hasName || total <= 0) {
      $('errItems').textContent = 'أدخل اسم المنتج وقيمة صحيحة لبنود الفاتورة.';
      toast('error', 'تنبيه', 'يرجى مراجعة بنود الفاتورة.');
      return;
    }
    $('errItems').textContent = '';
    if (window.NDS && NDS.Stepper) NDS.Stepper.next('invoiceStepper');
  });

  $('btnToReview').addEventListener('click', function () {
    form.querySelectorAll('[data-review-source]').forEach(function (el) {
      var inp = $(el.dataset.reviewSource);
      el.textContent = (inp && inp.value.trim()) || '—';
    });
    form.querySelectorAll('[data-review-text]').forEach(function (el) {
      var src = $(el.dataset.reviewText);
      el.textContent = (src && src.textContent.trim()) || '—';
    });
    if (window.NDS && NDS.Stepper) NDS.Stepper.next('invoiceStepper');
  });

  document.addEventListener('nds:stepper:change', function (e) {
    if (e.target.id !== 'invoiceStepper') return;
    var step = Math.min(e.detail.currentStep, 5);
    showStepPanel(step);
    if (step === 5 && e.detail.currentStep === 5) {
      queueMicrotask(function () {
        if (window.NDS && NDS.Stepper) NDS.Stepper.next('invoiceStepper');
      });
    }
  });

  function collectItems() {
    return Array.prototype.map.call($('items').querySelectorAll('.ei-item-card'), function (card) {
      return {
        n: card.querySelector('[data-k=n]').value.trim(),
        q: Math.max(1, +card.querySelector('[data-k=q]').value || 1),
        p: Math.max(0, +card.querySelector('[data-k=p]').value || 0),
      };
    });
  }

  function saveWizardInvoice() {
    if (wizardBusy) return;
    wizardBusy = true;
    var mode = $('invoiceMode').value;
    var total = calcItems();
    var today = new Date().toISOString().slice(0, 10);
    var payload = {
      name: $('cn').value.trim(),
      vat: $('vat').value.trim(),
      city: $('city').value.trim(),
      dist: $('dist').value.trim(),
      street: $('street').value.trim(),
      bno: $('bno').value.trim(),
      zip: $('zip').value.trim(),
      phone: $('phone').value.trim(),
      mail: $('mail').value.trim(),
      st: $('invStatusValue').value || WAIT,
      total: total,
      items: collectItems(),
    };

    if (mode === 'edit') {
      var noEdit = Number($('invoiceEditNo').value);
      var existing = invoices.find(function (r) {
        return r.no === noEdit;
      });
      if (existing) {
        Object.assign(existing, payload);
        addLog(existing, 'تعديل');
      }
      savedInvoice = existing || payload;
    } else {
      var nextNo = invoices.length
        ? Math.max.apply(
            null,
            invoices.map(function (r) {
              return r.no;
            }),
          ) + 1
        : 1;
      savedInvoice = Object.assign({ no: nextNo, date: today }, payload);
      addLog(savedInvoice, 'إضافة');
      invoices.unshift(savedInvoice);
    }

    refreshAll();
    form.querySelector('[data-saved-name]').textContent = savedInvoice.name || '—';
    form.querySelector('[data-saved-id]').textContent = savedInvoice.no || '—';
    if (window.NDS && NDS.Stepper) NDS.Stepper.next('invoiceStepper');
    toast('success', 'تم بنجاح', mode === 'edit' ? 'تم تحديث الفاتورة بنجاح' : 'تمت إضافة الفاتورة بنجاح');
    wizardBusy = false;
  }

  form.addEventListener('nds:formValid', saveWizardInvoice);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!(window.NDS && NDS.Forms)) saveWizardInvoice();
  });

  form.querySelector('[data-wizard-done]').addEventListener('click', showMainList);
  form.querySelector('[data-wizard-again]').addEventListener('click', function () {
    setView('add');
  });

  /* Reports Modal */
  function openReportsModal() {
    var m = $('modal-rep');
    if (!m) return;
    if (window.NDS && NDS.Modal && NDS.Modal.open) NDS.Modal.open(m);
    else {
      m.hidden = false;
      m.setAttribute('aria-hidden', 'false');
    }
  }
  function closeReportsModal() {
    var m = $('modal-rep');
    if (!m) return;
    if (window.NDS && NDS.Modal && NDS.Modal.close) NDS.Modal.close(m);
    else {
      m.hidden = true;
      m.setAttribute('aria-hidden', 'true');
    }
  }
  $('btnShowReports').addEventListener('click', openReportsModal);
  document.querySelectorAll('#modal-rep [data-modal-close], #modal-rep .nds-modal-close').forEach(function (b) {
    b.addEventListener('click', closeReportsModal);
  });

  function filterReportRows() {
    var q = ($('r_q').value || '').trim();
    var s = $('r_s').value;
    var f = ($('r_from').value || '').trim();
    var t = ($('r_to').value || '').trim();
    return invoices.filter(function (r) {
      return (
        (!q || (r.no + ' ' + r.name).indexOf(q) > -1) &&
        (!s || r.st === s) &&
        (!f || r.date >= f) &&
        (!t || r.date <= t)
      );
    });
  }

  $('rCsv').addEventListener('click', function () {
    var rows = filterReportRows();
    var csv = [['الرقم', 'اسم العميل', 'التاريخ', 'المبلغ الإجمالي', 'الحالة']]
      .concat(
        rows.map(function (r) {
          return [r.no, r.name, r.date, Number(r.total).toFixed(2), r.st];
        }),
      )
      .map(function (line) {
        return line
          .map(function (v) {
            v = String(v);
            if (/^[=+\-@]/.test(v)) v = "'" + v;
            return '"' + v.replace(/"/g, '""') + '"';
          })
          .join(',');
      })
      .join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv]));
    a.download = 'e-invoices-report.csv';
    a.click();
    toast('success', 'تم التصدير', 'تم تصدير تقرير Excel بنجاح');
  });

  $('rPdf').addEventListener('click', function () {
    closeReportsModal();
    setTimeout(function () {
      window.print();
    }, 200);
  });

  refreshAll();
  if (location.hash) syncSectionWithHash();
});
