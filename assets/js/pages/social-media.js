document.addEventListener('DOMContentLoaded', function () {
  const $ = (i) => document.getElementById(i);
  const esc = (t) =>
    String(t == null ? '' : t).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const grid = $('cardsGrid');
  const S = new Map(),
    L = new Map();
  let cur = null,
    activePlatform = null;
  let removeMedia = false,
    addFile = null,
    editFile = null;
  let currentAddMedia = null,
    currentEditMedia = null;
  let selectedStatuses = new Set();
  let currentSort = 'newest';

  const pad = (n) => String(n).padStart(2, '0');
  const CURRENT_USER = 'غلا الدوسري';

  const PLATFORMS_ORDER = ['instagram', 'linkedin', 'facebook', 'x', 'snapchat', 'tiktok'];
  const PLAT = {
    instagram: { ar: 'إنستقرام', en: 'Instagram', icon: 'hgi-instagram', desc: 'إدارة المنشورات والصور ومقاطع الريلز' },
    linkedin: { ar: 'لينكد إن', en: 'LinkedIn', icon: 'hgi-linkedin-02', desc: 'الأخبار المؤسسية والبيانات الرسمية' },
    facebook: { ar: 'فيسبوك', en: 'Facebook', icon: 'hgi-facebook-02', desc: 'التغطيات المجتمعية والفعاليات' },
    x: { ar: 'إكس', en: 'X', icon: 'hgi-new-twitter', desc: 'التغريدات العاجلة والتنويهات' },
    snapchat: { ar: 'سناب شات', en: 'Snapchat', icon: 'hgi-snapchat', desc: 'القصص المرئية والتغطيات الميدانية' },
    tiktok: { ar: 'تيك توك', en: 'TikTok', icon: 'hgi-tiktok', desc: 'المقاطع المرئية القصيرة والتوعوية' },
  };

  const STATUS_META = {
    success: { label: 'ناجح', ndsStatus: 'success' },
    scheduled: { label: 'مجدول', ndsStatus: 'info' },
    error: { label: 'فاشل', ndsStatus: 'error' },
  };

  const tagEl = (label, status) =>
    `<span class="nds-tag${status ? '' : ' nds-gray'} nds-sm"${status ? ` data-status="${status}"` : ''}><span class="nds-label">${esc(label)}</span></span>`;

  const statusBadge = (st, text) => {
    const meta = STATUS_META[st] || STATUS_META.success;
    return tagEl(text || meta.label, meta.ndsStatus);
  };

  const ptag = (p) => tagEl(PLAT[p.k].ar);

  const generalStatus = (m) => {
    const has = (x) => m.platforms.some((p) => p.st === x);
    if (has('error')) return { status: 'error', label: 'يوجد فشل جزئي/كلي' };
    if (has('scheduled') && !has('success')) return { status: 'info', label: 'مجدول للنشر' };
    return { status: 'success', label: 'مكتمل بنجاح' };
  };

  const isFutureSchedule = (dateStr, timeStr) => {
    if (!dateStr) return false;
    const dt = new Date(`${dateStr}T${timeStr || '00:00'}:00`);
    return !isNaN(dt.getTime()) && dt.getTime() > Date.now();
  };

  const views = {
    home: { el: 'platformsHomeSec', actions: 'actionsMain' },
    list: { el: 'listSec', actions: 'actionsPlatform' },
    add: { el: 'addNewsFormSection', actions: null },
    edit: { el: 'editNewsFormSection', actions: null },
    details: { el: 'newsDetailsSection', actions: 'actionsDetails' },
  };

  function getActiveChannelTitle() {
    if (activePlatform === 'all') return 'جميع الأخبار';
    if (activePlatform && PLAT[activePlatform]) return `${PLAT[activePlatform].ar} (${PLAT[activePlatform].en})`;
    return '';
  }

  function renderBreadcrumb(viewKey) {
    let h = '<li><a href="main.html">الرئيسية</a></li>';
    if (viewKey === 'home') {
      h += '<li class="nds-truncate" aria-current="page">السوشال ميديا</li>';
    } else if (viewKey === 'list') {
      h += '<li><a href="social-media.html" data-crumb-home>السوشال ميديا</a></li>';
      h += `<li class="nds-truncate" aria-current="page">${esc(getActiveChannelTitle())}</li>`;
    } else {
      h += '<li><a href="social-media.html" data-crumb-home>السوشال ميديا</a></li>';
      if (activePlatform) {
        h += `<li><a href="#platform-${esc(activePlatform)}" data-crumb-list>${esc(getActiveChannelTitle())}</a></li>`;
      }
      const pageLabel = viewKey === 'add' ? 'نشر خبر جديد' : viewKey === 'edit' ? 'تعديل الخبر' : 'تفاصيل الخبر';
      h += `<li class="nds-truncate" aria-current="page">${esc(pageLabel)}</li>`;
    }
    $('pageBreadcrumb').innerHTML = h;
  }

  $('pageBreadcrumb').addEventListener('click', (e) => {
    if (e.target.closest('[data-crumb-home]')) {
      e.preventDefault();
      openHome();
    } else if (e.target.closest('[data-crumb-list]')) {
      e.preventDefault();
      openPlatform(activePlatform || 'all');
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

    if (k === 'home') {
      $('pageTitle').textContent = 'السوشال ميديا';
      $('pageSubtitle').textContent = 'إدارة ونشر الأخبار على منصات التواصل الاجتماعي ومتابعة حالة النشر';
    } else if (k === 'list') {
      const isAll = activePlatform === 'all';
      $('pageTitle').textContent = isAll
        ? 'جميع الأخبار'
        : `أخبار ${PLAT[activePlatform].ar} (${PLAT[activePlatform].en})`;
      $('pageSubtitle').textContent = isAll
        ? 'استعراض وإدارة كافة الأخبار المنشورة والمجدولة عبر جميع منصات التواصل الاجتماعي'
        : `استعراض وإدارة الأخبار وحالات النشر الخاصة بمنصة ${PLAT[activePlatform].ar}`;
    } else if (k === 'add') {
      $('pageTitle').textContent = 'نشر خبر جديد';
      $('pageSubtitle').textContent = 'إدخال بيانات الخبر واختيار منصة أو عدة منصات للنشر';
    } else if (k === 'edit') {
      $('pageTitle').textContent = 'تعديل الخبر';
      $('pageSubtitle').textContent = 'تحديث بيانات الخبر ومواعيد ومنصات النشر والمرفقات';
    } else if (k === 'details') {
      $('pageTitle').textContent = 'تفاصيل الخبر';
      $('pageSubtitle').textContent = 'بيانات الخبر، إحصائيات الإرسال، نتائج المنصات، وسجل العمليات';
    }

    renderBreadcrumb(k);
    clearStatuses();
    if (k === 'details') {
      setAccordion($('newsToggle'), true);
      setAccordion($('resToggle'), false);
      setAccordion($('auditLogToggle'), false);
    }
    window.scrollTo(0, 0);
  }

  const stamp = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };
  function addLog(id, op) {
    if (!L.has(id)) L.set(id, []);
    L.get(id).unshift({ t: stamp(), op, u: CURRENT_USER });
  }

  function renderPlatformsHome() {
    const allNews = Array.from(S.values());
    $('totalUniqueBadge').textContent = allNews.length;

    const container = $('platformsGrid');
    container.innerHTML = '';

    PLATFORMS_ORDER.forEach((k) => {
      const info = PLAT[k];
      const platNews = allNews.filter((m) => m.platforms.some((p) => p.k === k));
      const okCount = platNews.filter((m) => m.platforms.find((p) => p.k === k).st === 'success').length;
      const schedCount = platNews.filter((m) => m.platforms.find((p) => p.k === k).st === 'scheduled').length;
      const errCount = platNews.filter((m) => m.platforms.find((p) => p.k === k).st === 'error').length;

      const card = document.createElement('div');
      card.className = 'nds-card nds-shadow cp-channel-card';
      card.dataset.openPlatform = k;
      card.innerHTML = `
            <div class="nds-card-header">
              <div class="nds-card-featured-icon">
                <span class="nds-featured-icon nds-circle nds-xl">
                  <i class="hgi hgi-stroke ${info.icon}" aria-hidden="true"></i>
                </span>
              </div>
              ${tagEl(platNews.length + ' أخبار')}
            </div>
            <div class="nds-card-content">
              <div class="nds-card-text">
                <span class="nds-card-title">${esc(info.en)} — ${esc(info.ar)}</span>
                <p class="nds-card-description">${esc(info.desc)}</p>
              </div>
              <div class="nds-tags">${okCount ? tagEl(okCount + ' ناجح', 'success') : ''}${schedCount ? tagEl(schedCount + ' مجدول', 'info') : ''}${errCount ? tagEl(errCount + ' فاشل', 'error') : ''}</div>
            </div>
            <div class="nds-card-actions nds-end">
              <button type="button" class="nds-btn nds-secondary nds-icon-only" aria-label="فتح ${esc(info.en)}">
                <i class="nds-icon nds-hgi-arrow-next-02" aria-hidden="true"></i>
              </button>
            </div>`;
      container.appendChild(card);
    });
  }

  const av = (m, size) => {
    if (m.mediaUrl && !m.isVideo)
      return `<div class="nds-avatar nds-${size}"><img src="${esc(m.mediaUrl)}" alt=""></div>`;
    if (m.isVideo)
      return `<div class="nds-avatar nds-${size}"><i class="hgi hgi-stroke hgi-video-01" aria-hidden="true"></i></div>`;
    return `<div class="nds-avatar nds-${size}"><i class="hgi hgi-stroke hgi-news-01" aria-hidden="true"></i></div>`;
  };

  function getEffectiveStatusForView(m) {
    if (activePlatform && activePlatform !== 'all') {
      const entry = m.platforms.find((p) => p.k === activePlatform);
      return entry ? entry.st : 'success';
    }
    if (m.platforms.some((p) => p.st === 'error')) return 'error';
    if (m.platforms.some((p) => p.st === 'scheduled')) return 'scheduled';
    return 'success';
  }

  function cardEl(m) {
    const d = document.createElement('div');
    d.className = 'nds-page-item nds-card nds-stroke';
    d.style.setProperty('--card-width', '100%');
    d.dataset.id = m.id;

    const isSinglePlatform = activePlatform && activePlatform !== 'all';
    const st = getEffectiveStatusForView(m);

    const general = generalStatus(m);
    const statusTag = isSinglePlatform ? statusBadge(st) : tagEl(general.label, general.status);

    d.innerHTML = `
          <div class="nds-card-content">
            <div class="nds-card-text">
              <span class="nds-card-title">${esc(m.title)}</span>
              ${m.desc ? `<span class="nds-card-description">${esc(m.desc)}</span>` : ''}
            </div>
            <div class="nds-card-tags">
              ${tagEl(m.date)}
              ${statusTag}
              ${!isSinglePlatform ? m.platforms.map(ptag).join('') : ''}
            </div>
          </div>
          <div class="nds-card-actions">
            <button type="button" class="nds-btn nds-primary nds-lead-icon" data-a="details" data-id="${m.id}"><i class="hgi hgi-stroke hgi-eye" aria-hidden="true"></i><span class="nds-label">عرض التفاصيل</span></button>
            <button type="button" class="nds-btn nds-secondary-outline nds-lead-icon" data-a="edit" data-id="${m.id}"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>
            <button type="button" class="nds-btn nds-secondary-outline nds-destructive nds-lead-icon" data-a="delete" data-id="${m.id}"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>
          </div>`;
    return d;
  }

  function renderAppliedFilterChips() {
    const bar = $('appliedFiltersBar');
    const chips = $('appliedFilterChips');
    chips.innerHTML = '';
    if (!selectedStatuses.size) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    selectedStatuses.forEach((st) => {
      const meta = STATUS_META[st];
      if (!meta) return;
      const chip = document.createElement('span');
      chip.className = 'nds-chip nds-neutral nds-rounded';
      chip.innerHTML = `<span class="nds-label">الحالة: ${esc(meta.label)}</span>
            <button type="button" class="nds-btn nds-subtle nds-icon-only" data-remove-status="${esc(st)}" aria-label="إزالة الفلتر">
              <i class="nds-icon nds-hgi-cancel-01" aria-hidden="true"></i>
            </button>`;
      chips.appendChild(chip);
    });
  }

  function renderPlatformNewsList() {
    const allNews = Array.from(S.values());
    const scoped =
      !activePlatform || activePlatform === 'all'
        ? allNews
        : allNews.filter((m) => m.platforms.some((p) => p.k === activePlatform));

    const qVal = ($('newsSearchInput').value || '').trim().toLowerCase();
    $('newsSearchClear').hidden = !qVal;

    let filtered = scoped.filter((m) => {
      const matchesQuery = !qVal || m.title.toLowerCase().includes(qVal) || (m.desc || '').toLowerCase().includes(qVal);
      if (!matchesQuery) return false;
      if (!selectedStatuses.size) return true;
      if (activePlatform && activePlatform !== 'all') {
        const p = m.platforms.find((x) => x.k === activePlatform);
        return p && selectedStatuses.has(p.st);
      }
      return m.platforms.some((p) => selectedStatuses.has(p.st));
    });

    filtered.sort((a, b) => {
      if (currentSort === 'title-asc') return a.title.localeCompare(b.title, 'ar');
      if (currentSort === 'title-desc') return b.title.localeCompare(a.title, 'ar');
      const da = `${a.date} ${a.time}`,
        db = `${b.date} ${b.time}`;
      return currentSort === 'oldest' ? da.localeCompare(db) : db.localeCompare(da);
    });

    grid.innerHTML = '';
    filtered.forEach((m) => grid.appendChild(cardEl(m)));

    if (window.NDS && NDS.Init) NDS.Init.refresh(grid);
    $('cardsEmpty').hidden = filtered.length > 0;
    renderAppliedFilterChips();
  }

  function syncAllViews() {
    renderPlatformsHome();
    if (activePlatform) renderPlatformNewsList();
  }

  function openHome() {
    activePlatform = null;
    selectedStatuses.clear();
    syncFilterCheckboxes();
    $('newsSearchInput').value = '';
    renderPlatformsHome();
    show('home');
  }

  function openPlatform(platKey) {
    activePlatform = platKey || 'all';
    selectedStatuses.clear();
    syncFilterCheckboxes();
    $('newsSearchInput').value = '';
    renderPlatformNewsList();
    show('list');
  }

  function syncFilterCheckboxes() {
    document.querySelectorAll('#statusFilterMenu input[type="checkbox"]').forEach((cb) => {
      cb.checked = selectedStatuses.has(cb.value);
    });
  }

  $('btnFilterApply').addEventListener('click', () => {
    selectedStatuses.clear();
    document
      .querySelectorAll('#statusFilterMenu input[type="checkbox"]:checked')
      .forEach((cb) => selectedStatuses.add(cb.value));
    renderPlatformNewsList();
  });

  $('btnFilterReset').addEventListener('click', () => {
    selectedStatuses.clear();
    syncFilterCheckboxes();
    renderPlatformNewsList();
  });

  $('appliedFilterChips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-status]');
    if (!btn) return;
    selectedStatuses.delete(btn.dataset.removeStatus);
    syncFilterCheckboxes();
    renderPlatformNewsList();
  });

  $('newsSearchInput').addEventListener('input', renderPlatformNewsList);
  $('newsSearchBtn').addEventListener('click', renderPlatformNewsList);
  $('newsSearchClear').addEventListener('click', () => {
    $('newsSearchInput').value = '';
    renderPlatformNewsList();
  });

  const SORT_LABELS = {
    newest: 'الترتيب: الأحدث',
    oldest: 'الترتيب: الأقدم',
    'title-asc': 'الترتيب: أ – ي',
    'title-desc': 'الترتيب: ي – أ',
  };
  document.querySelectorAll('#sortDropmenu [data-sort-by]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSort = btn.dataset.sortBy;
      $('sortLabel').textContent = SORT_LABELS[currentSort] || 'الترتيب';
      renderPlatformNewsList();
    });
  });

  function del(id) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف هذا الخبر من النظام وجميع المنصات المرتبطة به؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then((ok) => {
      if (!ok) return;
      S.delete(id);
      L.delete(id);
      syncAllViews();
      if (!$('newsDetailsSection').hidden) {
        if (activePlatform) openPlatform(activePlatform);
        else openHome();
      }
      toast('success', 'تم بنجاح', 'تم حذف الخبر بنجاح');
    });
  }

  function validate(p) {
    let first = null;
    [
      [p + 'Title', 'الرجاء كتابة عنوان الخبر'],
      [p + 'Date', 'الرجاء تحديد تاريخ النشر'],
      [p + 'Time', 'الرجاء تحديد وقت النشر'],
      [p + 'Desc', 'الرجاء كتابة تفاصيل الخبر'],
    ].forEach(([id, msg]) => {
      const box = $(id).closest('.nds-form-container');
      if (window.NDS && NDS.Forms) NDS.Forms.clearStatus(box);
      if (!($(id).value || '').trim()) {
        if (window.NDS && NDS.Forms) NDS.Forms.setStatus({ element: box, status: 'error', message: msg });
        first = first || box;
      }
    });
    const pb = $('div_' + p + '_pl');
    if (window.NDS && NDS.Forms) NDS.Forms.clearStatus(pb);
    if (!getPl(p).length) {
      if (window.NDS && NDS.Forms)
        NDS.Forms.setStatus({ element: pb, status: 'error', message: 'الرجاء اختيار منصة نشر واحدة على الأقل' });
      first = first || pb;
    }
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

  const plInputs = (p) => Array.from(document.querySelectorAll(`#div_${p}_pl input[type="checkbox"]`));
  const getPl = (p) =>
    plInputs(p)
      .filter((c) => c.checked)
      .map((c) => c.value);
  function setPl(p, keys) {
    plInputs(p).forEach((c) => {
      const v = keys.indexOf(c.value) > -1;
      if (c.checked !== v) {
        c.checked = v;
        c.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  }

  const isVideoFile = (f) => f && /\.mp4$/i.test(f.name);
  const isSupportedFile = (f) => f && /\.(png|jpe?g|mp4)$/i.test(f.name);

  /* NDS Image Popup Viewer */
  let ipvViewer = null;
  const ipvRefresh = () => {
    if (window.NDS && NDS.Ipv && NDS.Ipv.reinit) NDS.Ipv.reinit();
  };
  const ipvOpen = (el) => {
    if (!(window.NDS && NDS.Ipv && el)) return;
    ipvViewer = ipvViewer || NDS.Ipv.create();
    ipvViewer.open(el);
  };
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

  function renderMediaPreviewBox(prefix) {
    const media =
      prefix === 'add'
        ? currentAddMedia
        : currentEditMedia ||
          (S.get(cur) && S.get(cur).mediaUrl && !removeMedia
            ? { url: S.get(cur).mediaUrl, isVideo: S.get(cur).isVideo, name: S.get(cur).file }
            : null);
    const hasMedia = !!(media && media.url);
    $(prefix + 'PreviewImageBtn').hidden = !hasMedia;
    $(prefix + 'RemoveImageBtn').hidden = !hasMedia;
    const prevBtn = $(prefix + 'PreviewImageBtn');
    if (hasMedia && media.isVideo) prevBtn.setAttribute('data-modal-target', 'modal-img');
    else prevBtn.removeAttribute('data-modal-target');
    ipvShow(prefix, hasMedia && !media.isVideo ? media.url : '');
  }

  function readMediaFile(file) {
    return new Promise((res) => {
      if (!file || !isSupportedFile(file)) return res(null);
      if (isVideoFile(file)) {
        return res({ url: URL.createObjectURL(file), isVideo: true, name: file.name });
      }
      const fr = new FileReader();
      fr.onerror = () => res(null);
      fr.onload = () => res({ url: fr.result, isVideo: false, name: file.name });
      fr.readAsDataURL(file);
    });
  }

  function setModalMedia(media) {
    if (!media || !media.url) {
      $('imgDialogBody').innerHTML = '<p class="nds-section-description">لا يوجد مرفق لعرضه.</p>';
      return;
    }
    $('imgDialogTitle').textContent = media.name || 'معاينة المرفق';
    $('imgDialogBody').innerHTML = media.isVideo
      ? `<video src="${esc(media.url)}" controls style="max-width:100%"></video>`
      : `<img src="${esc(media.url)}" alt="" style="max-width:100%">`;
  }

  function clearMediaControl(prefix) {
    $(prefix + 'Image').value = '';
    if (prefix === 'add') {
      addFile = null;
      currentAddMedia = null;
    } else {
      editFile = null;
      currentEditMedia = null;
      removeMedia = true;
    }
    renderMediaPreviewBox(prefix);
  }

  function setupFileControl(prefix) {
    const input = $(prefix + 'Image');
    if (!input) return;
    input.addEventListener('change', function () {
      const file = this.files[0];
      if (!file) return;
      if (!isSupportedFile(file) || file.size > 30 * 1024 * 1024) {
        const msg = 'الملف غير مدعوم: الصيغ المسموحة PNG وJPG وJPEG وMP4 وبحد أقصى 30 ميغا.';
        if (window.NDS && NDS.Forms)
          NDS.Forms.setStatus({ element: $(prefix + 'UploadRowsDemo'), status: 'error', message: msg });
        toast('error', 'تنبيه', msg);
        this.value = '';
        return;
      }
      if (prefix === 'add') addFile = file;
      else {
        editFile = file;
        removeMedia = false;
      }

      readMediaFile(file).then((media) => {
        if (prefix === 'add') currentAddMedia = media;
        else currentEditMedia = media;
        renderMediaPreviewBox(prefix);
      });
    });

    const openPreview = () => {
      const media =
        prefix === 'add'
          ? currentAddMedia
          : currentEditMedia ||
            (S.get(cur) && !removeMedia && S.get(cur).mediaUrl
              ? { url: S.get(cur).mediaUrl, isVideo: S.get(cur).isVideo, name: S.get(cur).file }
              : null);
      if (media && media.url && !media.isVideo) ipvOpen($(prefix + 'IpvThumb'));
      else setModalMedia(media);
    };

    $(prefix + 'PreviewImageBtn').addEventListener('click', openPreview);
  }
  setupFileControl('add');
  setupFileControl('edit');

  /* حقل الوقت: مكون NDS إذا متوفر، وإلا حقل الوقت العادي للمتصفح */
  function setTime(id, value) {
    const input = $(id);
    if (window.NDS && NDS.TimePicker) NDS.TimePicker.setValue(input.closest('.nds-form-container'), value);
    else input.value = value;
  }
  window.addEventListener('load', () =>
    setTimeout(() => {
      if (window.NDS && NDS.TimePicker) return;
      document.querySelectorAll('.nds-time-input').forEach((input) => {
        input.type = 'time';
        input.closest('.nds-form-container').querySelector('.nds-time-picker-toggle').onclick = () =>
          input.showPicker && input.showPicker();
      });
    }, 2000),
  );

  function openAdd() {
    $('addNewsForm').reset();
    const defaultPlatforms = activePlatform && activePlatform !== 'all' ? [activePlatform] : [];
    setPl('add', defaultPlatforms);
    const d = new Date();
    $('addDate').value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    setTime('addTime', '12:00');
    cur = null;
    addFile = null;
    currentAddMedia = null;
    renderMediaPreviewBox('add');
    show('add');
  }

  function openEdit(id) {
    const m = S.get(id);
    if (!m) return;
    cur = id;
    removeMedia = false;
    editFile = null;
    currentEditMedia = null;
    $('editNewsForm').reset();
    $('editTitle').value = m.title;
    $('editDate').value = m.date;
    setTime('editTime', m.time);
    $('editDesc').value = m.desc || '';
    setPl(
      'edit',
      m.platforms.map((p) => p.k),
    );
    renderMediaPreviewBox('edit');
    show('edit');
  }

  function openDetails(id) {
    const m = S.get(id);
    if (!m) return;
    cur = id;

    const okCount = m.platforms.filter((p) => p.st === 'success').length;
    const schedCount = m.platforms.filter((p) => p.st === 'scheduled').length;
    const badCount = m.platforms.filter((p) => p.st === 'error').length;

    $('dId').textContent = m.id;
    $('dTitle').textContent = m.title;
    $('dDate').textContent = m.date;
    $('dTime').textContent = m.time;
    $('dDesc').textContent = m.desc || '-';
    $('dType').innerHTML = tagEl(m.type || 'نصي');
    $('dImg').innerHTML =
      m.mediaUrl && !m.isVideo
        ? `<div class="nds-ipv-image-card"><img class="nds-ipv-thumbnail" src="${esc(m.mediaUrl)}" data-ipv-full="${esc(m.mediaUrl)}" alt="${esc(m.file || 'مرفق')}"></div>`
        : m.mediaUrl
          ? `<button type="button" class="nds-btn nds-secondary-outline nds-sm nds-lead-icon" data-a="preview-detail-media" data-modal-target="modal-img"><i class="hgi hgi-stroke hgi-eye" aria-hidden="true"></i><span class="nds-label">معاينة (${esc(m.file || 'مرفق')})</span></button>`
          : esc(m.file || 'لا يوجد مرفق');
    ipvRefresh();

    $('dPlats').innerHTML = `<div class="nds-tags">${m.platforms.map(ptag).join('')}</div>`;

    const g = $('dGeneral');
    const gs = generalStatus(m);
    g.dataset.status = gs.status;
    g.innerHTML = `<span class="nds-label">${esc(gs.label)}</span>`;

    $('sAll').textContent = m.platforms.length;
    $('sOk').textContent = okCount;
    $('sSched').textContent = schedCount;
    $('sBad').textContent = badCount;

    $('dResults').innerHTML = m.platforms
      .map((p) => {
        let info;
        if (p.st === 'success') info = 'تم النشر بنجاح';
        else if (p.st === 'scheduled') info = `مجدول للنشر بتاريخ ${m.date} الساعة ${m.time}`;
        else info = p.err || 'فشل الإرسال إلى المنصة';
        return `<tr><td>${tagEl(`${PLAT[p.k].ar} (${PLAT[p.k].en})`)}</td><td>${statusBadge(p.st)}</td><td>${esc(info)}</td></tr>`;
      })
      .join('');

    const logs = L.get(id) || [{ t: `${m.date} ${m.time}:00`, op: 'إضافة ونشر', u: CURRENT_USER }];
    $('auditLogBody').innerHTML =
      `<tr class=""><td width="25%">التاريخ</td><td width="50%">العملية</td><td width="25%">المستخدم</td></tr>` +
      logs
        .map(
          (entry) =>
            `<tr><td><bdi dir="ltr">${esc(entry.t)}</bdi></td><td>${esc(entry.op)}</td><td>${esc(entry.u)}</td></tr>`,
        )
        .join('');

    show('details');
  }

  const actions = {
    home: openHome,
    'back-to-list': () => {
      if (activePlatform) openPlatform(activePlatform);
      else openHome();
    },
    details: openDetails,
    edit: (id) => openEdit(id),
    delete: (id) => del(id),
    print: () => window.print(),
    'preview-detail-media': () => {
      const m = S.get(cur);
      setModalMedia(m && m.mediaUrl ? { url: m.mediaUrl, isVideo: m.isVideo, name: m.file } : null);
    },
  };

  document.addEventListener(
    'click',
    (e) => {
      const btnPlat = e.target.closest('[data-open-platform]');
      if (btnPlat) {
        openPlatform(btnPlat.dataset.openPlatform);
        return;
      }
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const id = +b.dataset.id || cur;
      if (actions[b.dataset.a]) actions[b.dataset.a](id);
    },
    true,
  );

  // ربط أزرار "نشر جديد" مباشرة بدالة openAdd لضمان الاستجابة
  if ($('btnShowAdd')) $('btnShowAdd').addEventListener('click', openAdd);
  if ($('btnShowAddPlatform')) $('btnShowAddPlatform').addEventListener('click', openAdd);

  function bindForm(p) {
    $(p + 'NewsForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(p)) return;

      const old = p === 'edit' ? S.get(cur) : null;
      const dateVal = $(p + 'Date').value;
      const timeVal = $(p + 'Time').value;
      const future = isFutureSchedule(dateVal, timeVal);
      const defaultState = future ? 'scheduled' : 'success';

      const pickedMedia =
        p === 'add'
          ? currentAddMedia
          : currentEditMedia ||
            (removeMedia
              ? null
              : old && old.mediaUrl
                ? { url: old.mediaUrl, isVideo: old.isVideo, name: old.file }
                : null);

      const prevPlatforms = old ? old.platforms : [];
      const selectedKeys = getPl(p);

      const m = {
        id: old ? old.id : Math.max(0, ...S.keys()) + 1,
        title: $(p + 'Title').value.trim(),
        date: dateVal,
        time: timeVal,
        desc: $(p + 'Desc').value.trim(),
        type: pickedMedia ? (pickedMedia.isVideo ? 'فيديو' : 'صورة') : 'نصي',
        file: pickedMedia ? pickedMedia.name : '',
        mediaUrl: pickedMedia ? pickedMedia.url : '',
        isVideo: pickedMedia ? !!pickedMedia.isVideo : false,
        platforms: selectedKeys.map((k) => {
          const existing = prevPlatforms.find((x) => x.k === k);
          if (existing && !future && existing.st !== 'scheduled') return existing;
          return { k, st: defaultState };
        }),
      };

      S.set(m.id, m);
      addLog(m.id, old ? 'تعديل بيانات الخبر' : future ? 'إضافة وجدولة النشر' : 'إضافة ونشر');

      if (!activePlatform) {
        activePlatform = selectedKeys.length === 1 ? selectedKeys[0] : 'all';
      } else if (activePlatform !== 'all' && !selectedKeys.includes(activePlatform)) {
        activePlatform = selectedKeys[0];
      }

      syncAllViews();
      openPlatform(activePlatform);
      toast(
        'success',
        'تم بنجاح',
        old
          ? 'تم تحديث بيانات الخبر بنجاح'
          : future
            ? 'تمت إضافة الخبر وجدولته على المنصات المختارة'
            : 'تمت إضافة الخبر ونشره كسجل موحد على المنصات المختارة',
      );
    });
  }
  bindForm('add');
  bindForm('edit');

  // الاستماع للهاش لفتح نموذج النشر عند الضغط من القائمة الجانبية
  function checkHashRoute() {
    if (location.hash === '#add') {
      openAdd();
    } else if (location.hash === '' || location.hash === '#home') {
      openHome();
    }
  }
  window.addEventListener('hashchange', checkHashRoute);

  // تنفيذ الفحص عند تحميل الصفحة لأول مرة
  if (location.hash) {
    checkHashRoute();
  }

  function seedNews(item, initialLog) {
    S.set(item.id, item);
    L.set(item.id, [initialLog]);
  }

  seedNews(
    {
      id: 22,
      title: 'افتتاح مختبر المواد الذكي',
      date: '2026-02-03',
      time: '12:00',
      desc: 'افتتاح مختبر المواد الحديث التابع لأمانة العاصمة المقدسة لدعم جودة المشاريع البلدية.',
      type: 'صورة',
      file: 'lab.jpg',
      mediaUrl: '',
      isVideo: false,
      platforms: [
        { k: 'instagram', st: 'success' },
        { k: 'snapchat', st: 'error', err: 'Snapchat Error: صيغة الملف غير متوافقة مع أبعاد القصة.' },
      ],
    },
    { t: '2026-02-03 12:00:00', op: 'إضافة ونشر', u: CURRENT_USER },
  );

  seedNews(
    {
      id: 29,
      title: 'تغطية فعاليات ملتقى التحول الرقمي',
      date: '2026-02-20',
      time: '14:16',
      desc: 'استعراض أبرز المبادرات الرقمية والخدمات الذكية المقدمة لضيوف الرحمن وسكان مكة المكرمة.',
      type: 'صورة',
      file: 'forum-day3.jpg',
      mediaUrl: '',
      isVideo: false,
      platforms: [
        { k: 'x', st: 'success' },
        { k: 'facebook', st: 'success' },
        { k: 'linkedin', st: 'success' },
        { k: 'tiktok', st: 'success' },
      ],
    },
    { t: '2026-02-20 14:16:00', op: 'إضافة ونشر', u: CURRENT_USER },
  );

  seedNews(
    {
      id: 30,
      title: 'خطة الاستعدادات للموسم القادم',
      date: '2026-12-15',
      time: '10:00',
      desc: 'جدولة الحملة التوعوية الشاملة لاستعدادات الفرق الميدانية والخدمات البلدية.',
      type: 'فيديو',
      file: 'season-prep.mp4',
      mediaUrl: '',
      isVideo: true,
      platforms: [
        { k: 'instagram', st: 'scheduled' },
        { k: 'linkedin', st: 'scheduled' },
        { k: 'x', st: 'scheduled' },
        { k: 'tiktok', st: 'scheduled' },
      ],
    },
    { t: '2026-11-18 09:30:00', op: 'إضافة وجدولة النشر', u: CURRENT_USER },
  );

  renderPlatformsHome();
});
