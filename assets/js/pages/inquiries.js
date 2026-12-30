document.addEventListener('DOMContentLoaded', function () {
  const $ = (i) => document.getElementById(i);
  const esc = (t) =>
    String(t == null ? '' : t).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const tb = $('tbody'),
    DB = new Map(),
    title = 'الاستفسارات والشكاوي';
  const sub = 'عرض جميع الاستفسارات والشكاوى الواردة في جدول مع البحث والتصدير';
  let cur = null;
  const toast = (t, a, b) => NdsAlert.toast(t, a, b);
  const tagColor = { جديد: 'info', مقروءة: 'success', 'قيد المعالجة': 'warning', منتهية: 'success' };
  const tag = (v) =>
    `<span class="nds-tag nds-sm nds-${tagColor[v] || 'neutral'}"><span class="nds-label">${esc(v)}</span></span>`;
  const when = (m) => `<bdi dir="ltr">${m.date} ${m.time}</bdi>`;
  const icon = (n) => `<i class="hgi hgi-stroke hgi-${n}" aria-hidden="true"></i>`;

  /* بيانات تجريبية: تُستبدل ببيانات الخادم. المرفقات: قائمة {type, url} */
  const seed = [
    [13634, '20:08:53', 'شكوى', 'جديد', 'جديد', 'jpg jpg jpg'],
    [13627, '15:12:30', 'طلب', 'مقروءة', 'قيد المعالجة', 'pdf pdf pdf pdf'],
  ].map(([id, time, kind, read, state, f]) => ({
    id,
    date: '1448-06-26',
    time,
    kind,
    read,
    state,
    source: 'esrvc',
    device: 'esrvc',
    name: 'اسم المرسل',
    email: 'sender@example.com',
    mobile: '05XXXXXXXX',
    message: 'نص الرسالة',
    notes: '',
    log: [],
    ops: [],
    files: f ? f.split(' ').map((type) => ({ type, url: '' })) : [],
  }));

  const fileLinks = (m) =>
    m.files
      .map(
        (f, i) =>
          `<div>مرفق ${i + 1}: <a class="nds-link" data-file="${i}" href="${esc(f.url || '#')}" target="_blank" rel="noopener">${icon('file-02')} فتح المرفق (${f.type})</a></div>`,
      )
      .join('') || 'لا توجد مرفقات';

  function rows(m) {
    const tr = document.createElement('tr');
    tr.className = 'nds-page-item';
    tr.dataset.id = m.id;
    tr.innerHTML = `<td data-sort-value="${m.id}">${m.id}</td><td data-sort-value="${m.date} ${m.time}">${when(m)}</td><td>${m.kind}<br><small>${m.source}</small></td><td>${esc(m.name)}</td><td>${tag(m.read)}</td><td>${tag(m.state)}</td>
      <td class="actions-column"><div class="nds-flex cp-row-actions" style="--gap: var(--spacing-xs); --align: center;">
      <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only" title="عرض مختصر" aria-label="عرض مختصر" data-sub-toggle aria-controls="detail-${m.id}" aria-expanded="false">${icon('list-view')}</button>
      <div class="nds-dropmenu" data-portal><button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger" aria-label="إجراءات السجل">${icon('more-vertical')}</button>
      <div class="nds-dropmenu-menu nds-record-menu" hidden><div class="nds-dropmenu-scroll">
      <button type="button" class="nds-btn nds-subtle nds-dropmenu-item" data-a="act" data-id="${m.id}" data-modal-target="modal-act">${icon('edit-02')}<span class="nds-label">إجراء</span></button><hr class="nds-divider">
      <button type="button" class="nds-btn nds-subtle nds-dropmenu-item nds-destructive" data-a="delete" data-id="${m.id}">${icon('delete-02')}<span class="nds-label">حذف</span></button></div></div></div></div></td>`;
    const s = document.createElement('tr');
    s.id = 'detail-' + m.id;
    s.className = 'nds-sub';
    s.hidden = true;
    s.innerHTML = `<td colspan="7"><div class="nds-toolbar"><div class="nds-bar-start"><span class="nds-bar-text">تفاصيل الرسالة: ${m.id}</span></div><div class="nds-bar-end"><button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white" data-a="view" data-id="${m.id}"><span class="nds-label">عرض المزيد</span></button></div></div>
      <table class="nds-table nds-compact"><thead><tr><th>مصدر البلاغ</th><th>جوال المرسل</th><th>نص الرسالة</th><th>عدد المرفقات</th></tr></thead><tbody><tr><td>${m.source}</td><td>${esc(m.mobile)}</td><td>${esc(m.message.slice(0, 60))}</td><td>${m.files.length}</td></tr></tbody></table></td>`;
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
    } else tb.append(r, s);
    DB.set(m.id, m);
    refresh();
  }
  function show(m) {
    cur = m ? m.id : null;
    $('listSec').hidden = $('actList').hidden = !!m;
    $('viewSec').hidden = $('actView').hidden = !m;
    $('pageTitle').textContent = m ? 'تفاصيل الرسالة' : title;
    $('pageSub').textContent = m ? 'تفاصيل الرسالة وبيانات المرسل' : sub;
    $('crumb').innerHTML =
      '<li><a href="main.html">الرئيسية</a></li>' +
      (m
        ? `<li><a href="#" data-a="list">${title}</a></li><li aria-current="page">تفاصيل الرسالة</li>`
        : `<li aria-current="page">${title}</li>`);
    if (!m) return;
    const item = ([ic, l, v]) =>
      `<div class="nds-definition-item"><dt><i class="hgi hgi-stroke hgi-${ic}" aria-hidden="true"></i><span class="nds-label">${l}</span></dt><dd>${v}</dd></div>`;
    $('dl').innerHTML = [
      ['id', 'رقم البلاغ', m.id],
      ['link-01', 'مصدر البلاغ', m.source],
      ['smart-phone-01', 'معلومات الجوال', esc(m.device)],
      ['calendar-03', 'تاريخ ووقت البلاغ', when(m)],
      ['information-circle', 'نوع البلاغ', m.kind],
      ['user', 'اسم المرسل', esc(m.name)],
      ['mail-01', 'بريد المرسل', esc(m.email)],
      ['call', 'جوال المرسل', esc(m.mobile)],
      ['file-02', 'نص الرسالة', esc(m.message)],
      ['attachment', 'المرفقات', fileLinks(m)],
      ['view', 'حالة القراءة', tag(m.read)],
      ['status', 'حالة البلاغ', tag(m.state)],
      ['note', 'ملاحظات الادارة', esc(m.notes) || '-'],
      ['right-to-left-list-number', 'سجل عمليات الارسال', m.log.map(esc).join('<br>') || '-'],
    ]
      .map(item)
      .join('');
    window.scrollTo(0, 0);
  }
  const pick = (id, v) => {
    $(id).value = v;
    $(id + '_v').value = v;
  };

  const repMsg = $('rm');
  const fitRepMsg = () => {
    if (!repMsg) return;
    repMsg.style.height = 'auto';
    repMsg.style.height = Math.max(repMsg.scrollHeight, repMsg.offsetHeight) + 'px';
  };
  if (repMsg) repMsg.addEventListener('input', fitRepMsg);

  document.addEventListener('click', (e) => {
    const file = e.target.closest('[data-file]');
    if (file && file.getAttribute('href') === '#') {
      e.preventDefault();
      toast('info', 'بيانات تجريبية', 'لا يوجد ملف مرتبط بهذا المرفق.');
      return;
    }
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a,
      m = DB.get(+b.dataset.id || cur);
    if (a === 'list') {
      e.preventDefault();
      show(null);
    }
    if (a === 'view') show(m);
    if (a === 'print') window.print();
    if (a === 'act') {
      cur = m.id;
      $('an').value = m.notes;
      pick('ar', m.read);
      pick('as', m.state);
    }
    if (a === 'delete')
      NdsAlert.confirm({
        title: 'تأكيد الحذف',
        text: 'هل أنت متأكد من حذف البلاغ ' + m.id + '؟',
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
        show(null);
        toast('success', 'تم بنجاح', 'تم الحذف بنجاح');
      });
  });
  $('actSave').addEventListener('click', () => {
    const m = DB.get(cur);
    Object.assign(m, { notes: $('an').value.trim(), read: $('ar').value, state: $('as').value });
    m.ops.unshift({ t: new Date().toLocaleString('en-GB'), op: 'تعديل', u: 'test1' });
    render(m);
    if (!$('viewSec').hidden) show(m);
    document.querySelector('#modal-act [data-modal-close]').click();
    toast('success', 'تم بنجاح', 'تم حفظ التعديلات');
  });

  function csv(list) {
    const data = [
      ['الرقم', 'تاريخ ووقت البلاغ', 'نوع البلاغ', 'اسم المرسل', 'حالة القراءة', 'حالة البلاغ', 'عدد المرفقات'],
      ...list.map((m) => [m.id, m.date + ' ' + m.time, m.kind, m.name, m.read, m.state, m.files.length]),
    ];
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
    link.download = 'inquiries.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  }
  const filtered = () => {
    const v = (i) => $(i).value.trim();
    const fromDate = v('rf'),
      toDate = v('rt');
    if (fromDate && toDate && toDate < fromDate) {
      toast('error', 'تنبيه', 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية أو مساوياً له.');
      return null;
    }
    return [...DB.values()].filter(
      (m) =>
        (!fromDate || m.date >= fromDate) &&
        (!toDate || m.date <= toDate) &&
        (!v('rk') || m.kind === v('rk')) &&
        m.message.includes(v('rm')) &&
        (!v('rr') || m.read === v('rr')) &&
        (!v('rs') || m.state === v('rs')),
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
    const head = [
      'الرقم',
      'تاريخ ووقت البلاغ',
      'نوع البلاغ',
      'اسم المرسل',
      'حالة القراءة',
      'حالة البلاغ',
      'عدد المرفقات',
    ];
    const cells = list
      .map(
        (m) =>
          '<tr>' +
          [m.id, m.date + ' ' + m.time, m.kind, m.name, m.read, m.state, m.files.length]
            .map((c) => `<td>${esc(c)}</td>`)
            .join('') +
          '</tr>',
      )
      .join('');
    w.document.write(
      `<html dir="rtl" lang="ar"><meta charset="utf-8"><title>تقرير الاستفسارات والشكاوي</title><style>body{font-family:sans-serif}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:6px}</style><h2>${title}</h2><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${cells}</table></html>`,
    );
    w.document.close();
    w.focus();
    w.print();
  });
  $('repClear').addEventListener('click', () => {
    $('repForm').reset();
    ['rk', 'rr', 'rs'].forEach((i) => pick(i, ''));
    if (repMsg) repMsg.style.height = '';
  });

  seed.forEach(render);
  show(null);
});
