/* مكونات العرض الموحدة: وسم الحالة وصورة التفاصيل (مكونات NDS) */
var CP_STATUS = {
  success: ['مفعل', 'نشط', 'معتمد', 'مكتمل', 'ساري', 'يعمل'],
  error: ['معطل', 'غير مفعل', 'مرفوض', 'منتهي', 'غير مكتمل', 'متوقف'],
  warning: ['قيد الاستكمال', 'قيد المراجعة', 'قيد الانتظار', 'معلق'],
};

/** نوع الحالة (data-status) حسب نصها، مع قيمة بديلة للنصوص غير المعرفة */
function cpStatus(label, fallback) {
  var text = String(label || '').trim();
  var found = Object.keys(CP_STATUS).find(function (k) {
    return CP_STATUS[k].indexOf(text) > -1;
  });
  return found || fallback || 'neutral';
}

/** صورة مصغرة قابلة للتكبير، بنفس عرض صفحة سلايدر التطبيق */
function cpImage(url, alt) {
  var safe = function (v) {
    return String(v || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;');
  };
  return (
    '<div class="nds-ipv-image-card" data-cp-ipv><img class="nds-ipv-thumbnail" src="' +
    safe(url) +
    '" data-ipv-full="' +
    safe(url) +
    '" alt="' +
    safe(alt) +
    '"></div>'
  );
}

var cpViewer;
document.addEventListener('click', function (e) {
  var card = e.target.closest('[data-cp-ipv]');
  if (!card || !(window.NDS && NDS.Ipv)) return;
  cpViewer = cpViewer || NDS.Ipv.create();
  cpViewer.open(card.querySelector('img'));
});
