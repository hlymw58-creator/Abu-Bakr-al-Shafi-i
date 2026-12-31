
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbz1aEZOg4m8SJoNNw2WOXsn15kAYYkFWTinMHESNmoDIxL63dFDy_Qom4Et5S2nLaVt/exec"; // رابط Apps Script (FX-Security)

(function () {
  "use strict";
  var FX_DEFS = [
    { k: "noContext",   g: "p", d: true,  t: "منع القائمة اليمنى (كليك يمين / ضغط مطوّل)" },
    { k: "noCopy",      g: "p", d: true,  t: "منع تحديد ونسخ النص" },
    { k: "noKeys",      g: "p", d: true,  t: "منع اختصارات F12 / Ctrl+Shift+I / Ctrl+U / Ctrl+S" },
    { k: "noDevtools",  g: "p", d: true,  t: "كشف أدوات المطوّر وتغطية الشاشة (كمبيوتر فقط)" },
    { k: "blurOnLeave", g: "p", d: false, t: "تغبيش الفيديو عند مغادرة التبويب" },
    { k: "noPrtSc",     g: "p", d: true,  t: "تشويش عند الضغط على Print Screen" },
    { k: "wmGuard",     g: "p", d: true,  t: "علامة مائية محمية (اسم + رقم الطالب)" },
    { k: "logEvents",   g: "p", d: true,  t: "تسجيل محاولات التجاوز في الشيت" },
    { k: "hoverLift",   g: "a", d: true,  t: "رفع الكروت عند المرور" },
    { k: "pressScale",  g: "a", d: true,  t: "تأثير الضغط على الأزرار" },
    { k: "loadBar",     g: "a", d: true,  t: "شريط التحميل العلوي" },
    { k: "confetti",    g: "a", d: true,  t: "قصاصات الاحتفال" },
  ];
  var KEY = "fx_flags_v1", lastPro = null, flags = {}, sent = {}, strikes = 0, trapHit = false, lastFetch = 0;
  var coarse = window.matchMedia && matchMedia("(pointer:coarse)").matches;
  var dpr0 = window.devicePixelRatio, POS = [["8%","5%"],["8%","65%"],["75%","5%"],["75%","65%"]], posI = 0, posT = 0;
  var HAS_URL = function () { return /^https:\/\/script\.google\.com\//.test(WEB_APP_URL); };

  function defaults() { var o = {}; FX_DEFS.forEach(function (x) { o[x.k] = x.d; }); return o; }
  function load() { var o = defaults(); try { var c = JSON.parse(localStorage.getItem(KEY) || "{}"); for (var k in o) if (typeof c[k] === "boolean") o[k] = c[k]; } catch (_) {} return o; }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(flags)); } catch (_) {} }
  function bypass() { try { if (localStorage.getItem("fx_test") === "1") return false; return typeof isAdminUser === "function" && isAdminUser(); } catch (_) { return false; } }
  function on(k) { return !!flags[k] && !bypass(); }
  function student() { try { return currentStudent || null; } catch (_) { return null; } }
  function isField(t) { return t && t.closest && t.closest("input,textarea,[contenteditable='true'],.fx-allow-copy"); }
  function box() { return document.getElementById("pvVideoBox"); }
  flags = load();

  function log(ev, det) {
    if (!flags.logEvents || bypass() || !HAS_URL() || sent[ev]) return;
    sent[ev] = 1; var s = student();
    try {
      fetch(WEB_APP_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, keepalive: true,
        body: JSON.stringify({ action: "logEvent", event: ev, details: det || "", phone: s && s.phone || "", name: s && s.name || "",
          deviceId: (typeof getDeviceId === "function" ? getDeviceId() : ""), ua: navigator.userAgent.slice(0, 120) }) }).catch(function () {});
    } catch (_) {}
  }

  function apply() {
    var b = document.body; if (!b) return;
    b.classList.toggle("fx-nocopy", on("noCopy"));
    b.classList.toggle("fx-hoverlift", !!flags.hoverLift);
    b.classList.toggle("fx-press", !!flags.pressScale);
    if (!on("noDevtools")) hideShield();
    if (!on("blurOnLeave")) unblur();
    if (lastPro === null) lastPro = !!flags.proCourses; else if (lastPro !== !!flags.proCourses) { lastPro = !!flags.proCourses; try { renderCourses(); } catch (_) {} }
  }

  document.addEventListener("contextmenu", function (e) { if (on("noContext") && !isField(e.target)) { e.preventDefault(); log("contextmenu"); } }, true);
  ["copy", "cut"].forEach(function (ev) { document.addEventListener(ev, function (e) { if (on("noCopy") && !isField(e.target)) { e.preventDefault(); log("copy"); } }, true); });
  document.addEventListener("dragstart", function (e) { if (on("noCopy") && e.target && e.target.tagName === "IMG") e.preventDefault(); }, true);
  document.addEventListener("keydown", function (e) {
    if (!on("noKeys")) return;
    var c = e.ctrlKey || e.metaKey, cd = e.code, bad = e.key === "F12" ||
      (c && e.shiftKey && (cd === "KeyI" || cd === "KeyJ" || cd === "KeyC")) ||
      (c && (cd === "KeyU" || cd === "KeyS")) ||
      (e.metaKey && e.altKey && (cd === "KeyI" || cd === "KeyJ" || cd === "KeyU" || cd === "KeyC"));
    if (bad) { e.preventDefault(); e.stopPropagation(); log("devkeys", e.code || e.key); }
  }, true);
  document.addEventListener("keyup", function (e) {
    if (e.key !== "PrintScreen" || !on("noPrtSc")) return;
    try { navigator.clipboard && navigator.clipboard.writeText("🔒"); } catch (_) {}
    var v = box(); if (v) { v.classList.add("fx-blur"); setTimeout(function () { if (!(document.hidden && on("blurOnLeave"))) unblur(); }, 1500); }
    log("printscreen");
  });
  function blur() { var v = box(); if (v) v.classList.add("fx-blur"); }
  function unblur() { var v = box(); if (v) v.classList.remove("fx-blur"); }
  document.addEventListener("visibilitychange", function () {
    if (on("blurOnLeave")) { document.hidden ? blur() : unblur(); }
    if (!document.hidden && Date.now() - lastFetch > 120000) fetchFlags();
  });

  var trapImg = new Image(); Object.defineProperty(trapImg, "id", { get: function () { trapHit = true; return ""; } });
  function devOpen() {
    if (coarse) return false;
    var t = trapHit; trapHit = false;
    var sizeHit = Math.abs(window.devicePixelRatio - dpr0) < 0.01 &&
      ((window.outerWidth - window.innerWidth) > 200 || (window.outerHeight - window.innerHeight) > 200);
    return t || sizeHit;
  }
  function showShield() {
    var s = document.getElementById("fxShield");
    if (!s) { s = document.createElement("div"); s.id = "fxShield";
      s.innerHTML = '<div style="font-size:46px">🔒</div><div style="font-size:18px;font-weight:700">تم اكتشاف أدوات المطوّر</div><div style="opacity:.8">أغلقها للمتابعة وسيعود المحتوى تلقائيًا.</div>';
      document.body.appendChild(s); }
    s.classList.add("on");
    document.querySelectorAll("video").forEach(function (v) { try { v.pause(); } catch (_) {} });
  }
  function hideShield() { var s = document.getElementById("fxShield"); if (s) s.classList.remove("on"); }

  function ensureWm() {
    var old = document.getElementById("fxWm"); if (old) old.remove();
    if (!on("wmGuard") || !window.__pvWmStart) return;
    var b = box(); if (!b || !student() || document.getElementById("pv-watermark")) return;
    var host = b.querySelector(".plyr") || (b.querySelector(".pv-drive-frame") && b);
    if (!host) return;
    var wm = document.createElement("div"); wm.id = "pv-watermark";
    host.appendChild(wm); window.__pvWmStart(wm);
  }

  setInterval(function () {
    if (document.hidden) return;
    apply(); ensureWm(); if (Date.now() - lastFetch > 90000) fetchFlags();
    if (!on("noDevtools")) { strikes = 0; return; }
    if (!coarse) { try { console.debug(trapImg); } catch (_) {} }
    if (devOpen()) { if (++strikes >= 2) { showShield(); log("devtools"); } } else { strikes = 0; hideShield(); }
  }, 1500);

  var bar = document.createElement("div"); bar.id = "fxBar"; document.body.appendChild(bar);
  var pend = 0, tm = 0, _f = window.fetch;
  window.fetch = function (u) {
    var p = _f.apply(this, arguments), url = typeof u === "string" ? u : (u && u.url) || "";
    if (flags.loadBar && /script\.google(usercontent)?\.com/.test(url)) {
      if (++pend === 1) tm = setTimeout(function () { if (pend > 0) bar.className = "on"; }, 700);
      var done = function () { pend = Math.max(0, pend - 1); if (!pend) { clearTimeout(tm); if (bar.className === "on") { bar.className = "done"; setTimeout(function () { bar.className = ""; }, 400); } } };
      p.then(done, done);
    }
    return p;
  };

  window.fxConfetti = function () {
    if (!flags.confetti || (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches)) return;
    var cols = ["#ffb300", "#f43f5e", "#22c55e", "#38bdf8", "#a855f7"], root = document.createElement("div");
    root.style.cssText = "position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:2147483002";
    for (var i = 0; i < 36; i++) {
      var p = document.createElement("i");
      p.style.cssText = "position:absolute;top:-14px;left:" + Math.random() * 100 + "%;width:8px;height:14px;border-radius:2px;background:" + cols[i % 5];
      root.appendChild(p);
      p.animate([{ transform: "translateY(0) rotate(0)", opacity: 1 }, { transform: "translateY(" + (innerHeight + 40) + "px) rotate(" + (Math.random() * 720 - 360) + "deg)", opacity: .9 }],
        { duration: 1400 + Math.random() * 1200, delay: Math.random() * 300, easing: "cubic-bezier(.2,.6,.4,1)", fill: "forwards" });
    }
    document.body.appendChild(root); setTimeout(function () { root.remove(); }, 3200);
  };

  function fetchFlags() {
    lastFetch = Date.now();
    var st = student();
    callScript(GOOGLE_SCRIPT_URL, { action: "flags", phone: (st && st.phone) || String(Math.floor(Math.random() * 1e9)) }).then(function (r) {
      if (r.type !== "ok" || !r.data.flags || !Object.keys(r.data.flags).length) return;
      var o = defaults(); for (var k in o) if (typeof r.data.flags[k] === "boolean") o[k] = r.data.flags[k];
      flags = o; persist(); apply();
    });
  }

  window.fxOpenAdmin = function () {
    var cur = Object.assign({}, flags);
    var row = function (x) { return '<label class="fx-row"><span>' + escapeHtml(x.t) + '</span><span class="fx-sw"><input type="checkbox" data-k="' + x.k + '"' + (cur[x.k] ? " checked" : "") + '><i></i></span></label>'; };
    var body = adminBody();
    body.innerHTML = '<h3 class="modal-title">🛡️ الحماية والمؤثرات</h3>' +
      '<label class="fx-row"><span>🧪 جرّب الحماية على جهازي (الأدمن مستثنى منها عادةً)</span><input type="checkbox"' + (localStorage.getItem("fx_test") ? " checked" : "") + ' onchange="this.checked?localStorage.setItem(\'fx_test\',\'1\'):localStorage.removeItem(\'fx_test\')"></label>' +
      '<div class="fx-sec">🔒 الحماية</div>' + FX_DEFS.filter(function (x) { return x.g === "p"; }).map(row).join("") +
      '<div class="fx-sec">✨ المؤثرات</div>' + FX_DEFS.filter(function (x) { return x.g === "a"; }).map(row).join("") +
      '<div id="fxMsg" style="margin:10px 0;text-align:center;min-height:20px"></div>' +
      '<button class="btn-submit" id="fxSave">💾 حفظ وتطبيق</button>' +
      '<button class="btn-submit" style="background:#757575" onclick="renderAdminHome()">رجوع</button>';
    body.querySelectorAll("input[data-k]").forEach(function (i) { i.onchange = function () { cur[i.dataset.k] = i.checked; save(); }; });
    var msg = function (t, ok) { var m = document.getElementById("fxMsg"); if (m) { m.textContent = t; m.style.color = ok ? "#2e7d32" : "#c62828"; } };
    var save = function () {
      msg("جاري الحفظ...", true);
      mAdmin({ action: "adminSetFlags", flags: cur }).then(function (r) {
        if (!r) return;
        if (r.type === "ok") { flags = Object.assign({}, cur); persist(); apply(); msg("تم الحفظ ✅ يصل للطلاب خلال دقيقتين", true); }
        else msg("فشل الحفظ، تأكد من تحديث كود الـ Worker", false);
      });
    };
    document.getElementById("fxSave").onclick = save;
  };

  window.fxFlag = function (k) { return !!flags[k]; };
  apply(); fetchFlags();
})();
