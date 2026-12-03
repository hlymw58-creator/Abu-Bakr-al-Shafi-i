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
    + "#fjW{position:fixed;top:var(--fj-top,20px);right:20px;z-index:9999;width:312px;max-width:calc(100vw - 16px);box-sizing:border-box;direction:rtl;font-family:'Cairo','Aref Ruqaa',system-ui,sans-serif;color:#fff;"
    + "background:rgba(14,22,18,.72);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid rgba(212,175,55,.55);"
    + "border-radius:16px;padding:12px 14px 14px;box-shadow:0 0 18px rgba(212,175,55,.25),0 8px 28px rgba(0,0,0,.4);display:none}"
    + "#fjW.on{display:block;animation:fjIn .35s ease}@keyframes fjIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}"
    + "#fjW .fj-top{display:flex;align-items:center;gap:8px;margin-bottom:10px;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}"
    + "#fjW.fj-drag{transition:none;box-shadow:0 0 24px rgba(212,175,55,.45),0 14px 36px rgba(0,0,0,.5)}#fjW.fj-drag .fj-top{cursor:grabbing}"
    + "#fjW .fj-t{flex:1;font-family:'Cairo','Aref Ruqaa',sans-serif;font-weight:800;font-size:20px;line-height:1.3;color:#ffd54f;text-shadow:0 1px 6px rgba(0,0,0,.5)}"
    + "#fjW .fj-ib{width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;cursor:pointer;font-size:16px;line-height:1;padding:0;flex:none}"
    + "#fjW .fj-badge{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.08);border-radius:12px;padding:8px 12px;font-size:17px;font-weight:700}"
    + "#fjW .fj-dot{width:10px;height:10px;border-radius:50%;background:#777;flex:none}"
    + "#fjW.open .fj-dot{background:#2ee66b;animation:fjP 1.4s infinite}@keyframes fjP{0%{box-shadow:0 0 0 0 rgba(46,230,107,.7)}100%{box-shadow:0 0 0 10px rgba(46,230,107,0)}}"
    + "#fjW .fj-btn{width:100%;margin-top:10px;padding:12px;border:0;border-radius:12px;font:inherit;font-weight:800;font-size:18px;cursor:pointer;background:linear-gradient(135deg,#2e7d32,#1b5e20);color:#ffd54f}"
    + "#fjW .fj-btn:disabled{opacity:.5;cursor:not-allowed}#fjW .fj-btn.done{background:#14532d;color:#b9f6ca}"
    + "#fjW .fj-msg{font-size:14px;line-height:1.7;margin-top:7px;opacity:.9;text-align:center}"
    + "#fjW .fj-cta{display:block;margin-top:8px;padding:9px;border-radius:12px;text-align:center;background:rgba(212,175,55,.18);border:1px solid rgba(212,175,55,.6);color:#ffd54f;font-weight:700;font-size:15px;cursor:pointer;text-decoration:none}"
    + "#fjW .fj-tick{margin-top:9px;height:34px;overflow:hidden;position:relative;border-radius:20px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)}"
    + "#fjW .fj-tick span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 12px;font-size:14px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:transform .5s ease,opacity .5s}"
    + "#fjW .fj-note{display:flex;gap:6px;margin-top:8px}#fjW .fj-note input{flex:1;min-width:0;border-radius:20px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.3);color:#fff;padding:8px 12px;font:inherit;font-size:16px}"
    + "#fjW .fj-note button{border:0;border-radius:20px;padding:0 16px;background:#d4af37;color:#222;font:inherit;font-weight:800;font-size:15px;cursor:pointer}"
    + "#fjPill{position:fixed;top:calc(var(--fj-top,20px) + 8px);left:50%;transform:translate(-50%,-30px);opacity:0;z-index:10000;pointer-events:none;background:#14532d;color:#b9f6ca;border:1px solid #2ee66b;border-radius:30px;padding:10px 22px;font-weight:800;font-size:15px;transition:.4s;direction:rtl;white-space:nowrap}"
    + "#fjPill.show{opacity:1;transform:translate(-50%,0)}"
    + "@media(max-width:767px){#fjW{width:min(300px,calc(100vw - 24px));left:0;right:0;margin:0 auto;padding:10px 12px 12px}#fjW .fj-t{font-size:18px}#fjW .fj-badge{font-size:16px;padding:7px 10px}#fjW .fj-btn{font-size:17px;padding:11px}#fjW .fj-msg{font-size:13px;line-height:1.6;margin-top:6px}}"
    + "#fjW.fj-moved{right:auto;margin:0}"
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

  /* ========= 6) واجهة الودجت ========= */
  var W, pill;
  function build() {
  W = document.createElement("div");
  W.id = "fjW"; W.setAttribute("role", "complementary"); W.setAttribute("aria-label", "ذمّة الفجر");
  W.innerHTML = '<div class="fj-top"><div class="fj-t">🌅 ذمّة الفجر</div>'
    + '<button class="fj-ib" id="fjCfg" title="إحصائياتي" aria-label="الإحصائيات">⚙️</button>'
    + '<button class="fj-ib" id="fjX" title="إخفاء" aria-label="إغلاق">✕</button></div>'
    + '<div class="fj-badge"><span class="fj-dot"></span><span id="fjCnt">— طالب صلى اليوم</span></div>'
    + '<button class="fj-btn" id="fjBtn" type="button">أديت صلاة الفجر</button>'
    + '<div class="fj-msg" id="fjMsg"></div><div id="fjAfter"></div>'
    + '<div class="fj-tick" id="fjTick"></div>';
  pill = document.createElement("div"); pill.id = "fjPill"; pill.textContent = "الحق سجل إنك صليت الفجر! 🟢";
  document.body.appendChild(W); document.body.appendChild(pill);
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

  function paint() {
    var open = inWindow();
    W.classList.toggle("open", open);
    $("#fjCnt").textContent = arDigits(S.count) + " طالب صلى اليوم";
    var b = $("#fjBtn"), m = $("#fjMsg"), a = $("#fjAfter");
    if (S.done) {
      b.disabled = true; b.className = "fj-btn done"; b.textContent = "تم تسجيل صلاتك بنجاح ✅";
      m.textContent = S.rank ? "أنت رقم " + arDigits(S.rank) + " الذي سجل اليوم!" : "";
      if (!a.firstChild) {
        a.innerHTML = '<a class="fj-cta" id="fjAth">لا تنسَ أذكارك ووردك اليومي 📖</a>'
          + '<div class="fj-note"><input id="fjIn" maxlength="' + NOTE_MAX + '" placeholder="اكتب كلمة تشجيع (٦٠ حرف)"><button id="fjSend" type="button">إرسال</button></div>';
        $("#fjAth").onclick = function () { goAthkar(); };
        $("#fjSend").onclick = sendNote;
      }
    } else {
      b.className = "fj-btn"; b.textContent = "أديت صلاة الفجر"; b.disabled = !open || S.busy;
      m.textContent = open ? "" : "التسجيل متاح فقط من قبل الفجر بـ 30 دقيقة وحتى ساعة بعده";
      a.innerHTML = "";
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
    S.busy = true; S.done = true; S.count++; paint();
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
    var next = document.createElement("span"); next.textContent = "💬 " + S.notes[ti++ % S.notes.length];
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
    if (sessionStorage.getItem("fajr_hidden") === S.day || S2) return false;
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
    $("#fjX").onclick = function () { try { sessionStorage.setItem("fajr_hidden", S.day); } catch (_) {} tick(); };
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