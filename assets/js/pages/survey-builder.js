document.addEventListener('DOMContentLoaded', function () {
  const $ = (id) => document.getElementById(id);
  const esc = (v) =>
    String(v == null ? '—' : v).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const toast = (type, title, text) => {
    if (window.NdsAlert) NdsAlert.toast(type, title, text);
  };

  let surveys = [
    {
      id: 16,
      createdAt: '2026-09-06 14:59:33',
      title: 'الجودة',
      branch: 'الأمانة الرئيسية',
      description: 'قياس جودة الخدمات المقدمة عبر بوابة الحلول الذكية.',
      status: 'مفعل',
      author: 'غلا الدوسري',
      sections: [
        {
          title: 'الاختيارات',
          description: 'بيانات عامة عن المستفيد',
          questions: [
            { text: 'هل أنت راضٍ عن سرعة الخدمة؟', type: 'اختيار واحد', required: true, options: ['نعم', 'لا'] },
            {
              text: 'ما القنوات المستخدمة؟',
              type: 'اختيارات متعددة',
              required: false,
              options: ['البوابة', 'التطبيق', 'مركز الاتصال'],
            },
          ],
        },
      ],
      answers: [{ id: 1, date: '2026-09-07 10:15', respondent: 'مستخدم #104', summary: 'نعم، البوابة' }],
      log: [{ t: '2026-09-06 14:59:33', op: 'إنشاء وتفعيل الاستبيان', u: 'غلا الدوسري' }],
    },
    {
      id: 15,
      createdAt: '2026-09-05 14:42:43',
      title: 'الجودة الرقمية',
      branch: 'المنطقة المركزية',
      description: 'تقييم تجربة الاستخدام وسهولة الوصول.',
      status: 'مفعل',
      author: 'غلا الدوسري',
      sections: [
        {
          title: 'التقييم',
          description: 'تقييم عام للتجربة',
          questions: [{ text: 'ملاحظاتك لتحسين البوابة', type: 'نص طويل', required: false, options: [] }],
        },
      ],
      answers: [],
      log: [{ t: '2026-09-05 14:42:43', op: 'إنشاء الاستبيان', u: 'غلا الدوسري' }],
    },
    {
      id: 13,
      createdAt: '2026-08-18 09:56:43',
      title: 'تجربة نشر الاستبيان',
      branch: 'المشاعر المقدسة',
      description: 'مسودة أولية قبل الإطلاق.',
      status: 'لم يفعل',
      author: 'غلا الدوسري',
      sections: [
        {
          title: 'القسم الأول',
          description: '',
          questions: [{ text: 'سؤال تجريبي', type: 'نص قصير', required: true, options: [] }],
        },
      ],
      answers: [],
      log: [{ t: '2026-08-18 09:56:43', op: 'إنشاء مسودة', u: 'غلا الدوسري' }],
    },
  ];

  let selectedStatuses = [],
    page = 1,
    PER = 5,
    curId = null,
    mode = 'add',
    draftSections = [];

  function statusBadge(st) {
    const cls = st === 'مفعل' ? 'nds-green' : st === 'غير مفعل' ? 'nds-red' : 'nds-gray';
    return `<span class="nds-tag nds-sm ${cls}"><span class="nds-label">${esc(st)}</span></span>`;
  }
  function countQuestions(s) {
    return (s.sections || []).reduce((acc, sec) => acc + (sec.questions ? sec.questions.length : 0), 0);
  }
  function syncReportTitleOptions() {
    const sel = $('rTitle'),
      cur = sel.value;
    sel.innerHTML =
      '<option value="">اختر من القائمة</option>' +
      surveys.map((s) => `<option value="${esc(s.title)}">${esc(s.title)}</option>`).join('');
    sel.value = cur;
    if (window.cpEnhanceSelects) cpEnhanceSelects(sel.parentElement);
  }
  function renderKpis() {
    const defs = [
      ['إجمالي الاستبيانات', null, 'file-01'],
      ['مفعل', 'مفعل', 'checkmark-circle-02'],
      ['غير مفعل', 'غير مفعل', 'cancel-circle'],
      ['لم يفعل', 'لم يفعل', 'clock-01'],
    ];
    $('kpis').innerHTML = defs
      .map(([label, st, icon]) => {
        const n = surveys.filter((s) => !st || s.status === st).length;
        return `<div class="nds-card nds-shadow nds-statistic"><div class="nds-card-header"><div class="nds-card-featured-icon"><span class="nds-featured-icon nds-circle nds-xl"><i class="hgi hgi-stroke hgi-${icon}" aria-hidden="true"></i></span></div></div><div class="nds-card-content"><div class="nds-card-text"><span class="nds-card-number nds-md num">${n}</span><p class="nds-card-description">${label}</p></div></div></div>`;
      })
      .join('');
  }
  function renderFiltersBar() {
    $('appliedFiltersChips').innerHTML = selectedStatuses
      .map((st) => `<span class="nds-chip"><span class="nds-label">الحالة: ${esc(st)}</span></span>`)
      .join('');
    $('appliedFiltersBar').hidden = selectedStatuses.length === 0;
  }

  function drawTable() {
    renderKpis();
    renderFiltersBar();
    syncReportTitleOptions();

    const q = $('fq').value.trim().toLowerCase();
    const filtered = surveys.filter(
      (s) =>
        (!selectedStatuses.length || selectedStatuses.includes(s.status)) &&
        (!q || `${s.id} ${s.title} ${s.createdAt}`.toLowerCase().includes(q)),
    );
    const totalPages = Math.max(1, Math.ceil(filtered.length / PER));
    page = Math.min(page, totalPages);
    const slice = filtered.slice((page - 1) * PER, page * PER);

    const tbody = $('surveysTableBody');
    tbody.innerHTML = slice
      .map(
        (s) => `
          <tr class="nds-page-item" data-id="${s.id}">
            <td><div class="nds-form-container nds-check-container"><div class="nds-form-control"><input type="checkbox" class="nds-check" aria-label="تحديد"></div></div></td>
            <td class="num">${s.id}</td>
            <td class="num">${esc(s.createdAt)}</td>
            <td><strong>${esc(s.title)}</strong></td>
            <td>${statusBadge(s.status)}</td>
            <td class="actions-column">
              <div class="nds-flex cp-row-actions" style="--gap:var(--spacing-xs);--align:center;">
                <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-tooltip" data-tooltip-hover="500" title="تفاصيل مختصرة" aria-label="تفاصيل مختصرة" data-sub-toggle="detail-${s.id}" aria-controls="detail-${s.id}" aria-expanded="false"><i class="hgi hgi-stroke hgi-list-view" aria-hidden="true"></i></button>
                <div class="nds-dropmenu" data-portal>
                  <button type="button" class="nds-btn nds-subtle nds-md nds-icon-only nds-dropmenu-trigger" title="الإجراءات" aria-label="الإجراءات"><i class="hgi hgi-stroke hgi-more-vertical" aria-hidden="true"></i></button>
                  <div class="nds-dropmenu-menu nds-record-menu" hidden>
                    <div class="nds-dropmenu-scroll">
                      <button type="button" class="nds-btn nds-subtle nds-dropmenu-item" data-a="overview" data-id="${s.id}"><i class="hgi hgi-stroke hgi-eye" aria-hidden="true"></i><span class="nds-label">نظرة عامة</span></button>
                      <button type="button" class="nds-btn nds-subtle nds-dropmenu-item" data-a="edit" data-id="${s.id}"><i class="hgi hgi-stroke hgi-edit-02" aria-hidden="true"></i><span class="nds-label">تعديل</span></button>
                      <button type="button" class="nds-btn nds-subtle nds-dropmenu-item" data-a="answers" data-id="${s.id}"><i class="hgi hgi-stroke hgi-checkmark-circle-02" aria-hidden="true"></i><span class="nds-label">الإجابات</span></button>
                      <button type="button" class="nds-btn nds-subtle nds-dropmenu-item" data-a="stats" data-id="${s.id}"><i class="hgi hgi-stroke hgi-chart-line-data-01" aria-hidden="true"></i><span class="nds-label">الإحصائيات</span></button>
                      <hr class="nds-divider">
                      <button type="button" class="nds-btn nds-subtle nds-dropmenu-item nds-destructive" data-a="delete" data-id="${s.id}"><i class="hgi hgi-stroke hgi-delete-02" aria-hidden="true"></i><span class="nds-label">حذف</span></button>
                    </div>
                  </div>
                </div>
              </div>
            </td>
          </tr>
          <tr id="detail-${s.id}" class="nds-sub" hidden>
            <td colspan="6">
              <div class="nds-toolbar">
                <div class="nds-bar-start"><span class="nds-bar-text">ملخص الاستبيان: ${esc(s.title)}</span></div>
                <div class="nds-bar-end">
                  <button type="button" class="nds-btn nds-secondary-outline nds-md cp-btn-white" data-a="overview" data-id="${s.id}"><span class="nds-label">عرض المزيد</span></button>
                </div>
              </div>
              <table class="nds-table nds-compact">
                <thead><tr><th>الرقم المميز</th><th>الفرع</th><th>الأقسام / الأسئلة</th><th>الردود</th></tr></thead>
                <tbody><tr><td class="num">${s.id}</td><td>${esc(s.branch || '—')}</td><td class="num">${(s.sections || []).length} / ${countQuestions(s)}</td><td class="num">${(s.answers || []).length}</td></tr></tbody>
              </table>
            </td>
          </tr>
        `,
      )
      .join('');

    $('empty').hidden = filtered.length > 0;
    const from = filtered.length ? (page - 1) * PER + 1 : 0,
      to = Math.min(page * PER, filtered.length);
    document.querySelectorAll('[data-paged-from]').forEach((el) => (el.textContent = from));
    document.querySelectorAll('[data-paged-to]').forEach((el) => (el.textContent = to));
    document.querySelectorAll('[data-paged-count]').forEach((el) => (el.textContent = filtered.length));
    $('pager').innerHTML =
      totalPages > 1
        ? Array.from(
            { length: totalPages },
            (_, i) =>
              `<button type="button" class="nds-btn nds-md ${i + 1 === page ? 'nds-primary' : 'nds-subtle'}" data-page="${i + 1}">${i + 1}</button>`,
          ).join('')
        : '';
  }

  /* فتح/إغلاق صف التفاصيل المختصرة بشكل صريح */
  $('surveysTableBody').addEventListener('click', (e) => {
    const tgl = e.target.closest('[data-sub-toggle]');
    if (!tgl) return;
    e.preventDefault();
    e.stopPropagation();
    const targetId = tgl.dataset.subToggle || tgl.getAttribute('aria-controls');
    const sub = document.getElementById(targetId);
    if (!sub) return;
    const willOpen = sub.hidden;

    $('surveysTableBody')
      .querySelectorAll('tr.nds-sub')
      .forEach((row) => {
        row.hidden = true;
        row.style.display = 'none';
      });
    $('surveysTableBody')
      .querySelectorAll('[data-sub-toggle]')
      .forEach((btn) => {
        btn.setAttribute('aria-expanded', 'false');
      });

    if (willOpen) {
      sub.hidden = false;
      sub.style.display = 'table-row';
      tgl.setAttribute('aria-expanded', 'true');
    }
  });

  function setView(viewName, crumbLabel, titleText, subText) {
    $('listSec').hidden = viewName !== 'list';
    $('formSection').hidden = viewName !== 'form';
    $('detailsSection').hidden = viewName !== 'details';
    $('actionsList').hidden = viewName !== 'list';
    $('actionsDetails').hidden = viewName !== 'details';
    $('pageTitle').textContent = titleText;
    $('pageSubtitle').textContent = subText;
    let crumb = '<li><a href="main.html">الرئيسية</a></li>';
    crumb += crumbLabel
      ? `<li><a href="survey-builder.html" data-crumb-list>منشئ الاستبيانات</a></li><li class="nds-truncate" aria-current="page">${esc(crumbLabel)}</li>`
      : '<li class="nds-truncate" aria-current="page">منشئ الاستبيانات</li>';
    $('pageBreadcrumb').innerHTML = crumb;
    window.scrollTo(0, 0);
  }
  function setStep(step) {
    $('surveyForm')
      .querySelectorAll('[data-form-step]')
      .forEach((el) => {
        el.hidden = Number(el.dataset.formStep) !== step;
      });
    if (window.NDS && NDS.Stepper && NDS.Stepper.goto) NDS.Stepper.goto('surveyStepper', step);
  }

  function renderBuilder(locked) {
    const container = $('sectionsBuilder');
    $('btnAddSection').disabled = locked;
    container.innerHTML = draftSections
      .map(
        (sec, si) => `
          <div class="sb-section-card">
            <div class="sb-section-head">
              <strong>القسم رقم ${si + 1}</strong>
              <div class="nds-flex" style="--gap:8px;">
                <button type="button" class="nds-btn nds-secondary-outline nds-sm" data-add-q="${si}" ${locked ? 'disabled' : ''}>+ إضافة سؤال</button>
                <button type="button" class="nds-btn nds-subtle nds-destructive nds-sm" data-del-sec="${si}" ${locked ? 'disabled' : ''}>حذف القسم</button>
              </div>
            </div>
            <div class="nds-grid" style="--max-col:2;--min-col:1;">
              <div class="nds-form-container"><div class="nds-form-header"><label><span class="nds-label">عنوان القسم</span></label></div><div class="nds-form-control"><input type="text" class="nds-input" data-sec-title="${si}" value="${esc(sec.title)}" ${locked ? 'disabled' : ''}></div></div>
              <div class="nds-form-container"><div class="nds-form-header"><label><span class="nds-label">وصف القسم</span></label></div><div class="nds-form-control"><input type="text" class="nds-input" data-sec-desc="${si}" value="${esc(sec.description || '')}" ${locked ? 'disabled' : ''}></div></div>
            </div>
            ${(sec.questions || [])
              .map((q, qi) => {
                const hasOpts = ['اختيار واحد', 'اختيارات متعددة', 'قائمة منسدلة'].includes(q.type);
                return `
                <div class="sb-question-card">
                  <div class="sb-section-head"><span>سؤال ${qi + 1}</span><button type="button" class="nds-btn nds-subtle nds-destructive nds-sm" data-del-q="${si}:${qi}" ${locked ? 'disabled' : ''}>حذف السؤال</button></div>
                  <div class="nds-grid" style="--max-col:2;--min-col:1;">
                    <div class="nds-form-container"><div class="nds-form-header"><label><span class="nds-label">نص السؤال</span></label></div><div class="nds-form-control"><input type="text" class="nds-input" data-q-text="${si}:${qi}" value="${esc(q.text)}" ${locked ? 'disabled' : ''}></div></div>
                    <div class="nds-form-container nds-select"><div class="nds-form-header"><label><span class="nds-label">نوع السؤال</span></label></div><div class="nds-form-control"><select class="nds-input" data-q-type="${si}:${qi}" ${locked ? 'disabled' : ''}>${['اختيار واحد', 'اختيارات متعددة', 'قائمة منسدلة', 'نص قصير', 'نص طويل', 'تقييم', 'رفع ملف'].map((t) => `<option value="${t}" ${q.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
                  </div>
                  <div class="nds-form-container nds-check-container" style="margin-top:8px;"><div class="nds-form-header"><label><span class="nds-label">سؤال إلزامي</span></label></div><div class="nds-form-control"><input type="checkbox" class="nds-check" data-q-req="${si}:${qi}" ${q.required ? 'checked' : ''} ${locked ? 'disabled' : ''}></div></div>
                  ${hasOpts ? `<div class="sb-options-list">${(q.options || []).map((opt, oi) => `<div class="sb-option-row"><input type="text" class="nds-input" data-opt="${si}:${qi}:${oi}" value="${esc(opt)}" placeholder="خيار ${oi + 1}" ${locked ? 'disabled' : ''}><button type="button" class="nds-btn nds-subtle nds-destructive nds-sm" data-del-opt="${si}:${qi}:${oi}" ${locked ? 'disabled' : ''}>حذف</button></div>`).join('')}<div><button type="button" class="nds-btn nds-secondary-outline nds-sm" data-add-opt="${si}:${qi}" ${locked ? 'disabled' : ''}>+ إضافة خيار</button></div></div>` : ''}
                </div>`;
              })
              .join('')}
          </div>
        `,
      )
      .join('');
  }

  function openForm(rec) {
    mode = rec ? 'edit' : 'add';
    curId = rec ? rec.id : null;
    const locked = !!(rec && rec.answers && rec.answers.length > 0);
    $('fTitle').value = rec ? rec.title : '';
    $('fDescription').value = rec ? rec.description : '';
    $('fStatus').value = rec ? rec.status : 'لم يفعل';
    $('lockNotice').hidden = !locked;
    $('formSubmitLabel').textContent = rec ? 'تحديث الاستبيان' : 'حفظ الاستبيان';
    draftSections = rec
      ? JSON.parse(JSON.stringify(rec.sections || []))
      : [
          {
            title: 'القسم رقم 1',
            description: '',
            questions: [{ text: '', type: 'اختيار واحد', required: true, options: ['نعم', 'لا'] }],
          },
        ];
    renderBuilder(locked);
    setStep(1);
    setView(
      'form',
      rec ? 'تعديل الاستبيان' : 'إضافة استبيان جديد',
      rec ? 'تعديل الاستبيان' : 'إضافة استبيان جديد',
      'إدارة بيانات الاستبيان وأقسامه وأسئلته',
    );
  }

  function switchTab(tabName) {
    ['overview', 'content', 'answers', 'stats'].forEach((t) => {
      $('tab-' + t).hidden = t !== tabName;
    });
    document.querySelectorAll('.sb-tab').forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('nds-primary', active);
      btn.classList.toggle('nds-secondary-outline', !active);
    });
    if (tabName === 'stats' && window.NDS && NDS.Charts && NDS.Charts.reinit) NDS.Charts.reinit();
  }

  function openDetails(id, initialTab) {
    const s = surveys.find((x) => x.id === id);
    if (!s) return;
    curId = id;
    $('overviewDl').innerHTML = [
      ['الرقم المميز', s.id, 'hgi-id'],
      ['العنوان', s.title, 'hgi-file-01'],
      ['الفرع', s.branch || 'الأمانة الرئيسية', 'hgi-location-01'],
      ['الوصف', s.description, 'hgi-file-edit'],
      ['تاريخ الإنشاء', s.createdAt, 'hgi-calendar-03'],
      ['الحالة', statusBadge(s.status), 'hgi-shield-01', true],
      ['عدد الأقسام', (s.sections || []).length, 'hgi-layers-01'],
      ['عدد الأسئلة', countQuestions(s), 'hgi-list-view'],
      ['إجمالي الردود', (s.answers || []).length, 'hgi-checkmark-circle-02'],
      ['أنشئ بواسطة', s.author || 'غلا الدوسري', 'hgi-user'],
    ]
      .map(
        ([label, val, icon, raw]) =>
          `<div class="nds-definition-item"><dt><i class="hgi hgi-stroke ${icon}" aria-hidden="true"></i><span class="nds-label">${label}</span></dt><dd>${raw ? val : esc(val)}</dd></div>`,
      )
      .join('');
    $('logBody').innerHTML = (s.log || [])
      .map((l) => `<tr><td>${esc(l.t)}</td><td>${esc(l.op)}</td><td>${esc(l.u)}</td></tr>`)
      .join('');
    $('contentPreview').innerHTML = (s.sections || [])
      .map(
        (sec, i) =>
          `<div class="sb-section-card"><div class="sb-section-head"><strong>القسم ${i + 1}: ${esc(sec.title)}</strong><span>${esc(sec.description || '')}</span></div>${(sec.questions || []).map((q, j) => `<div class="sb-question-card"><div><strong>س${j + 1}: ${esc(q.text)}</strong> <span class="nds-tag nds-sm"><span class="nds-label">${esc(q.type)}</span></span></div>${q.options && q.options.length ? `<p class="nds-card-description" style="margin-top:6px;">الخيارات: ${esc(q.options.join(' · '))}</p>` : ''}</div>`).join('')}</div>`,
      )
      .join('');
    $('answersBody').innerHTML = (s.answers || []).length
      ? s.answers
          .map(
            (a) =>
              `<tr><td class="num">${a.id}</td><td class="num">${esc(a.date)}</td><td>${esc(a.respondent)}</td><td>${esc(a.summary)}</td></tr>`,
          )
          .join('')
      : '<tr><td colspan="4" class="text-center">لا توجد ردود مستلمة لهذا الاستبيان بعد.</td></tr>';
    const totalAns = (s.answers || []).length;
    $('statsSummary').textContent = `إجمالي الردود: ${totalAns}`;
    $('statsKpis').innerHTML = [
      ['إجمالي الردود', totalAns, 'user-multiple-02'],
      ['عدد الأقسام', (s.sections || []).length, 'layers-01'],
      ['عدد الأسئلة', countQuestions(s), 'file-01'],
      ['معدل الإكمال', totalAns ? '100%' : '0%', 'checkmark-circle-02'],
    ]
      .map(
        ([lbl, val, ic]) =>
          `<div class="nds-card nds-shadow nds-statistic"><div class="nds-card-header"><div class="nds-card-featured-icon"><span class="nds-featured-icon nds-circle nds-xl"><i class="hgi hgi-stroke hgi-${ic}" aria-hidden="true"></i></span></div></div><div class="nds-card-content"><div class="nds-card-text"><span class="nds-card-number nds-md num">${esc(val)}</span><p class="nds-card-description">${lbl}</p></div></div></div>`,
      )
      .join('');
    $('statsGrid').innerHTML = (s.sections || [])
      .flatMap((sec) => sec.questions || [])
      .map((q) => {
        const labels = q.options && q.options.length ? q.options : ['إجابات نصية'];
        const series = labels.map((_, idx) => (totalAns ? (idx === 0 ? totalAns : 0) : 0));
        const type = q.type === 'اختيارات متعددة' ? 'bar' : 'donut';
        return `<div class="nds-card nds-stroke" style="--card-width:100%;"><div class="nds-card-header"><div class="nds-card-text"><span class="nds-card-title">${esc(q.text)}</span><p class="nds-card-description">${esc(q.type)}</p></div></div><div class="nds-card-content"><div class="nds-chart" data-chart-type="${type}" data-chart-series='${JSON.stringify(type === 'bar' ? [{ name: 'الردود', data: series }] : series)}' data-chart-labels='${JSON.stringify(labels)}' data-chart-config='{"height":240,"legend":{"position":"bottom"}}'></div></div></div>`;
      })
      .join('');
    const accBtn = $('auditLogToggle');
    if (accBtn && accBtn.getAttribute('aria-expanded') === 'true') accBtn.click();
    switchTab(initialTab || 'overview');
    setView('details', s.title, s.title, 'تفاصيل الاستبيان والمحتوى والإجابات والإحصائيات');
  }

  $('sectionsBuilder').addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.secTitle !== undefined) draftSections[+el.dataset.secTitle].title = el.value;
    else if (el.dataset.secDesc !== undefined) draftSections[+el.dataset.secDesc].description = el.value;
    else if (el.dataset.qText !== undefined) {
      const [si, qi] = el.dataset.qText.split(':').map(Number);
      draftSections[si].questions[qi].text = el.value;
    } else if (el.dataset.opt !== undefined) {
      const [si, qi, oi] = el.dataset.opt.split(':').map(Number);
      draftSections[si].questions[qi].options[oi] = el.value;
    }
  });
  $('sectionsBuilder').addEventListener('change', (e) => {
    const el = e.target,
      locked = !!(mode === 'edit' && curId && surveys.find((x) => x.id === curId)?.answers?.length);
    if (el.dataset.qType !== undefined) {
      const [si, qi] = el.dataset.qType.split(':').map(Number);
      const q = draftSections[si].questions[qi];
      q.type = el.value;
      if (['اختيار واحد', 'اختيارات متعددة', 'قائمة منسدلة'].includes(q.type) && !q.options.length)
        q.options = ['خيار 1'];
      renderBuilder(locked);
    } else if (el.dataset.qReq !== undefined) {
      const [si, qi] = el.dataset.qReq.split(':').map(Number);
      draftSections[si].questions[qi].required = el.checked;
    }
  });
  $('sectionsBuilder').addEventListener('click', (e) => {
    const locked = !!(mode === 'edit' && curId && surveys.find((x) => x.id === curId)?.answers?.length);
    if (locked) return;
    const addQ = e.target.closest('[data-add-q]');
    if (addQ) {
      draftSections[+addQ.dataset.addQ].questions.push({
        text: '',
        type: 'اختيار واحد',
        required: false,
        options: ['نعم', 'لا'],
      });
      return renderBuilder(false);
    }
    const delSec = e.target.closest('[data-del-sec]');
    if (delSec) {
      draftSections.splice(+delSec.dataset.delSec, 1);
      return renderBuilder(false);
    }
    const delQ = e.target.closest('[data-del-q]');
    if (delQ) {
      const [si, qi] = delQ.dataset.delQ.split(':').map(Number);
      draftSections[si].questions.splice(qi, 1);
      return renderBuilder(false);
    }
    const addOpt = e.target.closest('[data-add-opt]');
    if (addOpt) {
      const [si, qi] = addOpt.dataset.addOpt.split(':').map(Number);
      draftSections[si].questions[qi].options.push('');
      return renderBuilder(false);
    }
    const delOpt = e.target.closest('[data-del-opt]');
    if (delOpt) {
      const [si, qi, oi] = delOpt.dataset.delOpt.split(':').map(Number);
      draftSections[si].questions[qi].options.splice(oi, 1);
      return renderBuilder(false);
    }
  });
  $('btnAddSection').addEventListener('click', () => {
    draftSections.push({ title: `القسم رقم ${draftSections.length + 1}`, description: '', questions: [] });
    renderBuilder(false);
  });
  $('btnToStep2').addEventListener('click', () => {
    if (!$('fTitle').value.trim() || !$('fStatus').value)
      return toast('error', 'تنبيه', 'يرجى إدخال عنوان الاستبيان واختيار الحالة.');
    setStep(2);
  });
  $('btnToStep3').addEventListener('click', () => {
    $('revTitle').textContent = $('fTitle').value.trim() || '—';
    $('revStatus').textContent = $('fStatus').value || '—';
    $('revSectionsCount').textContent = draftSections.length;
    $('revQuestionsCount').textContent = draftSections.reduce((a, s) => a + (s.questions?.length || 0), 0);
    setStep(3);
  });
  $('surveyForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = $('fTitle').value.trim(),
      status = $('fStatus').value,
      description = $('fDescription').value.trim();
    if (!title || !status) return toast('error', 'تنبيه', 'يرجى إكمال الحقول الإلزامية.');
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    if (mode === 'edit' && curId) {
      const s = surveys.find((x) => x.id === curId);
      if (s) {
        s.title = title;
        s.description = description;
        s.status = status;
        if (!s.answers || !s.answers.length) s.sections = draftSections;
        s.log.unshift({ t: now, op: 'تحديث بيانات الاستبيان', u: 'غلا الدوسري' });
        toast('success', 'تم التحديث', 'تم تحديث الاستبيان بنجاح.');
      }
    } else {
      surveys.unshift({
        id: Math.max(0, ...surveys.map((x) => x.id)) + 1,
        createdAt: now,
        title,
        branch: 'الأمانة الرئيسية',
        description,
        status,
        author: 'غلا الدوسري',
        sections: draftSections,
        answers: [],
        log: [{ t: now, op: 'إنشاء الاستبيان', u: 'غلا الدوسري' }],
      });
      toast('success', 'تم الحفظ', 'تمت إضافة الاستبيان الجديد بنجاح.');
    }
    drawTable();
    setView('list', '', 'منشئ الاستبيانات', 'عرض جميع الاستبيانات وحالتها وإدارة أقسامها وأسئلتها وردودها');
  });

  $('btnShowAdd').addEventListener('click', () => openForm(null));
  $('btnDetailsEdit').addEventListener('click', () => {
    const s = surveys.find((x) => x.id === curId);
    if (s) openForm(s);
  });
  $('btnDetailsPrint').addEventListener('click', () => window.print());
  $('btnDetailsDelete').addEventListener('click', () => deleteSurvey(curId));
  function deleteSurvey(id) {
    NdsAlert.confirm({
      title: 'تأكيد الحذف',
      text: 'هل أنت متأكد من حذف هذا الاستبيان؟',
      danger: true,
      icon: 'hgi-delete-02',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
    }).then((ok) => {
      if (!ok) return;
      surveys = surveys.filter((x) => x.id !== id);
      drawTable();
      setView('list', '', 'منشئ الاستبيانات', 'عرض جميع الاستبيانات وحالتها وإدارة أقسامها وأسئلتها وردودها');
      toast('success', 'تم الحذف', 'تم حذف الاستبيان بنجاح.');
    });
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-crumb-list]') || e.target.closest('[data-a="back"]')) {
      e.preventDefault();
      return setView('list', '', 'منشئ الاستبيانات', 'عرض جميع الاستبيانات وحالتها وإدارة أقسامها وأسئلتها وردودها');
    }
    const pg = e.target.closest('[data-page]');
    if (pg) {
      page = +pg.dataset.page;
      return drawTable();
    }
    const tabBtn = e.target.closest('.sb-tab');
    if (tabBtn) return switchTab(tabBtn.dataset.tab);
    const act = e.target.closest('[data-a]');
    if (!act) return;
    const id = +act.dataset.id,
      s = surveys.find((x) => x.id === id);
    if (act.dataset.a === 'overview') openDetails(id, 'overview');
    else if (act.dataset.a === 'answers') openDetails(id, 'answers');
    else if (act.dataset.a === 'stats') openDetails(id, 'stats');
    else if (act.dataset.a === 'edit' && s) openForm(s);
    else if (act.dataset.a === 'delete') deleteSurvey(id);
  });

  $('fq').addEventListener('input', () => {
    page = 1;
    drawTable();
  });
  $('btnSearch').addEventListener('click', () => {
    page = 1;
    drawTable();
  });
  $('fltApplyBtn').addEventListener('click', () => {
    selectedStatuses = Array.from(document.querySelectorAll('#surveyFilterMenu input[type="checkbox"]:checked')).map(
      (c) => c.value,
    );
    page = 1;
    drawTable();
  });
  $('fltClearBtn').addEventListener('click', () => {
    selectedStatuses = [];
    document.querySelectorAll('#surveyFilterMenu input[type="checkbox"]').forEach((c) => (c.checked = false));
    page = 1;
    drawTable();
  });

  function exportCsv(rows) {
    const csv = '\ufeff' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'surveys-report.csv';
    a.click();
    toast('success', 'تم التصدير', 'تم تصدير التقرير بصيغة CSV.');
  }
  $('btnShowReports').addEventListener('click', () => {
    syncReportTitleOptions();
    const m = $('modal-rep');
    if (window.NDS && NDS.Modal && NDS.Modal.open) NDS.Modal.open(m);
    else {
      m.hidden = false;
      m.setAttribute('aria-hidden', 'false');
    }
  });
  document.querySelectorAll('#modal-rep [data-modal-close], #modal-rep .nds-modal-close').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = $('modal-rep');
      if (window.NDS && NDS.Modal && NDS.Modal.close) NDS.Modal.close(m);
      else {
        m.hidden = true;
        m.setAttribute('aria-hidden', 'true');
      }
    });
  });
  document.querySelectorAll('#modal-rep .nds-datepicker-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = btn.closest('.nds-form-control')?.querySelector('input');
      if (inp && inp.showPicker) inp.showPicker();
      else if (inp) inp.focus();
    });
  });
  $('btnRepCsv').addEventListener('click', () => {
    const from = $('rFrom').value,
      to = $('rTo').value,
      t = $('rTitle').value,
      br = $('rBranch').value;
    const list = surveys.filter((s) => {
      const d = (s.createdAt || '').slice(0, 10);
      return (!from || d >= from) && (!to || d <= to) && (!t || s.title === t) && (!br || s.branch === br);
    });
    exportCsv(
      [['الرقم', 'تاريخ الإنشاء', 'عنوان الاستبيان', 'الفرع', 'الحالة']].concat(
        list.map((s) => [s.id, s.createdAt, s.title, s.branch || '—', s.status]),
      ),
    );
  });
  $('btnExportCsv').addEventListener('click', () => {
    const s = surveys.find((x) => x.id === curId);
    if (s)
      exportCsv([
        ['الرقم', 'العنوان', 'الفرع', 'الحالة', 'الردود'],
        [s.id, s.title, s.branch || '—', s.status, s.answers.length],
      ]);
  });
  $('btnRepPrint').addEventListener('click', () => window.print());

  drawTable();
});
