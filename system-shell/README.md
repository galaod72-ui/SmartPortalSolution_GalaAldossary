# الملفات المشتركة (system-shell)

- system-shell.css: هيكل البوابة.
- cp-shell.js: الشريط العلوي والفوتر. التعديل هنا ينطبق على كل الصفحات.
- cp-utils.js: دوال مساعدة مشتركة (toast, esc, icon ...).
- cp-components.css: قواعد cp- المشتركة.
- cp-first-paint.css / cp-dark-nav.css / cp-form-rows.css / cp-para-fields.css: تنسيقات مشتركة بين بعض الصفحات.
- cp-theme-boot.js: تطبيق الثيم قبل الرسم.
- cp-hijri.js: التاريخ الهجري.
- القائمة الجانبية: ../assets/js/components/sidebar.js

صفحة جديدة: انسخ صفحة قريبة من المطلوب، وأدرج الشريط العلوي والفوتر بالوسم <script src="../system-shell/cp-shell.js" data-part="topbar"></script> (وللفوتر data-part="footer")، والتزم بمكونات NDS.

- cp-ui.js: وسم الحالة cpStatus() وصورة التفاصيل cpImage().
- cp-media.css: مقاس وعرض الصور الموحد.
- assets/js/pages و assets/css/pages: منطق وتنسيق كل صفحة.

## صفحات السجلات (assets/js/records)
records-view.js القالب و records.js المنطق. كل صفحة تعرف window.CP_RECORDS (النصوص والحقول والبيانات) في assets/js/pages.
المطبقة حالياً: former-mayors و undersecretaries. الحقول المشتركة الثابتة: الاسم، المسمى الوظيفي، الصورة.
- form-records.js: محرك مشترك لصفحتي events و media-library (cpFormRecords).
- assets/js/vendor/qrcode.js: مكتبة QR (نسخة واحدة).


## قاعدة العرض
البطاقات مع الجدول في former-mayors و undersecretaries و news فقط، والباقي جدول.
شريط الأدوات: بحث، تصفية، عرض الحقول. الترقيم: nds-pagination.
