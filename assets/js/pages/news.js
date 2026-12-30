document.addEventListener('DOMContentLoaded', function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function refreshCards() {
    if (window.NDS && NDS.Init) NDS.Init.refresh(newsCardsContainer);
  }

  var newsCardsContainer = $('newsCardsContainer');
  var newsTableBody = $('newsTableBody');
  var pageTitle = $('pageHeaderTitle');
  var pageSubtitle = $('pageSubtitle');
  var activeEditingCard = null;
  var activeDetailsCard = null;
  var currentAddFileUrl = '',
    currentEditFileUrl = '';
  var removeImg = false;

  /* ---------- Content Switcher (Cards / Table) ---------- */
  var tabBtns = document.querySelectorAll('#newsSwitcher .nds-tab');
  var tabPanels = document.querySelectorAll('#newsSwitcher .nds-tab-panel');
  tabBtns.forEach(function (btn, i) {
    btn.addEventListener('click', function () {
      tabBtns.forEach(function (b) {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
        b.setAttribute('tabindex', '-1');
      });
      tabPanels.forEach(function (p) {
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
    });
  });

  var views = {
    list: {
      el: 'newsListSection',
      actions: 'actionsList',
      title: 'الأخبار',
      sub: 'إدارة الأخبار والبيانات الصحفية الخاصة بأمانة العاصمة المقدسة',
      crumb: '',
    },
    add: {
      el: 'addNewsFormSection',
      actions: null,
      title: 'إضافة خبر جديد',
      sub: 'إدخال بيانات الخبر الجديد والصورة المرفقة للنشر',
      crumb: 'إضافة خبر جديد',
    },
    edit: {
      el: 'editNewsFormSection',
      actions: null,
      title: 'تعديل الخبر',
      sub: 'تحديث بيانات وتفاصيل الخبر وحالة النشر',
      crumb: 'تعديل الخبر',
    },
    details: {
      el: 'newsDetailsSection',
      actions: 'actionsDetails',
      title: 'تفاصيل الخبر',
      sub: 'عرض كافة تفاصيل الخبر والصورة وسجل العمليات',
      crumb: 'تفاصيل الخبر',
    },
  };

  function renderBreadcrumb(current) {
    var h = '<li><a href="main.html">الرئيسية</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">الأخبار</li>';
    else
      h +=
        '<li><a href="news.html" data-crumb-list>الأخبار</a></li><li class="nds-truncate" aria-current="page">' +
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

  function todayHijriString() {
    try {
      var p = {};
      new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
        .formatToParts(new Date())
        .forEach(function (x) {
          p[x.type] = x.value;
        });
      return p.year + '/' + p.month + '/' + p.day;
    } catch (e) {
      return '';
    }
  }

  function showAddNewsSection() {
    $('addNewsForm').reset();
    $('addNewsDate').value = todayHijriString();
    currentAddFileUrl = '';
    updateImageControls('add');
    showView('add');
  }

  function syncSectionWithHash() {
    var h = location.hash.replace(/^#/, '');
    if (h === 'add') showAddNewsSection();
    else if (h === 'reports') {
      showMainList();
      openReportsModal();
    } else showMainList();
  }
  $('btnShowReports').addEventListener('click', openReportsModal);
  $('btnShowAddNews').addEventListener('click', function () {
    location.hash = 'add';
  });
  window.addEventListener('hashchange', syncSectionWithHash);

  document.querySelectorAll('#modal-rep [data-modal-close], #modal-rep .nds-modal-close').forEach(function (btn) {
    btn.addEventListener('click', closeReportsModal);
  });

  var repForm = $('reportsForm');
  if (repForm) {
    repForm.addEventListener('reset', function () {
      setTimeout(function () {
        if ($('reportStatus')) {
          $('reportStatus').value = '';
          syncSelect('reportStatus');
        }
        toast('success', 'تم التنظيف', 'تمت إعادة تعيين حقول التقرير');
      }, 0);
    });
  }

  document.querySelectorAll('.btn-cancel-action').forEach(function (btn) {
    btn.addEventListener('click', showMainList);
  });

  /* NDS Image Popup Viewer */
  var ipvViewer = null;

  function ipvOpen(el) {
    if (!(window.NDS && NDS.Ipv && el)) return;
    ipvViewer = ipvViewer || NDS.Ipv.create();
    ipvViewer.open(el);
  }
  function ipvShow(prefix, url) {
    var box = $(prefix + 'IpvCard'),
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

  function updateImageControls(prefix) {
    var hasImg = !!(prefix === 'add'
      ? currentAddFileUrl
      : currentEditFileUrl || (activeEditingCard && activeEditingCard.getAttribute('data-image') && !removeImg));
    $(prefix + 'PreviewImageBtn').hidden = !hasImg;
    $(prefix + 'RemoveImageBtn').hidden = !hasImg;
    ipvShow(
      prefix,
      hasImg
        ? prefix === 'add'
          ? currentAddFileUrl
          : currentEditFileUrl || activeEditingCard.getAttribute('data-image')
        : '',
    );
  }

  function readImg(file) {
    return new Promise(function (res) {
      if (!file) return res('');
      var fr = new FileReader();
      fr.onerror = function () {
        res('');
      };
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          res(fr.result);
        };
        im.onerror = function () {
          res('');
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function setupFileControl(prefix) {
    var input = $(prefix + 'NewsImage'),
      prevBtn = $(prefix + 'PreviewImageBtn'),
      remBtn = $(prefix + 'RemoveImageBtn');
    if (!input) return;
    input.addEventListener('change', function () {
      var file = this.files[0];
      if (file) {
        readImg(file).then(function (url) {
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

  var searchInput = $('newsSearchInput');
  function applySearch() {
    var q = (searchInput.value || '').trim().toLowerCase();
    document.querySelectorAll('#newsCardsContainer .nds-page-item').forEach(function (card) {
      var title = (card.getAttribute('data-title') || '').toLowerCase();
      var hijri = (card.getAttribute('data-hijri') || '').toLowerCase();
      var match = !q || title.indexOf(q) !== -1 || hijri.indexOf(q) !== -1;
      if (match) card.removeAttribute('data-filtered');
      else card.setAttribute('data-filtered', 'true');
    });
    newsTableBody.querySelectorAll('tr').forEach(function (tr) {
      var title = (tr.getAttribute('data-title') || '').toLowerCase();
      var hijri = (tr.getAttribute('data-hijri') || '').toLowerCase();
      var match = !q || title.indexOf(q) !== -1 || hijri.indexOf(q) !== -1;
      if (match) tr.removeAttribute('data-filtered');
      else tr.setAttribute('data-filtered', 'true');
    });
    refreshCards();
  }

  searchInput.addEventListener('input', applySearch);
  $('btnQuickSearch').addEventListener('click', applySearch);

  function validate(rules) {
    var first = null;
    rules.forEach(function (r) {
      var input = $(r.id);
      var box = input ? input.closest('.nds-form-container') : null;
      if (box && window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
      var v = input ? (input.value || '').trim() : '';
      if (!v) {
        if (box && window.NDS && NDS.Forms) NDS.Forms.setStatus({ element: box, status: 'error', message: r.msg });
        first = first || box;
      }
    });

    if (first) {
      toast('error', 'تنبيه', 'يرجى استكمال الحقول الإلزامية');
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  }

  function syncSelect(id) {
    var el = $(id);
    if (el) el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function newsFromCard(card) {
    return {
      id: card.getAttribute('data-id'),
      hijri: card.getAttribute('data-hijri') || '',
      title: card.getAttribute('data-title'),
      details: card.getAttribute('data-details'),
      image: card.getAttribute('data-image') || '../assets/img/card_img.webp',
      blur: card.getAttribute('data-blur') || 'بدون تشويش للصورة',
      status: card.getAttribute('data-status') || 'مفعل',
      municipality: card.getAttribute('data-municipality') || 'أمانة العاصمة المقدسة',
      editor: card.getAttribute('data-editor') || 'غلا الدوسري',
    };
  }

  function setCardData(card, n) {
    card.setAttribute('data-id', n.id);
    if (n.hijri) card.setAttribute('data-hijri', n.hijri);
    card.setAttribute('data-title', n.title);
    card.setAttribute('data-details', n.details);
    card.setAttribute('data-image', n.image);
    card.setAttribute('data-blur', n.blur);
    card.setAttribute('data-status', n.status);
    card.setAttribute('data-municipality', n.municipality);
    card.setAttribute('data-editor', n.editor);
  }

  function buildCardHTML(n) {
    return (
      '<div class="nds-card nds-stroke">' +
      '<div class="nds-card-header">' +
      '<div class="nds-card-image">' +
      '<img src="' +
      esc(n.image) +
      '" width="650" height="371" alt="' +
      esc(n.title) +
      '" loading="lazy" decoding="async">' +
      '</div>' +
      '</div>' +
      '<div class="nds-card-content">' +
      '<div class="nds-card-text">' +
      '<span class="nds-card-title nds-truncate" style="--truncate: 2;">' +
      esc(n.title) +
      '</span>' +
      '<p class="nds-card-description nds-truncate" style="--truncate: 3;">' +
      esc(n.details) +
      '</p>' +
      '</div>' +
      '<div class="nds-card-tags">' +
      '<span class="nds-tag nds-gray nds-sm">' +
      '<span class="nds-label">' +
      esc(n.hijri) +
      '</span>' +
      '</span>' +
      '</div>' +
      '</div>' +
      '<div class="nds-card-actions">' +
      '<div class="nds-flex" style="--gap: var(--spacing-xs); --align: center;">' +
      '<button type="button" class="nds-btn nds-primary btn-details">' +
      '<span class="nds-label">عرض التفاصيل</span>' +
      '</button>' +
      '<div class="nds-dropmenu" data-portal>' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" title="الإجراءات" aria-label="إجراءات السجل">' +
      '<i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i>' +
      '</button>' +
      '<div class="nds-dropmenu-menu nds-record-menu" hidden>' +
      '<div class="nds-dropmenu-scroll">' +
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item btn-card-edit">' +
      '<i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i>' +
      '<span class="nds-label">تعديل</span>' +
      '</button>' +
      '<hr class="nds-divider">' +
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item nds-destructive btn-card-delete">' +
      '<i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i>' +
      '<span class="nds-label">حذف</span>' +
      '</button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  function buildTableRow(card, n) {
    var tr = document.createElement('tr');
    tr.setAttribute('data-id', n.id);
    if (n.hijri) tr.setAttribute('data-hijri', n.hijri);
    tr.setAttribute('data-title', n.title);

    var dateHtml = '<span>' + esc(n.hijri) + '</span>';

    var statusAttr = n.status === 'مفعل' ? 'data-status="success"' : 'data-status="error"';

    tr.innerHTML =
      '<td data-sort-value="' +
      esc(n.id) +
      '">' +
      esc(n.id) +
      '</td>' +
      '<td data-sort-value="' +
      esc(n.hijri) +
      '">' +
      dateHtml +
      '</td>' +
      '<td>' +
      esc(n.title) +
      '</td>' +
      '<td><img class="cp-news-thumb" src="' +
      esc(n.image) +
      '" data-ipv-full="' +
      esc(n.image) +
      '" alt="' +
      esc(n.title) +
      '"></td>' +
      '<td><span class="nds-tag nds-sm" ' +
      statusAttr +
      '><span class="nds-label">' +
      esc(n.status) +
      '</span></span></td>' +
      '<td>' +
      esc(n.editor) +
      '</td>' +
      '<td class="actions-column">' +
      '<div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip btn-row-details" data-tooltip-hover="500" title="عرض التفاصيل" aria-label="عرض التفاصيل">' +
      '<i class="hgi hgi-stroke hgi-eye" aria-hidden="true"></i>' +
      '</button>' +
      '<div class="nds-dropmenu" data-portal>' +
      '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger nds-tooltip" data-tooltip-hover="500" title="الأدوات" aria-label="الأدوات">' +
      '<i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i>' +
      '</button>' +
      '<div class="nds-dropmenu-menu nds-record-menu" hidden>' +
      '<div class="nds-dropmenu-scroll">' +
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item btn-row-edit">' +
      '<i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i>' +
      '<span class="nds-label">تعديل</span>' +
      '</button>' +
      '<hr class="nds-divider">' +
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item nds-destructive btn-row-delete">' +
      '<i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i>' +
      '<span class="nds-label">حذف</span>' +
      '</button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</td>';

    tr.querySelector('.btn-row-details').onclick = function () {
      openDetails(card);
    };
    tr.querySelector('.btn-row-edit').onclick = function () {
      openEdit(card);
    };
    tr.querySelector('.btn-row-delete').onclick = function () {
      deleteCard(card);
    };

    return tr;
  }

  function syncTableFromCards() {
    newsTableBody.innerHTML = '';
    document.querySelectorAll('#newsCardsContainer .nds-page-item').forEach(function (card) {
      var n = newsFromCard(card);
      newsTableBody.appendChild(buildTableRow(card, n));
    });
    ipvRefresh();
    applySearch();
  }

  function openDetails(card) {
    activeDetailsCard = card;
    var n = newsFromCard(card);

    $('detId').textContent = n.id || '-';
    $('detDate').textContent = n.hijri || '-';
    $('detMunicipality').textContent = n.municipality || '-';
    $('detEditor').textContent = n.editor || '-';
    $('detStatus').textContent = n.status || 'مفعل';
    $('detBlur').textContent = n.blur || '-';
    $('detBodyText').textContent = n.details || '-';
    $('detImagePreview').src = n.image;
    $('detImagePreview').setAttribute('data-ipv-full', n.image);
    ipvRefresh();


    var statusText = n.status || 'مفعل';
    var bannerTag = $('detBannerStatusTag');
    if (bannerTag) {
      if (statusText === 'مفعل') {
        bannerTag.setAttribute('data-status', 'success');
      } else {
        bannerTag.setAttribute('data-status', 'error');
      }
    }

    $('logDate').textContent = (n.hijri || todayHijriString()) + ' 10:15:00';
    $('logUser').textContent = n.editor || 'غلا الدوسري';

    var t1 = $('newsDetailsToggle'),
      t2 = $('auditLogToggle');
    if (t1 && t1.getAttribute('aria-expanded') !== 'true') t1.click();
    if (t2 && t2.getAttribute('aria-expanded') === 'true') t2.click();

    showView('details');
  }

  function openEdit(card) {
    activeEditingCard = card;
    removeImg = false;
    currentEditFileUrl = '';
    var n = newsFromCard(card);
    $('editNewsDate').value = n.hijri || '';
    $('editMunicipality').value = n.municipality || '';
    syncSelect('editMunicipality');
    $('editNewsTitle').value = n.title || '';
    $('editStatus').value = n.status || 'مفعل';
    syncSelect('editStatus');
    $('editNewsDetails').value = n.details || '';
    $('editNewsBlur').value = n.blur || 'بدون تشويش للصورة';
    syncSelect('editNewsBlur');
    $('editNewsImage').value = '';
    updateImageControls('edit');
    showView('edit');
  }

  function deleteCard(card, afterDelete) {
    if (!card) return;
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف هذا الخبر نهائياً؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      card.remove();
      syncTableFromCards();
      refreshCards();
      if (typeof afterDelete === 'function') afterDelete();
      toast('success', 'تم بنجاح', 'تم حذف الخبر بنجاح');
    });
  }

  function attachCardEvents(card) {
    var det = card.querySelector('.btn-details');
    if (det)
      det.onclick = function () {
        openDetails(card);
      };

    var editBtn = card.querySelector('.btn-card-edit');
    var delBtn = card.querySelector('.btn-card-delete');

    if (editBtn) {
      editBtn.onclick = function () {
        openEdit(card);
      };
    }

    if (delBtn) {
      delBtn.onclick = function () {
        deleteCard(card);
      };
    }
  }

  document.querySelectorAll('#newsCardsContainer .nds-page-item').forEach(attachCardEvents);
  syncTableFromCards();

  $('btnDetailsEdit').addEventListener('click', function () {
    if (activeDetailsCard) openEdit(activeDetailsCard);
  });
  $('btnDetailsPrint').addEventListener('click', function () {
    window.print();
  });
  $('btnDetailsDelete').addEventListener('click', function () {
    if (!activeDetailsCard) return;
    deleteCard(activeDetailsCard, function () {
      activeDetailsCard = null;
      showMainList();
    });
  });

  $('addNewsForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = validate([
      { id: 'addNewsDate', msg: 'الرجاء إدخال تاريخ الخبر' },
      { id: 'addMunicipality', msg: 'الرجاء اختيار البلدية التابع لها' },
      { id: 'addNewsTitle', msg: 'الرجاء كتابة عنوان الخبر' },
      { id: 'addNewsDetails', msg: 'الرجاء كتابة تفاصيل الخبر' },
    ]);
    if (!ok) return;

    var maxId = 1885;
    document.querySelectorAll('#newsCardsContainer .nds-page-item').forEach(function (c) {
      maxId = Math.max(maxId, parseInt(c.getAttribute('data-id'), 10) || 0);
    });

    var imgUrl = currentAddFileUrl || '../assets/img/card_img.webp';
    var n = {
      id: String(maxId + 1),
      hijri: $('addNewsDate').value.trim(),
      title: $('addNewsTitle').value.trim(),
      details: $('addNewsDetails').value.trim(),
      image: imgUrl,
      blur: $('addNewsBlur').value || 'بدون تشويش للصورة',
      status: $('addStatus').value || 'مفعل',
      municipality: $('addMunicipality').value,
      editor: 'غلا الدوسري',
    };

    var newCard = document.createElement('div');
    newCard.className = 'nds-page-item';
    setCardData(newCard, n);
    newCard.innerHTML = buildCardHTML(n);

    newsCardsContainer.insertBefore(newCard, newsCardsContainer.firstChild);
    attachCardEvents(newCard);
    syncTableFromCards();
    refreshCards();

    $('addNewsForm').reset();
    syncSelect('addMunicipality');
    syncSelect('addStatus');
    syncSelect('addNewsBlur');
    showMainList();
    toast('success', 'تم بنجاح', 'تمت إضافة الخبر الجديد بنجاح');
  });

  $('editNewsForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = validate([
      { id: 'editNewsDate', msg: 'الرجاء إدخال تاريخ الخبر' },
      { id: 'editMunicipality', msg: 'الرجاء اختيار البلدية التابع لها' },
      { id: 'editNewsTitle', msg: 'الرجاء كتابة عنوان الخبر' },
      { id: 'editNewsDetails', msg: 'الرجاء كتابة تفاصيل الخبر' },
    ]);
    if (!ok) return;
    if (!activeEditingCard) {
      showMainList();
      return;
    }

    var old = newsFromCard(activeEditingCard);
    var imgUrl = currentEditFileUrl || (removeImg ? '../assets/img/card_img.webp' : old.image);

    var n = {
      id: old.id,
      hijri: $('editNewsDate').value.trim(),
      title: $('editNewsTitle').value.trim(),
      details: $('editNewsDetails').value.trim(),
      image: imgUrl,
      blur: $('editNewsBlur').value || 'بدون تشويش للصورة',
      status: $('editStatus').value || 'مفعل',
      municipality: $('editMunicipality').value,
      editor: old.editor,
    };

    setCardData(activeEditingCard, n);
    activeEditingCard.innerHTML = buildCardHTML(n);
    attachCardEvents(activeEditingCard);
    syncTableFromCards();
    refreshCards();

    showMainList();
    toast('success', 'تم بنجاح', 'تم تحديث معلومات الخبر بنجاح');
  });

  if (location.hash) syncSectionWithHash();
});
