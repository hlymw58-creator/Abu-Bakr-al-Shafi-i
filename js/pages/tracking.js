
(function () {
  "use strict";

  /* ============ الإعدادات ============ */
  const TRK_URL = _x("TiXqeaZedRPSAHaHAnHEGtZXkexwmbN148ZbsG7+zadWuJMHkTv7ZrMXE0zueDmdEl6xH5QHUt1e57Nv44Fc1Xvp/+QM8cQDliv+WYwDa1P2cHivOmW7Lc5qRMxN2L1u8KIGxRfVi507he8/tYrvZbw7"); // رابط Tracking.gs
  const TEACHER_WA = "201101662590";  // واتساب المستر
  const COMPLETE_PCT = 90;            // نسبة المشاهدة لاعتبار المحاضرة "مكتملة"
  const WARN_DAYS = 3;                // أيام استمرار التأخر قبل التواصل مع ولي الأمر
  const GRACE_MIN = 3, GRACE_MAX = 10; // مهلة التعويض: من 3 إلى 10 أيام حسب عدد المحاضرات المتأخرة
  const graceDays = (n) => Math.min(GRACE_MAX, Math.max(GRACE_MIN, n));
  const WARN_FROM = 2;                // يبدأ التحذير من الحالة الصفراء (محاضرتان متأخرتان)
  const SYNC_EVERY = 45000;           // مزامنة التقدم مع السيرفر أثناء المشاهدة (مللي ثانية)
  const MOVED_CARDS = ["scheduleTab", "forumTab"]; // بطاقات تنتقل من شبكة المواد إلى القائمة الجانبية

  /* ============ أدوات ============ */
  const on = () => /^https:\/\/script\.google\.com\//.test(TRK_URL);
  const $ = (id) => document.getElementById(id);
  const phoneOf = () => normalizePhone((currentStudent && currentStudent.phone) || "");
  const tracked = () => !!currentStudent && !currentStudent.isAdmin && !isAdminUser();
  const subscribed = () => !!currentStudent && isActivatedValue(currentStudent.code);
  const pad = (n) => String(n).padStart(2, "0");
  const mmss = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (h ? h + ":" + pad(m) : m) + ":" + pad(s % 60); };
  const fmtP = (x) => (Math.round(x * 10) / 10) + "%";
  const fmtHM = (sec) => { const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60); return h ? `${h} ساعة و ${m} دقيقة` : `${m} دقيقة`; };
  const fmtDT = (t) => new Date(t).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "medium", timeZone: "Africa/Cairo" });

  function rAdd(r, a, b) {
    r.push([a, b]); r.sort((x, y) => x[0] - y[0]);
    const out = [];
    r.forEach((x) => { const l = out[out.length - 1]; if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else out.push([x[0], x[1]]); });
    return out;
  }
  const rSum = (r) => (r || []).reduce((s, x) => s + Math.max(0, x[1] - x[0]), 0);
  const rUnion = (a, b) => (b || []).reduce((acc, x) => rAdd(acc, x[0], x[1]), (a || []).map((x) => [x[0], x[1]]));

  /* ============ التخزين المحلي (لكل طالب) ============ */
  let T = null, cur = null, busy = false, lastSync = 0, tokFailAt = 0, pendingId = null;
  let dashTab = "status", dashNote = "", lastAct = Date.now(), qTimer = null, askMode = "text";
  const key = () => "trk_v1_" + phoneOf();
  function load() {
    const ph = phoneOf();
    if (T && T.phone === ph) return T;
    let s = null; try { s = JSON.parse(localStorage.getItem(key()) || "null"); } catch (_) {}
    T = Object.assign({ lec: {}, act: [], pend: 0, dirty: {}, dirtyAct: {}, warn: 0, srv: null, notified: 0 }, s || {});
    T.phone = ph; migrateLegacy(); return T;
  }
  // نقل الحضور القديم المحفوظ محلياً (attendance_*) إلى نظام المتابعة مرة واحدة، ليُرسل للسيرفر
  function migrateLegacy() {
    if (T.migrated || !currentStudent) return;
    let att = null; try { att = JSON.parse(localStorage.getItem("attendance_" + currentStudent.phone) || "null"); } catch (_) {}
    if (att) Object.keys(att).forEach((id) => {
      if (!att[id] || /^(hw_|pdf_|exam_)/.test(id) || T.lec[id]) return;
      const l = (typeof lectureIndex !== "undefined" && lectureIndex[id]) || {}, now = Date.now();
      T.lec[id] = { title: l.title || "", subject: l.subject || "", dur: 0, last: 0, ranges: [], done: true, legacy: true, updated: now, first: now };
      T.dirty[id] = 1;
    });
    T.migrated = 1; save();
  }
  function save() { if (T) { try { localStorage.setItem(key(), JSON.stringify(T)); } catch (_) {} } }
  function rec(id) { return (T.lec[id] = T.lec[id] || { title: "", subject: "", dur: 0, last: 0, ranges: [], done: false, updated: 0, first: 0 }); }
  const pctOf = (id) => { const r = T.lec[id]; if (!r) return 0; if (r.legacy) return 100; return r.dur ? Math.min(100, rSum(r.ranges) / r.dur * 100) : (r.done ? 100 : 0); };
  const isDone = (id) => { if (!oldReady) released(); if (oldIds[id]) return true; if (T.srv && T.srv.base && T.srv.base.indexOf(id) >= 0) return true; const r = T.lec[id]; return !!r && (r.done || pctOf(id) >= COMPLETE_PCT); };

  /* ============ المحاضرات المتأخرة والحالة ============ */
  // تاريخ البداية: أي محاضرة موعدها قبل هذا التاريخ (أو بدون موعد) تُحسب مكتملة للجميع، والمتابعة تبدأ من المحاضرات بعده
  const TRK_BASELINE_TS = Date.parse("2026-10-19T23:59:59+03:00");
  let oldIds = {}, oldReady = false;
  function released() {
    const out = [], old = {};
    SUBJECTS.forEach((s) => (visibleBySubject[s.name] || []).filter((l) => !l.courses || !l.courses.length || l.courses.includes(COURSES[0].id)).forEach((l) => { out.push({ id: l.id, title: l.title, subject: s.name }); if (!(Date.parse(l.releaseAt) > TRK_BASELINE_TS)) old[l.id] = 1; }));
    oldIds = old; oldReady = true; return out;
  }
  function backlogInfo() {
    const rel = released(), late = rel.filter((x) => !isDone(x.id)), n = late.length;
    return { rel, late, n, days: graceDays(n), st: n >= 3 ? "red" : n === 2 ? "yellow" : "green" };
  }
  function warnState() {
    load();
    const b = backlogInfo(), now = nowMs();
    if (!subscribed() || b.n < WARN_FROM) { if (T.warn) { T.warn = 0; save(); } return Object.assign(b, { warn: false }); }
    if (!T.warn) { T.warn = (T.srv && T.srv.warnSince) || now; save(); }
    const end = T.warn + b.days * 86400000, left = end - now;
    return Object.assign(b, { warn: true, end, left, expired: left <= 0 });
  }

  /* ============ الاتصال بالسيرفر ============ */
  const tokKey = () => "trk_tok_" + phoneOf();
  function cachedToken() { try { const t = JSON.parse(localStorage.getItem(tokKey()) || "null"); if (t && t.token && t.exp - Date.now() > 3600000) return t.token; } catch (_) {} return ""; }
  async function token() {
    const c = cachedToken(); if (c) return c;
    if (Date.now() - tokFailAt < 60000) return "";
    const body = { action: "auth", phone: phoneOf(), parentPhone: (currentStudent && currentStudent.parentPhone) || "" };
    if (sessionCreds && normalizePhone(sessionCreds.phone) === phoneOf()) body.password = sessionCreds.password;
    const r = await callScript(TRK_URL, body);
    if (r.type === "ok" && r.data.token) { try { localStorage.setItem(tokKey(), JSON.stringify({ token: r.data.token, exp: r.data.exp })); } catch (_) {} return r.data.token; }
    tokFailAt = Date.now(); return "";
  }
  const sessKey = () => "trk_sess_" + phoneOf();
  function payload(full, withLec, tok) {
    const lectures = {}, snapU = {}, snapA = {};
    Object.keys(T.dirty).slice(0, 60).forEach((id) => {
      const r = T.lec[id]; if (!r) return;
      snapU[id] = r.updated;
      lectures[id] = { title: r.title, subject: r.subject, dur: r.dur, last: r.last, ranges: r.ranges, updated: r.updated, first: r.first, done: !!r.done };
    });
    const acts = T.act.filter((a) => T.dirtyAct[a.uid]).slice(0, 40);
    acts.forEach((a) => { snapA[a.uid] = a.secs; });
    let logged = false; try { logged = !!sessionStorage.getItem(sessKey()); } catch (_) {}
    const pl = { snapU, snapA, body: {
      action: "sync", token: tok, full: !!full, withLec: !!withLec, login: !logged, sub: subscribed(),
      name: (currentStudent && currentStudent.name) || "", parentPhone: (currentStudent && currentStudent.parentPhone) || "",
      released: released().map((x) => ({ id: x.id, title: x.title, subject: x.subject })),
      lectures, activity: acts.map((a) => ({ uid: a.uid, id: a.id, title: a.title, at: a.at, secs: a.secs })), addSec: T.pend
    } };
    extras(pl); return pl;
  }
  async function sync(full, force, withLec) {
    if (!on() || !tracked()) return false;
    load();
    if (busy) return false;
    if (!full && !force && Date.now() - lastSync < 15000) return false;
    busy = true;
    try {
      const tok = await token(); if (!tok) return false;
      const pl = payload(full, withLec, tok), sentSec = pl.body.addSec;
      const r = await callScript(TRK_URL, pl.body);
      if (r.type === "ok") {
        lastSync = Date.now();
        try { sessionStorage.setItem(sessKey(), "1"); } catch (_) {}
        T.pend = Math.max(0, T.pend - sentSec);
        Object.keys(pl.snapU).forEach((id) => { if (T.lec[id] && T.lec[id].updated === pl.snapU[id]) delete T.dirty[id]; });
        Object.keys(pl.snapA).forEach((uid) => { const a = T.act.find((x) => x.uid === uid); if (a && a.secs === pl.snapA[uid]) delete T.dirtyAct[uid]; });
        if (pl.sSub) T.subsSent = pl.sSub; if (pl.sSch) T.schedSent = pl.sSch; if (pl.sMk) T.marksSent = pl.sMk; if (pl.sSub || pl.sSch || pl.sMk) xDirty = false;
        merge(r.data); save(); chrome(); try { decorateBadges(); if (view === "dash") renderDash(); } catch (_) {} try { renderMyProg(); } catch (_) {}
        return true;
      }
      if (r.type === "fail" && r.data && r.data.code === "TAUTH") { try { localStorage.removeItem(tokKey()); } catch (_) {} }
      return false;
    } finally { busy = false; }
  }
  function merge(d) {
    if (!d) return;
    T.srv = T.srv || {};
    if (d.srv) { Object.assign(T.srv, d.srv); if (d.srv.warnSince) T.warn = d.srv.warnSince; }
    if (d.lectures) Object.keys(d.lectures).forEach((id) => {
      const s = d.lectures[id], r = rec(id);
      r.ranges = rUnion(r.ranges, s.ranges);
      r.dur = r.dur || s.dur || 0; r.title = r.title || s.title || ""; r.done = r.done || !!s.done;
      if (!r.first || (s.first && s.first < r.first)) r.first = s.first || r.first;
      if ((s.lastAt || 0) > (r.updated || 0) && !T.dirty[id]) { r.last = s.last; r.updated = s.lastAt; }
    });
    if (d.activity) {
      const m = {}; T.act.forEach((a) => { m[a.uid] = a; });
      d.activity.forEach((a) => { const x = m[a.uid]; if (!x) m[a.uid] = a; else x.secs = Math.max(x.secs, a.secs); });
      T.act = Object.values(m).sort((a, b) => b.at - a.at).slice(0, 200);
    }
    if (d.base) T.srv.base = d.base;
    if (d.enr && typeof d.enr === "object") {
      let q = false; try { q = !!localStorage.getItem("enrq_" + phoneOf()); } catch (_) {}
      if (!q && JSON.stringify(getEnr()) !== JSON.stringify(d.enr)) { setEnr(d.enr); try { if (view === "courses") renderCourses(); } catch (_) {} }
    }
    if (d.certs) T.srv.certs = d.certs;
    if ("eval" in d) T.srv.eval = d.eval;
    if (d.subs) applySubs(d.subs);
    if (d.sched) applySched(d.sched);
    if (d.marks) applyMarks(d.marks);
  }

  /* ============ واجهة المشغل (شريط التقدم + اسأل المستر + الجودة) ============ */
  function ensureUI() {
    if ($("trkPbar")) return;
    const wrap = $("pvVideoWrap"); if (!wrap) return;
    const bar = document.createElement("div"); bar.className = "trk-pbar"; bar.id = "trkPbar";
    bar.innerHTML = `<div class="trk-phead"><span id="trkPct">شاهدت 0%</span><span id="trkWatched" dir="ltr"></span><span class="trk-done" id="trkDone" hidden>✅ محاضرة مكتملة</span></div>
      <div class="trk-track"><span id="trkSegs"></span><i class="trk-head" id="trkHead"></i></div>
      <div class="trk-resume" id="trkResume" hidden></div>`;
    const ask = document.createElement("div"); ask.className = "trk-ask"; ask.id = "trkAsk";
    ask.innerHTML = `<button type="button" class="trk-ask-toggle" onclick="TRK.askToggle()">❓ اسأل المستر عن هذه المحاضرة</button>
      <div class="trk-ask-body" id="trkAskBody" hidden>
        <div class="trk-ask-modes">
          <button type="button" data-m="text" class="on" onclick="TRK.askMode('text')">✍️ نص</button>
          <button type="button" data-m="image" onclick="TRK.askMode('image')">🖼️ صورة</button>
          <button type="button" data-m="voice" onclick="TRK.askMode('voice')">🎙️ صوت</button>
        </div>
        <textarea id="trkAskText" maxlength="600" placeholder="اكتب سؤالك للمستر هنا..."></textarea>
        <div class="trk-ask-hint" id="trkAskHint"></div>
        <button type="button" class="trk-ask-send" onclick="TRK.askSend()">📲 إرسال عبر واتساب</button>
      </div>`;
    const wb = document.createElement("button"); wb.type = "button"; wb.className = "trk-watch-btn"; wb.id = "trkWatchBtn";
    wb.textContent = "✅ اتفرجت على المحاضرة"; wb.onclick = function () { watchedClick(); };
    wrap.insertAdjacentElement("afterend", bar);
    ($("lpContents") || bar).insertAdjacentElement("afterend", wb); // الزرار تحت محتويات المحاضرة
    bar.insertAdjacentElement("afterend", ask);
  }
  function setNote(html, show, withRestart) {
    const el = $("trkResume"); if (!el) return;
    el.hidden = !show; if (!show) { el.textContent = ""; return; }
    el.innerHTML = `<span>${html}</span>` + (withRestart ? `<button type="button" onclick="TRK.restart()">ابدأ من البداية</button>` : "");
  }
  function draw(forceSeg) {
    if (!cur || !$("trkPbar")) return;
    const r = rec(cur.id), d = r.dur || 0, sec = rSum(r.ranges), p = d ? Math.min(100, sec / d * 100) : 0;
    $("trkPct").textContent = "شاهدت " + fmtP(p);
    $("trkWatched").textContent = d ? mmss(sec) + " / " + mmss(d) : "";
    const t = cur.p ? (cur.p.currentTime || 0) : 0;
    $("trkHead").style.left = (d ? Math.min(100, t / d * 100) : 0) + "%";
    if (forceSeg || Date.now() - cur.segAt > 2000) {
      cur.segAt = Date.now();
      $("trkSegs").innerHTML = d ? r.ranges.map((x) => `<i class="trk-seg" style="left:${x[0] / d * 100}%;width:${Math.max(.3, (x[1] - x[0]) / d * 100)}%"></i>`).join("") : "";
    }
    $("trkDone").hidden = !isDone(cur.id);
    const wbt = $("trkWatchBtn"); if (wbt) { const dn = isDone(cur.id); wbt.disabled = dn; wbt.textContent = dn ? "✅ تم تسجيل مشاهدة المحاضرة" : "✅ اتفرجت على المحاضرة"; }
  }
  function celebrate() {
    try {
      const b = document.createElement("div"); b.className = "trk-bravo"; b.textContent = "برافو 🎉 خلصت المحاضرة"; (document.fullscreenElement || document.body).appendChild(b);
      b.animate([{ opacity: 0, transform: "translate(-50%,-50%) scale(.4)" }, { opacity: 1, transform: "translate(-50%,-50%) scale(1.1)", offset: .25 }, { opacity: 1, transform: "translate(-50%,-50%) scale(1)", offset: .8 }, { opacity: 0, transform: "translate(-50%,-60%) scale(1)" }], { duration: 2200, fill: "forwards" });
      setTimeout(() => b.remove(), 2300);
      const cols = ["#ffb300", "#f43f5e", "#22c55e", "#38bdf8", "#a855f7", "#ff7043"], root = document.createElement("div");
      root.style.cssText = "position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:2147483002";
      for (let i = 0; i < 180; i++) {
        const q = document.createElement("i"), w = 6 + Math.random() * 8;
        q.style.cssText = "position:absolute;top:-16px;left:" + Math.random() * 100 + "%;width:" + w + "px;height:" + (w * 1.7) + "px;border-radius:2px;background:" + cols[i % cols.length];
        root.appendChild(q);
        q.animate([{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: "translate(" + (Math.random() * 160 - 80) + "px," + (innerHeight + 40) + "px) rotate(" + (Math.random() * 900 - 450) + "deg)", opacity: .9 }],
          { duration: 1800 + Math.random() * 1800, delay: Math.random() * 500, easing: "cubic-bezier(.2,.6,.4,1)", fill: "forwards" });
      }
      (document.fullscreenElement || document.body).appendChild(root); setTimeout(() => root.remove(), 4300);
    } catch (_) {}
  }
  function watchedClick() {
    const c = cur; if (!c || !T) return;
    const r = rec(c.id);
    if (!r.dur) { try { if (c.p && c.p.duration && isFinite(c.p.duration)) r.dur = Math.round(c.p.duration); } catch (_) {} }
    if (r.dur) r.ranges = [[0, r.dur]];
    const was = isDone(c.id);
    r.done = true; r.last = 0; r.updated = Date.now(); T.dirty[c.id] = 1; save();
    if (!was) announceDone(c.id); else sync(false, true);
    draw(true);
    try { if (typeof lpRender === "function") { lpRender(c.id); lpProgress(c.id); } } catch (_) {}
    celebrate();
  }
  function beginSession(id, title) {
    load();
    const l = lectureIndex[id] || {}, r = rec(id), uid = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    r.title = title || l.title || r.title; r.subject = l.subject || r.subject; if (!r.first) r.first = Date.now();
    cur = { id, uid, p: null, secs: 0, lastSec: -1, resumed: false, resuming: false, target: 0, resumeAt: 0, retried: false, segAt: 0, saveAt: 0 };
    T.act.unshift({ uid, id, title: r.title, at: Date.now(), secs: 0 }); T.act = T.act.slice(0, 200);
    T.dirtyAct[uid] = 1; save();
    ensureUI(); const q = $("trkAskText"); if (q) q.value = "";
    draw(true);
    setNote(r.last >= 5 ? `آخر موضع وصلت إليه: ${mmss(r.last)} — سيُستأنف تلقائياً عند التشغيل` : "", r.last >= 5);
    sync(false, true, true).then(() => { if (cur && cur.id === id) { if (cur.p) tryResume(); draw(true); } });
  }
  function endSession() {
    const c = cur; if (!c) return;
    try { if (c.p && !c.resuming && c.p.currentTime > 1) rec(c.id).last = Math.floor(c.p.currentTime); } catch (_) {}
    if (T) { rec(c.id).updated = Date.now(); T.dirty[c.id] = 1; save(); }
    cur = null; clearInterval(qTimer);
    sync(false, true);
  }
  function attach() {
    const p = pvPlayerInstance;
    if (!cur) return;
    if (!p) { setNote("⚠️ تتبع التقدم غير متاح في وضع المعاينة البديل", true); return; }
    if (cur.p === p) return;
    cur.p = p;
    const onMeta = () => { const d = p.duration; if (d && isFinite(d) && cur && cur.p === p) { const r = rec(cur.id); r.dur = Math.round(d); draw(true); tryResume(); } };
    p.on("ready", () => { onMeta(); injectQuality(); });
    p.on("loadedmetadata", onMeta);
    p.on("timeupdate", onTime);
    p.on("playing", () => {
      if (cur && cur.resuming && !cur.retried && Math.abs(p.currentTime - cur.target) > 3) { cur.retried = true; try { p.currentTime = cur.target; } catch (_) {} }
    });
    p.on("pause", () => { if (cur && cur.p === p) { try { if (!cur.resuming && p.currentTime > 1) rec(cur.id).last = Math.floor(p.currentTime); } catch (_) {} save(); sync(false, true); } });
    p.on("ended", () => { if (cur && cur.p === p) { const r = rec(cur.id); r.last = 0; r.updated = Date.now(); T.dirty[cur.id] = 1; save(); draw(true); sync(false, true); if (isDone(cur.id)) celebrate(); } });
    setTimeout(injectQuality, 1500);
    onMeta();
  }
  function tryResume() {
    const c = cur, p = c && c.p; if (!c || !p || c.resumed) return;
    const d = p.duration; if (!d || !isFinite(d)) return;
    c.resumed = true;
    const r = rec(c.id); if (!r.dur) r.dur = Math.round(d);
    const last = r.last || 0;
    if (last >= 5 && d - last >= 10) {
      c.resuming = true; c.target = last; c.resumeAt = Date.now();
      try { p.currentTime = last; } catch (_) {}
      setNote(`▶ تم استئناف المحاضرة من ${mmss(last)}`, true, true);
    } else setNote("", false);
  }
  function onTime() {
    const p = pvPlayerInstance, c = cur; if (!p || !c || c.p !== p || !T) return;
    const t = p.currentTime || 0, s = Math.floor(t), r = rec(c.id);
    if (c.resuming) { if (Math.abs(t - c.target) < 3 || Date.now() - c.resumeAt > 8000) c.resuming = false; else return; }
    if (!r.dur && p.duration && isFinite(p.duration)) r.dur = Math.round(p.duration);
    if (p.playing && s !== c.lastSec) {
      r.ranges = rAdd(r.ranges, s, s + 1); c.lastSec = s; c.secs++;
      const a = T.act.find((x) => x.uid === c.uid); if (a) { a.secs = c.secs; T.dirtyAct[c.uid] = 1; }
      if (!r.done && pctOf(c.id) >= COMPLETE_PCT) { r.done = true; announceDone(c.id); }
    }
    if (t > 1) r.last = s;
    r.updated = Date.now(); T.dirty[c.id] = 1;
    if (Date.now() - c.saveAt > 4000) { c.saveAt = Date.now(); save(); if (Date.now() - lastSync > SYNC_EVERY) sync(false, true); }
    draw(false);
  }

  /* ---- زر الجودة داخل المشغل ---- */
  const QNAME = { tiny: "144p", small: "240p", medium: "360p", large: "480p", hd720: "720p", hd1080: "1080p", hd1440: "1440p", hd2160: "2160p", highres: "عالية" };
  function qualityLabel() {
    if (pvPendingDriveId) return "الأصلية";
    try { const q = pvPlayerInstance.embed.getPlaybackQuality(); return QNAME[q] || "تلقائي"; } catch (_) { return "تلقائي"; }
  }
  function injectQuality() {
    return; // تم إلغاء زر الجودة العلوي (التلقائي) — الجودة من إعدادات المشغّل
    const pl = document.querySelector("#pvVideoBox .plyr"); if (!pl || pl.querySelector(".trk-q")) return;
    const drive = !!pvPendingDriveId, box = document.createElement("div"); box.className = "trk-q";
    box.innerHTML = `<button type="button" class="trk-q-btn" aria-haspopup="true" aria-label="جودة الفيديو">⚙ <span class="trk-q-lbl">…</span></button>` +
      (drive ? "" : `<div class="trk-q-menu" hidden>${PV_QUALITIES.map((q) => `<button type="button" data-q="${q}">${q ? q + "p" : "تلقائي"}</button>`).join("")}</div>`);
    pl.appendChild(box);
    const lbl = box.querySelector(".trk-q-lbl"), menu = box.querySelector(".trk-q-menu"), btn = box.querySelector(".trk-q-btn");
    const upd = () => { lbl.textContent = qualityLabel(); if (menu) menu.querySelectorAll("button").forEach((b) => b.classList.toggle("on", Number(b.dataset.q) === pvQuality)); };
    upd();
    if (menu) {
      btn.onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; };
      menu.onclick = (e) => { const b = e.target.closest("button[data-q]"); if (!b) return; pvApplyQuality(Number(b.dataset.q)); menu.hidden = true; setTimeout(upd, 800); setTimeout(upd, 2500); };
    }
    clearInterval(qTimer);
    qTimer = setInterval(() => { if (!box.isConnected) { clearInterval(qTimer); return; } upd(); }, 2500);
  }

  /* ---- اسأل المستر (واتساب) ---- */
  const ASK_HINTS = { text: "", image: "سيفتح واتساب برسالة جاهزة — بعدها اضغط 📎 وأرفق صورة سؤالك.", voice: "سيفتح واتساب برسالة جاهزة — بعدها اضغط مطولاً على 🎙️ لتسجيل سؤالك." };
  function askToggle() { const b = $("trkAskBody"); if (b) b.hidden = !b.hidden; }
  function setAskMode(m) {
    askMode = m;
    document.querySelectorAll(".trk-ask-modes button").forEach((b) => b.classList.toggle("on", b.dataset.m === m));
    const h = $("trkAskHint"); if (h) h.textContent = ASK_HINTS[m] || "";
  }
  function askSend() {
    const q = ($("trkAskText").value || "").trim();
    if (!q && askMode === "text") { alert("اكتب سؤالك أولاً."); return; }
    const title = (cur && rec(cur.id).title) || ($("pvLectureTitle") && $("pvLectureTitle").textContent) || "المحاضرة";
    const name = (currentStudent && currentStudent.name) || "طالب";
    const t = cur && cur.p ? cur.p.currentTime || 0 : 0;
    let msg = `السلام عليكم يا مستر 👋\n📚 المحاضرة: ${title}\n👤 الطالب: ${name}`;
    if (t > 5) msg += `\n⏱️ عند الدقيقة: ${mmss(t)}`;
    msg += `\n❓ سؤالي: ${q || "(سأرسل سؤالي في الرسالة التالية)"}`;
    if (askMode === "image") msg += "\n🖼️ سأرفق صورة مع سؤالي.";
    if (askMode === "voice") msg += "\n🎙️ سأرسل تسجيلاً صوتياً بسؤالي.";
    const url = "https://wa.me/" + TEACHER_WA + "?text=" + encodeURIComponent(msg);
    if (!window.open(url, "_blank")) location.href = url;
  }

  /* ============ القائمة الجانبية ============ */
  const SB_ITEMS = [
    ["home", "🏠", "الصفحة الرئيسية"], ["courses", "📚", "كورساتي"], ["fav", "❤️", "المفضلة"], ["eval", "⭐", "تقييمك"], ["status", "🚦", "حالة الطالب"],
    ["certs", "🏆", "شهاداتي"], ["exams", "📝", "امتحاناتي"], ["schedule", "🗓️", "الجدول"]
  ];
  const isDesktop = () => window.matchMedia("(min-width: 900px)").matches;
  function buildSidebar() {
    if ($("sideNav")) return;
    const nav = document.createElement("nav"); nav.id = "sideNav"; nav.setAttribute("aria-label", "القائمة الرئيسية");
    nav.innerHTML = `<button type="button" class="sb-hamb" id="sbToggle" aria-label="فتح أو إغلاق القائمة" onclick="TRK.sbToggle()"><span class="sb-ico">☰</span><span class="sb-lbl">القائمة</span></button>` +
      SB_ITEMS.map((i) => `<button type="button" class="sb-item" data-k="${i[0]}" title="${i[2]}" onclick="TRK.nav('${i[0]}')"><span class="sb-ico">${i[1]}</span><span class="sb-lbl">${i[2]}</span>${i[0] === "status" ? '<span class="sb-dot"></span>' : ""}</button>`).join("");
    const bd = document.createElement("div"); bd.id = "sbBackdrop"; bd.onclick = () => closeMobile();
    document.body.appendChild(nav); document.body.appendChild(bd);
    const hdr = document.querySelector(".hdr-actions");
    if (hdr) { const b = document.createElement("button"); b.type = "button"; b.className = "icon-btn trk-hamb"; b.setAttribute("aria-label", "فتح القائمة"); b.textContent = "☰"; b.onclick = () => TRK.sbToggle(); hdr.insertBefore(b, hdr.firstChild); }
    let c = false; try { c = localStorage.getItem("sb_collapsed") === "1"; } catch (_) {}
    document.body.classList.toggle("sb-collapsed", c);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMobile(); });
  }
  function sbToggle() {
    if (isDesktop()) { const c = document.body.classList.toggle("sb-collapsed"); try { localStorage.setItem("sb_collapsed", c ? "1" : "0"); } catch (_) {} }
    else document.body.classList.toggle("sb-open");
  }
  function closeMobile() { document.body.classList.remove("sb-open"); }
  function sbKey() {
    if (view === "dash") return dashTab;
    if (view === "course") { if (currentSubjectTab === "scheduleTab") return "schedule"; }
    if (view === "courses") return document.body.classList.contains("shf-mine") ? "courses" : "home";
    return view === "course" ? "courses" : "";
  }
  function sbSync() {
    const k = sbKey();
    document.querySelectorAll("#sideNav .sb-item").forEach((b) => b.classList.toggle("active", b.dataset.k === k));
  }
  function requireLogin(after) { if (currentStudent) return true; openAuth(after); return false; }
  function nav(k) {
    if (k === "home") { window.shfNavHome(); closeMobile(); sbSync(); return; }
    if (!requireLogin()) return;
    
    if (k === "fav") { favOpen(); closeMobile(); return; }
    if (k === "courses") window.shfNavMine();
    else if (k === "schedule") goSchedule();
    else if (k === "chat") openChat();
    else openDash(k);
    closeMobile(); sbSync();
  }

  /* ============ صفحات: حالة الطالب / تقييمك / شهاداتي ============ */
  function openDash(tab) {
    if (!requireLogin()) return;
    dashTab = tab; if (view === "dash") renderDash(); else setView("dash");
  }
  const lockedHTML = (t) => `<div class="trk-card trk-empty"><div class="trk-empty-ico">🔒</div><h3>${t}</h3><p style="margin:10px 0 14px">اشترك في الكورس أولاً لتظهر لك بيانات متابعتك.</p><button type="button" class="btn-activate-code" onclick="openCodeModal()">🔑 تفعيل كود الآن</button></div>`;
  const noteHTML = () => `<p class="trk-note">${dashNote ? escapeHtml(dashNote) : ""} <button type="button" class="trk-refresh" onclick="TRK.refresh()">🔄 تحديث</button></p>`;

  function statusHTML() {
    if (!subscribed()) return lockedHTML("حالة الطالب");
    const w = warnState(), sv = T.srv || {};
    const done = w.rel.length - w.n;
    const label = { green: w.n === 0 ? "ممتاز — أنت كده تمام وفل الفل 👏" : "أنت منتظم — كمّل 👍", yellow: "تنبيه — لديك محاضرتان متأخرتان", red: "خطر — تراكمت عليك المحاضرات" }[w.st];
    const msg = w.n === 0 ? "🌟 ما شاء الله شاهدت كل المحاضرات المتاحة. استمر على هذا المستوى، ربنا يوفقك ويفتح عليك 💚"
      : w.n === 1 ? "📌 باقي لك محاضرة واحدة لم تشاهدها — شاهدها النهاردة قبل ما تتراكم عليك المحاضرات."
      : `⚠️ لم تشاهد ${w.n} محاضرات — لو استمر التأخر ${w.days} أيام سيتم التواصل مع ولي أمرك.`;
    const lights = ["red", "yellow", "green"].map((c) => `<span class="trk-light ${c} ${w.st === c ? "on" : ""}"></span>`).join("");
    const urgent = w.warn ? `<div class="trk-urgent ${w.expired ? "expired" : ""}" role="alert"><div class="trk-urgent-ico">🚨</div><div>
        <b>تنبيه عاجل</b> لديك ${w.n} ${w.n === 1 ? "محاضرة متأخرة" : "محاضرات متأخرة"}.
        ${w.expired ? "انتهت المهلة، وسيتم التواصل مع ولي أمرك." : `أمامك مهلة <b>${w.days} أيام</b> لتعويضها، وإلا سيتم التواصل مع ولي أمرك.<br><span class="trk-cd" data-pre="⏳ " data-end="${w.end}">⏳ ${fmtDhms(w.left)}</span>`}
        <ul>${w.late.slice(0, 6).map((x) => `<li>${escapeHtml(x.title)} — ${escapeHtml(x.subject)}</li>`).join("")}${w.n > 6 ? `<li>و ${w.n - 6} أخرى...</li>` : ""}</ul></div></div>` : "";
    const platformSec = (sv.platformSec || 0) + T.pend;
    const watchedSec = Object.values(T.lec).reduce((s, r) => s + rSum(r.ranges), 0);
    const watchedCount = Object.keys(T.lec).filter((id) => rSum(T.lec[id].ranges) > 0).length;
    const lastLogin = sv.lastLogin || 0;
    const rows = T.act.slice(0, 60).map((a) => `<tr><td dir="ltr" style="text-align:right">${fmtDT(a.at)}</td><td>${escapeHtml(a.title)}</td><td>${mmss(a.secs)}</td><td>${fmtP(pctOf(a.id))}</td></tr>`).join("");
    return `${urgent}
      <div class="trk-card"><h3>🚦 حالة الطالب</h3><div class="trk-status"><div class="trk-lights" aria-hidden="true">${lights}</div>
        <div class="trk-status-txt"><b>${label}</b><span>حضرت ${done} من ${w.rel.length} • فاضل لك ${w.n}</span><p style="margin-top:8px;font-weight:700;line-height:1.9">${msg}</p></div></div></div>
      <div class="trk-stats">
        <div class="trk-stat"><span>🕒</span><span class="v">${fmtHM(platformSec)}</span><span class="l">إجمالي الوقت على المنصة</span></div>
        <div class="trk-stat"><span>🎬</span><span class="v">${fmtHM(watchedSec)}</span><span class="l">وقت المشاهدة الفعلي</span></div>
        <div class="trk-stat"><span>📚</span><span class="v">${watchedCount}</span><span class="l">محاضرات شاهدتها</span></div>
        <div class="trk-stat"><span>📅</span><span class="v" style="font-size:14px">${lastLogin ? fmtDT(lastLogin) : "—"}</span><span class="l">آخر دخول</span></div>
      </div>
      <div class="trk-card"><h3>🗂️ سجل نشاطك</h3>
        ${rows ? `<div class="trk-table-wrap"><table class="trk-table"><thead><tr><th>تاريخ ووقت الدخول</th><th>المحاضرة</th><th>مدة الجلسة</th><th>نسبة المشاهدة</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p style="text-align:center;opacity:.7;padding:14px">لا يوجد نشاط مسجّل بعد — افتح أي محاضرة وسيظهر سجلك هنا.</p>`}</div>`;
  }
  function evalHTML() {
    if (!subscribed()) return lockedHTML("تقييمك");
    const b = backlogInfo(), rel = b.rel, total = rel.length, done = rel.filter((x) => isDone(x.id)).length;
    const overall = total ? done / total * 100 : 0, avg = total ? rel.reduce((s, x) => s + pctOf(x.id), 0) / total : 0;
    const anyWatched = rel.some((x) => pctOf(x.id) > 0);
    const auto = total ? Math.max(1, Math.min(5, Math.round(1 + 4 * (0.6 * overall + 0.4 * avg) / 100))) : 0;
    const stars = (n) => `<span class="trk-stars">${[1, 2, 3, 4, 5].map((i) => `<span class="${i <= n ? "" : "off"}">★</span>`).join("")}</span>`;
    const fb = overall >= 80 ? "ما شاء الله التزامك ممتاز وأداؤك يدعو للفخر، واصل بنفس الهمة 🌟"
      : overall >= 50 ? "أداء جيد جداً أنت في الطريق الصحيح، قليل من الجهد ونصل للقمة 💪"
      : anyWatched ? "بداية موفقة كل محاضرة تكملها تقرّبك خطوة من التفوق، استمر 🚀"
      : "ابدأ أولى محاضراتك اليوم — ونحن واثقون أنك قادر على التميز ✨";
    const ev = T.srv && T.srv.eval;
    const groups = {}; rel.forEach((x) => { (groups[x.subject] = groups[x.subject] || []).push(x); });
    const list = Object.keys(groups).map((sub) => `<div class="trk-group">${escapeHtml(sub)}</div>` + groups[sub].map((x) => {
      const p = pctOf(x.id), d = isDone(x.id), r = T.lec[x.id];
      return `<div class="trk-lrow"><div class="trk-lrow-t"><b>${escapeHtml(x.title)}</b><span class="trk-badge ${d ? "done" : p > 0 ? "part" : "none"}">${d ? "✅ حضور مكتمل" : p > 0 ? "⏳ جارية" : "لم تبدأ"}</span></div>
        <div class="trk-mini"><i style="width:${p}%"></i></div><small>${fmtP(p)}${r && r.updated ? " • آخر مشاهدة: " + fmtDT(r.updated) : ""}</small></div>`;
    }).join("")).join("");
    return `<div class="trk-card"><h3>⭐ تقييمك</h3>
        <div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center"><div>${stars(auto)}<div class="trk-note">التقييم التلقائي حسب تقدمك</div></div>
        ${ev && ev.rating ? `<div>${stars(ev.rating)}<div class="trk-note">تقييم المستر</div></div>` : ""}</div>
        <p style="margin-top:8px;font-weight:700;line-height:1.9">${fb}</p>
        ${ev && ev.note ? `<div class="trk-teacher">💬 <b>رسالة من المستر:</b> ${escapeHtml(ev.note)}</div>` : ""}</div>
      <div class="trk-card"><h3>✅ سجل الحضور</h3><p style="margin-bottom:6px">أتممت <b>${done}</b> من <b>${total}</b> محاضرة (المحاضرة تُحسب مكتملة عند مشاهدة ${COMPLETE_PCT}% منها).</p>
        ${list || '<p style="opacity:.7">لا توجد محاضرات متاحة بعد.</p>'}</div>`;
  }
  function certsHTML() {
    const list = ((T.srv && T.srv.certs) || []).filter((c) => /^https:\/\//i.test(c.img));
    if (!list.length) return `<div class="trk-card trk-empty"><div class="trk-empty-ico">🏆</div><h3>لا توجد شهادات حتى الآن</h3><p>واصل التفوق، وستظهر شهاداتك هنا فور اعتمادها من المستر.</p></div>`;
    return `<div class="trk-cert-grid">${list.map((c) => `<figure class="trk-cert"><a href="${escapeHtml(c.img)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHtml(c.img)}" loading="lazy" decoding="async" alt="${escapeHtml(c.title)}" loading="lazy" referrerpolicy="no-referrer"></a>
      <figcaption><b>🏆 ${escapeHtml(c.title)}</b>${c.date ? `<small>${new Date(c.date).toLocaleDateString("ar-EG", { dateStyle: "long", timeZone: "Africa/Cairo" })}</small>` : ""}</figcaption></figure>`).join("")}</div>`;
  }
  function renderDash() {
    const el = $("dashPage"); if (!el) return;
    if (!tracked()) { el.innerHTML = `<button class="acc-back" onclick="goHome()">← الكورسات</button><div class="trk-card trk-empty"><div class="trk-empty-ico">🛠️</div><h3>هذه الصفحة تظهر لحسابات الطلاب فقط</h3><p>سجّل الدخول بحساب طالب لمعاينتها.</p></div>`; return; }
    load();
    const tabs = [["status", "🚦 حالة الطالب"], ["eval", "⭐ تقييمك"], ["certs", "🏆 شهاداتي"], ["exams", "📝 امتحاناتي"]];
    el.innerHTML = `<button class="acc-back" onclick="goHome()">← الكورسات</button>
      <div class="trk-tabs">${tabs.map((t) => `<button type="button" class="${t[0] === dashTab ? "on" : ""}" onclick="TRK.open('${t[0]}')">${t[1]}</button>`).join("")}</div>
      ${noteHTML()}${dashTab === "eval" ? evalHTML() : dashTab === "certs" ? certsHTML() : dashTab === "exams" ? '<div id="myExamsRoot"></div>' : statusHTML()}`;
    sbSync();
    if (dashTab === "exams") { try { MyExams.mount("#myExamsRoot"); } catch (_) {} }
  }
  async function refresh() {
    dashNote = "جاري تحديث بياناتك..."; if (view === "dash") renderDash();
    const ok = await sync(true, true, true);
    dashNote = ok ? "" : (on() ? "تعذر التحديث الآن — يتم عرض آخر بيانات محفوظة على جهازك." : "يتم عرض بيانات هذا الجهاز حالياً.");
    if (view === "dash") renderDash();
  }

  /* ============ مراجعة تلقائية كل 30 ثانية (تقييم / شهادات / مهلة) ============ */
  async function trkEnroll(course) {
    try {
      if (!on() || !tracked()) return false;
      const tok = await token(); if (!tok) return false;
      const r = await callScript(TRK_URL, { action: "enroll", token: tok, course: course || "final", name: (currentStudent && currentStudent.name) || "", parentPhone: (currentStudent && currentStudent.parentPhone) || "" });
      if (r.type === "ok" && r.data && r.data.status === "success") { try { localStorage.removeItem("enrq_" + phoneOf()); } catch (_) {} return true; }
    } catch (_) {}
    return false;
  }
  window.trkEnroll = trkEnroll;
  window.shfWatch = function (id) {
    if (!currentStudent) return null;
    load(); const r = T.lec[id] || {}, acts = T.act.filter((a) => a.id === id && a.secs > 0);
    return { views: acts.length, total: acts.reduce((n, a) => n + a.secs, 0), dur: r.dur || 0, watched: rSum(r.ranges), last: r.last || 0, done: !!r.done || pctOf(id) >= COMPLETE_PCT, legacy: !!r.legacy };
  };
  let pulling = false;
  async function pull() {
    if (pulling || document.hidden || !on() || !tracked()) return;
    pulling = true;
    try {
      try { if (localStorage.getItem("enrq_" + phoneOf())) trkEnroll("final"); } catch (_) {}
      const tok = await token(); if (!tok) return;
      const r = await callScript(TRK_URL, { action: "pull", token: tok });
      if (r.type === "ok" && r.data && r.data.status === "success") {
        load(); const before = JSON.stringify(T.srv || {});
        merge(r.data); save();
        if (JSON.stringify(T.srv || {}) !== before) { chrome(); try { decorateBadges(); if (view === "dash") renderDash(); } catch (_) {} }
      } else if (r.type === "fail" && r.data && r.data.code === "TAUTH") { try { localStorage.removeItem(tokKey()); } catch (_) {} }
    } catch (_) {} finally { pulling = false; }
  }
  setInterval(() => { if (!document.hidden) pull(); }, 90000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) pull(); });

  /* ============ الشريط العلوي + الحالة العامة ============ */
  function chrome() {
    const logged = tracked();
    document.body.classList.toggle("sb-on", !!currentStudent);
    if (!logged) return;
    load();
    const w = warnState(), bar = $("trkWarnBar");
    if (bar) {
      if (subscribed() && w.warn) {
        bar.innerHTML = `<span>🚨 تنبيه عاجل: لديك ${w.n} ${w.n === 1 ? "محاضرة متأخرة" : "محاضرات متأخرة"} — ${w.expired ? "انتهت المهلة وسيتم التواصل مع ولي أمرك" : `أمامك ${w.days} أيام <b class="trk-cd" data-end="${w.end}" dir="ltr">${fmtDhms(w.left)}</b> لتعويضها وإلا سيتم التواصل مع ولي أمرك`}</span><button type="button" onclick="TRK.open('status')">التفاصيل</button>`;
        bar.classList.add("show");
        if (T.notified !== T.warn) { T.notified = T.warn; save(); try { pushNotif(`🚨 لديك ${w.n} محاضرات متأخرة — أمامك ${w.days} أيام لتعويضها وإلا سيتم التواصل مع ولي أمرك.`, "streak"); } catch (_) {} }
      } else bar.classList.remove("show");
    }
    const dot = document.querySelector("#sideNav .sb-dot"); if (dot) dot.className = "sb-dot " + (subscribed() ? w.st : "");
  }
  /* ---- طلب كلمة السر مرة واحدة للطلاب الذين دخلوا بجلسة محفوظة (بدون كلمة سر في الذاكرة) ---- */
  let authAsked = false;
  const needAuth = () => false; // التحقق تلقائي من سجل الطلاب — لا يُطلب من الطالب كتابة كلمة السر
  function askAuth() {
    if (authAsked || !needAuth()) return;
    authAsked = true;
    setTimeout(() => {
      if (!needAuth()) return;
      let m = $("trkAuthModal");
      if (!m) {
        m = document.createElement("div"); m.id = "trkAuthModal"; m.className = "modal-overlay"; m.style.zIndex = 3000;
        m.innerHTML = `<div class="modal-content"><h3 class="modal-title">🔐 تأكيد الدخول</h3>
          <p style="line-height:1.9;text-align:center;margin-bottom:12px">لتفعيل متابعة تقدمك الدراسي أدخل كلمة السر مرة واحدة (مرة واحدة فقط، ولن تُطلب منك بعد ذلك).</p>
          <form id="trkAuthForm"><div class="form-group"><input type="password" id="trkAuthPass" required autocomplete="current-password" placeholder="كلمة السر"></div>
          <div class="error-msg" id="trkAuthErr"></div>
          <button class="btn-submit" type="submit" id="trkAuthBtn">تأكيد</button>
          <button class="btn-submit" type="button" id="trkAuthLater" style="background:#757575">لاحقاً</button></form></div>`;
        document.body.appendChild(m);
        $("trkAuthLater").onclick = () => { m.style.display = "none"; };
        $("trkAuthForm").onsubmit = async (e) => {
          e.preventDefault();
          const b = $("trkAuthBtn"), err = $("trkAuthErr"), pw = $("trkAuthPass").value;
          b.disabled = true; b.textContent = "جاري التحقق...";
          const r = await callScript(TRK_URL, { action: "auth", phone: phoneOf(), password: pw });
          if (r.type === "ok" && r.data.token) {
            try { localStorage.setItem(tokKey(), JSON.stringify({ token: r.data.token, exp: r.data.exp })); } catch (_) {}
            sessionCreds = { phone: currentStudent.phone, password: pw };
            m.style.display = "none"; $("trkAuthPass").value = ""; err.style.display = "none"; tokFailAt = 0;
            sync(false, true, true);
          } else { err.textContent = r.type === "fail" ? "كلمة السر غير صحيحة." : "تعذر الاتصال الآن، حاول مرة أخرى."; err.style.display = "block"; }
          b.disabled = false; b.textContent = "تأكيد";
        };
      }
      m.style.display = "flex";
    }, 2500);
  }
  /* ---- حفظ الاشتراكات والجدول والعلامات على الحساب (تظهر على أي جهاز) ---- */
  let xDirty = false, soonT = null;
  const cKey = (c) => "sched_" + currentStudent.phone + (c.id !== COURSES[0].id ? "_" + c.id : "");
  function soon() { if (!tracked() || !subscribed()) return; xDirty = true; clearTimeout(soonT); soonT = setTimeout(() => sync(false, true), 800); }
  function localSched() {
    const o = {}; if (!currentStudent) return o;
    COURSES.forEach((c) => {
      let sc = null, a = []; try { sc = JSON.parse(localStorage.getItem(cKey(c)) || "null"); a = JSON.parse(localStorage.getItem(cKey(c) + "_archive") || "[]"); } catch (_) {}
      if (sc) o[c.id] = { s: sc, arch: a.slice(0, 15) };
    });
    return o;
  }
  function extras(pl) {
    try {
      const sub = JSON.stringify(subsMap || {}), sc = localSched(), scs = JSON.stringify(sc), mk = {};
      Object.keys(attendanceRecords || {}).forEach((k) => { if (attendanceRecords[k]) mk[k] = 1; });
      const mks = JSON.stringify(mk);
      if (currentStudent && subsFor === currentStudent.phone && sub !== "{}" && sub !== T.subsSent) { pl.body.subs = subsMap; pl.sSub = sub; }
      if (scs !== "{}" && scs !== T.schedSent) { pl.body.sched = sc; pl.sSch = scs; }
      if (mks !== "{}" && mks !== T.marksSent) { pl.body.marks = mk; pl.sMk = mks; }
    } catch (_) {}
  }
  function mergeSubsC(a, b) {
    const o = {};
    [a || {}, b || {}].forEach((m) => Object.keys(m).forEach((id) => {
      const x = o[id], y = m[id];
      if (!x) { o[id] = y; return; }
      o[id] = ((y.tries || 0) > (x.tries || 0) || ((y.tries || 0) === (x.tries || 0) && y.at < x.at)) ? y : x;
    }));
    return o;
  }
  function mergeSchedC(a, b) {
    const o = {};
    [a || {}, b || {}].forEach((m) => Object.keys(m).forEach((c) => {
      const x = o[c], y = m[c] || {};
      if (!x) { o[c] = { s: y.s || null, arch: y.arch || [] }; return; }
      if (y.s && (!x.s || (y.s.updatedAt || 0) > (x.s.updatedAt || 0))) x.s = y.s;
      const seen = {}; x.arch = (x.arch || []).concat(y.arch || []).filter((v) => !seen[v.at] && (seen[v.at] = 1)).sort((p, q) => q.at - p.at).slice(0, 15);
    }));
    return o;
  }
  function applySubs(srv) {
    if (!currentStudent || subsFor !== currentStudent.phone) return;
    const m = mergeSubsC(subsMap, srv);
    if (JSON.stringify(m) === JSON.stringify(subsMap)) return;
    Object.keys(m).forEach((id) => { subsMap[id] = m[id]; });
    _saveSubs(); try { renderAll(); } catch (_) {}
  }
  function applySched(srv) {
    if (!currentStudent) return;
    let changed = false;
    COURSES.forEach((c) => {
      const sv = srv[c.id]; if (!sv) return;
      let ls = null, la = []; try { ls = JSON.parse(localStorage.getItem(cKey(c)) || "null"); la = JSON.parse(localStorage.getItem(cKey(c) + "_archive") || "[]"); } catch (_) {}
      const m = mergeSchedC({ x: { s: ls, arch: la } }, { x: sv }).x;
      if (JSON.stringify(m.s) !== JSON.stringify(ls) || JSON.stringify(m.arch) !== JSON.stringify(la)) {
        try { if (m.s) localStorage.setItem(cKey(c), JSON.stringify(m.s)); localStorage.setItem(cKey(c) + "_archive", JSON.stringify(m.arch)); changed = true; } catch (_) {}
      }
    });
    if (changed) { try { renderSchedule(); updateSchedPrompt(); } catch (_) {} }
  }
  function applyMarks(srv) {
    if (!currentStudent) return;
    let add = false;
    Object.keys(srv).forEach((k) => { if (srv[k] && !attendanceRecords[k]) { attendanceRecords[k] = true; add = true; } });
    if (add) { try { localStorage.setItem("attendance_" + currentStudent.phone, JSON.stringify(attendanceRecords)); } catch (_) {} try { renderAll(); } catch (_) {} }
  }

  /* ---- إتمام محاضرة: رسالة للطالب + تحديث فوري للشيت + تحديث شارات المحاضرات ---- */
  function announceDone(id) {
    const r = rec(id), b = backlogInfo();
    const txt = b.n === 0 ? `🎉 ما شاء الله أتممت محاضرة «${r.title}» وخلصت كل المحاضرات المتراكمة. أنت كده تمام وفل الفل 💚`
      : `✅ أحسنت أتممت محاضرة «${r.title}» — فاضل لك ${b.n} ${b.n === 1 ? "محاضرة" : "محاضرات"}.`;
    try { pushNotif(txt, "streak"); } catch (_) {}
    T.dirty[id] = 1; save(); chrome(); decorateBadges(); sync(false, true);
    if (view === "dash") renderDash();
  }
  // شارة المحاضرة ومؤشر التقدم يعتمدان على المشاهدة الفعلية (90%) وليس على مجرد فتح المحاضرة
  function decorateBadges() {
    if (!tracked() || !subscribed()) return;
    load();
    Object.keys(lectureIndex).forEach((id) => {
      const b = document.getElementById("badge-" + id); if (!b) return;
      const d = isDone(id), p = pctOf(id);
      b.textContent = d ? "✅ حضرت المحاضرة" : p > 0 ? "⏳ شاهدت " + fmtP(p) : "لم يتم الحضور";
      b.classList.toggle("attended", d);
      const t = b.parentElement && b.parentElement.querySelector(".lecture-title span");
      if (t) t.style.display = d ? "" : "none";
    });
    const box = $("progressBox");
    if (box && box.style.display !== "none") {
      const rel = released(), done = rel.filter((x) => isDone(x.id)).length, pct = rel.length ? Math.round(done / rel.length * 100) : 0;
      box.innerHTML = `<b>📈 مدى تقدمك الدراسي: ${pct}%</b> <span style="color:#666;font-size:13px">(أتممت ${done} من ${rel.length} محاضرة متاحة)</span><div class="pg-bar"><div class="pg-fill" style="width:${pct}%"></div></div>`;
    }
  }
  const started = {};
  function onState() {
    chrome(); sbSync(); try { decorateBadges(); } catch (_) {} try { renderMyProg(); } catch (_) {}
    if (tracked() && !started[phoneOf()]) { started[phoneOf()] = 1; load(); sync(false, true, true); }
    try { askAuth(); } catch (_) {}
  }

  /* ============ ربط الدوال الموجودة (بدون تعديل كودك الأصلي) ============ */
  const _setView = window.setView;
  window.setView = function (v) {
    _setView.apply(this, arguments);
    const d = $("dashPage"); if (d) d.style.display = v === "dash" ? "block" : "none";
    if (v === "dash") { renderDash(); refresh(); }
    if (v === "courses") { try { renderMyProg(); } catch (_) {} }
    closeMobile(); sbSync();
  };
  const _oLec = window.openLectureById;
  window.openLectureById = async function (id) { pendingId = id; try { return await _oLec.apply(this, arguments); } finally { pendingId = null; } };
  const _opp = window.openProtectedPlayer;
  window.openProtectedPlayer = function () {
    const id = pendingId; pendingId = null;
    endSession();
    _opp.apply(this, arguments);
    if (id && tracked() && $("pvOverlay").classList.contains("active")) beginSession(id, arguments[1]);
    else { cur = null; }
  };
  const _psp = window.pvStartPlayback;
  window.pvStartPlayback = async function () { await _psp.apply(this, arguments); try { attach(); } catch (e) { console.error("trk", e); } };
  const _cpp = window.closeProtectedPlayer;
  window.closeProtectedPlayer = function () { endSession(); _cpp.apply(this, arguments); };
  const _ra = window.renderAll;
  window.renderAll = function () { _ra.apply(this, arguments); try { onState(); } catch (e) { console.error("trk", e); } };
  const _os = window.openSubject; window.openSubject = function () { _os.apply(this, arguments); sbSync(); };
  const _sg = window.showSubjectGrid; window.showSubjectGrid = function () { _sg.apply(this, arguments); sbSync(); };
  // نقل بطاقتي الجدول والمنتدى من شبكة المواد إلى القائمة الجانبية
  const _rsg = window.renderSubjectGrid;
  window.renderSubjectGrid = function () {
    const all = SUBJECT_CARDS.slice();
    SUBJECT_CARDS.length = 0; all.filter((c) => !MOVED_CARDS.includes(c.tab) && (!c.courses || c.courses.includes(currentCourse))).forEach((c) => SUBJECT_CARDS.push(c));
    try { _rsg.apply(this, arguments); } finally { SUBJECT_CARDS.length = 0; all.forEach((c) => SUBJECT_CARDS.push(c)); }
  };

  /* ============ وقت النشاط على المنصة + الحفظ عند المغادرة ============ */
  ["click", "keydown", "touchstart", "scroll", "mousemove"].forEach((ev) => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
  let n = 0;
  setInterval(() => {
    n++;
    document.querySelectorAll(".trk-cd[data-end]").forEach((el) => {
      const l = Number(el.dataset.end) - nowMs();
      if (l > 0) el.textContent = (el.dataset.pre || "") + fmtDhms(l);
      else if (!el.dataset.done) { el.dataset.done = "1"; chrome(); if (view === "dash") renderDash(); }
    });
    if (n % 30 === 0) { try { renderMyProg(); } catch (_) {} }
    if (n % 5 || !tracked() || !subscribed()) return;
    load();
    if (!document.hidden && ((typeof pvPlayerInstance !== "undefined" && pvPlayerInstance && pvPlayerInstance.playing) || Date.now() - lastAct < 300000)) { T.pend += 5; dayAdd(5); }
    save();
    if (Date.now() - lastSync > 60000 && (T.pend >= 60 || xDirty || Object.keys(T.dirty).length)) sync(false);
  }, 1000);
  document.addEventListener("visibilitychange", () => { if (document.hidden && tracked() && T) { save(); sync(false, true); } });
  addEventListener("pagehide", () => {
    if (!on() || !tracked() || !T) return;
    save(); const tok = cachedToken(); if (!tok || (!T.pend && !Object.keys(T.dirty).length)) return;
    try { const pl = payload(false, false, tok); fetch(TRK_URL, { method: "POST", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(pl.body) }); T.pend = 0; save(); } catch (_) {}
  });

  /* ============ مستوى تقدمك — الصفحة الرئيسية للمشترك (بره الكورس) ============ */
  const MP_LV = [{ p: 0, ico: "🌱", t: "بداية الطريق" }, { p: 25, ico: "📖", t: "مجتهد" }, { p: 50, ico: "⭐", t: "متميز" }, { p: 75, ico: "🔥", t: "على القمة" }, { p: 100, ico: "🏆", t: "ختمت المتاح" }];
  const dayKey = (t) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
  // تسجيل وقت التواجد على المنصة يوم بيوم (محلياً على الجهاز) عشان منحنى الحضور
  function dayAdd(s) {
    T.days = T.days || {};
    const k = dayKey(nowMs()); T.days[k] = (T.days[k] || 0) + s;
    const ks = Object.keys(T.days); if (ks.length > 45) ks.sort().slice(0, ks.length - 45).forEach((x) => { delete T.days[x]; });
  }
  function mpData() {
    load();
    const act = COURSES.filter((c) => { try { return !!c.isActive(currentStudent); } catch (_) { return false; } });
    let total = 0, done = 0;
    Object.keys(lectureIndex || {}).forEach((id) => {
      const l = lectureIndex[id], cs = normCourses(l.courses);
      if (!act.some((c) => cs.length ? cs.indexOf(c.id) >= 0 : STRICT_COURSES.indexOf(c.id) < 0)) return;
      total++; if (isDone(id)) done++;
    });
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const t = nowMs() - i * 864e5, k = dayKey(t);
      days.push({ s: Math.round((T.days || {})[k] || 0), lbl: i === 0 ? "اليوم" : new Date(t).toLocaleDateString("ar-EG", { weekday: "short", timeZone: "Africa/Cairo" }), today: i === 0 });
    }
    return { total, done, left: total - done, pct: total ? done / total * 100 : 0, days, platformSec: ((T.srv && T.srv.platformSec) || 0) + (T.pend || 0) };
  }
  function mpSmooth(p, top, base) {
    const cl = (v) => Math.min(base, Math.max(top, v));
    let d = "M" + p[0][0].toFixed(1) + "," + p[0][1].toFixed(1);
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += " C" + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + "," + cl(b[1] + (c[1] - a[1]) / 6).toFixed(1) + " " + (c[0] - (e[0] - b[0]) / 6).toFixed(1) + "," + cl(c[1] - (e[1] - b[1]) / 6).toFixed(1) + " " + c[0].toFixed(1) + "," + c[1].toFixed(1);
    }
    return d;
  }
  const mpShort = (s) => s < 60 ? "" : s < 3600 ? Math.round(s / 60) + "د" : (Math.round(s / 360) / 10) + "س";
  function mpPie(pct) {
    const R = 80, cx = 100, cy = 100, G = "#22c55e", Rd = "#ff0000";
    const pt = (deg) => { const r = deg * Math.PI / 180; return [cx + R * Math.sin(r), cy - R * Math.cos(r)]; };
    const lab = (deg, txt) => { const r = deg * Math.PI / 180, q = R * 0.66; return `<text x="${(cx + q * Math.sin(r)).toFixed(1)}" y="${(cy - q * Math.cos(r) + 4).toFixed(1)}">${txt}</text>`; };
    let body = "";
    if (pct <= 0) body = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${Rd}"/>` + lab(180, "0.0%");
    else if (pct >= 99.95) body = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${G}"/>` + lab(180, "100.0%");
    else {
      const a = pct * 3.6, e = pt(a);
      body = `<path d="M${cx},${cy} L${cx},${cy - R} A${R},${R} 0 ${a > 180 ? 1 : 0} 1 ${e[0].toFixed(2)},${e[1].toFixed(2)} Z" fill="${G}"/>` +
        `<path d="M${cx},${cy} L${e[0].toFixed(2)},${e[1].toFixed(2)} A${R},${R} 0 ${360 - a > 180 ? 1 : 0} 1 ${cx},${cy - R} Z" fill="${Rd}"/>` +
        `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - R}" stroke="#fff" stroke-width="2"/><line x1="${cx}" y1="${cy}" x2="${e[0].toFixed(2)}" y2="${e[1].toFixed(2)}" stroke="#fff" stroke-width="2"/>` +
        (pct >= 6 ? lab(a / 2, pct.toFixed(1) + "%") : "") + (100 - pct >= 6 ? lab(a + (360 - a) / 2, (100 - pct).toFixed(1) + "%") : "");
    }
    return `<svg class="mp-pie" viewBox="0 0 200 200" role="img" aria-label="نسبة إنجاز المحاضرات">${body}</svg>`;
  }
  function mpCurve(days) {
    const W = 360, H = 200, L = 38, R = 14, Tp = 28, B = 34, pw = W - L - R, ph = H - Tp - B, base = Tp + ph;
    const mins = days.map((d) => d.s / 60), mx = Math.max.apply(null, mins);
    const st = [10, 15, 30, 60, 90, 120, 180, 240, 360, 480, 720].find((s) => s * 4 >= mx) || 720, yMax = st * 4;
    const X = (i) => W - R - 10 - i * ((pw - 24) / 6), Y = (m) => base - (m / yMax) * ph;
    const pts = mins.map((m, i) => [X(i), Y(m)]);
    const tk = (m) => m >= 60 ? (Math.round(m / 6) / 10) + "س" : m + "د";
    const grid = [0, 1, 2, 3, 4].map((k) => { const m = st * k, y = Y(m); return `<line class="gl" x1="${L}" x2="${W - R}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/><text x="${L - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end">${m ? tk(m) : "0"}</text>`; }).join("");
    const line = mpSmooth(pts, Tp, base), area = line + ` L${pts[6][0].toFixed(1)},${base} L${pts[0][0].toFixed(1)},${base} Z`;
    const marks = days.map((d, i) => `<text x="${X(i).toFixed(1)}" y="${H - 12}" text-anchor="middle" class="${d.today ? "td" : ""}">${d.lbl}</text>` +
      (d.s >= 60 ? `<text class="v" x="${X(i).toFixed(1)}" y="${(Y(mins[i]) - 9).toFixed(1)}" text-anchor="middle">${mpShort(d.s)}</text>` : "") +
      `<circle class="dt ${d.today ? "td" : ""}" cx="${X(i).toFixed(1)}" cy="${Y(mins[i]).toFixed(1)}" r="${d.today ? 5.5 : 4}"><title>${d.lbl}: ${fmtHM(d.s)}</title></circle>`).join("");
    return `<svg class="mp-line" viewBox="0 0 ${W} ${H}" role="img" aria-label="منحنى حضورك على المنصة"><defs><linearGradient id="mpAr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22c55e" stop-opacity=".38"/><stop offset="1" stop-color="#22c55e" stop-opacity="0"/></linearGradient></defs>${grid}<path class="ar" d="${area}" fill="url(#mpAr)"/><path class="ln" d="${line}"/>${marks}</svg>`;
  }
  function renderMyProg() {
    const host = $("myProg"); if (!host) return;
    if (!currentStudent || !(subscribed() || isAdminUser())) { host.style.display = "none"; return; }
    const D = mpData(), pct = Math.min(100, D.pct);
    let lv = MP_LV[0], next = null;
    MP_LV.forEach((x, i) => { if (D.total && pct >= x.p && (x.p < 100 || pct >= 100)) { lv = x; next = MP_LV[i + 1] || null; } });
    const nodes = MP_LV.map((x) => `<div class="mp-node ${lv.p >= x.p && D.total ? "on" : ""}" style="right:${x.p}%"><div class="mp-dot">${x.ico}</div><span>${x.t}</span></div>`).join("");
    const msg = !D.total ? "لسه مفيش محاضرات منشورة في كورساتك — أول ما تنزل هتبدأ رحلتك 🌟"
      : D.left <= 0 ? "ما شاء الله خلّصت كل المحاضرات المتاحة 🎉 ربنا يزيدك علماً"
      : next ? `كمّل ${Math.max(1, Math.ceil(next.p * D.total / 100) - D.done)} فيديو كمان وتوصل لمستوى «${next.t}» ${next.ico}` : "كمّل يا بطل 💪";
    const wk = D.days.reduce((s, d) => s + d.s, 0), best = D.days.reduce((b, d) => d.s > b.s ? d : b, D.days[0]);
    const curve = `<div class="mp-card"><h3>📈 حضورك على المنصة</h3><div class="mp-sub">الوقت اللي قضيته على المنصة في آخر ٧ أيام</div>${mpCurve(D.days)}
      <div class="mp-foot"><div><b>${wk ? fmtHM(wk) : "—"}</b>إجمالي الأسبوع</div><div><b>${wk ? fmtHM(Math.round(wk / 7)) : "—"}</b>متوسط اليوم</div><div><b>${best.s ? best.lbl : "—"}</b>أكتر يوم</div></div>
      ${wk ? "" : '<div class="mp-note">افتح المنصة وذاكر وهتشوف منحنى حضورك بيتكوّن هنا 👆</div>'}</div>`;
    const html = `<div class="mp-top"><div class="mp-head"><div><h2>مستوى <span>تقدمك</span></h2><p>وصلت لفين في المنصة كلها؟ كمّل وزوّد مستواك</p></div><div class="mp-level">${lv.ico} ${lv.t}</div></div>
      <div class="mp-stats"><div class="mp-st"><i>🎯</i><b>${Math.round(pct)}%</b><small>تقدمك الكلي</small></div><div class="mp-st"><i>🎬</i><b>${D.done}<small style="font-size:14px"> / ${D.total}</small></b><small>فيديو شاهدته</small></div><div class="mp-st"><i>⏳</i><b>${Math.max(0, D.left)}</b><small>فيديو متبقي</small></div><div class="mp-st"><i>⏱️</i><b style="font-size:17px;padding:4px 0">${fmtHM(D.platformSec)}</b><small>وقتك على المنصة</small></div></div>
      <div class="mp-road"><div class="mp-rail"><div class="mp-fill" style="--w:${pct}%"></div></div><div class="mp-me" style="right:${pct}%">إنت هنا</div>${nodes}</div><div class="mp-msg">${msg}</div></div>
      <div class="mp-grid"><div class="mp-card"><h3>🎯 نسبة إنجاز المحاضرات</h3><div class="mp-sub">من إجمالي المحاضرات المتاحة في اشتراكاتك</div>${mpPie(pct)}
      <div class="mp-lg"><span><i style="background:#22c55e"></i>تم إنجازه (${D.done})</span><span><i style="background:#ff0000"></i>متبقي (${Math.max(0, D.left)})</span></div></div>${curve}</div>`;
    host.style.display = "block";
    if (host._h !== html) { host._h = html; host.innerHTML = html; }
  }

  /* ============ تهيئة ============ */
  const dp = document.createElement("div"); dp.className = "container"; dp.id = "dashPage"; dp.style.display = "none";
  $("accountPage").insertAdjacentElement("afterend", dp);
  const mpEl = document.createElement("section"); mpEl.id = "myProg"; $("heroSec").insertAdjacentElement("afterend", mpEl);
  const wb = document.createElement("div"); wb.className = "trk-warn-bar"; wb.id = "trkWarnBar"; wb.setAttribute("role", "alert");
  $("verseBanner").insertAdjacentElement("afterend", wb);
  buildSidebar();
  try { chrome(); sbSync(); } catch (_) {}

  const _saveSubs = window.saveSubs;
  window.saveSubs = function () { _saveSubs.apply(this, arguments); soon(); };
  const _saveSched = window.saveSchedule;
  window.saveSchedule = function () { _saveSched.apply(this, arguments); soon(); };

  document.addEventListener("exams:updated", function () { try { if (view === "dash" && dashTab === "exams") renderDash(); } catch (_) {} });
  window.TRK = {
    progress: (id) => { if (!tracked()) return { done: false, pct: 0 }; load(); const d = isDone(id); return { done: d, pct: d ? 100 : pctOf(id) }; },
    nav, open: openDash, sbToggle, refresh, askToggle, askMode: setAskMode, askSend,
    restart: function () { if (cur && cur.p) { cur.resuming = false; try { cur.p.currentTime = 0; } catch (_) {} setNote("", false); } }
  };
})();
