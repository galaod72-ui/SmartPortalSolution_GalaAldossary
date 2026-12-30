/**
 * Sidebar component — القائمة الجانبية منظمة بالكامل وبشكل مختصر وأيقونات نظيفة.
 */
(function () {
  'use strict';

  var MENU = [
    { href: 'main.html', icon: 'home-01', label: 'الرئيسية' },
    {
      href: 'users.html',
      icon: 'user-group',
      label: 'المستخدمون',
      children: [
        { href: 'users.html', label: 'قائمة المستخدمين' },
        { href: 'users.html#add', label: 'إضافة مستخدم جديد' },
      ],
    },
    {
      href: 'former-mayors.html',
      icon: 'user-shield-02',
      label: 'الأمناء السابقون',
      children: [
        { href: 'former-mayors.html', label: 'قائمة الأمناء السابقين' },
        { href: 'former-mayors.html#add', label: 'إضافة أمين سابق' },
      ],
    },
    {
      href: 'undersecretaries.html',
      icon: 'user-multiple',
      label: 'وكلاء الأمين',
      children: [
        { href: 'undersecretaries.html', label: 'قائمة وكلاء الأمين' },
        { href: 'undersecretaries.html#add', label: 'إضافة وكيل أمين جديد' },
      ],
    },
    {
      href: 'slider.html',
      icon: 'computer',
      label: 'السلايدر',
      children: [
        { href: 'slider.html', label: 'السلايدرات المفعلة' },
        { href: 'slider.html#disabled', label: 'السلايدرات المعطلة' },
        { href: 'slider.html#add', label: 'إضافة سلايدر جديد' },
      ],
    },
    {
      href: 'sub-icons.html',
      icon: 'blush-brush-02',
      label: 'أيقونات فرعية',
      children: [
        { href: 'sub-icons.html', label: 'الايقونات المفعلة' },
        { href: 'sub-icons.html#disabled', label: 'الايقونات المعطلة' },
        { href: 'sub-icons.html#add', label: 'اضافة ايقونة فرعية جديدة' },
      ],
    },
    {
      href: 'news.html',
      icon: 'advertisiment',
      label: 'الأخبار',
      children: [
        { href: 'news.html', label: 'قائمة الأخبار' },
        { href: 'news.html#add', label: 'إضافة خبر جديد' },
      ],
    },
    {
      href: 'social-media.html',
      icon: 'share-01',
      label: 'السوشال ميديا',
      children: [
        { href: 'social-media.html', label: 'منصات التواصل الأجتماعي ' },
        { href: 'social-media.html#add', label: 'نشر خبر جديد' },
      ],
    },
    {
      href: 'services.html',
      icon: 'power-service',
      label: 'الخدمات',
      children: [
        { href: 'services.html#electronic', label: 'الخدمات الإلكترونية' },
        { href: 'services.html#external', label: 'الخدمات الخارجية' },
        { href: 'services.html#add', label: 'إضافة خدمة جديدة' },
      ],
    },
    {
      href: 'adv.html',
      icon: 'advertisiment',
      label: 'الإعلانات',
      children: [
        { href: 'adv.html', label: 'قائمة الإعلانات' },
        { href: 'adv.html#add', label: 'إضافة إعلان جديد' },
      ],
    },
    {
      href: 'media-library.html',
      icon: 'file-01',
      label: 'مكتبة الميديا',
      children: [
        { href: 'media-library.html', label: 'قائمة الميديا' },
        { href: 'media-library.html#add', label: 'إضافة ميديا جديدة' },
      ],
    },
    {
      href: 'events.html',
      icon: 'calendar-03',
      label: 'الفعاليات والمناسبات',
      children: [
        { href: 'events.html', label: 'قائمة الفعاليات' },
        { href: 'events.html#add', label: 'إضافة فعالية جديدة' },
      ],
    },
    {
      href: 'projects.html',
      icon: 'archive-02',
      label: 'المشاريع',
      children: [
        { href: 'projects.html', label: 'قائمة المشاريع' },
        { href: 'projects.html#add', label: 'إضافة مشروع جديد' },
      ],
    },
    { href: 'inquiries.html', icon: 'complaint', label: 'الاستفسارات والشكاوي' },
    {
      href: 'damaged-inquiry.html',
      icon: 'complaint',
      label: 'خدمة استعلام تالف',
      children: [
        { href: 'damaged-inquiry.html', label: 'قائمة السيارات التالفة' },
        { href: 'damaged-inquiry.html#add', label: 'إضافة سيارة تالفة' },
      ],
    },
    { href: 'visitor-logs.html', icon: 'login-02', label: 'سجلات الزوار' },
    {
      href: 'open-data.html',
      icon: 'database-sync',
      label: 'البيانات',
      children: [
        { href: 'open-data.html', label: 'البيانات المفتوحة' },
        { href: 'open-data-downloads.html', label: 'تحميلات البيانات المفتوحة' },
        { href: 'open-data.html#add', label: 'إضافة ملف بيانات' },
      ],
    },
    {
      href: 'short-links.html',
      icon: 'link-01',
      label: 'اختصار الروابط',
      children: [
        { href: 'short-links.html', label: 'قائمة الروابط المختصرة' },
        { href: 'short-links.html#add', label: 'إضافة رابط مختصر' },
      ],
    },
    { href: 'mowasah.html', icon: 'flag-02', label: 'مبادرة مواساة' },
    { href: 'medical-insurance.html', icon: 'shield-01', label: 'التأمين الطبي' },
    {
      href: 'file-center.html',
      icon: 'folder-01',
      label: 'مركز الملفات',
      children: [
        { href: 'file-center.html', label: 'قائمة الملفات' },
        { href: 'file-center.html#add', label: 'إضافة ملف جديد' },
      ],
    },
    {
      href: 'amana-awards.html',
      icon: 'award-01',
      label: 'جوائز الأمانة',
      children: [
        { href: 'amana-awards.html', label: 'قائمة المنجزات والجوائز' },
        { href: 'amana-awards.html#add', label: 'إضافة منجز جديد' },
      ],
    },
    {
      href: 'movables-platform.html',
      icon: 'package',
      label: 'منصة المنقولات',
      children: [
        { href: 'movables-platform.html', label: 'قائمة إعلانات المنقولات' },
        { href: 'movables-platform.html#add', label: 'إضافة إعلان جديد' },
      ],
    },
    {
      href: 'service-ratings.html',
      icon: 'star',
      label: 'تقييم الخدمات',
      children: [
        { href: 'service-ratings.html', label: 'قائمة التقييمات' },
        { href: 'service-ratings.html#add', label: 'إضافة تقييم جديد' },
      ],
    },
    {
      href: 'engineering-offices.html',
      icon: 'building-03',
      label: 'المكاتب الهندسية',
      children: [
        { href: 'engineering-offices.html', label: 'قائمة المكاتب الهندسية' },
        { href: 'engineering-offices.html#add', label: 'إضافة مكتب هندسي' },
      ],
    },
    {
      href: 'e-invoice.html',
      icon: 'invoice-01',
      label: 'الفاتورة الإلكترونية',
      children: [
        { href: 'e-invoice.html', label: 'قائمة الفواتير' },
        { href: 'e-invoice.html#add', label: 'إضافة فاتورة جديدة' },
      ],
    },
    {
      href: 'hajj-worker-permits.html',
      icon: 'id',
      label: 'تصاريح العاملين بالحج',
      children: [
        { href: 'hajj-worker-permits.html', label: 'قائمة التصاريح' },
        { href: 'hajj-worker-permits.html#add', label: 'إضافة تصريح جديد' },
      ],
    },
    {
      href: 'qiyas-dashboard.html',
      icon: 'chart-line-data-01',
      label: 'متابعة متطلبات قياس',
      children: [
        { href: 'qiyas-dashboard.html', label: 'لوحة المؤشرات' },
        { href: 'qiyas-departments.html', label: 'الإدارات المعنية' },
        { href: 'qiyas-requirements.html', label: 'المعايير والمتطلبات' },
        { href: 'qiyas-audit.html', label: 'الفحص والتدقيق' },
        { href: 'qiyas-approval.html', label: 'الاعتماد' },
      ],
    },
    { href: 'wasel-inquiry.html', icon: 'search-01', label: 'استعلام واصل' },
    { href: 'property-documents.html', icon: 'file-verified', label: 'المستندات الثبوتية للعقارات' },
    { href: 'baloot-event.html', icon: 'game-controller-03', label: 'فعالية البلوت' },
    {
      href: 'cleanliness-indicators.html',
      icon: 'clean',
      label: 'مؤشرات النظافة',
      children: [
        { href: 'cleanliness-indicators.html', label: 'سجلات المؤشرات' },
        { href: 'cleanliness-indicators.html#add', label: 'إضافة سجل' },
      ],
    },
    {
      href: 'app-slider.html',
      icon: 'smart-phone-01',
      label: 'سلايدر التطبيق',
      children: [
        { href: 'app-slider.html', label: 'قائمة السلايدرات' },
        { href: 'app-slider.html#add', label: 'إضافة سلايدر جديد' },
      ],
    },
    {
      href: 'survey-builder.html',
      icon: 'task-edit-01',
      label: 'منشئ الاستبيانات',
      children: [
        { href: 'survey-builder.html', label: 'قائمة الاستبيانات' },
        { href: 'survey-builder.html#add', label: 'إضافة استبيان جديد' },
      ],
    },
  ];

  var host = document.getElementById('appSidebar');
  if (!host) return;

  function key(s) {
    return String(s || '')
      .split('#')[0]
      .split('?')[0]
      .split('/')
      .pop()
      .replace(/\.html?$/i, '')
      .replace(/\/+$/, '')
      .trim()
      .toLowerCase();
  }

  function hashKey() {
    return decodeURIComponent(location.hash || '')
      .replace(/^#/, '')
      .trim()
      .toLowerCase();
  }

  function getCurrentFile() {
    var attr = host.getAttribute('data-active');
    if (attr && attr.trim()) return key(attr);
    var pathName = decodeURIComponent(location.pathname || '')
      .split('/')
      .pop();
    return key(pathName || 'main');
  }

  function findActiveItem() {
    var currentFile = getCurrentFile();
    var currentHash = hashKey();

    if (currentFile === 'settings') {
      return { parent: null, child: null, isSettings: true };
    }

    // أولوية 1: مطابقة دقيقة مع فرع (بما فيه الهاش إذا كان موجوداً)
    for (var i = 0; i < MENU.length; i++) {
      var children = MENU[i].children || [];
      var exactHashMatch = null;
      var fileMatch = null;

      for (var j = 0; j < children.length; j++) {
        var childHref = children[j].href;
        var childFile = key(childHref);
        var childHash = (childHref.split('#')[1] || '').trim().toLowerCase();

        if (childFile === currentFile) {
          if (!fileMatch && childHash === '') fileMatch = children[j];
          if (currentHash && childHash === currentHash) {
            exactHashMatch = children[j];
            break;
          }
        }
      }

      if (exactHashMatch) {
        return { parent: MENU[i], child: exactHashMatch };
      }
      if (fileMatch) {
        return { parent: MENU[i], child: fileMatch };
      }
      if (key(MENU[i].href) === currentFile) {
        return { parent: MENU[i], child: children[0] || null };
      }
    }

    return { parent: null, child: null, unmatched: true };
  }

  function icon(name) {
    return name ? '<i class="hgi hgi-stroke hgi-' + name + '" aria-hidden="true"></i>' : '';
  }

  function leaf(item, withIcon) {
    return (
      '<a class="nds-btn nds-subtle nds-oncolor nds-indicator" href="' +
      item.href +
      '">' +
      (withIcon ? icon(item.icon) : '') +
      '<span class="nds-label">' +
      item.label +
      '</span></a>'
    );
  }

  var items = MENU.map(function (item, i) {
    var divider =
      i > 0 ? '<li class="cp-menu-divider" aria-hidden="true"><hr class="nds-divider nds-oncolor nds-md"></li>' : '';

    if (!item.children) {
      return divider + '<li data-idx="' + i + '">' + leaf(item, true) + '</li>';
    }
    return (
      divider +
      '<li data-idx="' +
      i +
      '">' +
      '<button type="button" class="nds-btn nds-subtle nds-oncolor nds-indicator" aria-expanded="false">' +
      icon(item.icon) +
      '<span class="nds-label">' +
      item.label +
      '</span>' +
      '</button>' +
      '<ul>' +
      item.children
        .map(function (c, j) {
          return '<li data-child="' + i + '-' + j + '">' + leaf(c, false) + '</li>';
        })
        .join('') +
      '</ul>' +
      '</li>'
    );
  }).join('');

  function setActive(el, on) {
    var cur = (el.getAttribute('data-state') || '').split(/\s+/).filter(Boolean);
    var has = cur.indexOf('active') > -1;
    if (on === has) return;
    cur = on
      ? cur.concat('active')
      : cur.filter(function (t) {
          return t !== 'active';
        });
    if (cur.length) el.setAttribute('data-state', cur.join(' '));
    else el.removeAttribute('data-state');
  }
  function setCurrent(a, on) {
    if (on) {
      if (a.getAttribute('aria-current') !== 'page') a.setAttribute('aria-current', 'page');
    } else if (a.hasAttribute('aria-current')) a.removeAttribute('aria-current');
  }
  function setClass(el, on) {
    if (el.classList.contains('active') !== on) el.classList.toggle('active', on);
  }
  function setState(li, a, on) {
    setActive(li, on);
    if (a) {
      setActive(a, on);
      setCurrent(a, on);
      setClass(a, on);
    }
  }

  function apply() {
    var activeData = findActiveItem();
    var currentFile = getCurrentFile();

    MENU.forEach(function (item, i) {
      var li = host.querySelector('li[data-idx="' + i + '"]');
      if (!li) return;
      var isParentActive = !activeData.isSettings && !activeData.unmatched && item === activeData.parent;

      if (!item.children) {
        setState(li, li.querySelector(':scope > a'), isParentActive);
        return;
      }

      var pb = li.querySelector(':scope > button');
      pb.setAttribute('aria-expanded', isParentActive ? 'true' : 'false');

      setActive(li, isParentActive);
      setActive(pb, isParentActive);

      item.children.forEach(function (c, j) {
        var cli = li.querySelector('li[data-child="' + i + '-' + j + '"]');
        var isThisChildActive = isParentActive && c === activeData.child;
        setState(cli, cli.querySelector('a'), isThisChildActive);
      });
    });

    // تفعيل رابط إعدادات الموقع في الأسفل بشكل مستقل ودقيق دون تداخل مع الرئيسية
    var settingsLink = host.querySelector('.cp-side-settings-item a');
    if (settingsLink) {
      var settingsLi = settingsLink.closest('li');
      setState(settingsLi, settingsLink, currentFile === 'settings');
    }
  }

  var SCROLL_KEY = 'cp_sidebar_scroll_top';

  function getScrollContainer() {
    var candidates = [host.querySelector('.nds-drawer'), host.querySelector('.nds-drawer-list'), host];
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el && el.scrollHeight > el.clientHeight) {
        return el;
      }
    }
    return host.querySelector('.nds-drawer') || host;
  }

  function saveSidebarScroll() {
    var scroller = getScrollContainer();
    if (!scroller) return;
    try {
      sessionStorage.setItem(SCROLL_KEY, String(scroller.scrollTop || 0));
    } catch (e) {}
  }

  function restoreSidebarScroll() {
    var saved;
    try {
      saved = sessionStorage.getItem(SCROLL_KEY);
    } catch (e) {}
    if (saved === null) return;

    var topVal = parseInt(saved, 10);
    if (isNaN(topVal)) return;

    requestAnimationFrame(function () {
      var scroller = getScrollContainer();
      if (scroller) {
        scroller.scrollTop = topVal;
      }
    });
  }

  // حفظ الموضع عند الضغط على أي رابط داخل السايدبار أو إغلاق/تحديث الصفحة
  host.addEventListener('click', function (e) {
    var link = e.target.closest('a[href]');
    if (link) {
      saveSidebarScroll();
    }
  });
  window.addEventListener('pagehide', saveSidebarScroll);

  host.innerHTML =
    '<button class="nds-sidemenu-toggle nds-btn nds-peek" aria-label="القائمة الجانبية" hidden>' +
    '<i class="nds-icon nds-hgi-menu-02" aria-hidden="true"></i>' +
    '<span class="nds-label nds-truncate">القائمة</span>' +
    '</button>' +
    '<button type="button" class="nds-btn nds-subtle nds-oncolor nds-icon-only nds-circle cp-menu-close" aria-label="إغلاق القائمة" ' +
    'onclick="var t=document.querySelector(\'.nds-sidemenu-toggle\'); if(t) t.click();">' +
    '<i class="nds-icon nds-hgi-cancel-01" aria-hidden="true"></i>' +
    '</button>' +
    '<a class="cp-side-logo" href="main.html">' +
    '<img src="../system-shell/logo-white.webp" alt="أمانة العاصمة المقدسة" width="200" height="37" fetchpriority="high" decoding="sync">' +
    '</a>' +
    '<nav class="nds-drawer nds-oncolor">' +
    '<ul class="nds-drawer-list">' +
    items +
    '</ul>' +
    '</nav>' +
    '<div class="cp-side-user">' +
    '<div class="cp-side-user-info">' +
    '<div class="nds-avatar nds-md"><i class="nds-icon nds-icon-avatar" aria-hidden="true"></i></div>' +
    '<div class="cp-side-user-text">' +
    '<span class="cp-side-user-name">اسم المستخدم</span>' +
    '<span class="cp-side-user-sub">اليوم : <span class="cp-hijri"></span></span>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<nav class="nds-drawer nds-oncolor cp-side-help" aria-label="الحساب والمساعدة">' +
    '<ul class="nds-drawer-list">' +
    '<li class="cp-side-logout-item">' +
    '<button type="button" class="nds-btn nds-subtle nds-oncolor nds-indicator">' +
    '<i class="hgi hgi-stroke hgi-logout-01" aria-hidden="true"></i>' +
    '<span class="nds-label">تسجيل الخروج</span>' +
    '</button>' +
    '</li>' +
    '<li>' +
    '<a class="nds-btn nds-subtle nds-oncolor nds-indicator" href="guidline.html">' +
    '<i class="hgi hgi-stroke hgi-help-circle" aria-hidden="true"></i>' +
    '<span class="nds-label">دليل الاستخدام</span>' +
    '</a>' +
    '</li>' +
    '<li class="cp-side-settings-item">' +
    '<a class="nds-btn nds-subtle nds-oncolor nds-indicator" href="settings.html">' +
    '<i class="hgi hgi-stroke hgi-settings-01" aria-hidden="true"></i>' +
    '<span class="nds-label">إعدادات الموقع</span>' +
    '</a>' +
    '</li>' +
    '</ul>' +
    '</nav>';

  apply();
  restoreSidebarScroll();

  window.addEventListener('hashchange', apply);
  window.addEventListener('popstate', apply);
  window.addEventListener('pageshow', apply);
  window.updateSidebarActive = apply;

  var originalPushState = history.pushState;
  history.pushState = function () {
    originalPushState.apply(this, arguments);
    setTimeout(apply, 50);
  };
  var originalReplaceState = history.replaceState;
  history.replaceState = function () {
    originalReplaceState.apply(this, arguments);
    setTimeout(apply, 50);
  };
})();
/* فتح صفحة الإضافة الفرعية (#add) في الصفحات التي لا تعالج الرابط بنفسها */
(function () {
  var first = location.hash;
  function openSubPage(e) {
    if ((e && e.type === 'load' ? first : location.hash) !== '#add') return;
    setTimeout(function () {
      var btn = Array.prototype.find.call(
        document.querySelectorAll('#btnAdd, #btnShowAdd, main .cp-page-head button'),
        function (b) {
          var t = b.textContent.trim();
          return b.offsetParent && b.type !== 'submit' && /^(إضافة|اضافة)/.test(t) && t.indexOf('إكسل') < 0;
        },
      );
      if (!btn) return;
      btn.click();
      history.replaceState(null, '', '#add');
      if (window.updateSidebarActive) window.updateSidebarActive();
    }, 50);
  }
  window.addEventListener('load', openSubPage);
  window.addEventListener('hashchange', openSubPage);
})();
