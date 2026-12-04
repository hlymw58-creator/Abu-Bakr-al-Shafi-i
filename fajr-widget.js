/* ذمّة الفجر — ودجت تسجيل صلاة الفجر + صفحة الإحصائيات (#/fajr-stats)
   Firebase Realtime Database (compat SDK). يتحمّل بـ <script src="fajr-widget.js"></script> قبل </body>. */
(function () {
  "use strict";

  /* ========= 1) الإعدادات ========= */
  var CFG = window.FAJR_CONFIG || {
    apiKey: "AIzaSyAfB1GU3rl_0_A4Pc8zatbPbRJuVMWQ-wQ",
    authDomain: "halem-fb2c4.firebaseapp.com",
    databaseURL: "https://halem-fb2c4-default-rtdb.firebaseio.com",
    projectId: "halem-fb2c4",
    appId: "1:255385987919:web:daddd84fdb308f17b0b33a"
  };
  if (/PASTE/.test(CFG.apiKey + CFG.databaseURL)) { console.warn("[fajr] ضع إعدادات Firebase في FAJR_CONFIG"); return; }

  var SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  var ROOT = "fajr_tracker", BEFORE = 30, AFTER = 90, NOTE_MAX = 60;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; };

  /* ========= 2) أدوات الوقت (توقيت القاهرة) ========= */
  var serverTimeOffset = 0;
  function dayKey(d) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(d || getCorrectedDate()); }
  function getCorrectedDate() { return new Date(Date.now() + serverTimeOffset); }
  function nowMins() {
    var d = getCorrectedDate();
    var p = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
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
      .then(function (d) { 
        var t = d.data.timings.Fajr.split(":"); 
        fajrMins = (+t[0]) * 60 + (+t[1]); 
        ls(k, fajrMins); 
        if (d.data.date && d.data.date.timestamp) { serverTimeOffset = (d.data.date.timestamp * 1000) - Date.now(); }
      })
      .catch(function () { var o = ls("fajr_time_last"); if (o) fajrMins = +o; });
  }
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

  /* ========= 4) Firebase ========= */
  var db = null, dbP = null;
  function load(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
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

  /* ========= 5) الستايل (مع التكبير والتصغير المباشر) ========= */
  var css = ""
    + "#fjW{--fj-gold:#D8B66A;--fj-ivory:#F3EBDD;position:fixed;top:var(--fj-top,20px);right:20px;z-index:9999;width:310px;min-width:210px;max-width:92vw;min-height:180px;max-height:85vh;box-sizing:border-box;direction:rtl;font-family:'Cairo','Tajawal',system-ui,sans-serif;color:var(--fj-ivory);"
    + "background:linear-gradient(155deg,rgba(23,61,49,.92) 0%,rgba(16,45,36,.94) 55%,rgba(14,34,48,.92) 100%);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);"
    + "border:1px solid rgba(216,182,106,.32);border-radius:20px;padding:12px 14px 14px;box-shadow:0 18px 40px -12px rgba(0,0,0,.6);overflow:hidden;resize:both;"
    + "display:block;opacity:1;visibility:visible;pointer-events:auto;transition:box-shadow .2s}"
    + "#fjW.fj-glow{animation:fjGlow 1.7s ease-out}@keyframes fjGlow{40%{box-shadow:0 0 38px 6px rgba(216,182,106,.5)}}"
    + "#fjW .fj-top{display:flex;align-items:center;gap:6px;margin-bottom:10px;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none}"
    + "#fjW.fj-drag{transition:none}#fjW.fj-drag .fj-top{cursor:grabbing}"
    + "#fjW .fj-sun{width:30px;height:30px;flex:none;filter:drop-shadow(0 0 6px rgba(216,182,106,.4))}"
    + "#fjW .fj-t{flex:1;font-weight:800;font-size:18px;color:var(--fj-gold);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + "#fjW .fj-ib{width:28px;height:28px;border-radius:50%;border:1px solid rgba(216,182,106,.28);background:rgba(243,235,221,.06);color:var(--fj-ivory);cursor:pointer;padding:0;flex:none;display:inline-flex;align-items:center;justify-content:center}"
    + "#fjW .fj-ib svg{width:14px;height:14px}"
    + "#fjW .fj-badge{display:flex;align-items:center;gap:8px;background:rgba(243,235,221,.07);border:1px solid rgba(243,235,221,.09);border-radius:12px;padding:7px 10px;font-size:14.5px;font-weight:700}"
    + "#fjW .fj-dot{width:9px;height:9px;border-radius:50%;background:#8a8f87;flex:none}"
    + "#fjW.open .fj-dot{background:#3ddc84;animation:fjP 1.8s infinite}@keyframes fjP{0%{box-shadow:0 0 0 0 rgba(61,220,132,.55)}100%{box-shadow:0 0 0 8px rgba(61,220,132,0)}}"
    + "#fjW .fj-st{margin-right:auto;font-size:11px;font-weight:700;padding:2px 8px;border-radius:14px;background:rgba(138,143,135,.2);color:#c9cdc4}"
    + "#fjW.open .fj-st{background:rgba(61,220,132,.16);color:#8ff0b6}"
    + "#fjW .fj-btn{position:relative;width:100%;margin-top:10px;padding:10px 12px;border:0;border-radius:14px;font:inherit;font-weight:800;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;color:var(--fj-ivory);background:linear-gradient(135deg,#1f7a4f,#14583a);box-shadow:0 8px 16px -8px rgba(31,122,79,.9)}"
    + "#fjW .fj-btn.done{background:linear-gradient(135deg,#17513a,#0f3d2b);color:#E9CD8C}"
    + "#fjW .fj-msg{font-size:12.5px;line-height:1.5;margin-top:6px;color:#d9d2c0;text-align:center}"
    + "#fjW .fj-cta{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:8px;padding:8px;border-radius:12px;background:rgba(216,182,106,.12);border:1px solid rgba(216,182,106,.35);color:var(--fj-gold);font-weight:700;font-size:13.5px;cursor:pointer;text-decoration:none}"
    + "#fjW .fj-tick{margin-top:8px;height:32px;overflow:hidden;position:relative;border-radius:16px;background:rgba(243,235,221,.05);border:1px solid rgba(243,235,221,.1)}"
    + "#fjW .fj-tick span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 10px;font-size:13px;color:#e8dfca;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + "#fjW .fj-note{display:flex;gap:6px;margin-top:8px}#fjW .fj-note input{flex:1;min-width:0;border-radius:14px;border:1px solid rgba(216,182,106,.28);background:rgba(0,0,0,.28);color:var(--fj-ivory);padding:7px 10px;font:inherit;font-size:13px}"
    + "#fjW .fj-note button{border:0;border-radius:14px;padding:0 14px;background:var(--fj-gold);color:#102D24;font:inherit;font-weight:800;font-size:13px;cursor:pointer}"
    + "#fjW::-webkit-resizer{background-color:transparent;border-bottom:2px solid var(--fj-gold);border-left:2px solid var(--fj-gold)}"
    + "#fjW.fj-moved{right:auto;margin:0}"
    + /* صفحة الإحصائيات */
    + "#fjS{position:fixed;inset:0;z-index:9998;overflow-y:auto;direction:rtl;color:#fff;background:radial-gradient(circle at 50% 0,#1f5a2a,#0d2412 70%);padding:18px 16px 60px;font-family:inherit}"
    + "#fjS .fj-wrap{max-width:720px;margin:0 auto}#fjS h2{color:#ffd54f;margin:14px 0 4px}"
    + "#fjS .fj-back{border:1px solid rgba(212,175,55,.6);background:rgba(212,175,55,.15);color:#ffd54f;border-radius:12px;padding:9px 16px;font:inherit;font-weight:800;cursor:pointer}"
    + "#fjS .fj-card{background:rgba(255,255,255,.07);border:1px solid rgba(212,175,55,.35);border-radius:16px;padding:14px;margin-top:14px}"
    + "#fjS .fj-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:10px}"
    + "#fjS .fj-c{aspect-ratio:1;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;background:rgba(255,255,255,.08);color:#9fb3a6}"
    + "#fjS .fj-c.g{background:#2e7d32;color:#fff}#fjS .fj-c.r{background:#c62828;color:#fff}#fjS .fj-c.t{outline:2px solid #ffd54f}"
    + "#fjS .fj-hd{font-size:11px;text-align:center;opacity:.7}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ========= أيقونات SVG ========= */
  var ICON = {
    sun: '<svg class="fj-sun" viewBox="0 0 48 48" fill="none"><path d="M12 31a12 12 0 0 1 24 0z" fill="#D8B66A"/><g stroke="#D8B66A" stroke-width="2.4"><path d="M24 10v4M10.5 17.5l2.8 2.8M37.5 17.5l-2.8 2.8M5 31h4M39 31h4"/></g></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    size: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/></svg>'
  };

  /* ========= 6) واجهة الودجت ========= */
  var W, pill, hiddenNow = false;
  function build() {
    W = document.createElement("div");
    W.id = "fjW"; W.setAttribute("role", "complementary"); W.setAttribute("aria-label", "ذمّة الفجر");
    W.innerHTML = '<div class="fj-top">' + ICON.sun + '<div class="fj-t">ذمّة الفجر</div>'
      + '<button class="fj-ib" id="fjSz" title="تكبير/تصغير">' + ICON.size + '</button>'
      + '<button class="fj-ib" id="fjCfg" title="إحصائياتي">' + ICON.gear + '</button>'
      + '<button class="fj-ib" id="fjX" title="إخفاء">' + ICON.x + '</button></div>'
      + '<div class="fj-badge"><span class="fj-dot"></span><span id="fjCnt">— طالب صلى اليوم</span><span class="fj-st" id="fjSt"></span></div>'
      + '<button class="fj-btn" id="fjBtn" type="button">' + ICON.check + '<span>أديت صلاة الفجر</span></button>'
      + '<div class="fj-msg" id="fjMsg"></div><div id="fjAfter"></div>'
      + '<div class="fj-tick" id="fjTick"></div>';
    pill = document.createElement("div"); pill.id = "fjPill"; pill.textContent = "الحق سجل إنك صليت الفجر!";
    document.body.appendChild(W); document.body.appendChild(pill);
  }

  var S = { day: dayKey(), count: +(ls("fajr_cnt_" + dayKey()) || 0), done: false, rank: 0, uid: null, notes: [], busy: false, pilled: false };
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
    $("#fjSt").textContent = S.done ? "مسجّل" : (open ? "مفتوح" : "مغلق");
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
    applyPos();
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

  /* شريط الملاحظات التفاعلي */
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

  /* ========= 8) التنقل ========= */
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
    getDb().then(function (d) {
      var days = []; for (var i = 6; i >= 0; i--) days.push(addDays(S.day, -i));
      return Promise.all([
        d.ref(ROOT + "/daily_count").orderByKey().startAt(days[0]).endAt(days[6]).once("value"),
        S.uid ? d.ref(ROOT + "/user_logs/" + S.uid).once("value") : Promise.resolve(null)
      ]).then(function (r) { chart(days, r[0].val() || {}); calendar(r[1] && r[1].val() || {}); });
    });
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
    var a = S.day.split("-").map(Number), first = new Date(Date.UTC(a[0], a[1] - 1, 1)), n = new Date(Date.UTC(a[0], a[1], 0)).getUTCDate();
    var firstLog = Object.keys(logs).sort()[0], h = "";
    for (var d = 1; d <= n; d++) {
      var k = a[0] + "-" + ("0" + a[1]).slice(-2) + "-" + ("0" + d).slice(-2), c = "fj-c";
      if (logs[k]) c += " g"; else if (k < S.day && firstLog && k >= firstLog) c += " r";
      h += '<div class="' + c + '">' + arDigits(d) + "</div>";
    }
    $("#fjCal").innerHTML = h;
  }

  /* ========= 9) التشغيل الفوري المباشر للواجهة ========= */
  var POS_KEY = "fajr_pos", SIZE_KEY = "fajr_size", drag = null;
  function readPos() { try { var p = JSON.parse(ls(POS_KEY) || "null"); return p && isFinite(p.x) && isFinite(p.y) ? p : null; } catch (_) { return null; } }
  function applyPos() {
    if (!W || drag) return;
    var p = readPos(); if (p) { W.classList.add("fj-moved"); W.style.left = (p.x * document.documentElement.clientWidth) + "px"; W.style.top = (p.y * window.innerHeight) + "px"; }
    var sz = ls(SIZE_KEY); if (sz) { W.style.width = sz + "px"; }
  }

  function initDrag() {
    var h = $(".fj-top", W), onBtn = function (e) { return e.target.closest && e.target.closest("button"); };
    h.addEventListener("mousedown", function (e) {
      if (e.button !== 0 || onBtn(e)) return;
      var r = W.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      W.classList.add("fj-moved", "fj-drag");
      document.addEventListener("mousemove", mm); document.addEventListener("mouseup", mu);
    });
    function mm(e) { if (!drag) return; W.style.left = (e.clientX - drag.dx) + "px"; W.style.top = (e.clientY - drag.dy) + "px"; }
    function mu() {
      if (!drag) return;
      var r = W.getBoundingClientRect();
      ls(POS_KEY, JSON.stringify({ x: +(r.left / document.documentElement.clientWidth).toFixed(4), y: +(r.top / window.innerHeight).toFixed(4) }));
      drag = null; W.classList.remove("fj-drag");
      document.removeEventListener("mousemove", mm); document.removeEventListener("mouseup", mu);
    }
    /* سحب اللمس */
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
      var r = W.getBoundingClientRect();
      ls(POS_KEY, JSON.stringify({ x: +(r.left / document.documentElement.clientWidth).toFixed(4), y: +(r.top / window.innerHeight).toFixed(4) }));
      drag = null; W.classList.remove("fj-drag");
    });
  }

  function start() {
    if (document.getElementById("fjW")) return;
    build();
    var cached = ls("fajr_time_" + S.day) || ls("fajr_time_last"); if (cached) fajrMins = +cached;
    $("#fjX").onclick = function () { W.style.display = "none"; };
    $("#fjCfg").onclick = function () { open(); };
    $("#fjBtn").onclick = checkin;
    $("#fjSz").onclick = function () {
      var curW = W.offsetWidth;
      var newW = curW > 250 ? 220 : 340;
      W.style.width = newW + "px";
      ls(SIZE_KEY, newW);
    };
    initDrag();
    paint(); /* رسم كاش الواجهة فوراً! */

    /* استدعاء البيانات الثقيلة والربط بالسيرفر في الخلفية */
    loadFajr().then(paint);
    listen();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();