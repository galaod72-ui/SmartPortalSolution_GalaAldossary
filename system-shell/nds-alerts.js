/*!
 * nds-alerts.js — رسائل التحميل والنجاح والخطأ والتأكيد بمكونات NDS
 * ملف مستقل: تقدر تستخدمه في أي مشروع فيه NDS (nds-main.min.css + nds-main.min.js). ما يحتاج jQuery.
 *
 * الاستخدام:
 *   NdsAlert.loading('جاري التحديث...', 'الرجاء الانتظار');      // نافذة انتظار ما تنقفل
 *   NdsAlert.hideLoading();                                     // (أو NdsAlert.close())
 *   NdsAlert.success('تم بنجاح!', 'تم حفظ الإعدادات بنجاح');      // تنقفل لحالها بعد ثانيتين
 *   NdsAlert.error('حدث خطأ أثناء الحفظ');                       // فيها زر «إغلاق»
 *   NdsAlert.warning('انتبه', 'تفاصيل التنبيه');
 *   NdsAlert.confirm({ title: 'تأكيد الحذف', text: 'هل ترغب بحذف السجل؟', danger: true })
 *     .then(function (ok) { if (ok) { ... } });
 *   NdsAlert.toast('success', 'تم الحفظ');                       // تنبيه صغير أعلى الصفحة (alert-toast)
 *
 * كل الدوال ترجع Promise يكمل لما تنقفل الرسالة (confirm يرجع true / false).
 * الخيارات الكاملة: { title, text, duration (ms، 0 = ما تنقفل لحالها), closeText, confirmText, cancelText, danger, icon }
 * danger: true → أيقونة حمراء (حذف) وزر أحمر — نفس نافذة الحذف في manage-records.html
 * input: { label, placeholder, required, maxlength, requiredText } → حقل نص في التأكيد (مثل سبب الإيقاف)،
 *        و confirm يرجع النص المكتوب بدل true (و false عند الإلغاء)
 *
 * توافق SweetAlert (اختياري): NdsAlert.replaceSwal() تخلي swal({...}) القديمة تطلع بشكل NDS بدون تعديل الاستدعاءات.
 */
(function (global) {
  'use strict';

  var ICONS = {
    success: 'nds-hgi-checkmark-circle-02',
    error: 'nds-hgi-cancel-circle',
    warning: 'nds-hgi-alert-circle',
    info: 'nds-hgi-information-circle'
  };
  var DEFAULTS = {
    success: { title: 'تم بنجاح', duration: 2000 },
    error: { title: 'حدث خطأ', duration: 0 },
    warning: { title: 'تنبيه', duration: 0 },
    info: { title: 'معلومة', duration: 0 }
  };

  // الشكل كله من NDS بدون أي تعديل. السطر الوحيد هنا: مساحة لمؤشر التحميل (loading-spinner) في رسالة الانتظار
  (function injectStyle() {
    if (document.getElementById('nds-alerts-style')) return;
    var st = document.createElement('style');
    st.id = 'nds-alerts-style';
    st.textContent = '.nds-alerts-modal .nds-alerts-spinner{position:relative;width:64px;min-height:64px}';
    (document.head || document.documentElement).appendChild(st);
  })();

  var seq = 0;
  var current = null;   // { el, resolve, timer }
  var prevModal = null; // نافذة NDS كانت مفتوحة قبل الرسالة (NDS يفتح نافذة وحدة بس) — نرجعها بعد ما تنقفل الرسالة

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function ndsReady() { return !!(global.NDS && global.NDS.Modal && global.NDS.Modal.open); }

  // يشيل الرسالة الحالية (لو فيه) قبل ما يفتح وحدة جديدة — نفس سلوك SweetAlert
  function closeCurrent(result) {
    if (!current) return;
    var c = current;
    current = null;
    clearTimeout(c.timer);
    c.closing = true;
    if (ndsReady() && !c.el.hasAttribute('hidden')) {
      try { global.NDS.Modal.close(c.el.id); } catch (e) { try { global.NDS.Modal.close(); } catch (e2) {} }
    }
    setTimeout(function () { if (c.el.parentNode) c.el.parentNode.removeChild(c.el); }, 400);
    c.resolve(result);
    // لو ما انفتحت رسالة ثانية بعدها (مثل: جاري الحذف ← تم الحذف) نرجع النافذة اللي كانت مفتوحة
    setTimeout(function () {
      if (current || !prevModal) return;
      var p = prevModal;
      prevModal = null;
      if (document.contains(p) && ndsReady()) { try { global.NDS.Modal.open(p.id); } catch (e) {} }
    }, 450);
  }

  /* البناء نفس markup صفحة modal.html حرفياً:
     - النجاح / الخطأ / التنبيه / المعلومة  → modal-status (nds-center + data-status + أيقونة nds-xl)
     - التأكيد                              → modal-dialog (أيقونة + زر إغلاق + زرين)
     - الانتظار                             → modal-status ومكان الأيقونة مؤشر loading-spinner */
  function build(o) {
    var id = 'nds-alert-modal-' + (++seq);
    var el = document.createElement('div');
    var isConfirm = o.kind === 'confirm';
    el.id = id;
    // كل الرسائل بحجم واحد ثابت: nds-sm (400px على الويب، عرض كامل على الجوال) — نفس delete-modal في manage-records.html
    el.className = 'nds-modal nds-card nds-stroke nds-sm' + (isConfirm ? '' : ' nds-center') + ' nds-alerts-modal';
    if (!isConfirm && o.status) el.setAttribute('data-status', o.status);
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', id + '-title');
    el.setAttribute('aria-hidden', 'true');
    if (o.kind === 'loading' || o.closeText == null) el.setAttribute('data-modal-static', '');
    el.hidden = true;

    var header;
    if (o.kind === 'loading') {
      header = '<div class="nds-card-header"><div class="nds-card-featured-icon">' +
        '<div class="nds-loading nds-alerts-spinner" aria-busy="true"></div>' +
        '</div></div>';
    } else if (isConfirm) {
      header = '<div class="nds-card-header"><div class="nds-card-featured-icon">' +
        '<span class="nds-featured-icon nds-circle" data-status="' + (o.danger ? 'error' : 'warning') + '">' +
        (o.danger ? '<i class="hgi hgi-stroke ' + (o.icon || 'hgi-delete-02') + '" aria-hidden="true"></i>'
                  : '<i class="nds-icon ' + (o.icon || ICONS.warning) + '" aria-hidden="true"></i>') +
        '</span>' +
        '</div>' +
        '<button type="button" class="nds-close nds-modal-close nds-btn nds-subtle" aria-label="إغلاق" data-nds-alert="cancel">' +
        '<i class="nds-icon nds-hgi-cancel-01" aria-hidden="true"></i></button>' +
        '</div>';
    } else {
      header = '<div class="nds-card-header"><div class="nds-card-featured-icon">' +
        '<span class="nds-featured-icon nds-xl nds-circle"><i class="nds-icon ' + (ICONS[o.status] || ICONS.info) + '" aria-hidden="true"></i></span>' +
        '</div></div>';
    }

    var body = '<div class="nds-card-content"><div class="nds-card-text">' +
      '<span class="nds-card-title" id="' + id + '-title">' + esc(o.title) + '</span>' +
      (o.text ? '<p class="nds-card-description">' + esc(o.text) + '</p>' : '') +
      '</div>' +
      (isConfirm && o.input ? (
        '<div class="nds-form-container nds-textarea' + (o.input.required ? ' cp-required' : '') + '">' +
        '<div class="nds-form-header"><label for="' + id + '-input"><span class="nds-label">' + esc(o.input.label || '') + '</span></label></div>' +
        '<div class="nds-form-control"><textarea class="nds-textarea" id="' + id + '-input" rows="3"' +
        (o.input.maxlength ? ' maxlength="' + Number(o.input.maxlength) + '"' : '') +
        ' placeholder="' + esc(o.input.placeholder || '') + '"></textarea></div>' +
        '<div class="nds-form-footer" data-nds-alert-error hidden><span class="nds-feedback nds-outline nds-sm" data-status="error" data-permanent>' +
        '<span class="nds-feedback-icon"><i class="nds-icon" aria-hidden="true"></i></span><span class="nds-feedback-message"></span></span></div>' +
        '</div>') : '') +
      '</div>';

    var actions = '';
    if (isConfirm) {
      actions = '<div class="nds-card-actions">' +
        '<button type="button" class="nds-btn nds-primary' + (o.danger ? ' nds-destructive' : '') + ' nds-lg" data-nds-alert="ok"><span class="nds-label">' + esc(o.confirmText || 'نعم') + '</span></button>' +
        '<button type="button" class="nds-btn nds-secondary-outline nds-lg" data-nds-alert="cancel"><span class="nds-label">' + esc(o.cancelText || 'إلغاء') + '</span></button>' +
        '</div>';
    } else if (o.closeText) {
      actions = '<div class="nds-card-actions">' +
        '<button type="button" class="nds-btn nds-primary nds-lg" data-nds-alert="ok"><span class="nds-label">' + esc(o.closeText) + '</span></button>' +
        '</div>';
    }

    el.innerHTML = header + body + actions;
    return el;
  }

  function open(o) {
    if (current) {
      closeCurrent(o.kind === 'confirm' ? false : undefined);
    } else {
      var p = document.querySelector('.nds-modal:not([hidden]):not(.nds-alerts-modal)');
      prevModal = p && p.id ? p : null;
    }
    return new Promise(function (resolve) {
      var el = build(o);
      document.body.appendChild(el);
      var entry = { el: el, resolve: resolve, timer: null };
      current = entry;

      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-nds-alert]');
        if (!b || current !== entry) return;
        var isOk = b.getAttribute('data-nds-alert') === 'ok';
        // حقل النص: يرجع المكتوب، والإلزامي ما يقفل وهو فاضي
        if (isOk && o.input) {
          var ta = el.querySelector('textarea');
          var val = (ta.value || '').trim();
          if (o.input.required && !val) {
            var box = el.querySelector('[data-nds-alert-error]');
            box.querySelector('.nds-feedback-message').textContent = o.input.requiredText || 'الرجاء تعبئة الحقل';
            box.hidden = false;
            box.parentNode.setAttribute('data-status', 'error');
            ta.focus();
            return;
          }
          closeCurrent(val);
          return;
        }
        closeCurrent(isOk ? true : (o.kind === 'confirm' ? false : undefined));
      });
      // لو انقفلت من NDS (زر Esc مثلاً) نعتبرها إلغاء
      el.addEventListener('nds:modal:closed', function () {
        if (current === entry) closeCurrent(o.kind === 'confirm' ? false : undefined);
      });

      if (ndsReady()) {
        if (global.NDS.Init && global.NDS.Init.mount) { try { global.NDS.Init.mount(el); } catch (e) {} }
        global.NDS.Modal.open(el.id);
      } else {
        el.hidden = false; // احتياط لو NDS ما تحمل
      }
      var btn = el.querySelector('textarea') || el.querySelector('[data-nds-alert="ok"]');
      if (btn) setTimeout(function () { try { btn.focus(); } catch (e) {} }, 50);

      if (o.duration > 0) {
        entry.timer = setTimeout(function () { if (current === entry) closeCurrent(undefined); }, o.duration);
      }
    });
  }

  function statusAlert(status, a, b, c) {
    // يقبل: (title, text, options) أو (options)
    var o = (a && typeof a === 'object') ? a : { title: a, text: b };
    if (c && typeof c === 'object') for (var k in c) o[k] = c[k];
    var d = DEFAULTS[status];
    // لو أُعطي نص واحد بس في error: نعتبره الوصف
    if (status === 'error' && a && typeof a !== 'object' && b === undefined) { o = { title: d.title, text: a }; }
    return open({
      kind: 'status',
      status: status,
      title: o.title || d.title,
      text: o.text,
      duration: o.duration != null ? o.duration : d.duration,
      closeText: (o.duration != null ? o.duration : d.duration) > 0 ? null : (o.closeText || 'إغلاق')
    });
  }

  var NdsAlert = {
    success: function (a, b, c) { return statusAlert('success', a, b, c); },
    error: function (a, b, c) { return statusAlert('error', a, b, c); },
    warning: function (a, b, c) { return statusAlert('warning', a, b, c); },
    info: function (a, b, c) { return statusAlert('info', a, b, c); },

    loading: function (title, text) {
      var o = (title && typeof title === 'object') ? title : { title: title, text: text };
      return open({ kind: 'loading', title: o.title || 'جاري التحميل...', text: o.text || 'الرجاء الانتظار', duration: 0 });
    },
    hideLoading: function () { closeCurrent(undefined); },
    close: function () { closeCurrent(undefined); },

    confirm: function (o) {
      o = o || {};
      return open({
        kind: 'confirm',
        status: o.danger ? 'error' : 'warning',
        title: o.title || 'تأكيد',
        text: o.text,
        confirmText: o.confirmText,
        cancelText: o.cancelText,
        danger: !!o.danger,
        icon: o.icon,
        input: o.input,
        duration: 0
      });
    },

    // تنبيه صغير أعلى الصفحة (alert-toast من NDS)
    toast: function (status, title, text, duration) {
      if (global.NDS && global.NDS.Alert && global.NDS.Alert.create) {
        global.NDS.Alert.create({
          variant: status || 'info', title: title || '', description: text || '',
          display: 'toast', position: 'top', duration: duration == null ? 4000 : duration
        });
      }
      return Promise.resolve();
    },

    /* توافق مع SweetAlert 1: swal({ title, text, icon, timer, button(s), dangerMode })
       - buttons: ["لا", "نعم"]  → confirm ويرجع true / null مثل swal
       - buttons: false بدون timer → loading
       - icon success / error / warning / info → نفس النوع، timer = مدة الإغلاق */
    swal: function (o) {
      if (typeof o === 'string') o = { title: o, text: arguments[1], icon: arguments[2] };
      o = o || {};
      var icon = (typeof o.icon === 'string' && ICONS[o.icon]) ? o.icon : null;
      var btns = o.buttons;
      var twoButtons = Array.isArray(btns) ? btns.length > 1 : (btns && typeof btns === 'object' && Object.keys(btns).length > 1);
      if (twoButtons) {
        var labels = Array.isArray(btns) ? btns : [btns.cancel && (btns.cancel.text || btns.cancel), btns.confirm && (btns.confirm.text || btns.confirm)];
        return NdsAlert.confirm({
          title: o.title, text: o.text, danger: !!o.dangerMode,
          cancelText: typeof labels[0] === 'string' ? labels[0] : 'إلغاء',
          confirmText: typeof labels[1] === 'string' ? labels[1] : 'نعم'
        }).then(function (ok) { return ok ? true : null; });
      }
      var noButton = o.button === false || btns === false;
      if (!icon && noButton && !o.timer) return NdsAlert.loading(o.title, o.text);
      var status = icon || 'info';
      var title = o.title || (o.text && !o.title ? o.text : '');
      var text = o.title ? o.text : '';
      return statusAlert(status, {
        title: title,
        text: text,
        duration: o.timer || 0,
        closeText: typeof o.button === 'string' ? o.button : undefined
      });
    },
    replaceSwal: function () {
      var fn = function () { return NdsAlert.swal.apply(NdsAlert, arguments); };
      fn.close = NdsAlert.close;
      global.swal = fn;
    }
  };

  global.NdsAlert = NdsAlert;
})(window);
