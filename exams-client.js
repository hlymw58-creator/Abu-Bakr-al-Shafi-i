/* ============================================================
 * exams-client.js — مكوّن الامتحانات داخل المنصة
 *  - كاش «امتحاناتي» في localStorage (يُحدَّث من السيرفر في 3 حالات فقط)
 *  - عرض الامتحان بمعرّف Quiz ID: جلب، عدّاد تنازلي، تسليم، مراجعة
 *  window.Exams.{ init, onLogin, open, lectureButton, pageHTML }
 * ============================================================ */
(function () {
  "use strict";

  /* ======== الإعداد: ضع رابط Web App الخاص بـ ExamsCode.gs هنا ======== */
  var API = "https://script.google.com/macros/s/AKfycbxn3Nbc083jY9qCvM_aF6eaVxQe-z7Q4L7DFFSAtvGDHjjXb6KO-7UsBPR9Gj7bekBtGw/exec";

  /* ---------- هوية الطالب من المنصة ---------- */
  function student() { try { return typeof currentStudent !== "undefined" ? currentStudent : null; } catch (_) { return null; } }
  function sid() {
    var s = student(); if (!s || !s.phone) return "";
    try { return typeof normalizePhone === "function" ? normalizePhone(s.phone) : String(s.phone).trim(); } catch (_) { return String(s.phone).trim(); }
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- توكن الطالب (نفس توكن اختبارات المنصة، موقّع من الخادم) ---------- */
  async function getToken(interactive) {
    try { return typeof qzEnsureToken === "function" ? ((await qzEnsureToken(!!interactive)) || "") : ""; } catch (_) { return ""; }
  }
  function hidePrompt() { // نافذة كلمة السر الخاصة بالمنصة تبقى ظاهرة بعد التأكيد، نخفيها
    try { var o = document.getElementById("quizOverlay"); if (o && o.style.display !== "none" && typeof closeQuiz === "function") closeQuiz(); } catch (_) {}
  }

  /* ---------- الاتصال بالسيرفر ---------- */
  async function api(body, tries, interactive) {
    tries = tries || 1;
    var tok = await getToken(interactive);
    if (!tok) return { ok: false, noToken: true, final: true, error: "لم يتم تأكيد هويتك. سجّل الدخول وحاول مرة أخرى." };
    body.token = tok;
    for (var i = 0; i < tries; i++) {
      try {
        var r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
        var j = await r.json();
        if (j && j.ok) return j;
        if (j && j.code === "QAUTH") { try { qzDropToken(); } catch (_) {} }
        return { ok: false, error: (j && j.error) || "حدث خطأ", code: j && j.code, final: true }; // رد من السيرفر: لا نعيد المحاولة
      } catch (_) { if (i < tries - 1) await sleep(900 * (i + 1)); }
    }
    return { ok: false, error: "تعذر الاتصال. تأكد من الإنترنت وحاول مرة أخرى." };
  }

  /* ============================================================
   *  1) كاش السجل (localStorage) + شروط المزامنة الثلاثة
   * ============================================================ */
  var CK = function () { return "shafeei_exams_" + sid(); };
  var cache = { history: [], at: 0, loaded: false };
  var syncing = false, initDone = false;

  function loadCache() {
    cache = { history: [], at: 0, loaded: true };
    try { var c = JSON.parse(localStorage.getItem(CK()) || "null"); if (c && Array.isArray(c.history)) cache = { history: c.history, at: c.at || 0, loaded: true }; } catch (_) {}
  }
  function saveCache() { try { localStorage.setItem(CK(), JSON.stringify({ history: cache.history, at: cache.at })); } catch (_) {} }
  function changed() { try { document.dispatchEvent(new CustomEvent("exams:updated")); } catch (_) {} }

  // الوحيدة التي تتصل بالسيرفر لجلب السجل — تُستدعى فقط من الحالات الثلاث
  async function sync(reason) {
    if (!sid() || syncing || !API || API.indexOf("PUT_") === 0) return false;
    syncing = true;
    try {
      var r = await api({ action: "history", studentId: sid() }, 3);
      if (r.ok) { cache.history = r.history || []; cache.at = Date.now(); cache.loaded = true; saveCache(); changed(); return true; }
      return false;
    } finally { syncing = false; }
  }
  // (1) فتح المنصة — استدعِها مرة واحدة عند تحميل التطبيق (ويتجاهل لو لا يوجد طالب مسجّل)
  function init() { if (initDone) return; if (!sid()) return; initDone = true; loadCache(); changed(); sync("init"); }
  // (2) بعد تسجيل الدخول
  function onLogin() { initDone = true; loadCache(); changed(); sync("login"); }
  // (3) بعد تسليم امتحان — داخل submit() أدناه

  /* ============================================================
   *  2) صفحة «امتحاناتي» (تُرسم من الكاش فقط — بدون أي طلب شبكة)
   * ============================================================ */
  var STATUS = { PASSED: ["ناجح", "ok"], FAILED: ["لم تجتز", "bad"], EXPIRED: ["انتهى الوقت", "warn"] };
  function fmt(iso) { try { return new Date(iso).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" }); } catch (_) { return ""; } }

  function pageHTML() {
    if (!cache.loaded) loadCache();
    var h = cache.history;
    if (!h.length) return '<div class="ex-empty"><div class="ex-ico">📝</div><h3>لا توجد امتحانات بعد</h3><p>الامتحانات التي تؤديها داخل المحاضرات ستظهر هنا مع درجاتك.</p></div>';
    var passed = h.filter(function (x) { return x.status === "PASSED"; }).length;
    var avg = Math.round(h.reduce(function (s, x) { return s + (x.percent || 0); }, 0) / h.length);
    return '<div class="ex-stats"><div><b>' + h.length + '</b><span>امتحان</span></div><div><b>' + passed + '</b><span>اجتزتها</span></div><div><b>' + avg + '%</b><span>متوسط درجاتك</span></div></div>'
      + '<div class="ex-grid">' + h.map(function (x) {
        var st = STATUS[x.status] || [x.status, "warn"];
        return '<article class="ex-card"><header><h4>' + esc(x.title) + '</h4><span class="ex-badge ' + st[1] + '">' + st[0] + '</span></header>'
          + '<div class="ex-score"><b>' + esc(x.score) + '</b> / ' + esc(x.total) + '<span>' + esc(x.percent) + '%</span></div>'
          + '<div class="ex-bar" role="img" aria-label="' + esc(x.percent) + ' بالمئة"><i class="' + st[1] + '" style="width:' + Math.min(100, Math.max(0, x.percent)) + '%"></i></div>'
          + '<small>' + fmt(x.submittedAt) + '</small></article>';
      }).join("") + '</div>';
  }

  /* زر الامتحان داخل كارت المحاضرة (من الكاش فقط) */
  function lectureButton(lec) {
    if (!lec || !lec.quizId) return "";
    if (!cache.loaded) loadCache();
    var r = cache.history.filter(function (x) { return x.quizId === lec.quizId; })[0];
    var note = r ? '<div class="ex-note ' + (STATUS[r.status] || ["", "warn"])[1] + '">نتيجتك: ' + esc(r.score) + "/" + esc(r.total) + " (" + esc(r.percent) + "%) — " + (STATUS[r.status] || [r.status])[0] + "</div>" : "";
    return note + '<button type="button" class="btn-open-lecture" style="background:#00838f" onclick="Exams.open(\'' + esc(lec.quizId) + "','" + esc(lec.id) + "')\">" + (r ? "📝 عرض نتيجة الامتحان" : "📝 ابدأ امتحان المحاضرة") + "</button>";
  }

  /* ============================================================
   *  3) مكوّن تقديم الامتحان
   * ============================================================ */
  var run = null; // حالة الامتحان الجاري

  function overlay() {
    var o = document.getElementById("exOverlay");
    if (!o) {
      o = document.createElement("div"); o.id = "exOverlay"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
      o.innerHTML = '<div id="exBox"></div>'; document.body.appendChild(o);
    }
    o.style.display = "flex"; document.body.style.overflow = "hidden"; return document.getElementById("exBox");
  }
  function close() {
    stopTimer(); run = null; window.removeEventListener("beforeunload", warnLeave);
    var o = document.getElementById("exOverlay"); if (o) o.style.display = "none"; document.body.style.overflow = "";
  }
  function warnLeave(e) { e.preventDefault(); e.returnValue = ""; }
  function msg(box, title, text, extra) {
    box.innerHTML = '<h3 class="ex-h">' + esc(title) + "</h3><p>" + esc(text) + "</p>" + (extra || "") + '<button class="ex-btn alt" type="button" onclick="Exams.close()">إغلاق</button>';
  }

  async function open(quizId, lectureId) {
    quizId = String(quizId || "").trim();
    if (!quizId) return;
    if (!sid()) { try { if (typeof openAuth === "function") openAuth(); } catch (_) {} return; }
    if (student() && student().isAdmin) { alert("حساب الأدمن لا يؤدي الامتحانات. جرّب الامتحان بحساب طالب."); return; }
    var tok = await getToken(true); hidePrompt();   // يطلب كلمة السر مرة واحدة فقط لو لا يوجد توكن صالح
    if (!tok) return;
    var box = overlay();
    box.innerHTML = '<p class="ex-load">جاري تحميل الامتحان...</p>';
    var r = await api({ action: "info", quizId: quizId, studentId: sid() }, 2);
    if (!r.ok) return msg(box, "تعذر فتح الامتحان", r.error);
    if (r.alreadyDone) return showResult(box, r.result, null, true);
    var i = r.info;
    run = { quizId: quizId, lectureId: lectureId || "", info: i, answers: {}, quiz: null, deadline: null, timer: null, busy: false };
    box.innerHTML = '<h3 class="ex-h">📝 ' + esc(i.title) + "</h3>"
      + '<ul class="ex-list"><li>عدد الأسئلة: <b>' + i.count + "</b> — الدرجة الكلية: <b>" + i.totalDegree + "</b></li>"
      + "<li>" + (i.timeLimitMin ? "الوقت: <b>" + i.timeLimitMin + " دقيقة</b> — يبدأ العدّاد عند الضغط على «ابدأ» وينتهي التسليم تلقائياً" : "بدون وقت محدد") + "</li>"
      + "<li>درجة النجاح: <b>" + i.passScore + "%</b></li><li>محاولة واحدة فقط. لا تغلق الصفحة أثناء الامتحان.</li></ul>"
      + '<button class="ex-btn" type="button" onclick="Exams._start()">ابدأ الامتحان</button><button class="ex-btn alt" type="button" onclick="Exams.close()">إغلاق</button>';
  }

  async function start() {
    if (!run || run.busy) return; run.busy = true;
    var box = document.getElementById("exBox"); box.innerHTML = '<p class="ex-load">جاري تجهيز الأسئلة...</p>';
    var r = await api({ action: "quiz", quizId: run.quizId, studentId: sid() }, 3);
    if (!r.ok) { run.busy = false; return msg(box, "تعذر بدء الامتحان", r.error); }
    if (r.alreadyDone) return showResult(box, r.result, null, true);
    run.quiz = r.quiz; run.busy = false;
    try { run.answers = JSON.parse(sessionStorage.getItem(draftKey()) || "{}") || {}; } catch (_) { run.answers = {}; }
    if (r.remainingSec != null) run.deadline = Date.now() + r.remainingSec * 1000; // العدّاد من وقت السيرفر
    window.addEventListener("beforeunload", warnLeave);
    renderQuiz(box);
    if (run.deadline) { tick(); run.timer = setInterval(tick, 1000); }
  }
  function draftKey() { return "ex_draft_" + sid() + "_" + (run ? run.quizId : ""); }

  function renderQuiz(box) {
    var q = run.quiz;
    box.innerHTML = '<div class="ex-head"><b>' + esc(q.title) + '</b><span id="exProg"></span><span id="exClock" class="ex-clock" aria-live="off"></span></div>'
      + q.questions.map(function (x, i) {
        return '<fieldset class="ex-q" id="exq' + i + '"><legend>' + (i + 1) + ". " + esc(x.text) + "</legend>"
          + x.options.map(function (o, j) {
            return '<label class="ex-opt"><input type="radio" name="exa' + i + '" value="' + j + '"' + (run.answers[x.id] === j ? " checked" : "") + ' onchange="Exams._pick(' + i + "," + j + ')"><span>' + esc(o) + "</span></label>";
          }).join("") + "</fieldset>";
      }).join("")
      + '<button class="ex-btn" id="exSubmit" type="button" onclick="Exams._submit(false)">تسليم الإجابات</button><div class="ex-err" id="exErr" role="alert"></div>';
    progress();
  }
  function pick(i, j) {
    if (!run || !run.quiz) return; run.answers[run.quiz.questions[i].id] = j;
    try { sessionStorage.setItem(draftKey(), JSON.stringify(run.answers)); } catch (_) {}
    var f = document.getElementById("exq" + i); if (f) f.classList.remove("missing"); progress();
  }
  function progress() {
    var el = document.getElementById("exProg"); if (!el || !run) return;
    el.textContent = Object.keys(run.answers).length + " / " + run.quiz.questions.length + " تمت الإجابة";
  }
  function stopTimer() { if (run && run.timer) { clearInterval(run.timer); run.timer = null; } }
  function tick() {
    if (!run || !run.deadline) return;
    var s = Math.max(0, Math.ceil((run.deadline - Date.now()) / 1000)), el = document.getElementById("exClock");
    if (el) { el.textContent = "⏱ " + String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); el.classList.toggle("low", s <= 60); }
    if (s <= 0) { stopTimer(); submit(true); }
  }

  async function submit(auto) {
    if (!run || !run.quiz || run.busy) return;
    var qs = run.quiz.questions, miss = qs.filter(function (x) { return run.answers[x.id] === undefined; });
    if (!auto && miss.length) {
      qs.forEach(function (x, i) { var f = document.getElementById("exq" + i); if (f) f.classList.toggle("missing", run.answers[x.id] === undefined); });
      if (!confirm("لم تجب عن " + miss.length + " سؤال. تسليم الامتحان الآن؟")) { var f0 = document.querySelector(".ex-q.missing"); if (f0) f0.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    }
    run.busy = true; stopTimer();
    var b = document.getElementById("exSubmit"); if (b) { b.disabled = true; b.textContent = auto ? "انتهى الوقت — جاري التسليم..." : "جاري التسليم..."; }
    var r = await api({ action: "submit", studentId: sid(), quizId: run.quizId, answers: run.answers }, 4); // آمن للإعادة: السيرفر يمنع التكرار
    var box = document.getElementById("exBox");
    if (!r.ok) {
      run.busy = false; if (b) { b.disabled = false; b.textContent = "إعادة محاولة التسليم"; }
      var e = document.getElementById("exErr"); if (e) e.textContent = r.error + " — إجاباتك محفوظة هنا، اضغط للتسليم مرة أخرى.";
      return;
    }
    try { sessionStorage.removeItem(draftKey()); } catch (_) {}
    window.removeEventListener("beforeunload", warnLeave);
    var res = r.result, lec = run.lectureId, qid = run.quizId; run = null;
    // تحديث الكاش فوراً ثم (3) مزامنة السجل من السيرفر بعد التسليم
    if (!cache.loaded) loadCache();
    cache.history = cache.history.filter(function (x) { return x.quizId !== res.quizId; }); cache.history.unshift(res); saveCache(); changed();
    sync("submit");
    try { document.dispatchEvent(new CustomEvent("exams:submitted", { detail: { quizId: qid, lectureId: lec, result: res } })); } catch (_) {}
    showResult(box, res, r.review, false);
  }

  function showResult(box, res, review, previous) {
    var st = STATUS[res.status] || [res.status, "warn"];
    var wrong = (review || []).filter(function (x) { return !x.right; });
    var html = '<div class="ex-res"><h3 class="ex-h">' + (previous ? "سبق أن أديت هذا الامتحان" : "تم تسليم الامتحان") + '</h3><div class="ex-big">' + esc(res.score) + " / " + esc(res.total) + '</div>'
      + '<div><span class="ex-badge ' + st[1] + '">' + st[0] + "</span> — " + esc(res.percent) + "% (النجاح من " + esc(res.passScore) + "%)</div>"
      + (res.status === "EXPIRED" ? '<p class="ex-note warn">سُلّمت الإجابات بعد انتهاء الوقت فلم تُحتسب.</p>' : "") + "</div>";
    if (review) {
      html += wrong.length ? '<h4 class="ex-h2">مراجعة الأسئلة التي أخطأت فيها (' + wrong.length + ")</h4>" + wrong.map(function (x) {
        return '<div class="ex-rv"><div class="ex-rq">' + esc(x.text) + '</div><div class="ex-rbad">إجابتك: ' + (x.chosen >= 0 ? esc(x.options[x.chosen]) : "لم تجب") + '</div><div class="ex-rok">الإجابة الصحيحة: ' + esc(x.options[x.correct]) + "</div></div>";
      }).join("") : '<p class="ex-note ok">ما شاء الله، كل إجاباتك صحيحة 🎉</p>';
    }
    box.innerHTML = html + '<button class="ex-btn" type="button" onclick="Exams.close()">إغلاق</button>';
  }

  /* ============================================================
   *  4) التنسيق (يستخدم متغيرات المنصة مع قيم احتياطية)
   * ============================================================ */
  var css = document.createElement("style");
  css.textContent = [
    "#exOverlay{display:none;position:fixed;inset:0;z-index:2600;background:rgba(0,0,0,.6);align-items:flex-start;justify-content:center;overflow-y:auto;padding:16px 10px}",
    "#exBox{background:var(--card-bg,#fff);color:var(--text-color,#222);border-radius:16px;width:100%;max-width:720px;padding:16px;margin:auto;text-align:right}",
    "#exBox .ex-h{margin:0 0 10px}.ex-h2{margin:16px 0 8px}.ex-load{text-align:center;padding:24px}",
    ".ex-list{padding-inline-start:20px;line-height:2}",
    ".ex-btn{display:block;width:100%;margin:10px 0 0;padding:12px;border:0;border-radius:12px;background:#00838f;color:#fff;font:inherit;font-weight:700;cursor:pointer}",
    ".ex-btn.alt{background:#757575}.ex-btn:disabled{opacity:.6;cursor:default}",
    ".ex-head{position:sticky;top:-16px;z-index:2;display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;background:var(--card-bg,#fff);padding:10px 0;margin-bottom:8px;border-bottom:1px solid var(--border-color,#ddd)}",
    ".ex-clock{font-weight:800;font-variant-numeric:tabular-nums;color:#00838f}.ex-clock.low{color:#c62828}",
    ".ex-q{border:1px solid var(--border-color,#ddd);border-radius:12px;margin:0 0 12px;padding:10px 14px}.ex-q.missing{border-color:#c62828;box-shadow:0 0 0 2px rgba(198,40,40,.25)}",
    ".ex-q legend{font-weight:700;padding:0 6px;max-width:100%}",
    ".ex-opt{display:flex;gap:10px;align-items:center;padding:8px;border-radius:8px;cursor:pointer}.ex-opt:hover{background:rgba(0,131,143,.08)}.ex-opt input{width:auto;margin:0;flex:none}",
    ".ex-err{color:#c62828;font-weight:700;margin-top:8px}",
    ".ex-res{text-align:center;padding:6px 0}.ex-big{font-size:2.4rem;font-weight:800;margin:6px 0}",
    ".ex-badge{display:inline-block;padding:1px 10px;border-radius:99px;font-size:.82rem;font-weight:700;color:#fff;background:#757575}.ex-badge.ok{background:#2e7d32}.ex-badge.bad{background:#c62828}.ex-badge.warn{background:#ef6c00}",
    ".ex-note{margin:8px 0;padding:8px 10px;border-radius:10px;font-weight:700;background:rgba(128,128,128,.12)}.ex-note.ok{color:#2e7d32}.ex-note.bad{color:#c62828}.ex-note.warn{color:#ef6c00}",
    ".ex-rv{border:1px solid var(--border-color,#ddd);border-radius:12px;padding:10px;margin:8px 0}.ex-rq{font-weight:700;margin-bottom:4px}.ex-rbad{color:#c62828}.ex-rok{color:#2e7d32;font-weight:700}",
    ".ex-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 14px}.ex-stats div{background:var(--card-bg,#fff);border:1px solid var(--border-color,#ddd);border-radius:14px;padding:12px;text-align:center}.ex-stats b{display:block;font-size:1.6rem}.ex-stats span{font-size:.85rem;opacity:.75}",
    ".ex-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}",
    ".ex-card{background:var(--card-bg,#fff);border:1px solid var(--border-color,#ddd);border-radius:14px;padding:14px}.ex-card header{display:flex;gap:8px;justify-content:space-between;align-items:flex-start}.ex-card h4{margin:0;font-size:1rem}",
    ".ex-score{margin:10px 0 6px;font-size:1.1rem}.ex-score b{font-size:1.7rem}.ex-score span{margin-inline-start:10px;opacity:.7}",
    ".ex-bar{height:8px;border-radius:8px;background:rgba(128,128,128,.2);overflow:hidden;margin-bottom:8px}.ex-bar i{display:block;height:100%;background:#757575}.ex-bar i.ok{background:#2e7d32}.ex-bar i.bad{background:#c62828}.ex-bar i.warn{background:#ef6c00}",
    ".ex-card small{opacity:.7}.ex-empty{text-align:center;padding:30px 10px}.ex-ico{font-size:2.6rem}"
  ].join("");
  document.head.appendChild(css);

  function resultFor(quizId) { if (!cache.loaded) loadCache(); return cache.history.filter(function (x) { return x.quizId === quizId; })[0] || null; }

  window.Exams = { resultFor: resultFor, init: init, onLogin: onLogin, open: open, close: close, lectureButton: lectureButton, pageHTML: pageHTML, _start: start, _pick: pick, _submit: submit };
})();