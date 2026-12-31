
(function () {
  "use strict";
  var ADMIN_BYPASS = true; // true: حساب الأدمن مستثنى (للفحص). خليها false لو عايز المنع يشمل الأدمن كمان
  var MSG = "تم إيقاف الفيديو لأن أدوات المطوّر مفتوحة. أغلقها ثم ادخل من جديد.";
  var coarse = !!(window.matchMedia && matchMedia("(pointer:coarse)").matches);
  var dpr0 = window.devicePixelRatio, hit = false, busy = false;
  var trap = new Image();
  Object.defineProperty(trap, "id", { get: function () { hit = true; return ""; } });

  function playerOpen() { var o = document.getElementById("pvOverlay"); return !!(o && o.classList.contains("active")); }
  function bypass() { try { return ADMIN_BYPASS && typeof isAdminUser === "function" && isAdminUser(); } catch (_) { return false; } }

  // كشف أدوات المطوّر: (1) توقف debugger (2) فخ الـ Console (3) فرق حجم النافذة لو مثبّتة
  function devtoolsOpen() {
    if (coarse) return false;
    var t0 = performance.now();
    try { (function () { debugger; })(); } catch (_) {}
    if (performance.now() - t0 > 120) return true;
    try { console.debug(trap); } catch (_) {}
    if (hit) { hit = false; return true; }
    var sameZoom = Math.abs(window.devicePixelRatio - dpr0) < 0.01;
    return sameZoom && ((window.outerWidth - window.innerWidth) > 200 || (window.outerHeight - window.innerHeight) > 200);
  }

  function showCover() {
    var c = document.getElementById("pvDgCover");
    if (!c) {
      c = document.createElement("div"); c.id = "pvDgCover";
      c.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#000;color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;direction:rtl;font-size:18px;line-height:1.8";
      c.textContent = MSG;
      document.body.appendChild(c);
    }
  }

  // إيقاف الفيديو + قفل النافذة + إعادة تشغيل المنصة (مع حماية من حلقة إعادة تحميل لا نهائية)
  function lock() {
    if (busy) return; busy = true;
    showCover();
    try { document.querySelectorAll("video,audio").forEach(function (v) { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (_) {} }); } catch (_) {}
    try { if (typeof closeProtectedPlayer === "function") closeProtectedPlayer(); } catch (_) {}
    var n = 0, now = Date.now();
    try {
      var s = JSON.parse(sessionStorage.getItem("pvdg") || "{}");
      n = (now - (s.t || 0) < 15000) ? (s.n || 0) : 0;
      sessionStorage.setItem("pvdg", JSON.stringify({ t: now, n: n + 1 }));
    } catch (_) {}
    if (n < 2) setTimeout(function () { location.reload(); }, 200);
    else setTimeout(function () { var c = document.getElementById("pvDgCover"); if (c) c.remove(); busy = false; }, 2500);
  }

  // منع الدخول: لو أدوات المطوّر مفتوحة من قبل فتح الصفحة
  function wrap(name) {
    var orig = window[name];
    if (typeof orig !== "function" || orig.__pvdg) return;
    var w = function () {
      if (!bypass() && !busy && devtoolsOpen()) { lock(); return; }
      return orig.apply(this, arguments);
    };
    w.__pvdg = true; window[name] = w;
  }
  wrap("openProtectedPlayer");
  wrap("pvStartPlayback");

  // مراقبة مستمرة أثناء فتح البلاير فقط
  setInterval(function () {
    if (document.hidden || busy || coarse || !playerOpen() || bypass()) return;
    if (devtoolsOpen()) lock();
  }, 1000);
  window.addEventListener("resize", function () {
    if (busy || coarse || !playerOpen() || bypass()) return;
    setTimeout(function () { if (playerOpen() && devtoolsOpen()) lock(); }, 250);
  });

  // كليك يمين + اختصارات أدوات المطوّر: ممنوعة أثناء البلاير بدون أي شروط أو أعلام
  document.addEventListener("contextmenu", function (e) {
    if (playerOpen() && !bypass()) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener("keydown", function (e) {
    if (!playerOpen() || bypass()) return;
    var c = e.ctrlKey || e.metaKey, cd = e.code;
    var bad = e.key === "F12" ||
      (c && e.shiftKey && (cd === "KeyI" || cd === "KeyJ" || cd === "KeyC")) ||
      (c && (cd === "KeyU" || cd === "KeyS")) ||
      (e.metaKey && e.altKey && (cd === "KeyI" || cd === "KeyJ" || cd === "KeyU" || cd === "KeyC"));
    if (bad) { e.preventDefault(); e.stopPropagation(); }
  }, true);
})();
