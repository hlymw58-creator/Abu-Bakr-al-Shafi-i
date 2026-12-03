/* ذمّة الفجر — ودجت تسجيل صلاة الفجر + صفحة الإحصائيات (#/fajr-stats)
   Firebase Realtime Database (compat SDK). يتحمّل بـ <script src="fajr-widget.js"></script> قبل </body>. */
(function () {
  "use strict";

  /* ========= 1) الإعدادات: تم دمج بيانات مشروع Firebase الخاصة بك بالكامل ========= */
  var CFG = window.FAJR_CONFIG || {
    apiKey: "AIzaSyAfB1GU3rl_0_A4Pc8zatbPbRJuVMWQ-wQ",
    authDomain: "halem-fb2c4.firebaseapp.com",
    databaseURL: "https://halem-fb2c4-default-rtdb.firebaseio.com",
    projectId: "halem-fb2c4",
    appId: "1:255385987919:web:daddd84fdb308f17b0b33a"
  };
  if (/PASTE/.test(CFG.apiKey + CFG.databaseURL)) { console.warn("[fajr] ضع إعدادات Firebase في FAJR_CONFIG"); return; }

  var SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  var ROOT = "fajr_tracker", BEFORE = 30, AFTER = 60, NOTE_MAX = 60;
  /* تلميحات مبكرة للمتصفح: اتصال + تحميل مسبق للـ SDK (بيشتغل فورًا قبل بناء الواجهة) */
  (function () {
    try {
      var h = document.head || document.documentElement;
      [["preconnect", "https://www.gstatic.com"], ["preconnect", CFG.databaseURL], ["preload", SDK + "firebase-app-compat.js", "script"], ["preload", SDK + "firebase-database-compat.js", "script"]].forEach(function (a) {
        var l = document.createElement("link"); l.rel = a[0]; l.href = a[1]; if (a[2]) l.as = a[2]; if (a[0] === "preconnect") l.crossOrigin = ""; h.appendChild(l);
      });
      /* خط Cairo (لو المنصة مش محمّلاه بالفعل) */
      if (!document.querySelector('link[href*="family=Cairo"]')) {
        var f = document.createElement("link"); f.rel = "stylesheet"; f.href = "https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800&display=swap"; h.appendChild(f);
      }
    } catch (_) {}
  })();
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; };

  /* ========= 2) أدوات الوقت (توقيت القاهرة) ========= */
  function dayKey(d) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(d || new Date()); }
  function nowMins() {
    var p = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    var g = function (t) { return +(p.find(function (x) { return x.type === t; }) || { value: 0 }).value; };
    return (g("hour") % 24) * 60 + g("minute");
  }
  function addDays(key, n) { var a = key.split("-").map(Number), d = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n)); return d.toISOString().slice(0, 10); }
  function arDigits(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }

  var fajrMins = null;
  function loadFajr() {
    var k = "fajr_time_" + dayKey(), c = ls(k);
    if (c) { fajrMins = +c; return Promise.resolve(); }
    var ctl = window.AbortController ? new AbortController() : null; if (ctl) setTimeout(function () { ctl.abort(); }, 8000);
    return fetch("https://api.aladhan.com/v1/timingsByCity?city=Cairo&country=Egypt&method=5", ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { return r.json(); })
      .then(function (d) { var t = d.data.timings.Fajr.split(":"); fajrMins = (+t[0]) * 60 + (+t[1]); ls(k, fajrMins); })
      .catch(function () { var o = ls("fajr_time_last"); if (o) fajrMins = +o; });
  }
  function inWindow() { if (fajrMins == null) return false; var n = nowMins(); return n >= fajrMins - BEFORE && n <= fajrMins + AFTER; }

  /* ========= 3) هوية الطالب (هاش للموبايل — مفيش رقم تليفون في قاعدة البيانات) ========= */
  function student() { try { return currentStudent; } catch (_) { return null; } }
  function uidOf(phone) {
    var s = "fajr|" + phone;
    if (!(window.crypto && crypto.subtle)) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return "u" + h.toString(36); }
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)).then(function (b) {
      return "u" + Array.prototype.map.call(new Uint8Array(b).slice(0, 10), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    });
  }

  /* ========= 4) Firebase ========= */
  var db = null, dbP = null;
  /* تحميل متوازي: الملفين بيتنزّلوا مع بعض (async=false بيحافظ على ترتيب التنفيذ: app ثم database) */
  function load(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.async = false; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function getDb() {
    if (dbP) return dbP;
    var hasApp = window.firebase && firebase.app, hasDb = hasApp && firebase.database;
    dbP = Promise.all([hasApp ? 0 : load(SDK + "firebase-app-compat.js"), hasDb ? 0 : load(SDK + "firebase-database-compat.js")])
      .then(function () {
        var app = firebase.apps.filter(function (a) { return a.name === "fajr"; })[0] || firebase.initializeApp(CFG, "fajr");
        db = app.database(); return db;
      }).catch(function (e) { dbP = null; throw e; });
    return dbP;
  }

  /* ========= 5) الستايل ========= */
  var css = ""
    + "#fjW{--fj-gold:#D8B66A;--fj-ivory:#F3EBDD;position:fixed;top:var(--fj-top,20px);right:20px;z-index:9999;width:322px;max-width:calc(100vw - 16px);box-sizing:border-box;direction:rtl;font-family:'Cairo','Tajawal',system-ui,sans-serif;color:var(--fj-ivory);"
    + "background:linear-gradient(155deg,rgba(23,61,49,.88) 0%,rgba(16,45,36,.9) 55%,rgba(14,34,48,.88) 100%);-webkit-backdrop-filter:blur(14px) saturate(120%);backdrop-filter:blur(14px) saturate(120%);"
    + "border:1px solid rgba(216,182,106,.28);border-radius:22px;padding:14px 16px 16px;box-shadow:0 1px 0 rgba(255,255,255,.06) inset,0 18px 40px -12px rgba(0,0,0,.55),0 4px 14px rgba(0,0,0,.25);"
    + "opacity:0;visibility:hidden;pointer-events:none;transform:translateY(-6px) scale(.96);transform-origin:top center;transition:opacity .3s ease,transform .3s cubic-bezier(.2,.8,.2,1),visibility 0s linear .3s}"
    + "#fjW.on{opacity:1;visibility:visible;pointer-events:auto;transform:none;transition-delay:0s}"
    + "#fjW.fj-glow{animation:fjGlow 1.7s ease-out}@keyframes fjGlow{40%{box-shadow:0 0 38px 6px rgba(216,182,106,.5),0 18px 40px -12px rgba(0,0,0,.55)}}"
    + "#fjW .fj-top{display:flex;align-items:center;gap:8px;margin-bottom:12px;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}"
    + "#fjW.fj-drag{transition:none;box-shadow:0 0 0 1px rgba(216,182,106,.35),0 26px 50px -12px rgba(0,0,0,.65)}#fjW.fj-drag .fj-top{cursor:grabbing}"
    + "#fjW .fj-sun{width:36px;height:36px;flex:none;filter:drop-shadow(0 0 7px rgba(216,182,106,.4));animation:fjBreath 7s ease-in-out infinite}"
    + "@keyframes fjBreath{0%,100%{transform:scale(1);opacity:.88}50%{transform:scale(1.09);opacity:1}}"
    + "#fjW .fj-t{flex:1;font-weight:800;font-size:22px;line-height:1.3;color:var(--fj-gold);background:linear-gradient(90deg,#F3EBDD 0%,#D8B66A 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}"
    + "#fjW.on .fj-t{animation:fjSlide .55s .1s cubic-bezier(.2,.8,.2,1) both}@keyframes fjSlide{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}"
    + "#fjW .fj-ib{width:32px;height:32px;border-radius:50%;border:1px solid rgba(216,182,106,.28);background:rgba(243,235,221,.06);color:var(--fj-ivory);cursor:pointer;padding:0;flex:none;display:inline-flex;align-items:center;justify-content:center;transition:background .2s,border-color .2s,transform .2s}"
    + "#fjW .fj-ib svg{width:16px;height:16px;display:block}"
    + "@media(hover:hover){#fjW .fj-ib:hover{background:rgba(216,182,106,.2);border-color:rgba(216,182,106,.6);color:#fff}}"
    + "#fjW .fj-ib:active{transform:scale(.9)}#fjW .fj-ib:focus-visible,#fjW .fj-btn:focus-visible,#fjW .fj-cta:focus-visible{outline:2px solid var(--fj-gold);outline-offset:2px}"
    + "#fjW .fj-badge{display:flex;align-items:center;gap:9px;background:rgba(243,235,221,.07);border:1px solid rgba(243,235,221,.09);border-radius:14px;padding:9px 12px;font-size:16px;font-weight:700}"
    + "#fjW .fj-dot{width:10px;height:10px;border-radius:50%;background:#8a8f87;flex:none;transition:background .4s}"
    + "#fjW.open .fj-dot{background:#3ddc84;animation:fjP 1.8s infinite}@keyframes fjP{0%{box-shadow:0 0 0 0 rgba(61,220,132,.55)}100%{box-shadow:0 0 0 10px rgba(61,220,132,0)}}"
    + "#fjW #fjCnt{white-space:nowrap}"
    + "#fjW .fj-st{margin-right:auto;font-size:12px;font-weight:700;padding:2px 10px;border-radius:20px;background:rgba(138,143,135,.2);color:#c9cdc4;white-space:nowrap;transition:background .4s,color .4s}"
    + "#fjW.open .fj-st{background:rgba(61,220,132,.16);color:#8ff0b6}"
    + "#fjW.fj-ok .fj-dot{background:var(--fj-gold);animation:none}#fjW.fj-ok .fj-st{background:rgba(216,182,106,.18);color:var(--fj-gold)}"
    + "#fjW .fj-btn{position:relative;width:100%;margin-top:12px;padding:13px 14px;border:0;border-radius:16px;font:inherit;font-weight:800;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px;color:var(--fj-ivory);background:linear-gradient(135deg,#1f7a4f,#14583a);box-shadow:0 10px 20px -10px rgba(31,122,79,.9),0 0 0 1px rgba(216,182,106,.28) inset;transition:transform .2s,box-shadow .3s,filter .3s,background .6s,color .6s}"
    + "#fjW .fj-btn svg{width:20px;height:20px;flex:none}"
    + "@media(hover:hover){#fjW .fj-btn:not(:disabled):hover{transform:translateY(-1px);filter:brightness(1.1);box-shadow:0 14px 24px -10px rgba(31,122,79,.95),0 0 0 1px rgba(216,182,106,.5) inset}}"
    + "#fjW .fj-btn:not(:disabled):active{transform:scale(.97)}"
    + "#fjW .fj-btn:disabled{opacity:.5;cursor:not-allowed;filter:saturate(.5)}"
    + "#fjW .fj-btn.done{opacity:1;filter:none;cursor:default;background:linear-gradient(135deg,#17513a,#0f3d2b);color:#E9CD8C;box-shadow:0 0 0 1px rgba(216,182,106,.5) inset}"
    + "#fjW .fj-chk{display:inline-flex;animation:fjPop .55s cubic-bezier(.2,1.5,.4,1)}@keyframes fjPop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}"
    + "#fjW .fj-chk path{stroke-dasharray:24;stroke-dashoffset:0;animation:fjDraw .5s .15s ease-out both}@keyframes fjDraw{from{stroke-dashoffset:24}to{stroke-dashoffset:0}}"
    + "#fjW .fj-msg{font-size:13.5px;line-height:1.7;margin-top:8px;color:#d9d2c0;text-align:center}#fjW .fj-msg:empty{display:none}"
    + "#fjW #fjAfter>*{animation:fjUp .5s both}@keyframes fjUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}"
    + "#fjW .fj-cta{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:10px;padding:10px;border-radius:14px;background:rgba(216,182,106,.12);border:1px solid rgba(216,182,106,.35);color:var(--fj-gold);font-weight:700;font-size:15px;cursor:pointer;text-decoration:none;transition:background .2s,border-color .2s}"
    + "#fjW .fj-cta svg{width:18px;height:18px;flex:none}"
    + "@media(hover:hover){#fjW .fj-cta:hover{background:rgba(216,182,106,.2);border-color:rgba(216,182,106,.6)}}"
    + "#fjW .fj-tick{margin-top:10px;height:36px;overflow:hidden;position:relative;border-radius:20px;background:rgba(243,235,221,.05);border:1px solid rgba(243,235,221,.1)}"
    + "#fjW .fj-tick span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 14px;font-size:14px;color:#e8dfca;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:transform .5s ease,opacity .5s}"
    + "#fjW .fj-tick span::before{content:\"\";width:6px;height:6px;margin-left:9px;transform:rotate(45deg);background:var(--fj-gold);flex:none}"
    + "#fjW .fj-note{display:flex;gap:6px;margin-top:10px}#fjW .fj-note input{flex:1;min-width:0;border-radius:20px;border:1px solid rgba(216,182,106,.28);background:rgba(0,0,0,.28);color:var(--fj-ivory);padding:9px 14px;font:inherit;font-size:16px;transition:border-color .2s}"
    + "#fjW .fj-note input::placeholder{color:rgba(243,235,221,.45)}#fjW .fj-note input:focus{outline:none;border-color:rgba(216,182,106,.75)}"
    + "#fjW .fj-note button{border:0;border-radius:20px;padding:0 18px;background:var(--fj-gold);color:#102D24;font:inherit;font-weight:800;font-size:15px;cursor:pointer;transition:filter .2s,transform .2s}"
    + "#fjW .fj-note button:hover{filter:brightness(1.08)}#fjW .fj-note button:active{transform:scale(.95)}"
    + "#fjPill{position:fixed;top:calc(var(--fj-top,20px) + 8px);left:50%;transform:translate(-50%,-30px);opacity:0;z-index:10000;pointer-events:none;display:flex;align-items:center;gap:9px;background:linear-gradient(135deg,rgba(23,61,49,.96),rgba(16,45,36,.96));color:#F3EBDD;border:1px solid rgba(216,182,106,.45);border-radius:30px;padding:10px 20px;font-family:'Cairo','Tajawal',system-ui,sans-serif;font-weight:800;font-size:15px;box-shadow:0 14px 28px -10px rgba(0,0,0,.6);transition:opacity .4s,transform .4s;direction:rtl;white-space:nowrap}"
    + "#fjPill::before{content:\"\";width:9px;height:9px;border-radius:50%;background:#3ddc84;box-shadow:0 0 10px #3ddc84;flex:none}"
    + "#fjPill.show{opacity:1;transform:translate(-50%,0)}"
    + "@media(max-width:767px){#fjW{width:min(310px,calc(100vw - 24px));left:0;right:0;margin:0 auto;padding:12px 14px 14px;border-radius:20px}#fjW .fj-t{font-size:20px}#fjW .fj-sun{width:32px;height:32px}#fjW .fj-badge{font-size:15px;padding:8px 10px}#fjW .fj-btn{font-size:17px;padding:12px}#fjW .fj-msg{font-size:13px;line-height:1.6;margin-top:6px}}"
    + "#fjW.fj-moved{right:auto;margin:0}"
    + "@media(prefers-reduced-motion:reduce){#fjW,#fjW *,#fjPill{animation:none!important;transition:none!important}}"
    /* صفحة الإحصائيات */
    + "#fjS{position:fixed;inset:0;z-index:9998;overflow-y:auto;direction:rtl;color:#fff;background:radial-gradient(circle at 50% 0,#1f5a2a,#0d2412 70%);padding:18px 16px 60px;font-family:inherit}"
    + "#fjS .fj-wrap{max-width:720px;margin:0 auto}#fjS h2{color:#ffd54f;margin:14px 0 4px}"
    + "#fjS .fj-back{border:1px solid rgba(212,175,55,.6);background:rgba(212,175,55,.15);color:#ffd54f;border-radius:12px;padding:9px 16px;font:inherit;font-weight:800;cursor:pointer}"
    + "#fjS .fj-card{background:rgba(255,255,255,.07);border:1px solid rgba(212,175,55,.35);border-radius:16px;padding:14px;margin-top:14px}"
    + "#fjS .fj-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:10px}"
    + "#fjS .fj-c{aspect-ratio:1;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;background:rgba(255,255,255,.08);color:#9fb3a6}"
    + "#fjS .fj-c.g{background:#2e7d32;color:#fff}#fjS .fj-c.r{background:#c62828;color:#fff}#fjS .fj-c.t{outline:2px solid #ffd54f}"
    + "#fjS .fj-hd{font-size:11px;text-align:center;opacity:.7}"
    + "@media(max-width:767px){#fjS{padding-top:12px}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ========= أيقونات SVG (بدل الإيموجي) ========= */
  var ICON = {
    sun: '<svg class="fj-sun" viewBox="0 0 48 48" fill="none" aria-hidden="true"><defs><linearGradient id="fjSg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3D98F"/><stop offset="1" stop-color="#C79B45"/></linearGradient></defs><path d="M12 31a12 12 0 0 1 24 0z" fill="url(#fjSg)"/><g stroke="#D8B66A" stroke-width="2.4" stroke-linecap="round"><path d="M24 10v4M10.5 17.5l2.8 2.8M37.5 17.5l-2.8 2.8M5 31h4M39 31h4"/><path d="M8 36.5h32" opacity=".9"/><path d="M14 41.5h20" opacity=".55"/></g></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    checkc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M7.8 12.4l3 3 5.4-6.2"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/></svg>'
  };

  /* ========= 6) واجهة الودجت ========= */
  var W, pill, hiddenNow = false;
  try { sessionStorage.removeItem("fajr_hidden"); } catch (_) {}   /* تنظيف القيمة القديمة اللي كانت بتخفيه بعد الريفريش */
  function build() {
  W = document.createElement("div");
  W.id = "fjW"; W.setAttribute("role", "complementary"); W.setAttribute("aria-label", "ذمّة الفجر");
  W.innerHTML = '<div class="fj-top">' + ICON.sun + '<div class="fj-t">ذمّة الفجر</div>'
    + '<button class="fj-ib" id="fjCfg" title="إحصائياتي" aria-label="الإحصائيات">' + ICON.gear + '</button>'
    + '<button class="fj-ib" id="fjX" title="إخفاء" aria-label="إغلاق">' + ICON.x + '</button></div>'
    + '<div class="fj-badge"><span class="fj-dot"></span><span id="fjCnt">— طالب صلى اليوم</span><span class="fj-st" id="fjSt"></span></div>'
    + '<button class="fj-btn" id="fjBtn" type="button">' + ICON.check + '<span>أديت صلاة الفجر</span></button>'
    + '<div class="fj-msg" id="fjMsg"></div><div id="fjAfter"></div>'
    + '<div class="fj-tick" id="fjTick"></div>';
  pill = document.createElement("div"); pill.id = "fjPill"; pill.textContent = "الحق سجل إنك صليت الفجر!";
  document.body.appendChild(W); document.body.appendChild(pill);
  void W.offsetWidth;   /* يثبّت الحالة المخفية أولاً علشان حركة الظهور الأولى تشتغل */
  }

  var S = { day: dayKey(), count: +(ls("fajr_cnt_" + dayKey()) || 0), done: false, rank: 0, uid: null, notes: [], busy: false, pilled: false };
  /* كاش حالة الطالب اليوم (uid + الترتيب) علشان الواجهة تظهر بحالتها الصحيحة فورًا من غير انتظار Firebase */
  function mineKey() { return "fajr_mine_" + S.day; }
  function readMine() { try { return JSON.parse(ls(mineKey()) || "null"); } catch (_) { return null; } }
  function saveMine() { if (S.uid && S.done) ls(mineKey(), JSON.stringify({ u: S.uid, rank: S.rank })); }
  function applyCache(u) {
    var c = readMine();
    if (c && c.u === u && !S.done) { S.done = true; S.rank = c.rank || 0; }
  }

  /* يغيّر محتوى الزر فقط عند تغيّر الحالة (علشان حركة علامة الصح ما تتكررش كل مرة) */
  function setBtn(b, k) {
    if (b.getAttribute("data-k") === k) return;
    b.setAttribute("data-k", k);
    b.innerHTML = k === "d" ? '<span class="fj-chk">' + ICON.checkc + '</span><span>تم تسجيل صلاتك بنجاح</span>' : ICON.check + "<span>أديت صلاة الفجر</span>";
  }

  function paint() {
    var open = inWindow();
    W.classList.toggle("open", open); W.classList.toggle("fj-ok", S.done);
    $("#fjCnt").textContent = arDigits(S.count) + " طالب صلى اليوم";
    $("#fjSt").textContent = S.done ? "مسجّل" : (open ? "مفتوح" : "مغلق");
    var b = $("#fjBtn"), m = $("#fjMsg"), a = $("#fjAfter");
    if (S.done) {
      b.disabled = true; b.className = "fj-btn done"; setBtn(b, "d");
      m.textContent = S.rank ? "أنت رقم " + arDigits(S.rank) + " الذي سجل اليوم!" : "";
      if (!a.firstChild) {
        a.innerHTML = '<a class="fj-cta" id="fjAth" role="button" tabindex="0">' + ICON.book + '<span>لا تنسَ أذكارك ووردك اليومي</span></a>'
          + '<div class="fj-note"><input id="fjIn" maxlength="' + NOTE_MAX + '" placeholder="اكتب كلمة تشجيع (٦٠ حرف)"><button id="fjSend" type="button">إرسال</button></div>';
        $("#fjAth").onclick = function () { goAthkar(); };
        $("#fjSend").onclick = sendNote;
      }
    } else {
      b.className = "fj-btn"; setBtn(b, "i"); b.disabled = !open || S.busy;
      m.textContent = open ? "" : "التسجيل متاح فقط من قبل الفجر بـ 30 دقيقة وحتى ساعة بعده";
      a.innerHTML = "";
    }
    if (S.fx && S.done) {   /* توهّج ذهبي لحظة تسجيل الصلاة فقط */
      S.fx = false; W.classList.remove("fj-glow"); void W.offsetWidth; W.classList.add("fj-glow");
      setTimeout(function () { W.classList.remove("fj-glow"); }, 1800);
    }
    applyPos();
    if (open && !S.done && !S.pilled) { S.pilled = true; pill.classList.add("show"); setTimeout(function () { pill.classList.remove("show"); }, 3000); }
  }

  /* ========= 7) المزامنة مع Firebase ========= */
  var cntRef = null;
  function listen() {
    getDb().then(function (d) {
      if (cntRef) cntRef.off();
      S.day = dayKey();
      cntRef = d.ref(ROOT + "/daily_count/" + S.day);
      cntRef.on("value", function (s) { S.count = s.val() || 0; ls("fajr_cnt_" + S.day, S.count); paint(); });
      d.ref(ROOT + "/notes/" + S.day).limitToLast(30).on("value", function (s) {
        var a = []; s.forEach(function (c) { var t = c.val() && c.val().text; if (t) a.push(String(t).slice(0, NOTE_MAX)); }); S.notes = a;
      });
      syncMine();
    }).catch(function (e) { console.warn("[fajr]", e); });
  }
  function syncMine() {
    var s = student(); if (!s || !s.phone) { S.done = false; S.uid = null; paint(); return; }
    Promise.resolve(uidOf(String(s.phone))).then(function (u) {
      S.uid = u; applyCache(u); paint();
      return getDb().then(function (d) { return d.ref(ROOT + "/user_logs/" + u + "/" + S.day).once("value"); });
    }).then(function (snap) { var v = snap.val(); S.done = !!v; S.rank = v ? v.rank || 0 : 0; saveMine(); paint(); if (S2) drawStats(); }).catch(function () {});
  }

  function checkin() {
    var s = student();
    if (!s) { try { openAuth(); } catch (_) {} return; }
    if (!inWindow() || S.done || S.busy || !S.uid) return;
    S.busy = true; S.done = true; S.count++; S.fx = true; paint();
    var rollback = function () { S.busy = false; S.done = false; S.count = Math.max(0, S.count - 1); paint(); };
    getDb().then(function (d) {
      var log = d.ref(ROOT + "/user_logs/" + S.uid + "/" + S.day);
      return log.transaction(function (cur) { return cur ? undefined : { ts: firebase.database.ServerValue.TIMESTAMP, rank: 0 }; }).then(function (r) {
        if (!r.committed) { S.busy = false; S.rank = (r.snapshot.val() || {}).rank || 0; paint(); return; }
        return d.ref(ROOT + "/daily_count/" + S.day).transaction(function (c) { return (c || 0) + 1; }).then(function (c) {
          S.rank = c.snapshot.val() || S.count; S.busy = false;
          log.update({ rank: S.rank }); saveMine(); paint();
        });
      });
    }).catch(function () { rollback(); });
  }

  function sendNote() {
    var i = $("#fjIn"), t = (i.value || "").trim().slice(0, NOTE_MAX);
    if (!t || !S.done) return;
    i.value = "";
    getDb().then(function (d) { return d.ref(ROOT + "/notes/" + S.day).push({ text: t, ts: firebase.database.ServerValue.TIMESTAMP }); }).catch(function () {});
  }

  /* شريط الملاحظات: انزلاق رأسي كل 5 ثواني */
  var ti = 0, cur = null;
  setInterval(function () {
    var box = $("#fjTick"); if (!box) return;
    if (!S.notes.length) { box.style.display = "none"; return; }
    box.style.display = "";
    var next = document.createElement("span"); next.textContent = S.notes[ti++ % S.notes.length];
    next.style.transform = "translateY(100%)"; box.appendChild(next);
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      next.style.transform = "none"; if (cur) { cur.style.transform = "translateY(-100%)"; var o = cur; setTimeout(function () { o.remove(); }, 600); } cur = next;
    }); });
  }, 5000);

  /* ========= 8) التنقل: الأذكار + صفحة الإحصائيات ========= */
  function goAthkar() {
    close();
    try {
      var c = SUBJECT_CARDS.filter(function (x) { return x.tab === "adhkarTab"; })[0];
      if (c) { if (!c.courses || c.courses.indexOf(currentCourse) < 0) enterCourse((c.courses || [currentCourse])[0]); openSubject("adhkarTab"); return; }
      setView("course"); document.getElementById("subjectGrid").style.display = "none"; switchTab("adhkarTab");
      document.getElementById("courseTitle").innerText = "الأذكار والقرآن الكريم";
    } catch (e) { console.warn("[fajr] athkar", e); }
  }

  var S2 = null;
  function isOpen() { return !!S2; }
  function open(fromRoute) {
    if (S2) return;
    S2 = document.createElement("div"); S2.id = "fjS";
    S2.innerHTML = '<div class="fj-wrap"><button class="fj-back" id="fjBack">← العودة للمنصة الرئيسية</button>'
      + '<h2>📊 إحصائيات ذمّة الفجر</h2><div style="opacity:.75;font-size:13px">أعداد مجمّعة فقط — بدون أسماء الطلاب</div>'
      + '<div class="fj-card"><b>منحنى الأسبوع</b><div id="fjChart" style="margin-top:8px"></div></div>'
      + '<div class="fj-card"><b id="fjMon">تقويمي</b><div class="fj-grid" id="fjCal"></div>'
      + '<div style="margin-top:10px;font-size:12px;opacity:.8"><span style="color:#66bb6a">■</span> سجّلت الفجر &nbsp; <span style="color:#ef5350">■</span> يوم فائت</div></div></div>';
    document.body.appendChild(S2); document.body.style.overflow = "hidden";
    if (!fromRoute) { try { history.pushState({ fj: 1 }, "", location.pathname + location.search + "#/fajr-stats"); } catch (_) {} }
    $("#fjBack").onclick = function () { if (history.state && history.state.fj) history.back(); else close(); };
    document.title = "إحصائيات الفجر | منصة الشافعي الصغير";
    drawStats();
  }
  function close(fromRoute) {
    if (!S2) return;
    S2.remove(); S2 = null; document.body.style.overflow = "";
    if (!fromRoute && location.hash === "#/fajr-stats") { try { history.replaceState(history.state, "", location.pathname + location.search); } catch (_) {} }
  }

  function drawStats() {
    getDb().then(function (d) {
      var days = []; for (var i = 6; i >= 0; i--) days.push(addDays(S.day, -i));
      return Promise.all([
        d.ref(ROOT + "/daily_count").orderByKey().startAt(days[0]).endAt(days[6]).once("value"),
        S.uid ? d.ref(ROOT + "/user_logs/" + S.uid).once("value") : Promise.resolve(null)
      ]).then(function (r) { chart(days, r[0].val() || {}); calendar(r[1] && r[1].val() || {}); });
    }).catch(function () { $("#fjChart").textContent = "تعذّر تحميل البيانات"; });
  }
  function chart(days, data) {
    var v = days.map(function (k) { return data[k] || 0; }), W_ = 340, H = 150, px = 24, max = Math.max.apply(null, v.concat([5]));
    var P = v.map(function (y, i) { return [px + i * (W_ - 2 * px) / 6, H - 30 - (y / max) * (H - 60)]; });
    var p = "M" + P[0][0] + "," + P[0][1];
    for (var i = 0; i < P.length - 1; i++) {
      var a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c;
      p += " C" + (b[0] + (c[0] - a[0]) / 6) + "," + (b[1] + (c[1] - a[1]) / 6) + " " + (c[0] - (e[0] - b[0]) / 6) + "," + (c[1] - (e[1] - b[1]) / 6) + " " + c[0] + "," + c[1];
    }
    var wd = function (k) { return new Date(k + "T12:00:00Z").toLocaleDateString("ar-EG", { weekday: "short", timeZone: "UTC" }); };
    $("#fjChart").innerHTML = '<svg viewBox="0 0 ' + W_ + " " + H + '" width="100%" style="direction:ltr"><path d="' + p + " L" + P[6][0] + "," + (H - 30) + " L" + P[0][0] + "," + (H - 30) + ' Z" fill="rgba(46,230,107,.15)"/>'
      + '<path d="' + p + '" fill="none" stroke="#ffd54f" stroke-width="3" stroke-linecap="round"/>'
      + P.map(function (q, i) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="4" fill="#2ee66b"/><text x="' + q[0] + '" y="' + (q[1] - 9) + '" fill="#fff" font-size="11" text-anchor="middle">' + arDigits(v[i]) + '</text><text x="' + q[0] + '" y="' + (H - 10) + '" fill="#b7c9bc" font-size="10" text-anchor="middle">' + wd(days[i]) + "</text>"; }).join("") + "</svg>";
  }
  function calendar(logs) {
    var a = S.day.split("-").map(Number), first = new Date(Date.UTC(a[0], a[1] - 1, 1)), n = new Date(Date.UTC(a[0], a[1], 0)).getUTCDate(), off = (first.getUTCDay() + 1) % 7;
    var firstLog = Object.keys(logs).sort()[0], h = ["سبت", "أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"].map(function (x) { return '<div class="fj-hd">' + x + "</div>"; }).join("");
    for (var i = 0; i < off; i++) h += "<div></div>";
    for (var d = 1; d <= n; d++) {
      var k = a[0] + "-" + ("0" + a[1]).slice(-2) + "-" + ("0" + d).slice(-2), c = "fj-c";
      if (logs[k]) c += " g"; else if (k < S.day && firstLog && k >= firstLog) c += " r";
      if (k === S.day) c += " t";
      h += '<div class="' + c + '">' + arDigits(d) + "</div>";
    }
    $("#fjCal").innerHTML = h; $("#fjMon").textContent = "تقويمي — " + first.toLocaleDateString("ar-EG", { month: "long", year: "numeric", timeZone: "UTC" });
  }

  /* ========= 9) التشغيل ========= */
  function place() {
    var h = document.querySelector("header"), b = h ? h.getBoundingClientRect().bottom : 0;
    document.documentElement.style.setProperty("--fj-top", Math.max(b, 0) + 20 + "px");
  }
  function visible() {
    if (hiddenNow || S2) return false;
    var blockers = ["#pvOverlay.active", "#hlIntro", "#welcomeScreen[style*='flex']", ".prayer-modal-overlay[style*='flex']", "#authModal[style*='flex']", "#authModal[style*='block']"];
    return !blockers.some(function (q) { return document.querySelector(q); });
  }
  function tick() { place(); W.classList.toggle("on", visible()); paint(); }

  /* ========= 10) سحب الودجت (ماوس + لمس) وحفظ المكان ========= */
  var POS_KEY = "fajr_pos", M = 6, drag = null;
  function readPos() { try { var p = JSON.parse(ls(POS_KEY) || "null"); return p && isFinite(p.x) && isFinite(p.y) ? p : null; } catch (_) { return null; } }
  function clampXY(l, t) {
    var vw = document.documentElement.clientWidth, vh = window.innerHeight, w = W.offsetWidth, h = W.offsetHeight;
    return [Math.min(Math.max(M, l), Math.max(M, vw - w - M)), Math.min(Math.max(M, t), Math.max(M, vh - h - M))];
  }
  function applyPos() {
    if (!W || drag || !W.offsetWidth) return;
    var p = readPos(); if (!p) { W.classList.remove("fj-moved"); W.style.left = W.style.top = ""; return; }
    var c = clampXY(p.x * document.documentElement.clientWidth, p.y * window.innerHeight);
    W.classList.add("fj-moved"); W.style.left = c[0] + "px"; W.style.top = c[1] + "px";
  }
  function dragStart(cx, cy) {
    var r = W.getBoundingClientRect();
    drag = { dx: cx - r.left, dy: cy - r.top };
    W.classList.add("fj-moved", "fj-drag"); W.style.left = r.left + "px"; W.style.top = r.top + "px";
  }
  function dragMove(cx, cy) {
    if (!drag) return;
    var c = clampXY(cx - drag.dx, cy - drag.dy);
    W.style.left = c[0] + "px"; W.style.top = c[1] + "px";
  }
  function dragEnd() {
    if (!drag) return;
    var r = W.getBoundingClientRect();
    ls(POS_KEY, JSON.stringify({ x: +(r.left / document.documentElement.clientWidth).toFixed(4), y: +(r.top / window.innerHeight).toFixed(4) }));
    drag = null; W.classList.remove("fj-drag");
  }
  function initDrag() {
    var h = $(".fj-top", W), tid = null;
    var onBtn = function (e) { return e.target.closest && e.target.closest("button"); };
    /* ماوس */
    h.addEventListener("mousedown", function (e) {
      if (e.button !== 0 || onBtn(e)) return;
      e.preventDefault(); dragStart(e.clientX, e.clientY);
      document.addEventListener("mousemove", mm); document.addEventListener("mouseup", mu);
    });
    function mm(e) { e.preventDefault(); dragMove(e.clientX, e.clientY); }
    function mu() { document.removeEventListener("mousemove", mm); document.removeEventListener("mouseup", mu); dragEnd(); }
    /* لمس */
    h.addEventListener("touchstart", function (e) {
      if (onBtn(e) || drag || !e.touches.length) return;
      var t = e.touches[0]; tid = t.identifier; dragStart(t.clientX, t.clientY);
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (!drag) return;
      for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === tid) {
        if (e.cancelable) e.preventDefault();   /* يمنع سكرول الصفحة أثناء السحب */
        dragMove(e.changedTouches[i].clientX, e.changedTouches[i].clientY); return;
      }
    }, { passive: false });
    function te(e) { if (!drag) return; for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === tid) { tid = null; dragEnd(); return; } }
    document.addEventListener("touchend", te); document.addEventListener("touchcancel", te);
    /* ما نخليش الصفحة تتحدد/تتسحب أثناء السحب */
    h.addEventListener("dragstart", function (e) { e.preventDefault(); });
    h.addEventListener("dblclick", function (e) { if (onBtn(e)) return; try { localStorage.removeItem(POS_KEY); } catch (_) {} applyPos(); });   /* دبل كليك على العنوان = رجوع للمكان الافتراضي */
  }

  /* ========= 9) التشغيل: الواجهة فورًا من الكاش، وFirebase في الخلفية ========= */
  function start() {
    if (document.getElementById("fjW")) return;
    build();
    /* وقت الفجر من الكاش فورًا (النهاردة أو آخر يوم متخزّن) */
    var cached = ls("fajr_time_" + S.day) || ls("fajr_time_last"); if (cached && !isNaN(+cached)) fajrMins = +cached;
    $("#fjX").onclick = function () { hiddenNow = true; tick(); };   /* الإخفاء في الذاكرة فقط: أي ريفريش/إعادة فتح للمنصة يرجّع الودجت */
    $("#fjCfg").onclick = function () { open(); tick(); };
    $("#fjBtn").onclick = checkin;
    initDrag();
    window.addEventListener("resize", function () { place(); applyPos(); });
    window.addEventListener("orientationchange", function () { setTimeout(function () { place(); applyPos(); }, 250); });
    window.addEventListener("scroll", place, { passive: true });

    /* 1) ارسم الواجهة الآن بالبيانات المخزّنة (العدّاد + الحالة + المكان) */
    var s0 = student();
    if (s0 && s0.phone) Promise.resolve(uidOf(String(s0.phone))).then(function (u) { S.uid = u; applyCache(u); tick(); });
    tick();
    /* 2) بعد كده كل حاجة تقيلة في الخلفية: مواعيد الفجر + Firebase SDK + الاستماع */
    loadFajr().then(function () { if (fajrMins != null) ls("fajr_time_last", fajrMins); tick(); });
    listen();
    setInterval(function () {
      if (dayKey() !== S.day) { S.day = dayKey(); S.done = false; S.rank = 0; S.pilled = false; ls("fajr_cnt_" + S.day) || (S.count = 0); loadFajr().then(tick); listen(); }
      tick();
    }, 15000);
    setInterval(function () { var s = student(), u = s && s.phone ? "1" : ""; if ((u && !S.uid) || (!u && S.uid)) syncMine(); }, 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  window.FAJR = { open: open, close: close, isOpen: isOpen, goAthkar: goAthkar };
})();