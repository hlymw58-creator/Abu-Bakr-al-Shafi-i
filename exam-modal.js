/* exam-modal.js — نافذة الاختبار المدمجة (بدون خروج من المنصة)
   الاستخدام: <script src="exam-modal.js"></script> في index.html المنصة.
   أي رابط اختبار (Google Forms / صفحة اختباراتك ?id=…) يُفتح تلقائياً داخل النافذة.
   إعدادات اختيارية قبل تحميل الملف:
   window.EXAM_MODAL_CONFIG = { examPageHosts:['your-user.github.io'], linkSelector:'.lesson-exam a' };
   لو بيانات الطالب في المنصة مخزّنة بشكل مختلف: window.SHAFEEI_STUDENT = {name:'..', phone:'..'} */
(function () {
  var CFG = window.EXAM_MODAL_CONFIG || {};
  var HOSTS = CFG.examPageHosts || [location.hostname];
  var SEL = CFG.linkSelector || 'a[data-exam-link],a.exam-link,.exam-link a,.btn-homework';
  var BACK = CFG.backClosesModal !== false;
  var root, frame, loader, pushed = false, skipPop = false;

  function student() {
    if (window.SHAFEEI_STUDENT) return window.SHAFEEI_STUDENT;
    try { return JSON.parse(localStorage.getItem('shafeei_student') || 'null') || {}; } catch (e) { return {}; }
  }
  function nameOf(s) { return s.name || s.fullName || s.studentName || ''; }

  // تحويل الرابط للصيغة المناسبة للـ iframe (null = رابط ليس اختباراً)
  function toEmbed(raw, forced) {
    var u, s = student();
    try { u = new URL(raw, location.href); } catch (e) { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    if (u.hostname === 'docs.google.com' && /^\/forms\//.test(u.pathname)) { u.searchParams.set('embedded', 'true'); return u.href; }
    if (u.hostname === 'forms.gle') return u.href;
    if (HOSTS.indexOf(u.hostname) > -1 && u.searchParams.get('id')) {
      if (s.phone) u.searchParams.set('phone', s.phone);
      if (nameOf(s)) u.searchParams.set('name', nameOf(s));
      return u.href;
    }
    return forced ? u.href : null;
  }

  function build() {
    if (root) return;
    var st = document.createElement('style');
    st.textContent =
      '#xm-root{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;height:100vh;height:100dvh;background:var(--bg-color,#f4f6f8);direction:rtl;font-family:inherit}' +
      '#xm-root[hidden]{display:none}' +
      '.xm-bar{flex:none;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 12px;padding-top:max(8px,env(safe-area-inset-top));background:var(--primary-color,#1b5e20);color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.25)}' +
      '.xm-who{flex:1;min-width:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
      '.xm-chip{display:inline-flex;align-items:center;gap:8px;max-width:100%;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,.16);font-weight:700;font-size:.9rem}' +
      '.xm-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.xm-chip small{opacity:.8;font-weight:600}' +
      '.xm-btn{border:0;border-radius:10px;padding:8px 14px;font:inherit;font-weight:800;cursor:pointer;white-space:nowrap}' +
      '.xm-copy{padding:3px 10px;font-size:.8rem;background:#fff;color:var(--primary-color,#1b5e20)}' +
      '.xm-close{background:#fff;color:#b71c1c}' +
      '.xm-body{flex:1;min-height:0;position:relative;background:#fff}' +
      '.xm-body iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}' +
      '.xm-load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#fff;color:#555;font-weight:700;transition:opacity .3s;pointer-events:none}';
    document.head.appendChild(st);
    root = document.createElement('div');
    root.id = 'xm-root'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.innerHTML =
      '<div class="xm-bar"><div class="xm-who">' +
      '<div class="xm-chip">👤 <span class="xm-name"></span></div>' +
      '<div class="xm-chip">📱 <span class="xm-phone" dir="ltr"></span><button type="button" class="xm-btn xm-copy">نسخ</button></div>' +
      '<small style="opacity:.85">اكتب اسمك ورقمك كما هما بالضبط</small></div>' +
      '<button type="button" class="xm-btn xm-close">إنهاء والعودة ✕</button></div>' +
      '<div class="xm-body"><iframe title="الاختبار" allow="clipboard-write; fullscreen" referrerpolicy="no-referrer-when-downgrade"></iframe>' +
      '<div class="xm-load">جاري تحميل الاختبار...</div></div>';
    document.body.appendChild(root);
    frame = root.querySelector('iframe'); loader = root.querySelector('.xm-load');
    frame.addEventListener('load', function () { if (frame.getAttribute('src') !== 'about:blank') loader.style.opacity = 0; });
    root.querySelector('.xm-close').onclick = function () { close(); };
    root.querySelector('.xm-copy').onclick = function (e) { copy(root.querySelector('.xm-phone').textContent, e.currentTarget); };
  }

  function copy(txt, btn) {
    var done = function () { var o = btn.textContent; btn.textContent = 'تم ✓'; setTimeout(function () { btn.textContent = o; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(done, fallback);
    fallback();
    function fallback() {
      var t = document.createElement('textarea'); t.value = txt; t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      t.remove();
    }
  }

  function open(url) {
    build();
    var s = student();
    root.querySelector('.xm-name').textContent = nameOf(s) || '—';
    root.querySelector('.xm-phone').textContent = s.phone || '—';
    loader.style.opacity = 1;
    frame.src = url;
    root.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    if (BACK) { history.pushState({ xm: 1 }, ''); pushed = true; }
  }
  function close(fromPop) {
    if (!root || root.hidden) return;
    root.hidden = true; frame.src = 'about:blank';
    document.documentElement.style.overflow = '';
    if (pushed) { pushed = false; if (!fromPop) { skipPop = true; history.back(); } }
    document.dispatchEvent(new CustomEvent('exam:closed'));
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var url = toEmbed(a.href, a.matches(SEL));
    if (!url) return;
    e.preventDefault(); open(url); // بدون stopPropagation علشان علامة "تم الواجب" تشتغل
  }, true);

  // زر الرجوع في الموبايل يقفل النافذة بدل ما يخرج من المنصة
  window.addEventListener('popstate', function (e) {
    if (skipPop) { skipPop = false; e.stopImmediatePropagation(); return; }
    if (root && !root.hidden) { e.stopImmediatePropagation(); pushed = false; close(true); }
  }, true);

  // صفحة الاختبار تبعت إشارة فور التسليم → تحديث الدرجات فوراً
  window.addEventListener('message', function (e) {
    if (frame && e.source === frame.contentWindow && e.data && e.data.type === 'shafeei-exam-done')
      document.dispatchEvent(new CustomEvent('exam:submitted'));
  });

  window.ExamModal = { open: function (u) { var x = toEmbed(u, true); if (x) open(x); }, close: function () { close(); } };
})();
