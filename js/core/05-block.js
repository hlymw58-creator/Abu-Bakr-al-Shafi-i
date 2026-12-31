
    // ============================================================
    // ============ [NEW v3] Weekly Schedule Module ============
    // ============================================================
    const SCHED_DAYS = [["sat","السبت"],["sun","الأحد"],["mon","الاثنين"],["tue","الثلاثاء"],["wed","الأربعاء"],["thu","الخميس"],["fri","الجمعة"]];
    const SCHED_MAX_PER_DAY = 100;
    const LOGO_URL = "assets/img/f4ccf42f.webp?v=2.0.1";

    // كل كورس له جدوله الخاص تلقائياً (الكورس الأول يحتفظ بالمفتاح القديم حتى لا تضيع جداول الطلاب الحالية)
    const schedKey = () => "sched_" + (currentStudent ? currentStudent.phone : "guest")
      + ((typeof currentCourse !== "undefined" && currentCourse !== COURSES[0].id) ? "_" + currentCourse : "");
    const schedArchiveKey = () => schedKey() + "_archive";
    const schedDismissKey = () => schedKey() + "_dismissed";

    function getSchedule() { try { return JSON.parse(localStorage.getItem(schedKey()) || "null"); } catch (_) { return null; } }
    function saveSchedule(s) { s.updatedAt = Date.now(); try { localStorage.setItem(schedKey(), JSON.stringify(s)); } catch (_) {}
      // سجل تخزين على السيرفر (أفضل جهد — لا يعطل العمل لو تعذّر)
      try { if (currentStudent && typeof callScript === "function") callScript(GOOGLE_SCRIPT_URL, { action: "logSchedule", studentPhone: currentStudent.phone, course: currentCourse, schedule: s }); } catch (_) {} }
    function getSchedArchive() { try { return JSON.parse(localStorage.getItem(schedArchiveKey()) || "[]"); } catch (_) { return []; } }
    function archiveSchedule() {
      const s = getSchedule(); if (!s) return;
      const a = getSchedArchive(); a.unshift({ at: Date.now(), title: s.title, days: s.days });
      try { localStorage.setItem(schedArchiveKey(), JSON.stringify(a.slice(0, 30))); } catch (_) {} }

    const newSchedule = () => { const d = {}; SCHED_DAYS.forEach(([k]) => { d[k] = []; }); return { title: "جدولي الأسبوعي", days: d, createdAt: Date.now(), updatedAt: Date.now() }; };
    const schedUid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const schedTodayKey = () => { try { return cairoDayKey(); } catch (_) { return new Date().toISOString().slice(0, 10); } };
    const fmtSchedTime = (ts) => new Date(ts).toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" });

    // يحدد مفتاح اليوم الحالي (بتوقيت القاهرة) للتمييز البصري
    function todayDayCode() {
      try {
        const w = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", weekday: "short" }).format(new Date());
        return { Sat: "sat", Sun: "sun", Mon: "mon", Tue: "tue", Wed: "wed", Thu: "thu", Fri: "fri" }[w] || "";
      } catch (_) { return ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date().getDay()]; }
    }

    // ---------- الواجهة ----------
    function schedLockedHTML() {
      return `<div class="lecture-card locked" style="text-align:center;padding:30px;">
        <h3>🔒 الجدول الأسبوعي</h3>
        <p style="margin:14px 0;color:#555;">فعّل كود الكورس أولاً لكي تتمكن من إنشاء جدولك الأسبوعي وتتبع إنجازك.</p>
        <button class="btn-activate-code" style="padding:10px 22px;font-size:15px;" onclick="openCodeModal()">🔑 تفعيل كود الآن</button></div>`; }

    function schedEntryHTML(day, e, i, total) {
      return `<div class="sched-entry ${e.done ? "done" : ""}">
        <input type="checkbox" class="sched-check" ${e.done ? "checked" : ""} onchange="schedToggle('${day}','${e.id}')" title="علّم كمكتمل">
        <div class="sched-entry-main">
          <div class="sched-name">${i + 1}. ${escapeHtml(e.name)}</div>
          ${e.lesson ? `<div class="sched-lesson">📖 ${escapeHtml(e.lesson)}</div>` : ""}
          ${e.done && e.doneAt ? `<div class="sched-done-at">✅ أتممتها ${fmtSchedTime(e.doneAt)}</div>` : ""}
        </div>
        ${e.time ? `<span class="sched-time">${escapeHtml(e.time)}</span>` : ""}
        <div class="sched-entry-tools">
          <button class="mini-btn" onclick="schedMove('${day}','${e.id}',-1)" title="أولوية أعلى" ${i === 0 ? "disabled" : ""}>▲</button>
          <button class="mini-btn" onclick="schedMove('${day}','${e.id}',1)" title="أولوية أقل" ${i === total - 1 ? "disabled" : ""}>▼</button>
          <button class="mini-btn" onclick="schedDel('${day}','${e.id}')" title="حذف">🗑</button>
        </div></div>`; }

    function schedDayHTML(code, name, list, isToday) {
      const done = list.filter((e) => e.done).length, total = list.length, allDone = total > 0 && done === total;
      const lastAt = allDone ? Math.max.apply(null, list.map((e) => e.doneAt || 0)) : 0;
      return `<div class="sched-day ${isToday ? "today" : ""}">
        <div class="sched-day-head">
          <span class="sched-day-name">${isToday ? '<span class="sched-today-badge">اليوم</span>' : ""} ${name}</span>
          <span class="sched-progress">${total ? done + "/" + total + (allDone ? " ✅" : "") : "لا توجد مواد"}</span>
        </div>
        ${allDone ? `<div class="sched-day-complete">🏁 أتممت كل مهام اليوم في ${fmtSchedTime(lastAt)}</div>` : ""}
        ${list.map((e, i) => schedEntryHTML(code, e, i, total)).join("")}
        <div class="sched-add">
          <input id="sn-${code}" placeholder="اسم المادة" maxlength="60">
          <input id="st-${code}" type="time" title="الوقت المفضل">
          <input id="sl-${code}" class="full" placeholder="اسم الدرس (اختياري)" maxlength="80">
          <button class="btn-submit btn-3d btn-3d-glow sched-add-btn" style="grid-column:1/-1;padding:10px;font-size:14px;" onclick="schedAdd('${code}')">➕ إضافة المادة</button>
        </div></div>`; }

    function renderSchedule() {
      const c = document.getElementById("scheduleContainer"); if (!c) return;
      const ok = currentStudent && isActivatedValue(currentStudent.code);
      if (!ok) { c.innerHTML = schedLockedHTML(); return; }
      let s = getSchedule();
      if (!s) {
        c.innerHTML = `<div class="sched-wrap"><div class="sched-hero">
          <div><h3>🗓️ اعمل جدولك الأسبوعي</h3><p>نظّم مذاكرتك: أضف موادك بأوقاتها، علّم على إنجازك يومياً، واطبع جدولك PDF.</p></div>
          <div class="sched-hero-actions"><button class="btn-activate-code btn-3d" style="padding:12px 26px;font-size:15px;" onclick="schedCreate()">🚀 ابدأ الآن</button></div>
        </div></div>`;
        return; }
      const td = todayDayCode();
      c.innerHTML = `<div class="sched-wrap">
        <div class="sched-hero">
          <div><h3>🗓️ ${escapeHtml(s.title)}</h3><p>آخر تعديل: ${new Date(s.updatedAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}</p></div>
        </div>
        <div class="sched-toolbar">
          <input class="sched-title-input" id="schedTitleInput" value="${escapeHtml(s.title)}" maxlength="60" placeholder="اسم الجدول">
          <button class="btn-submit btn-3d btn-3d-glow" style="width:auto;padding:11px 20px;font-size:14px;" onclick="schedSaveTitle()">💾 حفظ الاسم</button>
        </div>
        <div class="sched-days">${SCHED_DAYS.map(([k, n]) => schedDayHTML(k, n, s.days[k] || [], k === td)).join("")}</div>
        <div class="sched-bottom">
          <button type="button" class="sched-big-btn pdf" onclick="exportSchedulePDF()"><span class="sb-ico">🖨️</span>إخراج PDF<small>اطبع جدولك أو احفظه</small></button>
          <button type="button" class="sched-big-btn logs" onclick="openSchedArchive()"><span class="sb-ico">🗂️</span>سجلات الجداول<small>راجع نسخك السابقة</small></button>
          <button type="button" class="sched-big-btn fresh" onclick="schedReset()"><span class="sb-ico">🧹</span>جدول جديد<small>أرشف الحالي وابدأ من جديد</small></button>
        </div>
      </div>`; }

    // ---------- العمليات ----------
    function schedCreate() { saveSchedule(newSchedule()); renderSchedule(); schedDailyNotify(true); }
    function schedReset() { if (!confirm("سيتم أرشفة الجدول الحالي والبدء بجدول جديد. متابعة؟")) return; archiveSchedule(); saveSchedule(newSchedule()); renderSchedule(); }
    function schedSaveTitle() { const s = getSchedule(); if (!s) return; const t = cleanText(document.getElementById("schedTitleInput").value); if (t) { archiveSchedule(); s.title = t; saveSchedule(s); pushNotif("تم حفظ جدولك الأسبوعي بنجاح ✅", "system", { silent: true }); } renderSchedule(); }
    function schedAdd(day) {
      const s = getSchedule(); if (!s) return;
      const name = cleanText(document.getElementById("sn-" + day).value);
      if (!name) { alert("اكتب اسم المادة أولاً."); return; }
      const list = s.days[day] || (s.days[day] = []);
      if (list.length >= SCHED_MAX_PER_DAY) { alert("وصلت للحد الأقصى (" + SCHED_MAX_PER_DAY + " مادة في اليوم)."); return; }
      list.push({ id: schedUid(), name, lesson: cleanText(document.getElementById("sl-" + day).value), time: document.getElementById("st-" + day).value, done: false, doneAt: null });
      saveSchedule(s); renderSchedule(); updateSchedPrompt(); }
    function schedToggle(day, id) {
      const s = getSchedule(); if (!s) return;
      const e = (s.days[day] || []).find((x) => x.id === id); if (!e) return;
      e.done = !e.done; e.doneAt = e.done ? Date.now() : null;
      saveSchedule(s); renderSchedule(); updateSchedPrompt(); schedDailyNotify(false);
      const today = s.days[day] || [];
      if (e.done && day === todayDayCode() && today.length && today.every((x) => x.done))
        pushNotif("🎉 ما شاء الله أتممت كل مهام جدول اليوم. استمر أنت عظيم", "streak"); }
    function schedDel(day, id) { const s = getSchedule(); if (!s || !confirm("حذف هذه المادة من الجدول؟")) return; s.days[day] = (s.days[day] || []).filter((x) => x.id !== id); saveSchedule(s); renderSchedule(); updateSchedPrompt(); }
    function schedMove(day, id, dir) {
      const s = getSchedule(); if (!s) return; const l = s.days[day] || []; const i = l.findIndex((x) => x.id === id);
      const j = i + dir; if (i < 0 || j < 0 || j >= l.length) return;
      const t = l[i]; l[i] = l[j]; l[j] = t; saveSchedule(s); renderSchedule(); }

    // ---------- سجل الجداول ----------
    let schedArchModal = null;
    function openSchedArchive() {
      if (!schedArchModal) {
        schedArchModal = document.createElement("div"); schedArchModal.className = "modal-overlay"; schedArchModal.style.display = "none";
        schedArchModal.innerHTML = `<div class="modal-content"><h3 class="modal-title">🗂️ سجلات الجداول السابقة</h3>
          <div id="schedArchList" style="max-height:55vh;overflow:auto;"></div>
          <button class="btn-submit btn-3d" style="background:#757575;margin-top:8px" onclick="schedArchModal.style.display='none'">إغلاق</button></div>`;
        document.body.appendChild(schedArchModal); }
      const a = getSchedArchive();
      document.getElementById("schedArchList").innerHTML = a.length ? a.map((v, i) => {
        const n = Object.values(v.days || {}).reduce((x, l) => x + l.length, 0);
        const rows = SCHED_DAYS.map(([k, nm]) => { const l = (v.days && v.days[k]) || []; return l.length ? `<b>${nm}:</b> ${l.map((e) => escapeHtml(e.name) + (e.time ? " (" + e.time + ")" : "")).join("، ")}` : ""; }).filter(Boolean).join("<br>");
        return `<details class="arch-ver"><summary>${new Date(v.at).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })} — ${escapeHtml(v.title)} (${n} مادة)</summary><div class="arch-body">${rows || "جدول فارغ"}</div></details>`;
      }).join("") : '<p style="text-align:center;color:#777;padding:16px;">لا توجد نسخ مؤرشفة بعد — يتم الأرشفة تلقائياً عند كل تعديل.</p>';
      schedArchModal.style.display = "flex"; }

    // ---------- الإشعارات الذكية ----------
    function schedDailyNotify(force) {
      if (!currentStudent || !isActivatedValue(currentStudent.code)) return;
      const s = getSchedule(); if (!s) return;
      const list = s.days[todayDayCode()] || []; if (!list.length) return;
      const k = schedKey() + "_greet_" + schedTodayKey();
      if (!force && localStorage.getItem(k)) return;
      try { localStorage.setItem(k, "1"); } catch (_) {}
      const quotes = ["استمر أنت عظيم 💪", "خطوة كل يوم تصنع فرقاً كبيراً 🌟", "العلم نور، وربنا مع الصابرين 🤍"];
      pushNotif(`🗓️ ${quotes[Math.floor(Math.random() * quotes.length)]} — ابدأ جدولك اليومي: عندك ${list.length} ${list.length === 1 ? "مادة" : "مواد"} النهاردة.`, "motivation"); }

    // شريط المهمة التالية المعلّقة
    let schedPromptEl = null, schedPromptHide = {};
    function updateSchedPrompt() {
      if (!schedPromptEl) { schedPromptEl = document.createElement("div"); schedPromptEl.id = "schedPrompt"; document.body.appendChild(schedPromptEl); }
      const ok = currentStudent && isActivatedValue(currentStudent.code);
      const s = ok ? getSchedule() : null;
      const list = s ? (s.days[todayDayCode()] || []) : [];
      const next = list.find((e) => !e.done);
      if (!next) { schedPromptEl.classList.remove("show"); return; }
      const dk = schedKey() + "_dismissed_" + schedTodayKey();
      let dis = {}; try { dis = JSON.parse(sessionStorage.getItem(dk) || "{}"); } catch (_) {}
      if (dis[next.id]) { schedPromptEl.classList.remove("show"); return; }
      schedPromptEl.innerHTML = `<span>📌 أنت لسه ما خلصتش «${escapeHtml(next.name)}»${next.time ? " (الساعة " + escapeHtml(next.time) + ")" : ""} — لو خلصتها ادخل علّم عليها 💪</span>
        <button class="sp-close" onclick="event.stopPropagation();dismissSchedPrompt('${next.id}')" title="إخفاء">✕</button>`;
      schedPromptEl.onclick = (ev) => { if (ev.target.closest(".sp-close")) return; openSubject("scheduleTab"); renderSchedule(); };
      schedPromptEl.classList.add("show"); }
    function dismissSchedPrompt(id) {
      const dk = schedKey() + "_dismissed_" + schedTodayKey(); let dis = {};
      try { dis = JSON.parse(sessionStorage.getItem(dk) || "{}"); } catch (_) {}
      dis[id] = 1; try { sessionStorage.setItem(dk, JSON.stringify(dis)); } catch (_) {}
      updateSchedPrompt(); }

    // ---------- تصدير PDF ----------
    function exportSchedulePDF() {
      const s = getSchedule();
      const total = s ? Object.values(s.days).reduce((a, l) => a + l.length, 0) : 0;
      if (!s || !total) { alert("الجدول فارغ — أضف موادك أولاً."); return; }
      const old = document.getElementById("printArea"); if (old) old.remove();
      const pa = document.createElement("div"); pa.id = "printArea";
      const rows = SCHED_DAYS.map(([k, nm]) => {
        const l = (s.days[k] || []).filter((e) => e.name);
        if (!l.length) return "";
        const body = l.map((e, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(e.name)}</td><td>${escapeHtml(e.lesson || "—")}</td><td>${e.time ? escapeHtml(e.time) : "—"}</td><td class="${e.done ? "pr-done" : "pr-pending"}">${e.done ? "✓ تم" : "—"}</td></tr>`).join("");
        return `<tr class="pr-day-row"><td colspan="5">${nm}</td></tr>${body}`;
      }).join("");
      pa.innerHTML = `<div class="pr-head"><img src="${LOGO_URL}" alt=""><div><div class="pr-brand">منصة الشافعي الصغير</div><div class="pr-title">${escapeHtml(s.title)}</div></div></div>
        <div class="pr-meta">تاريخ الإخراج: ${new Date().toLocaleDateString("ar-EG", { dateStyle: "full", timeZone: "Africa/Cairo" })}</div>
        <table class="pr-table"><thead><tr><th>#</th><th>المادة</th><th>الدرس</th><th>الوقت</th><th>الحالة</th></tr></thead><tbody>${rows}</tbody></table>
        <div class="pr-foot">منصة الشافعي الصغير — إعداد أ. أبو بكر الشافعي</div>`;
      document.body.appendChild(pa);
      const cleanup = () => { pa.remove(); window.removeEventListener("afterprint", cleanup); };
      window.addEventListener("afterprint", cleanup);
      window.print();
      setTimeout(cleanup, 2000); }

    // ---------- الربط بالمنصة ----------
    function goSchedule() { if (typeof view !== "undefined" && view !== "course") enterCourse(currentCourse); openSubject("scheduleTab"); renderSchedule(); }

    // بطاقة الجدول ضمن شبكة المواد
    SUBJECT_CARDS.splice(SUBJECT_CARDS.length - 1, 0,
      { tab: "scheduleTab", title: "جدولي الأسبوعي", icon: "🗓️", short: "الجدول", subjects: [], schedule: true,
        banner: "", grad: "linear-gradient(135deg,#1a237e,#3949ab)", desc: "نظّم مذاكرتك: خطط أسبوعك، علّم على إنجازك، واطبع جدولك PDF." });

    // رسم الشبكة مع دعم بطاقة الجدول
    const _renderSubjectGrid = window.renderSubjectGrid;
    window.renderSubjectGrid = function () {
      const g = document.getElementById("subjectGrid"); if (!g) return;
      g.innerHTML = SUBJECT_CARDS.map((c, i) => {
        const ls = subjectLectures(c), total = ls.length, done = ls.filter((l) => attendanceRecords[l.id]).length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        const bg = c.banner ? `url('${c.banner}') center/cover, ${c.grad}` : c.grad;
        const meta = c.schedule ? "مخططك الأسبوعي 🗓️" : c.quiz ? "10 أسئلة عشوائية" : c.forum ? "نقاش مباشر" : `${total} محاضرة • أتممت ${done}`;
        return `<article class="subject-card" role="button" tabindex="0" style="animation-delay:${i * 60}ms" onclick="openSubject('${c.tab}')" onkeydown="if(event.key==='Enter')openSubject('${c.tab}')">
          <div class="subject-banner" style="background:${bg}"><span class="subject-icon">${c.icon}</span><h3 class="subject-title">${escapeHtml(c.title)}</h3><span class="subject-meta">${meta}</span></div>
          <div class="subject-body"><p>${escapeHtml(c.desc)}</p>${c.forum || c.schedule || c.quiz ? "" : `<div class="sc-bar"><div class="sc-fill" style="width:${pct}%"></div></div>`}
            <button type="button" class="btn-submit btn-3d subject-enter">الدخول</button></div></article>`; }).join(""); };

    // تفعيل تبويب الجدول
    const _switchTab = window.switchTab;
    window.switchTab = function (tabId, btn) { _switchTab(tabId, btn); if (tabId === "scheduleTab") renderSchedule(); };

    // تكامل مع renderAll: إشعار أول مرة يومياً + تذكير المحاضرات الجديدة + التذكير الذكي
    let schedLecCount = -1;
    const _renderAll = window.renderAll;
    window.renderAll = function () {
      _renderAll();
      try {
        if (!currentStudent || !isActivatedValue(currentStudent.code)) { if (schedPromptEl) schedPromptEl.classList.remove("show"); return; }
        const n = (typeof lectureIndex !== "undefined" && lectureIndex) ? Object.keys(lectureIndex).length : 0;
        if (schedLecCount >= 0 && n > schedLecCount)
          pushNotif("🎓 تنبيه: نزلت محاضرة جديدة على المنصة + افتكر تكمل جدولك اليومي 📖", "lecture");
        schedLecCount = n;
        schedDailyNotify(false);
        updateSchedPrompt();
        if (view === "course" && document.getElementById("scheduleTab") && document.getElementById("scheduleTab").classList.contains("active")) renderSchedule();
      } catch (e) { console.error("sched", e); } };

    setInterval(updateSchedPrompt, 60000);
  