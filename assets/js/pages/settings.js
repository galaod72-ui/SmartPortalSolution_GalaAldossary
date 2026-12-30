document.addEventListener('DOMContentLoaded', function () {
  const $ = (i) => document.getElementById(i);
  const esc = (t) =>
    String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  let D = {
    status: 'يعمل',
    name: 'معالي الأمين',
    office: '0125550000',
    support: '920000000',
    reason: '',
    bio: '',
    edu: '',
    exp: '',
    avatar: '',
  };

  let removeImg = false;
  let currentEditFileUrl = '';
  function openPhoto() {
    const activeUrl = currentEditFileUrl || D.avatar;
    if (activeUrl) {
      $('imgDialogBody').innerHTML = `<img src="${esc(activeUrl)}" alt="">`;
      $('imgDialog').showModal();
    }
  }

  function updateImageControls() {
    const hasImg = !!(currentEditFileUrl || (!removeImg && D.avatar));
    $('btnEditViewPhoto').style.display = hasImg ? 'inline-flex' : 'none';
    $('btnEditRemovePhoto').style.display = hasImg ? 'inline-flex' : 'none';
  }

  $('editAdminPhoto').addEventListener('change', function () {
    const file = this.files[0];
    if (file) {
      readImg(file).then((url) => {
        currentEditFileUrl = url;
        removeImg = false;
        updateImageControls();
      });
    }
  });

  $('btnEditViewPhoto').addEventListener('click', openPhoto);
  $('btnEditRemovePhoto').addEventListener('click', function () {
    $('editAdminPhoto').value = '';
    currentEditFileUrl = '';
    removeImg = true;
    updateImageControls();
  });

  function renderView() {
    $('viewSiteStatus').innerHTML =
      `<span class="nds-tag nds-sm" data-status="${D.status === 'يعمل' ? 'success' : 'error'}"><span class="nds-label">${esc(D.status)}</span></span>`;
    $('viewAdminName').textContent = D.name;
    $('viewOfficePhone').textContent = D.office;
    $('viewSupportPhone').textContent = D.support;
    $('viewStopReason').textContent = D.reason || '-';
    $('viewBio').textContent = D.bio || '-';
    $('viewEdu').textContent = D.edu || '-';
    $('viewExp').textContent = D.exp || '-';
    $('viewPhoto').innerHTML = D.avatar
      ? '<button type="button" class="nds-btn nds-subtle nds-md nds-icon-only" id="btnViewPhoto" aria-label="عرض الصورة" title="عرض الصورة"><i class="hgi hgi-stroke hgi-eye"></i></button>'
      : 'لا توجد صورة';
    const b = $('btnViewPhoto');
    if (b)
      b.addEventListener('click', function () {
        $('imgDialogBody').innerHTML = `<img src="${esc(D.avatar)}" alt="">`;
        $('imgDialog').showModal();
      });
  }
  $('imgClose').addEventListener('click', () => $('imgDialog').close());
  $('imgDialog').addEventListener('click', function (e) {
    if (e.target === this) this.close();
  });

  const settingsViewSection = $('settingsViewSection');
  const settingsEditSection = $('settingsEditSection');
  const btnCancelEdit = $('btnCancelEdit');
  const settingsEditForm = $('settingsEditForm');
  const pageTitle = $('pageHeaderTitle');
  const pageSubtitle = $('pageSubtitle');
  const topActionsGroup = $('topActionsGroup');
  const errBox = $('editSettingsErrorAlert');

  function renderBreadcrumb(current) {
    var h = '<li><a href="main.html">الرئيسية</a></li>';
    if (!current) h += '<li class="nds-truncate" aria-current="page">إعدادات الموقع</li>';
    else
      h +=
        '<li><a href="settings.html" data-crumb-list>إعدادات الموقع</a></li><li class="nds-truncate" aria-current="page">' +
        esc(current) +
        '</li>';
    $('pageBreadcrumb').innerHTML = h;
  }
  $('pageBreadcrumb').addEventListener('click', function (e) {
    if (e.target.closest('[data-crumb-list]')) {
      e.preventDefault();
      showViewSettings();
    }
  });

  function showEditSettings() {
    settingsEditForm.reset();

    const statusField = $('custom-select-site-status').closest('.nds-form-control');
    if (window.NDS && window.NDS.CustomSelect) {
      window.NDS.CustomSelect.setValue(statusField, D.status);
    } else {
      $('custom-select-site-status').value = D.status;
      $('editSiteStatusValue').value = D.status;
    }

    $('editAdminName').value = D.name;
    $('editOfficePhone').value = D.office;
    $('editSupportPhone').value = D.support;
    $('editStopReason').value = D.reason;
    $('editAdminBio').value = D.bio;
    $('editAdminEducation').value = D.edu;
    $('editAdminExperience').value = D.exp;

    errBox.style.display = 'none';
    removeImg = false;
    currentEditFileUrl = '';
    updateImageControls();

    settingsViewSection.hidden = true;
    settingsEditSection.hidden = false;
    topActionsGroup.hidden = true;

    pageTitle.textContent = 'تعديل إعدادات الموقع';
    pageSubtitle.textContent = 'تحديث بيانات الموقع، معلومات ومستندات الأمين';
    renderBreadcrumb('تعديل الإعدادات');
  }

  function showViewSettings() {
    settingsEditSection.hidden = true;
    settingsViewSection.hidden = false;
    topActionsGroup.hidden = false;

    pageTitle.textContent = 'إعدادات الموقع';
    pageSubtitle.textContent = 'عرض إعدادات الموقع الأساسية وخيارات البوابة';
    renderBreadcrumb('');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }

  function syncSettingsHash() {
    if (location.hash === '#edit') showEditSettings();
    else showViewSettings();
  }

  $('btnGoToEdit').addEventListener('click', function () {
    location.hash = 'edit';
  });
  btnCancelEdit.addEventListener('click', showViewSettings);
  document.querySelectorAll('.btn-cancel-action').forEach((b) => b.addEventListener('click', showViewSettings));
  window.addEventListener('hashchange', syncSettingsHash);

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

  settingsEditForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const siteStatusVal = $('editSiteStatusValue').value || $('custom-select-site-status').value;
    const name = $('editAdminName').value.trim();
    const office = $('editOfficePhone').value.trim();
    const support = $('editSupportPhone').value.trim();
    const file = $('editAdminPhoto').files[0];

    const fail = (t) => {
      errBox.style.display = 'block';
      $('editSettingsErrorText').textContent = t;
    };
    if (!name || !office || !support || !siteStatusVal)
      return fail('يرجى تعبئة كافة الحقول المطلوب تعبئتها بشكل صحيح.');
    if (file && (!/\.(png|jpe?g|heic)$/i.test(file.name) || file.size > 3 * 1024 * 1024))
      return fail('الصورة غير مدعومة: الصيغ المسموحة PNG وJPG وJPEG وHEIC وبحد أقصى 3 ميغا.');

    readImg(file).then((img) => {
      const finalImg = img || (removeImg ? '' : currentEditFileUrl || D.avatar);
      D = {
        status: siteStatusVal,
        name,
        office,
        support,
        reason: $('editStopReason').value.trim(),
        bio: $('editAdminBio').value.trim(),
        edu: $('editAdminEducation').value.trim(),
        exp: $('editAdminExperience').value.trim(),
        avatar: finalImg,
      };
      renderView();
      showViewSettings();
      toast('success', 'تم بنجاح', 'تم حفظ وتحديث إعدادات الموقع بنجاح');
    });
  });

  renderView();
  if (location.hash === '#edit') showEditSettings();
});
