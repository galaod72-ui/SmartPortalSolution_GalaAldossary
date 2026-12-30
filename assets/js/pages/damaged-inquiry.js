document.addEventListener('DOMContentLoaded', function () {
  const $ = (i) => document.getElementById(i);
  const esc = (t) =>
    String(t == null ? '' : t).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const tb = $('tbody'),
    DB = new Map(),
    title = 'خدمة استعلام تالف';
  let cur = null,
    nextId = 1999;
  const toast = (t, a, b) => NdsAlert.toast(t, a, b);
  const icon = (n) => `<i class="hgi hgi-stroke hgi-${n}" aria-hidden="true"></i>`;
  const ltr = (v) => `<bdi dir="ltr">${esc(v)}</bdi>`;
  const F = { record: 'fr', type: 'ft', plate: 'fp', chassis: 'fc', color: 'fo', muni: 'fm', pulled: 'fd' };
  const HEAD = [
    'الرقم',
    'تاريخ ووقت الاضافة',
    'رقم المحضر',
    'نوع الهيكل',
    'رقم اللوحة',
    'رقم الهيكل',
    'اللون',
    'البلدية',
    'تاريخ السحب',
  ];
  const vals = (m) => [m.id, m.added, m.record, m.type, m.plate, m.chassis, m.color, m.muni, m.pulled];
  const log = (op) => ({ t: new Date().toLocaleString('en-GB'), op, u: 'test1' });

  function rows(m) {
    const tr = document.createElement('tr');
    tr.className = 'nds-page-item';
    tr.dataset.id = m.id;
    tr.innerHTML = `<td data-sort-value="${m.id}">${m.id}</td><td data-sort-value="${m.added}">${ltr(m.added)}</td><td>${esc(m.record)}</td><td>${esc(m.type)}</td><td>${esc(m.plate)}</td><td>${ltr(m.chassis)}</td>
      <td class="actions-column"><div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">
      <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only" title="عرض مختصر" aria-label="عرض مختصر" data-sub-toggle aria-controls="detail-${m.id}" aria-expanded="false">${icon('list-view')}</button>
      <div class="nds-dropmenu" data-portal><button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger" aria-label="إجراءات السجل">${icon('more-vertical')}</button>
      <div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">
      <button type="button" class="nds-btn nds-subtle nds-dropmenu-item" data-a="edit" data-id="${m.id}">${icon('edit-02')}<span class="nds-label">تعديل</span></button><hr class="nds-divider">
      <button type="button" class="nds-btn nds-subtle nds-dropmenu-item nds-destructive" data-a="delete" data-id="${m.id}">${icon('delete-02')}<span class="nds-label">حذف</span></button></div></div></div></div></td>`;
    const s = document.createElement('tr');
    s.id = 'detail-' + m.id;
    s.className = 'nds-sub';
    s.hidden = true;
    s.innerHTML = `<td colspan="7"><div class="nds-toolbar"><div class="nds-bar-start"><span class="nds-bar-text">تفاصيل السيارة التالفة: ${m.id}</span></div><div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white" data-a="view" data-id="${m.id}"><span class="nds-label">عرض المزيد</span></button></div></div>
      <table class="nds-table nds-compact"><thead><tr><th>اللون</th><th>البلدية</th><th>تاريخ السحب</th></tr></thead><tbody><tr><td>${esc(m.color)}</td><td>${esc(m.muni)}</td><td>${ltr(m.pulled)}</td></tr></tbody></table></td>`;
    return [tr, s];
  }
  const refresh = () => {
    if (window.NDS && NDS.Init) NDS.Init.refresh(tb);
  };
  function render(m) {
    const [r, s] = rows(m),
      old = tb.querySelector(`tr[data-id="${m.id}"]`);
    if (old) {
      old.replaceWith(r);
      $('detail-' + m.id).replaceWith(s);
    } else tb.prepend(r, s);
    DB.set(m.id, m);
    refresh();
  }
  const pick = (id, v) => {
    $(id).value = v;
    $(id + '_v').value = v;
  };

  /* mode: list | view | add | edit */
  function show(mode, m) {
    cur = m ? m.id : null;
    const url = location.pathname + location.search;
    if (mode === 'add' && location.hash !== '#add') history.replaceState(null, '', url + '#add');
    else if (mode !== 'add' && location.hash === '#add') history.replaceState(null, '', url);
    const form = mode === 'add' || mode === 'edit';
    $('listSec').hidden = $('actList').hidden = mode !== 'list';
    $('viewSec').hidden = $('actView').hidden = mode !== 'view';
    $('formSec').hidden = !form;
    const name = {
      list: title,
      view: 'تفاصيل السيارة التالفة',
      add: 'إضافة سيارة تالفة',
      edit: 'تعديل السيارة التالفة',
    }[mode];
    $('pageTitle').textContent = name;
    $('pageSub').textContent = {
      list: 'عرض السيارات التالفة في جدول مع البحث والتقارير',
      view: 'بيانات السيارة وسجل العمليات',
      add: 'أدخل بيانات السيارة التالفة',
      edit: 'عدّل بيانات السيارة التالفة',
    }[mode];
    $('crumb').innerHTML =
      '<li><a href="main.html">الرئيسية</a></li>' +
      (mode === 'list'
        ? `<li aria-current="page">${title}</li>`
        : `<li><a href="#" data-a="list">${title}</a></li><li aria-current="page">${name}</li>`);
    if (form) {
      $('carForm').reset();
      if (m) {
        Object.entries(F).forEach(([k, id]) => {
          $(id).value = m[k];
        });
      }
      $('fm').dispatchEvent(new Event('change', { bubbles: true }));
      $('save').querySelector('.nds-label').textContent = m ? 'حفظ التعديلات' : 'إضافة المعلومات';
    }
    if (mode === 'view') {
      const ic = [
        'id',
        'calendar-03',
        'file-02',
        'car-01',
        'scratch-card',
        'scratch-card',
        'colors',
        'departement',
        'calendar-03',
      ];
      $('dl').innerHTML = vals(m)
        .map(
          (v, i) =>
            `<div class="nds-definition-item"><dt>${icon(ic[i])}<span class="nds-label">${i ? HEAD[i] : 'الرقم المميز'}</span></dt><dd>${[1, 5, 8].includes(i) ? ltr(v) : esc(v) || '-'}</dd></div>`,
        )
        .join('');
      const lg = m.ops[0] || {};
      $('logDate').textContent = lg.t || '-';
      $('logOp').textContent = lg.op || '-';
      $('logUser').textContent = lg.u || '-';
      if ($('auditLogToggle').getAttribute('aria-expanded') === 'true') $('auditLogToggle').click();
    }
    window.scrollTo(0, 0);
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a,
      m = DB.get(+b.dataset.id || cur);
    if (a === 'list') {
      e.preventDefault();
      show('list');
    }
    if (a === 'back') show(m ? 'view' : 'list', m);
    if (a === 'add') show('add');
    if (a === 'edit' || a === 'view') show(a, m);
    if (a === 'print') window.print();
    if (a === 'delete')
      NdsAlert.confirm({
        title: 'تأكيد الحذف',
        text: 'هل أنت متأكد من حذف السيارة ' + m.id + '؟',
        danger: true,
        icon: 'hgi-delete-02',
        confirmText: 'حذف',
        cancelText: 'إلغاء',
      }).then((ok) => {
        if (!ok) return;
        tb.querySelector(`tr[data-id="${m.id}"]`).remove();
        $('detail-' + m.id).remove();
        DB.delete(m.id);
        refresh();
        show('list');
        toast('success', 'تم بنجاح', 'تم الحذف بنجاح');
      });
  });
  $('save').addEventListener('click', () => {
    const d = {};
    Object.entries(F).forEach(([k, id]) => {
      d[k] = $(id).value.trim();
    });
    if (!d.record || !d.type || !d.plate || !d.chassis || !d.muni) {
      toast('error', 'تنبيه', 'أكمل الحقول الإلزامية.');
      return;
    }
    const old = DB.get(cur),
      now = new Date();
    const today = new Intl.DateTimeFormat('en-CA-u-ca-islamic-umalqura', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .format(now)
      .replace(/[^\d-]/g, '');
    const m = old
      ? Object.assign(old, d)
      : { id: nextId++, added: today + ' ' + now.toTimeString().slice(0, 8), ops: [], ...d };
    m.ops.unshift(log(old ? 'تعديل' : 'إضافة'));
    render(m);
    show('list');
    toast('success', 'تم بنجاح', old ? 'تم حفظ التعديلات' : 'تمت إضافة المعلومات');
  });
  function csv(list) {
    const data = [HEAD, ...list.map(vals)];
    const text =
      '\ufeff' +
      data
        .map((r) =>
          r
            .map(
              (v) =>
                '"' +
                String(v)
                  .replace(/^[=+\-@]/, "'$&")
                  .replace(/"/g, '""') +
                '"',
            )
            .join(','),
        )
        .join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    link.download = 'damaged-cars.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  }
  const filtered = () => {
    const v = (i) => $(i).value.trim();
    const af = v('af'),
      at = v('at'),
      df = v('df'),
      dt = v('dt');
    if ((af && at && at < af) || (df && dt && dt < df)) {
      toast('error', 'تنبيه', 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية أو مساوياً له.');
      return null;
    }
    const between = (x, from, to) => (!from || x >= from) && (!to || x.slice(0, to.length) <= to);
    return [...DB.values()].filter(
      (m) =>
        between(m.added, af, at) &&
        between(m.pulled, df, dt) &&
        (!v('rm') || m.muni === v('rm')) &&
        [
          ['rr', 'record'],
          ['rt', 'type'],
          ['rp', 'plate'],
          ['rc', 'chassis'],
          ['ro', 'color'],
        ].every(([i, k]) => String(m[k]).includes(v(i))),
    );
  };
  $('repXls').addEventListener('click', () => {
    const list = filtered();
    if (list) csv(list);
  });
  $('repPdf').addEventListener('click', () => {
    const list = filtered();
    if (!list) return;
    const w = window.open('', '_blank');
    if (!w) {
      toast('error', 'تعذر فتح التقرير', 'اسمح بالنوافذ المنبثقة ثم حاول مرة أخرى.');
      return;
    }
    const cells = list
      .map(
        (m) =>
          '<tr>' +
          vals(m)
            .map((c) => `<td>${esc(c)}</td>`)
            .join('') +
          '</tr>',
      )
      .join('');
    w.document.write(
      `<html dir="rtl" lang="ar"><meta charset="utf-8"><title>تقارير السيارات التالفة</title><style>body{font-family:sans-serif}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:6px}</style><h2>${title}</h2><table><tr>${HEAD.map((h) => `<th>${h}</th>`).join('')}</tr>${cells}</table></html>`,
    );
    w.document.close();
    w.focus();
    w.print();
  });
  $('repClear').addEventListener('click', () => {
    $('repForm').reset();
    pick('rm', '');
  });

  [
    [1997, '13:04:54', '2906', 'سيارة تجريبية 2', 'د هـ و 5678', 'TEST000002', 'أبيض', 'بلدية تجريبية', '1443-03-18'],
    [
      1998,
      '13:05:33',
      '2907',
      'سيارة تجريبية 1',
      'أ ب ج 1234',
      'TEST000001',
      'أسود',
      'بلدية العمرة الفرعية',
      '1443-03-19',
    ],
  ].forEach(([id, time, record, type, plate, chassis, color, muni, pulled]) =>
    render({ id, added: '1444-01-19 ' + time, record, type, plate, chassis, color, muni, pulled, ops: [] }),
  );
  const route = () => show(location.hash === '#add' ? 'add' : 'list');
  window.addEventListener('hashchange', route);
  route();
});
