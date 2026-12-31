/* ذمّة الفجر — ودجت تسجيل صلاة الفجر + صفحة الإحصائيات
   الخلفية: Google Sheet عبر Apps Script (FajrCode.gs). يتحمّل بـ <script src="fajr-widget.js"></script> قبل </body>.
   ضع رابط تطبيق الويب في API_URL بالأسفل، أو عرّف window.FAJR_API قبل تحميل الملف. */
(function () {
  "use strict";

  /* ========= 1) الإعدادات ========= */
  var API_URL = window.FAJR_API || "https://script.google.com/macros/s/AKfycbwif-o0y7vzFcunvuHuBgusqMwmRy0hbm1d1XjQJTEJdn6EMlje5t_wG9FoZ_dCNQe7/exec"; /* رابط النشر: https://script.google.com/macros/s/.../exec */
  if (/PASTE/.test(API_URL)) { console.warn("[fajr] ضع رابط Apps Script في API_URL"); return; }

  var BEFORE = 30, AFTER = 90, NOTE_MAX = 60, POLL_MS = 20000;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; };

  /* ========= 2) أدوات الوقت (توقيت القاهرة) ========= */
  var serverTimeOffset = 0;
  function getCorrectedDate() { return new Date(Date.now() + serverTimeOffset); }
  function dayKey(d) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(d || getCorrectedDate()); }
  function nowMins() {
    var d = getCorrectedDate();
    var p = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
    var g = function (t) { return +(p.find(function (x) { return x.type === t; }) || { value: 0 }).value; };
    return (g("hour") % 24) * 60 + g("minute");
  }
  function addDays(key, n) { var a = key.split("-").map(Number), d = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n)); return d.toISOString().slice(0, 10); }
  function arDigits(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }

  var TIPS = [
    "💡 البركة في التبكير: ابدأ يومك بعد الفجر مباشرة وشاهد أثره في مذاكرتك",
    "📖 ركعتا الفجر خير من الدنيا وما فيها",
    "🎯 من بدأ يومه بالطاعة نظّم وقته بجدّية أكثر",
    "✍️ مع اقتراب الامتحانات: اعقلها وتوكّل ولا تقلق من النتيجة",
    "🤲 «من صلّى الصبح فهو في ذمّة الله» حماية وبركة طوال يومك"
  ];
  var ACTS = [{ t: "adhkar", ico: "📿", name: "الأذكار", btn: "أتممت الأذكار" }, { t: "wird", ico: "📖", name: "الورد", btn: "أتممت الورد" }];
  function dayLine() {
    var d = getCorrectedDate(), z = "Africa/Cairo";
    try {
      return {
        n: new Intl.DateTimeFormat("ar-EG", { timeZone: z, weekday: "long" }).format(d),
        d: new Intl.DateTimeFormat("ar-EG-u-ca-islamic-umalqura", { timeZone: z, day: "numeric", month: "long", year: "numeric" }).format(d)
          + " • " + new Intl.DateTimeFormat("ar-EG", { timeZone: z, day: "numeric", month: "long", year: "numeric" }).format(d)
      };
    } catch (_) { return { n: "", d: "" }; }
  }

  /* وقت الفجر يأتي من السيرفر داخل state ويُخزَّن محلياً كاحتياط */
  var fajrMins = null;
  function inWindow() { if (fajrMins == null) return false; var n = nowMins(); return n >= fajrMins - BEFORE && n <= fajrMins + AFTER; }

  /* ========= 3) هوية الطالب ========= */
  function student() { try { return currentStudent; } catch (_) { return null; } }
  function uidOf(phone) {
    var s = "fajr|" + phone;
    if (!(window.crypto && crypto.subtle)) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return "u" + h.toString(36); }
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)).then(function (b) {
      return "u" + Array.prototype.map.call(new Uint8Array(b).slice(0, 10), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    });
  }

  /* ========= 4) الاتصال بـ Google Sheet (Apps Script) ========= */
  function api(params) {
    var q = Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
    var ctl = window.AbortController ? new AbortController() : null;
    var tm = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : 0;
    return fetch(API_URL + "?" + q, ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { clearTimeout(tm); return r.json(); });
  }

  /* ========= 5) الستايل ========= */
  var EASE = "all .25s cubic-bezier(.4,0,.2,1)";
  var css = ""
    + "#fjW{--fj-gold:#d4af37;--fj-ivory:#e2d9c8;position:fixed;top:var(--fj-top,20px);right:20px;z-index:9999;width:300px;min-width:210px;max-width:92vw;min-height:170px;max-height:85vh;box-sizing:border-box;direction:rtl;font-family:'Cairo','Tajawal',system-ui,sans-serif;color:var(--fj-ivory);"
    + "background:rgba(18,26,22,.85);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);"
    + "border:1px solid rgba(255,255,255,.09);border-radius:18px;padding:12px 14px 14px;box-shadow:0 14px 36px -10px rgba(0,0,0,.55);overflow:hidden;resize:both;"
    + "display:block;opacity:1;visibility:visible;pointer-events:auto;animation:fjIn .5s cubic-bezier(.4,0,.2,1) both;transition:box-shadow .25s cubic-bezier(.4,0,.2,1)}"
    + "@keyframes fjIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}"
    + "#fjW.fj-glow{animation:fjGlow 1.7s ease-out}@keyframes fjGlow{40%{box-shadow:0 0 34px 4px rgba(212,175,55,.35)}}"
    + "#fjW .fj-top{display:flex;align-items:center;gap:6px;margin-bottom:10px;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none}"
    + "#fjW.fj-drag{transition:none;animation:none}#fjW.fj-drag .fj-top{cursor:grabbing}"
    + "#fjW .fj-sun{width:20px;height:20px;flex:none;opacity:.9}"
    + "#fjW .fj-t{flex:1;font-weight:600;font-size:15px;color:var(--fj-ivory);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + "#fjW .fj-ib{width:24px;height:24px;border-radius:8px;border:0;background:transparent;color:var(--fj-ivory);opacity:.5;cursor:pointer;padding:0;flex:none;display:inline-flex;align-items:center;justify-content:center;transition:" + EASE + "}"
    + "#fjW .fj-ib:hover{opacity:1;background:rgba(255,255,255,.08)}"
    + "#fjW .fj-ib svg{width:14px;height:14px}"
    + "#fjW .fj-badge{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.04);border-radius:999px;padding:7px 12px;font-size:13.5px;font-weight:600}"
    + "#fjW .fj-dot{width:6px;height:6px;border-radius:50%;background:#6b736d;flex:none;transition:" + EASE + "}"
    + "#fjW.open .fj-dot{background:#2ecc71;box-shadow:0 0 8px 1px rgba(46,204,113,.7);animation:fjP 1.8s infinite}@keyframes fjP{0%{box-shadow:0 0 0 0 rgba(46,204,113,.55)}100%{box-shadow:0 0 0 7px rgba(46,204,113,0)}}"
    + "#fjW .fj-st{margin-right:auto;font-size:11px;font-weight:600;padding:2px 9px;border-radius:999px;background:rgba(255,255,255,.07);color:#a9b0aa;transition:" + EASE + "}"
    + "#fjW.open .fj-st{background:rgba(46,204,113,.14);color:#2ecc71}"
    + "#fjW .fj-btn{position:relative;width:100%;margin-top:10px;padding:10px 12px;border:0;border-radius:12px;font:inherit;font-weight:700;font-size:15px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;color:#f3ebdd;background:#1b4332;transition:" + EASE + "}"
    + "#fjW .fj-btn svg{width:16px;height:16px}"
    + "#fjW .fj-btn:hover:not(:disabled),#fjW .fj-btn:active:not(:disabled){background:#2d6a4f}"
    + "#fjW .fj-btn:disabled{opacity:.45;cursor:not-allowed}"
    + "#fjW .fj-btn.done{background:rgba(46,204,113,.12);color:#2ecc71;border:1px solid rgba(46,204,113,.25);opacity:1;cursor:default}"
    + "#fjW .fj-msg{font-size:12px;line-height:1.6;margin-top:7px;color:#a9b0aa;text-align:center}"
    + "#fjW .fj-cta{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:8px;padding:8px;border-radius:12px;background:rgba(212,175,55,.08);border:1px solid rgba(212,175,55,.28);color:var(--fj-gold);font-weight:600;font-size:13px;cursor:pointer;text-decoration:none;transition:" + EASE + "}"
    + "#fjW .fj-cta:hover{background:rgba(212,175,55,.16);border-color:rgba(212,175,55,.5)}"
    + "#fjW .fj-cta svg{width:15px;height:15px}"
    + "#fjW .fj-tick{margin-top:8px;height:32px;overflow:hidden;position:relative;border-radius:999px;background:transparent;border:1px solid rgba(255,255,255,.09)}"
    + "#fjW .fj-tick span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 12px;font-size:12.5px;color:#cfc7b6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:transform .55s cubic-bezier(.4,0,.2,1),opacity .55s cubic-bezier(.4,0,.2,1)}"
    + "#fjW .fj-note{display:flex;gap:6px;margin-top:8px}#fjW .fj-note input{flex:1;min-width:0;border-radius:999px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.04);color:var(--fj-ivory);padding:7px 12px;font:inherit;font-size:12.5px;outline:0;transition:" + EASE + "}"
    + "#fjW .fj-note input:focus{border-color:rgba(212,175,55,.5)}"
    + "#fjW .fj-note input::placeholder{color:rgba(226,217,200,.4)}"
    + "#fjW .fj-note button{border:0;border-radius:999px;padding:0 14px;background:rgba(212,175,55,.15);color:var(--fj-gold);font:inherit;font-weight:700;font-size:12.5px;cursor:pointer;transition:" + EASE + "}"
    + "#fjW .fj-note button:hover{background:rgba(212,175,55,.28)}"
    + "#fjW .fj-day{display:flex;flex-direction:column;gap:1px;margin:-4px 0 8px;font-size:11px;color:#a9b0aa}#fjW .fj-day b{color:#d4af37;font-size:12.5px;font-weight:700}"
    + "#fjW .fj-acts{display:flex;flex-direction:column;gap:6px;margin-top:8px}"
    + "#fjW .fj-act{background:rgba(255,255,255,.04);border-radius:12px;padding:8px 10px;display:flex;align-items:center;justify-content:space-between;gap:8px}"
    + "#fjW .fj-ai{display:flex;flex-direction:column;gap:1px;min-width:0}#fjW .fj-al{font-size:13px;font-weight:600}#fjW .fj-ac{font-size:11px;color:#a9b0aa}#fjW .fj-rk{font-size:11px;color:#2ecc71;font-weight:600}"
    + "#fjW .fj-sb{padding:6px 12px;border:0;border-radius:9px;font:inherit;font-weight:600;font-size:12px;cursor:pointer;background:#1b4332;color:#f3ebdd;white-space:nowrap;transition:" + EASE + "}"
    + "#fjW .fj-sb:hover:not(:disabled){background:#2d6a4f}#fjW .fj-sb:disabled{opacity:.5;cursor:not-allowed}"
    + "#fjW .fj-sb.done{background:rgba(46,204,113,.12);color:#2ecc71;border:1px solid rgba(46,204,113,.25);opacity:1;cursor:default}"
    + "#fjW::-webkit-resizer{background-color:transparent;border-bottom:2px solid rgba(255,255,255,.25);border-left:2px solid rgba(255,255,255,.25)}"
    + "#fjW.fj-moved{right:auto;margin:0}"
    /* صفحة الإحصائيات */
    + "#fjS{position:fixed;inset:0;z-index:9998;overflow-y:auto;direction:rtl;color:#e2d9c8;background:radial-gradient(circle at 50% 0,#1b2b23,#0c120f 70%);padding:18px 16px 60px;font-family:'Cairo','Tajawal',system-ui,sans-serif;animation:fjIn .4s cubic-bezier(.4,0,.2,1) both}"
    + "#fjS .fj-wrap{max-width:720px;margin:0 auto}#fjS h2{color:#e2d9c8;font-weight:700;margin:14px 0 4px}"
    + "#fjS .fj-back{border:1px solid rgba(212,175,55,.35);background:rgba(212,175,55,.08);color:#d4af37;border-radius:12px;padding:9px 16px;font:inherit;font-weight:700;cursor:pointer;transition:" + EASE + "}"
    + "#fjS .fj-back:hover{background:rgba(212,175,55,.18)}"
    + "#fjS .fj-card{background:rgba(18,26,22,.85);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.09);border-radius:18px;padding:14px;margin-top:14px}"
    + "#fjS .fj-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:10px}"
    + "#fjS .fj-c{aspect-ratio:1;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;background:rgba(255,255,255,.05);color:#8d968f}"
    + "#fjS .fj-c.g{background:#1b4332;color:#2ecc71}#fjS .fj-c.r{background:rgba(198,40,40,.35);color:#f3b4b4}#fjS .fj-c.t{outline:2px solid #d4af37}"
    + "#fjS .fj-hd{font-size:11px;text-align:center;opacity:.7}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ========= أيقونات SVG ========= */
  var ICON = {
    sun: '<svg class="fj-sun" viewBox="0 0 48 48" fill="none"><path d="M12 31a12 12 0 0 1 24 0z" fill="#d4af37"/><g stroke="#d4af37" stroke-width="2.4"><path d="M24 10v4M10.5 17.5l2.8 2.8M37.5 17.5l-2.8 2.8M5 31h4M39 31h4"/></g></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    size: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/></svg>'
  };

  /* ========= 6) واجهة الودجت ========= */
  var W;
  function build() {
    W = document.createElement("div");
    W.id = "fjW"; W.setAttribute("role", "complementary"); W.setAttribute("aria-label", "ذمّة الفجر");
    W.innerHTML = '<div class="fj-top">' + ICON.sun + '<div class="fj-t">ذمّة الفجر</div>'
      + '<button class="fj-ib" id="fjSz" title="تكبير/تصغير">' + ICON.size + '</button>'
      + '<button class="fj-ib" id="fjCfg" title="إحصائياتي">' + ICON.gear + '</button>'
      + '<button class="fj-ib" id="fjX" title="إخفاء">' + ICON.x + '</button></div>'
      + '<div class="fj-day"><b id="fjDn"></b><span id="fjDd"></span></div>'
      + '<div class="fj-badge"><span class="fj-dot"></span><span id="fjCnt">— طالب صلى اليوم</span><span class="fj-st" id="fjSt"></span></div>'
      + '<button class="fj-btn" id="fjBtn" type="button">' + ICON.check + '<span>أديت صلاة الفجر</span></button>'
      + '<div class="fj-msg" id="fjMsg"></div>'
      + '<div class="fj-acts">' + ACTS.map(function (a) {
        return '<div class="fj-act"><div class="fj-ai"><span class="fj-al">' + a.ico + ' ' + a.name + '</span><span class="fj-ac" id="cnt-' + a.t + '"></span><span class="fj-rk" id="rk-' + a.t + '"></span></div>'
          + '<button class="fj-sb" id="btn-' + a.t + '" type="button">' + a.btn + '</button></div>';
      }).join("") + '</div><div class="fj-msg" id="fjErr" style="color:#ef9a9a"></div><div id="fjAfter"></div>'
      + '<div class="fj-tick" id="fjTick"></div>';
    document.body.appendChild(W);
  }

  var S = { day: dayKey(), count: +(ls("fajr_cnt_" + dayKey()) || 0), done: false, rank: 0, uid: null, phone: null, notes: [], busy: false,
    ex: { adhkar: { count: 0, done: false, rank: 0, busy: false }, wird: { count: 0, done: false, rank: 0, busy: false } } };
  function mineKey() { return "fajr_mine_" + S.day; }
  function readMine() { try { return JSON.parse(ls(mineKey()) || "null"); } catch (_) { return null; } }
  function saveMine() { if (S.uid && S.done) ls(mineKey(), JSON.stringify({ u: S.uid, rank: S.rank })); }
  function applyCache(u) {
    var c = readMine();
    if (c && c.u === u && !S.done) { S.done = true; S.rank = c.rank || 0; }
  }
  function showErr(msg) {
    var m = $("#fjErr"); if (!m) return;
    m.textContent = msg; setTimeout(function () { if (m.textContent === msg) m.textContent = ""; }, 8000);
  }

  function paint() {
    var open = inWindow();
    W.classList.toggle("open", open);
    $("#fjCnt").textContent = arDigits(S.count) + " طالب صلى اليوم";
    $("#fjSt").textContent = S.done ? "تم التسجيل" : (open ? "نشط" : "مغلق");
    var b = $("#fjBtn"), m = $("#fjMsg"), a = $("#fjAfter");
    if (S.done) {
      b.disabled = true; b.className = "fj-btn done"; b.innerHTML = '<span>تم تسجيل صلاتك بنجاح ✅</span>';
      m.textContent = S.rank ? "أنت رقم " + arDigits(S.rank) + " الذي سجل اليوم!" : "";
      if (!a.firstChild) {
        a.innerHTML = '<a class="fj-cta" id="fjAth" role="button">' + ICON.book + '<span>لا تنسَ أذكارك ووردك اليومي</span></a>'
          + '<div class="fj-note"><input id="fjIn" maxlength="' + NOTE_MAX + '" placeholder="اكتب كلمة تشجيع (٦٠ حرف)"><button id="fjSend" type="button">إرسال</button></div>';
        $("#fjAth").onclick = function () { goAthkar(); };
        $("#fjSend").onclick = sendNote;
      }
    } else {
      b.className = "fj-btn"; b.innerHTML = ICON.check + '<span>أديت صلاة الفجر</span>'; b.disabled = !open || S.busy;
      m.textContent = open ? "" : "التسجيل متاح فقط من قبل الفجر بـ 30 دقيقة وحتى ساعة ونصف بعده";
      a.innerHTML = "";
    }
    paintActs();
    applyPos();
  }
  function paintActs() {
    var dl = dayLine(); $("#fjDn").textContent = dl.n ? "اليوم: " + dl.n : ""; $("#fjDd").textContent = dl.d;
    ACTS.forEach(function (a) {
      var e = S.ex[a.t], b = $("#btn-" + a.t);
      $("#cnt-" + a.t).textContent = arDigits(e.count) + " طالب أتمّ " + a.name;
      $("#rk-" + a.t).textContent = e.done && e.rank ? "ترتيبك في " + a.name + ": #" + arDigits(e.rank) : "";
      b.disabled = e.done || e.busy; b.className = "fj-sb" + (e.done ? " done" : ""); b.textContent = e.done ? "تم ✅" : a.btn;
    });
  }

  /* ========= 7) المزامنة مع Google Sheet ========= */
  function applyCounts(c) {
    if (!c) return;
    S.count = +c.fajr || 0; ls("fajr_cnt_" + S.day, S.count);
    ACTS.forEach(function (a) { S.ex[a.t].count = +c[a.t] || 0; });
  }
  function resetDay(day) {
    S.day = day; S.done = false; S.rank = 0; S.busy = false;
    ACTS.forEach(function (a) { S.ex[a.t].done = false; S.ex[a.t].rank = 0; S.ex[a.t].busy = false; });
  }

  /* العدّادات + الملاحظات + وقت الفجر (تُحدَّث كل 20 ثانية) */
  function refresh() {
    return api({ a: "state" }).then(function (o) {
      if (!o || !o.counts) return;
      if (o.now) serverTimeOffset = o.now - Date.now();
      if (o.fajr != null) { fajrMins = +o.fajr; ls("fajr_time_last", fajrMins); }
      var newDay = o.day && o.day !== S.day;
      if (newDay) resetDay(o.day);
      if (!S.busy && !S.ex.adhkar.busy && !S.ex.wird.busy) applyCounts(o.counts);
      S.notes = o.notes || [];
      paint();
      if (newDay && S.uid) syncMine();
    }).catch(function (e) { console.warn("[fajr] state", e); });
  }

  /* ما سجّله هذا الطالب اليوم */
  function syncMine() {
    var s = student();
    if (!s || !s.phone) { S.done = false; S.uid = null; S.phone = null; paint(); return; }
    S.phone = s.phone;
    Promise.resolve(uidOf(String(s.phone))).then(function (u) {
      S.uid = u; applyCache(u); paint();
      return api({ a: "mine", uid: u });
    }).then(function (o) {
      if (!o || o.err) return;
      var d = o.done || {};
      S.done = d.fajr != null; S.rank = d.fajr || 0;
      ACTS.forEach(function (a) { S.ex[a.t].done = d[a.t] != null; S.ex[a.t].rank = d[a.t] || 0; });
      saveMine(); paint(); if (S2) drawStats();
    }).catch(function () {});
  }
  /* لو سجّل الطالب دخوله أو بدّل حسابه */
  function watchStudent() {
    var s = student(), ph = s && s.phone ? s.phone : null;
    if (ph !== S.phone) { S.phone = ph; if (!ph) { S.uid = null; S.done = false; S.rank = 0; ACTS.forEach(function (a) { S.ex[a.t].done = false; S.ex[a.t].rank = 0; }); paint(); } else syncMine(); }
  }

  /* التسجيل (الفجر / الأذكار / الورد) — واجهة فورية ثم تأكيد من السيرفر */
  function submit(t) {
    var s = student();
    if (!s) { try { openAuth(); } catch (_) {} return; }
    var e = t === "fajr" ? S : S.ex[t];
    if (e.done || e.busy || !S.uid) return;
    if (t === "fajr" && !inWindow()) return;
    e.busy = true; e.done = true; e.count++; paint();
    var rollback = function (msg) { e.busy = false; e.done = false; e.count = Math.max(0, e.count - 1); paint(); if (msg) showErr(msg); };
    api({ a: "checkin", type: t, uid: S.uid }).then(function (r) {
      if (r && r.ok) {
        e.busy = false; e.rank = r.rank || 0;
        if (r.counts) applyCounts(r.counts);
        if (t === "fajr") saveMine();
        paint();
      } else if (r && r.err === "closed") rollback("وقت تسجيل الفجر مغلق الآن");
      else rollback("تعذّر الحفظ، حاول مرة أخرى");
    }).catch(function () { rollback("تعذّر الاتصال، حاول مرة أخرى"); });
  }

  function sendNote() {
    var i = $("#fjIn"), t = (i.value || "").trim().slice(0, NOTE_MAX);
    if (!t || !S.done || !S.uid) return;
    i.value = ""; S.notes.push(t);
    api({ a: "note", uid: S.uid, text: t }).catch(function () {});
  }

  /* شريط الملاحظات التفاعلي */
  var ti = 0, cur = null;
  function tickStep() {
    var box = $("#fjTick"); if (!box) return;
    var L = S.notes.map(function (n) { return "💬 " + n; }).concat(TIPS);
    var next = document.createElement("span"); next.textContent = L[ti++ % L.length];
    next.style.transform = "translateY(100%)"; next.style.opacity = "0"; box.appendChild(next);
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      next.style.transform = "none"; next.style.opacity = "1"; if (cur) { cur.style.transform = "translateY(-100%)"; cur.style.opacity = "0"; var o = cur; setTimeout(function () { o.remove(); }, 600); } cur = next;
    }); });
  }
  setInterval(tickStep, 5000); setTimeout(tickStep, 500);

  /* ========= 8) التنقل + صفحة الإحصائيات ========= */
  function goAthkar() {
    close();
    try {
      var c = SUBJECT_CARDS.filter(function (x) { return x.tab === "adhkarTab"; })[0];
      if (c) { if (!c.courses || c.courses.indexOf(currentCourse) < 0) enterCourse((c.courses || [currentCourse])[0]); openSubject("adhkarTab"); return; }
      setView("course"); document.getElementById("subjectGrid").style.display = "none"; switchTab("adhkarTab");
    } catch (e) { console.warn("[fajr] athkar", e); }
  }

  var S2 = null;
  function open() {
    if (S2) return;
    S2 = document.createElement("div"); S2.id = "fjS";
    S2.innerHTML = '<div class="fj-wrap"><button class="fj-back" id="fjBack">← العودة للمنصة الرئيسية</button>'
      + '<h2>📊 إحصائيات ذمّة الفجر</h2><div style="opacity:.75;font-size:13px">أعداد مجمّعة فقط — بدون أسماء الطلاب</div>'
      + '<div class="fj-card"><b>منحنى الأسبوع</b><div id="fjChart" style="margin-top:8px"></div></div>'
      + '<div class="fj-card"><b id="fjMon">تقويمي</b><div class="fj-grid" id="fjCal"></div>'
      + '<div style="margin-top:10px;font-size:12px;opacity:.8"><span style="color:#66bb6a">■</span> سجّلت الفجر &nbsp; <span style="color:#ef5350">■</span> يوم فائت</div></div></div>';
    document.body.appendChild(S2); document.body.style.overflow = "hidden";
    $("#fjBack").onclick = function () { close(); };
    drawStats();
  }
  function close() { if (!S2) return; S2.remove(); S2 = null; document.body.style.overflow = ""; }

  function drawStats() {
    api({ a: "stats", uid: S.uid || "" }).then(function (o) {
      if (!S2 || !o) return;
      var days = []; for (var i = 6; i >= 0; i--) days.push(addDays(S.day, -i));
      chart(days, o.week || {}); calendar(o.mine || {});
    }).catch(function () {});
  }
  function chart(days, data) {
    var v = days.map(function (k) { return data[k] || 0; }), W_ = 340, H = 150, px = 24, max = Math.max.apply(null, v.concat([5]));
    var P = v.map(function (y, i) { return [px + i * (W_ - 2 * px) / 6, H - 30 - (y / max) * (H - 60)]; });
    var p = "M" + P[0][0] + "," + P[0][1];
    for (var i = 0; i < P.length - 1; i++) {
      var a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c;
      p += " C" + (b[0] + (c[0] - a[0]) / 6) + "," + (b[1] + (c[1] - a[1]) / 6) + " " + (c[0] - (e[0] - b[0]) / 6) + "," + (c[1] - (e[1] - b[1]) / 6) + " " + c[0] + "," + c[1];
    }
    $("#fjChart").innerHTML = '<svg viewBox="0 0 ' + W_ + " " + H + '" width="100%" style="direction:ltr"><path d="' + p + '" fill="none" stroke="#ffd54f" stroke-width="3"/></svg>';
  }
  function calendar(logs) {
    var a = S.day.split("-").map(Number), n = new Date(Date.UTC(a[0], a[1], 0)).getUTCDate();
    var firstLog = Object.keys(logs).sort()[0], h = "";
    for (var d = 1; d <= n; d++) {
      var k = a[0] + "-" + ("0" + a[1]).slice(-2) + "-" + ("0" + d).slice(-2), c = "fj-c";
      if (logs[k]) c += " g"; else if (k < S.day && firstLog && k >= firstLog) c += " r";
      if (k === S.day) c += " t";
      h += '<div class="' + c + '">' + arDigits(d) + "</div>";
    }
    $("#fjCal").innerHTML = h;
  }

  /* ========= 9) السحب والحجم والتشغيل ========= */
  var POS_KEY = "fajr_pos", SIZE_KEY = "fajr_size", drag = null;
  function readPos() { try { var p = JSON.parse(ls(POS_KEY) || "null"); return p && isFinite(p.x) && isFinite(p.y) ? p : null; } catch (_) { return null; } }
  function applyPos() {
    if (!W || drag) return;
    var p = readPos(); if (p) { W.classList.add("fj-moved"); W.style.left = (p.x * document.documentElement.clientWidth) + "px"; W.style.top = (p.y * window.innerHeight) + "px"; }
    var sz = ls(SIZE_KEY); if (sz) { W.style.width = sz + "px"; }
  }

  function initDrag() {
    var h = $(".fj-top", W), onBtn = function (e) { return e.target.closest && e.target.closest("button"); };
    function savePos() {
      var r = W.getBoundingClientRect();
      ls(POS_KEY, JSON.stringify({ x: +(r.left / document.documentElement.clientWidth).toFixed(4), y: +(r.top / window.innerHeight).toFixed(4) }));
    }
    h.addEventListener("mousedown", function (e) {
      if (e.button !== 0 || onBtn(e)) return;
      var r = W.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      W.classList.add("fj-moved", "fj-drag");
      document.addEventListener("mousemove", mm); document.addEventListener("mouseup", mu);
    });
    function mm(e) { if (!drag) return; W.style.left = (e.clientX - drag.dx) + "px"; W.style.top = (e.clientY - drag.dy) + "px"; }
    function mu() {
      if (!drag) return;
      savePos(); drag = null; W.classList.remove("fj-drag");
      document.removeEventListener("mousemove", mm); document.removeEventListener("mouseup", mu);
    }
    h.addEventListener("touchstart", function (e) {
      if (onBtn(e) || !e.touches.length) return;
      var r = W.getBoundingClientRect(), t = e.touches[0]; drag = { dx: t.clientX - r.left, dy: t.clientY - r.top };
      W.classList.add("fj-moved", "fj-drag");
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (!drag || !e.touches.length) return;
      W.style.left = (e.touches[0].clientX - drag.dx) + "px"; W.style.top = (e.touches[0].clientY - drag.dy) + "px";
    }, { passive: true });
    document.addEventListener("touchend", function () {
      if (!drag) return;
      savePos(); drag = null; W.classList.remove("fj-drag");
    });
  }

  function start() {
    if (document.getElementById("fjW")) return;
    build();
    var cached = ls("fajr_time_last"); if (cached) fajrMins = +cached;
    $("#fjX").onclick = function () { W.style.display = "none"; };
    $("#fjCfg").onclick = function () { open(); };
    $("#fjBtn").onclick = function () { submit("fajr"); };
    ACTS.forEach(function (a) { $("#btn-" + a.t).onclick = function () { submit(a.t); }; });
    $("#fjSz").onclick = function () {
      var newW = W.offsetWidth > 250 ? 220 : 340;
      W.style.width = newW + "px"; ls(SIZE_KEY, newW);
    };
    initDrag();
    paint();

    refresh().then(function () { watchStudent(); });
    setInterval(function () { if (!document.hidden) refresh(); }, POLL_MS);
    setInterval(watchStudent, 3000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
    setInterval(function () { if (W && W.style.display !== "none") paint(); }, 30000); /* تحديث حالة "نشط/مغلق" مع مرور الوقت */
  }

  /* زر صغير فقط عند الفتح؛ الودجت لا يُبنى ولا يتصل بالسيرفر إلا عند الضغط */
  function launcher() {
    if (document.getElementById("fjOpen")) return;
    var b = document.createElement("button");
    b.id = "fjOpen"; b.type = "button"; b.dir = "rtl"; b.textContent = "🌅 ذمّة الفجر";
    b.style.cssText = "position:fixed;left:20px;bottom:170px;z-index:9990;padding:10px 14px;border-radius:999px;border:1px solid #d4af37;background:#121a16;color:#f1e6cc;font:700 13px Cairo,system-ui,sans-serif;cursor:pointer";
    b.onclick = function () { if (!W) start(); else W.style.display = W.style.display === "none" ? "" : "none"; };
    document.body.appendChild(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", launcher); else launcher();
})();