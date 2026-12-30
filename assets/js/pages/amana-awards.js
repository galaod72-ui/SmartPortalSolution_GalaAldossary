/* بيانات تجريبية: استبدلها ببيانات النظام */
var ROWS = [
  {
    id: 9,
    created: '1444-11-17 12:24:34',
    title: 'منجز تجريبي أول',
    desc: 'وصف تجريبي للمنجز الأول',
    date: '1435-08-25',
    img: true,
    order: 4,
    status: 'مفعل',
  },
  {
    id: 8,
    created: '1444-11-17 12:20:10',
    title: 'منجز تجريبي ثانٍ',
    desc: 'وصف تجريبي للمنجز الثاني',
    date: '1436-12-21',
    img: true,
    order: 3,
    status: 'معطل',
  },
];
document.addEventListener('DOMContentLoaded', function () {
  var $ = function (id) {
      return document.getElementById(id);
    },
    tb = $('tb'),
    current,
    TITLE = 'جوائز ومنجزات الأمانة';
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  var TPL = '../assets/img/card_img.webp',
    viewer = null;
  function src(r) {
    return r.src || TPL;
  }
  function pic(r) {
    return r.img
      ? '<img class="cp-news-thumb" src="' +
          esc(src(r)) +
          '" data-ipv-full="' +
          esc(src(r)) +
          '" alt="' +
          esc(r.title) +
          '">'
      : '-';
  }
  function card(r) {
    return r.img
      ? '<div class="nds-ipv-image-card"><img class="nds-ipv-thumbnail" src="' +
          esc(src(r)) +
          '" data-ipv-full="' +
          esc(src(r)) +
          '" alt="' +
          esc(r.title) +
          '"></div>'
      : '-';
  }

  function ipvOpen(el) {
    if (!(window.NDS && NDS.Ipv)) return;
    viewer = viewer || NDS.Ipv.create();
    viewer.open(el);
  }
  function preview(box, url) {
    var c = box.querySelector('.nds-ipv-image-card'),
      i = c.querySelector('img');
    box.querySelectorAll('.f-view, .f-rem').forEach(function (x) {
      x.hidden = !url;
    });
    c.hidden = !url;
    if (url) {
      i.src = url;
      i.setAttribute('data-ipv-full', url);
      ipvRefresh();
    } else {
      i.removeAttribute('src');
      i.removeAttribute('data-ipv-full');
    }
  }
  function act(cls, ic, text) {
    return (
      '<button type="button" class="nds-btn nds-subtle nds-dropmenu-item ' +
      cls +
      '">' +
      icon(ic) +
      '<span class="nds-label">' +
      text +
      '</span></button>'
    );
  }
  function render() {
    tb.innerHTML = ROWS.map(function (r) {
      return (
        '<tr class="nds-page-item" data-id="' +
        r.id +
        '"><td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>' +
        '<td>' +
        r.id +
        '</td><td>' +
        esc(r.title) +
        '</td><td>' +
        esc(r.date) +
        '</td><td>' +
        pic(r) +
        '</td><td>' +
        esc(r.order) +
        '</td><td><span class="nds-tag nds-sm" data-status="' +
        (r.status === 'مفعل' ? 'success' : 'error') +
        '"><span class="nds-label">' +
        esc(r.status) +
        '</span></span></td>' +
        '<td class="actions-column"><div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;"><button type="button" class="nds-btn nds-subtle nds-md nds-icon-only " title="عرض التفاصيل" aria-label="عرض التفاصيل" data-sub-toggle aria-controls="sub-' +
        r.id +
        '" aria-expanded="false">' +
        icon('list-view') +
        '</button>' +
        '<div class="nds-dropmenu" data-portal><button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger" title="الإجراءات" aria-label="إجراءات السجل">' +
        icon('more-vertical') +
        '</button><div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">' +
        act('a-edit', 'edit-02', 'تعديل') +
        '<hr class="nds-divider">' +
        act('nds-destructive a-del', 'delete-02', 'حذف') +
        '</div></div></div></div></td></tr>' +
        '<tr id="sub-' +
        r.id +
        '" class="nds-sub" hidden><td colspan="8"><div class="nds-toolbar"><div class="nds-bar-start"><span class="nds-bar-text">تفاصيل السجل: ' +
        esc(r.title) +
        '</span></div><div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white a-more"><span class="nds-label">عرض المزيد</span></button></div></div><table class="nds-table nds-compact"><thead><tr><th>الرقم المميز</th><th>المنجز</th><th>تاريخ الاضافة</th></tr></thead><tbody><tr><td>' +
        r.id +
        '</td><td>' +
        esc(r.desc) +
        '</td><td>' +
        esc(r.created) +
        '</td></tr></tbody></table></td></tr>'
      );
    }).join('');
    tb.querySelectorAll('tr.nds-page-item').forEach(function (tr) {
      var r = ROWS.filter(function (x) {
        return x.id == tr.dataset.id;
      })[0];
      tb.querySelector('#sub-' + r.id + ' .a-more').onclick = function () {
        current = r;
        details();
      };
      tr.querySelector('.a-edit').onclick = function () {
        current = r;
        edit();
      };
      tr.querySelector('.a-del').onclick = function () {
        remove([r]);
      };
    });
    if (window.NDS && NDS.Init) NDS.Init.refresh(tb);
    ipvRefresh();
  }
  function show(name, title) {
    ['list', 'add', 'edit', 'det'].forEach(function (k) {
      $(k + 'Section').hidden = k !== name;
    });
    $('listActions').hidden = name !== 'list';
    $('detActions').hidden = name !== 'det';
    $('pTitle').textContent = title;
    $('crumb').innerHTML =
      '<li><a href="main.html">الرئيسية</a></li>' +
      (name === 'list' ? '' : '<li><a href="#" class="btn-crumb">' + TITLE + '</a></li>') +
      '<li class="nds-truncate" aria-current="page">' +
      title +
      '</li>';
    window.scrollTo(0, 0);
  }
  function list() {
    render();
    show('list', TITLE);
  }
  function details() {
    var r = current;
    $('dl').innerHTML = [
      ['id', 'الرقم المميز', r.id],
      ['calendar-03', 'تاريخ الاضافة', r.created],
      ['file-02', 'عنوان المنجز', r.title],
      ['file-02', 'المنجز', r.desc],
      ['calendar-03', 'تاريخ الحصول على المنجز', r.date],
      ['image-01', 'الصورة الرئيسية', card(r), true],
      ['sorting-05', 'الترتيب', r.order],
      ['checkmark-circle-02', 'الحالة', r.status],
    ]
      .map(function (f) {
        return (
          '<div class="nds-definition-item"><dt>' +
          icon(f[0]) +
          '<span class="nds-label">' +
          f[1] +
          '</span></dt><dd>' +
          (f[3] ? f[2] : esc(f[2])) +
          '</dd></div>'
        );
      })
      .join('');
    $('logDate').textContent = r.created;
    $('logOp').textContent = r.log || 'إضافة في ' + r.created;
    $('logUser').textContent = 'مستخدم تجريبي';
    show('det', 'تفاصيل المنجز');
    ipvRefresh();
  }
  function resizeDesc(el) {
    if (!el) return;
    var neighbor = el.closest('.cp-row2').querySelector('.nds-input');
    var base = neighbor ? Math.ceil(neighbor.getBoundingClientRect().height) : 40;
    el.style.height = Math.max(40, base) + 'px';
    el.style.height = Math.max(40, base, el.scrollHeight) + 'px';
  }
  ['add_desc', 'edit_desc'].forEach(function (id) {
    $(id).addEventListener('input', function () {
      resizeDesc(this);
    });
  });
  function upload(form) {
    return form.querySelector('.nds-file-upload');
  }
  function reset(form) {
    form.reset();
    var box = upload(form);
    box.dataset.existing = '';
    preview(box, '');
    form.elements.status.dispatchEvent(new Event('change', { bubbles: true }));
    form.querySelectorAll('.nds-form-container').forEach(function (b) {
      if (window.NDS && NDS.Forms) NDS.Forms.setStatus({ element: b, status: '', message: '' });
    });
  }
  function edit() {
    var f = $('editForm');
    reset(f);
    ['title', 'desc', 'date', 'order', 'status'].forEach(function (k) {
      var el = f.elements[k];
      el.value = current[k];
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    upload(f).dataset.existing = current.img ? '1' : '';
    preview(upload(f), current.img ? src(current) : '');
    show('edit', 'تعديل المنجز');
  }
  function remove(rows) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل ترغب بحذف السجلات المحددة (' + rows.length + ')؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then(function (ok) {
      if (!ok) return;
      ROWS = ROWS.filter(function (r) {
        return rows.indexOf(r) < 0;
      });
      list();
      NdsAlert.toast('success', 'تم الحذف', 'تم الحذف بنجاح');
    });
  }
  ['add', 'edit'].forEach(function (mode) {
    var form = $(mode + 'Form'),
      box = upload(form),
      input = box.querySelector('.nds-file-input'),
      rem = box.querySelector('.f-rem');
    input.addEventListener('change', function () {
      var f = input.files[0];
      if (!f || !/\.(png|jpe?g)$/i.test(f.name)) return preview(box, '');
      var fr = new FileReader();
      fr.onload = function () {
        preview(box, fr.result);
      };
      fr.readAsDataURL(f);
    });
    rem.onclick = function () {
      input.value = '';
      box.dataset.existing = '';
      preview(box, '');
    };
    box.querySelector('.f-view').onclick = function () {
      ipvOpen(box.querySelector('.nds-ipv-thumbnail'));
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {},
        bad = false,
        file = input.files[0];
      function mark(el, ok, msg) {
        if (!ok) bad = true;
        if (window.NDS && NDS.Forms)
          NDS.Forms.setStatus({
            element: el.closest('.nds-form-container'),
            status: ok ? '' : 'error',
            message: ok ? '' : msg,
          });
      }
      ['title', 'desc', 'date', 'order', 'status'].forEach(function (k) {
        var el = form.elements[k];
        data[k] = el.value.trim();
        mark(
          el,
          k === 'date' ? /^1[34]\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|30)$/.test(data[k]) : !!data[k],
          k === 'date' && data[k] ? 'صيغة التاريخ: 1448-01-01' : 'هذا الحقل إلزامي',
        );
      });
      var fileOk = file ? /\.(png|jpe?g)$/i.test(file.name) && file.size <= 5242880 : box.dataset.existing === '1';
      mark(input, fileOk, file ? 'الصورة غير مدعومة أو أكبر من 5 ميغا' : 'هذا الحقل إلزامي');
      if (bad) return NdsAlert.toast('error', 'تنبيه', 'يرجى مراجعة الحقول');
      data.img = true;
      if (file) data.src = box.querySelector('.nds-ipv-thumbnail').getAttribute('src');
      if (mode === 'add') {
        var p = {};
        new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { year: 'numeric', month: '2-digit', day: '2-digit' })
          .formatToParts(new Date())
          .forEach(function (x) {
            p[x.type] = x.value;
          });
        data.id =
          Math.max.apply(
            null,
            [0].concat(
              ROWS.map(function (r) {
                return r.id;
              }),
            ),
          ) + 1;
        data.created = p.year + '-' + p.month + '-' + p.day + ' ' + new Date().toTimeString().slice(0, 8);
        ROWS.unshift(data);
      } else Object.assign(current, data, { log: 'تم التعديل' });
      list();
      NdsAlert.toast('success', 'تم', mode === 'add' ? 'تمت إضافة المعلومات بنجاح' : 'تم تحديث المعلومات بنجاح');
    });
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('.btn-cancel-action, .btn-crumb')) {
      e.preventDefault();
      list();
    }
    // Image thumbnails are handled by the native NDS.Ipv click handler.
    // Avoid opening the same preview twice and leaving a backdrop behind.
  });
  $('btnAdd').onclick = function () {
    reset($('addForm'));
    show('add', 'إضافة منجز جديد');
    resizeDesc($('add_desc'));
  };
  $('dEdit').onclick = edit;
  $('dDel').onclick = function () {
    remove([current]);
  };
  $('dPrint').onclick = function () {
    window.print();
  };
  $('bulk-delete').onclick = function () {
    var ids = Array.prototype.map.call(tb.querySelectorAll('.nds-check:checked'), function (c) {
      return c.closest('tr').dataset.id;
    });
    if (ids.length)
      remove(
        ROWS.filter(function (r) {
          return ids.indexOf(String(r.id)) > -1;
        }),
      );
  };
  list();
});
