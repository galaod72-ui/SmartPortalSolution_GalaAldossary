/* إعدادات الصفحة: النصوص والحقول والبيانات التجريبية */
window.CP_RECORDS = {
  "page": "undersecretaries.html",
  "cardKey": "exp",
  "tagKey": null,
  "t": {
    "title": "وكلاء الأمين",
    "sub": "إدارة بيانات وكلاء أمين العاصمة المقدسة وسيرهم المهنية",
    "addTitle": "إضافة وكيل أمين جديد",
    "addSub": "إدخال بيانات وكيل أمين جديد في النظام",
    "editTitle": "تعديل معلومات الوكيل",
    "editSub": "تحديث وتعديل بيانات وكيل الأمين في النظام",
    "viewTitle": "تفاصيل معلومات الوكيل",
    "viewSub": "عرض السجل الكامل لبيانات وكيل الأمين",
    "heading": "سجلات وكلاء الأمين",
    "tabs": "عرض سجلات وكلاء الأمين",
    "search": "بحث بالاسم أو المسمى الوظيفي",
    "paging": "ترقيم صفحات وكلاء الأمين",
    "namePh": "أدخل اسم وكيل الأمين الكامل",
    "nameSort": "ترتيب حسب الاسم",
    "nameLabel": "الاسم",
    "section": "بيانات وكيل الأمين",
    "save": "حفظ التعديلات",
    "one": "وكيل",
    "rowTitle": "بيانات وكيل الأمين",
    "nameMsg": "الرجاء كتابة الاسم",
    "confirmOne": "هل أنت متأكد من حذف وكيل الأمين؟",
    "confirmMany": "هل أنت متأكد من حذف {n} من وكلاء الأمين المحددين؟",
    "deletedOne": "تم حذف وكيل الأمين بنجاح",
    "deletedMany": "تم حذف {n} من وكلاء الأمين بنجاح",
    "updated": "تم تحديث معلومات وكيل الأمين بنجاح",
    "added": "تمت إضافة وكيل الأمين بنجاح"
  },
  "fields": [
    {
      "id": "Edu",
      "key": "edu",
      "label": "الشهادات التعليمية",
      "icon": "certificate-02",
      "placeholder": "أدخل الشهادات التعليمية...",
      "type": "textarea",
      "inRow": true,
      "detailAfterImage": true
    },
    {
      "id": "Exp",
      "key": "exp",
      "label": "الخبرات العملية",
      "icon": "briefcase-01",
      "placeholder": "أدخل الخبرات العملية...",
      "type": "textarea",
      "inRow": true,
      "detailAfterImage": true
    },
    {
      "id": "Memberships",
      "key": "memberships",
      "label": "العضويات",
      "icon": "user-group",
      "placeholder": "أدخل العضويات...",
      "type": "textarea",
      "inRow": true,
      "detailAfterImage": true
    },
    {
      "id": "Awards",
      "key": "awards",
      "label": "الجوائز التقديرية",
      "icon": "award-05",
      "placeholder": "أدخل الجوائز التقديرية...",
      "type": "textarea",
      "inRow": true,
      "detailAfterImage": true
    }
  ],
  "seed": [
    {
    id: 41,
    name: 'اسم وكيل الأمين',
    role: 'وكيل الأمين للتخطيط والتطوير',
    edu: 'بكالوريوس هندسة مدنية\nماجستير إدارة مشاريع',
    exp: 'خبرة في إدارة المشاريع البلدية والتخطيط الحضري.',
    memberships: 'عضو الهيئة السعودية للمهندسين',
    awards: 'جائزة التميز الإداري'
    }
  ]
};
