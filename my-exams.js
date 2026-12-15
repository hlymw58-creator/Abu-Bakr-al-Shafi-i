/* my-exams.js — صفحة "امتحاناتي" (HTML + CSS + JS في ملف واحد)
   1) ضع في صفحة المنصة:  <div id="myExamsRoot"></div>  داخل قسم "امتحاناتي"
   2) <script src="my-exams.js"></script>
   التحديث تلقائي: عند ظهور القسم، وعند إغلاق نافذة الاختبار/تسليمه (أحداث exam:closed / exam:submitted).
   لو القسم بيتبني بالـ JS بعد التحميل: MyExams.mount('#myExamsRoot') ثم MyExams.open() عند فتحه. */
(function () {
  var CFG = Object.assign({
    api: 'https://script.google.com/macros/s/AKfycbzweziUL7Q3o62k-Ci16kbHho1EWseeXbZlbC4X3SC61KsVrQenlrUMCGoDrG1u1zvWRg/exec',
    root: '#myExamsRoot',
    fresh: 10000 // لا يُعاد الجلب لو آخر تحديث أحدث من كده (ms)
  }, window.MY_EXAMS_CONFIG);
  var root, busy = false, again = false, last = 0, shown = '';

  var css =
    '.mex{max-width:960px;margin:0 auto;padding:16px;direction:rtl;color:var(--text-color,#222);font-family:inherit}.mex *{box-sizing:border-box}' +
    '.mex-sum{display:flex;align-items:center;gap:20px;padding:22px;margin-bottom:18px;border-radius:20px;color:#fff;background:linear-gradient(135deg,var(--primary-color,#1b5e20),var(--primary-hover,#2e7d32));box-shadow:0 8px 24px rgba(27,94,32,.25)}' +
    '.mex-ring{flex:none;width:112px;height:112px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#facc15 calc(var(--p)*1%),rgba(255,255,255,.22) 0)}' +
    '.mex-ring::before{content:"";grid-area:1/1;width:88px;height:88px;border-radius:50%;background:var(--primary-color,#1b5e20)}' +
    '.mex-ring b{grid-area:1/1;z-index:1;font-size:1.3rem;font-weight:800;direction:ltr}' +
    '.mex-sum h2{margin:0 0 4px;font-size:1.5rem;font-weight:800;color:#fff}.mex-sub{opacity:.85;font-size:.9rem}' +
    '.mex-stats{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}.mex-stats span{background:rgba(255,255,255,.16);border-radius:999px;padding:4px 14px;font-weight:700;font-size:.9rem}' +
    '.mex-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px}' +
    '.mex-card{background:var(--card-bg,#fff);border:1px solid var(--border-color,#e0e0e0);border-radius:16px;padding:16px;box-shadow:0 2px 10px rgba(0,0,0,.05)}' +
    '.mex-card h3{margin:0 0 10px;font-size:1.05rem;font-weight:800;line-height:1.5}' +
    '.mex-row{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}' +
    '.mex-score{font-size:1.6rem;font-weight:800;direction:ltr}' +
    '.mex-pct{padding:2px 12px;border-radius:999px;font-weight:800;font-size:.9rem;color:#fff;background:var(--c);direction:ltr}' +
    '.mex-bar{height:10px;border-radius:99px;background:var(--border-color,#e0e0e0);overflow:hidden}' +
    '.mex-bar i{display:block;height:100%;border-radius:99px;background:var(--c);animation:mexW .7s ease}' +
    '.mex-date{margin-top:8px;font-size:.8rem;opacity:.65}' +
    '.mex-g{--c:#22c55e}.mex-o{--c:#f59e0b}.mex-r{--c:#ef4444}' +
    '.mex-empty{text-align:center;padding:44px 20px;border:2px dashed var(--border-color,#e0e0e0);border-radius:20px;background:var(--card-bg,#fff)}' +
    '.mex-empty .ic{font-size:3rem}.mex-empty h3{margin:.4rem 0;font-size:1.2rem;font-weight:800}.mex-empty p{margin:0;opacity:.75}' +
    '.mex-hello{margin:0 0 14px;font-size:1.4rem;font-weight:800;color:var(--primary-color,#1b5e20)}' +
    '.mex-sk{height:130px;border-radius:16px;background:linear-gradient(90deg,var(--border-color,#e0e0e0) 25%,var(--card-bg,#fff) 50%,var(--border-color,#e0e0e0) 75%);background-size:200% 100%;animation:mexS 1.2s infinite}' +
    '@keyframes mexW{from{width:0}}@keyframes mexS{to{background-position:-200% 0}}' +
    '@media(max-width:520px){.mex-sum{flex-direction:column;text-align:center}.mex-stats{justify-content:center}}' +
    '@media(prefers-reduced-motion:reduce){.mex *{animation:none!important}}';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function stu() {
    if (window.SHAFEEI_STUDENT) return window.SHAFEEI_STUDENT;
    try { return JSON.parse(localStorage.getItem('shafeei_student') || 'null') || {}; } catch (e) { return {}; }
  }
  function nameOf(s) { return s.name || s.fullName || s.studentName || ''; }
  function key(s) { return 'myexams:' + String(s.phone || '').replace(/\D/g, '').slice(-10); }
  function read(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function write(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function tone(p) { return p >= 85 ? 'g' : p >= 50 ? 'o' : 'r'; }
  function ts(a) { var t = Date.parse(String(a || '').replace(' ', 'T')); return isNaN(t) ? 0 : t; }
  function when(a) {
    var t = ts(a);
    return t ? new Date(t).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }) : esc(a || '');
  }

  function paint(html) { if (root) root.innerHTML = html; }
  function skeleton() { paint('<div class="mex-grid"><div class="mex-sk"></div><div class="mex-sk"></div><div class="mex-sk"></div></div>'); shown = ''; }

  function show(d, s) {
    var sig = JSON.stringify(d);
    if (sig === shown) return;
    shown = sig;
    var name = esc(d.name || nameOf(s)), ex = d.exams || [];
    if (!ex.length) {
      return paint((name ? '<h2 class="mex-hello">أهلاً ' + name + '</h2>' : '') +
        '<div class="mex-empty"><div class="ic">📝</div><h3>لم تؤدِّ أي اختبارات بعد</h3>' +
        '<p>ستظهر درجاتك هنا تلقائياً فور أدائك أول اختبار.</p></div>');
    }
    var S = 0, T = 0;
    ex.forEach(function (e) { S += e.score; T += e.total; });
    var pct = T ? Math.round(S / T * 1000) / 10 : 0;
    var list = ex.map(function (e, i) { return { e: e, i: i, t: ts(e.at) }; })
      .sort(function (a, b) { return b.t - a.t || b.i - a.i; });
    paint('<div class="mex-sum"><div class="mex-ring" style="--p:' + pct + '"><b>' + pct + '%</b></div><div>' +
      '<h2>' + name + '</h2><div class="mex-sub">النسبة التراكمية في كل اختباراتك</div>' +
      '<div class="mex-stats"><span>عدد الاختبارات: ' + ex.length + '</span><span>المجموع: ' + S + ' / ' + T + '</span></div></div></div>' +
      '<div class="mex-grid">' + list.map(function (x) {
        var e = x.e, p = e.total ? Math.round(e.score / e.total * 1000) / 10 : 0;
        return '<div class="mex-card mex-' + tone(p) + '"><h3>' + esc(e.title) + '</h3>' +
          '<div class="mex-row"><span class="mex-score">' + e.score + ' / ' + e.total + '</span><span class="mex-pct">' + p + '%</span></div>' +
          '<div class="mex-bar"><i style="width:' + Math.min(100, p) + '%"></i></div>' +
          (e.at ? '<div class="mex-date">' + when(e.at) + '</div>' : '') + '</div>';
      }).join('') + '</div>');
  }

  function sync(force) {
    var s = stu();
    if (!s.phone) { shown = ''; return paint('<div class="mex-empty"><div class="ic">🔐</div><h3>سجّل الدخول لعرض امتحاناتك</h3></div>'); }
    var k = key(s), cached = read(k), now = Date.now();
    if (cached) show(cached.d, s); else if (root && !shown) skeleton();
    if (busy) { if (force) again = true; return; }
    if (force ? now - last < 2500 : (cached && now - cached.t < CFG.fresh)) return;
    busy = true; last = now;
    fetch(CFG.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'myExams', phone: s.phone, name: nameOf(s) }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.status !== 'ok') throw new Error(d.message);
        write(k, { t: Date.now(), d: d });
        show(d, s);
      })
      .catch(function () {
        if (!cached) { shown = ''; paint('<div class="mex-empty"><div class="ic">📡</div><h3>تعذّر تحميل درجاتك</h3><p>سنحاول تلقائياً عند عودة الاتصال.</p></div>'); }
      })
      .then(function () { busy = false; if (again) { again = false; sync(true); } });
  }

  function mount(el) {
    root = typeof el === 'string' ? document.querySelector(el) : el;
    if (!root) return;
    shown = ''; root.classList.add('mex');
    if (!document.getElementById('mex-css')) {
      var st = document.createElement('style'); st.id = 'mex-css'; st.textContent = css; document.head.appendChild(st);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { if (en[0].isIntersecting) sync(false); }).observe(root);
    }
    sync(false);
  }

  document.addEventListener('exam:closed', function () { sync(true); });
  document.addEventListener('exam:submitted', function () { sync(true); });
  window.addEventListener('online', function () { sync(true); });

  window.MyExams = {
    mount: mount,
    open: function () { sync(false); },
    refresh: function (f) { sync(f !== false); },
    clear: function () { try { sessionStorage.removeItem(key(stu())); } catch (e) {} shown = ''; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mount(CFG.root); });
  else mount(CFG.root);
})();
