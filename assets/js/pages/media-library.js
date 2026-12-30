/* إعدادات الصفحة: العنوان والأعمدة والحقول والبيانات */
document.addEventListener('DOMContentLoaded', function () {
  const C = {
    title: 'مكتبة الميديا',
    sub: 'إدارة الصور والفيديوهات المرتبطة بالفعاليات والمناسبات',
    fields: [
      {
        key: 'event',
        label: 'رقم الفعالية',
        type: 'select',
        opts: ['1', '2', '3'],
        req: true,
        ic: 'calendar-03',
        msg: 'الرجاء اختيار رقم الفعالية',
      },
      {
        key: 'mtype',
        label: 'نوع الميديا',
        type: 'select',
        opts: ['صورة', 'فيديو'],
        req: true,
        ic: 'file-01',
        msg: 'الرجاء اختيار نوع الميديا',
      },
      {
        key: 'status',
        label: 'حالة الميديا',
        type: 'select',
        opts: ['مفعل', 'معطل'],
        req: true,
        ic: 'checkmark-circle-02',
        msg: 'الرجاء اختيار حالة الميديا',
      },
      {
        key: 'section',
        label: 'قسم الميديا',
        type: 'select',
        opts: ['الفعاليات والمناسبات', 'المشاريع'],
        req: true,
        ic: 'folder-01',
        msg: 'الرجاء اختيار قسم الميديا',
      },
      { key: 'file', label: 'صورة/فيديو', type: 'file', ic: 'image-add-01' },
      { key: 'link', label: 'الرابط', type: 'text', ph: 'https://', ic: 'link-01' },
    ],
    cols: [
      { key: 'section', label: 'الفعالية', type: 'text' },
      { key: 'event', label: 'نوع الميديا', type: 'evtitle' },
      { key: 'mtype', label: 'حالة الميديا', type: 'text' },
      { key: 'status', label: 'قسم الميديا', type: 'tag' },
    ],
    seed: [
      {
        id: 2,
        event: '2',
        mtype: 'صورة',
        status: 'معطل',
        section: 'الفعاليات والمناسبات',
        file: '',
        link: 'https://test.com',
      },
      { id: 1, event: '1', mtype: 'صورة', status: 'مفعل', section: 'الفعاليات والمناسبات', file: '', link: '' },
    ],
    tagMap: { مفعل: 'green', معطل: 'red' },
    unit: 'ميديا',
    add: { t: 'إضافة ميديا جديدة', s: 'رفع ميديا جديدة وربطها بالفعالية المناسبة' },
    edit: { t: 'تعديل الميديا', s: 'تحديث بيانات الميديا المحددة' },
    det: { t: 'تفاصيل الميديا', s: 'عرض السجل الكامل للميديا' },
    delMsg: 'هل أنت متأكد من حذف هذه الميديا؟',
    file: 'media-library',
  };
  const HAS_REP = true;

  cpFormRecords(C);
});
