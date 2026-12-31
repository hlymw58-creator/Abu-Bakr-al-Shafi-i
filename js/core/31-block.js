
/* ===== ملف المستخدم: نفس فكرة صفحة الحساب في المنصات الكبيرة (سايدبار + إحصائيات + جداول) ===== */
(function () {
  "use strict";
  const esc = (x) => (typeof escapeHtml === "function" ? escapeHtml(String(x == null ? "" : x)) : String(x));
  const TABS = [["profile", "ملف المستخدم"], ["code", "شحن كود"], ["pass", "تغيير كلمة المرور"], ["courses", "كورساتي"], ["security", "الأمان وتاريخ تسجيل الدخول"], ["views", "تفاصيل المشاهدات"], ["subs", "الاشتراكات"], ["exams", "نتائج الامتحانات"]];
  let tab = "profile", page = 0;
  const ph = () => (currentStudent ? normalizePhone(currentStudent.phone || "") : "");
  const trk = () => { try { return JSON.parse(localStorage.getItem("trk_v1_" + ph()) || "null") || { lec: {} }; } catch (_) { return { lec: {} }; } };
  const rsum = (r) => (r || []).reduce((a, x) => a + Math.max(0, (x[1] || 0) - (x[0] || 0)), 0);
  const fmtD = (t) => t ? new Date(t).toLocaleString("ar-EG", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "—";
  const fmtM = (s) => { const m = Math.round(s / 60); return m < 1 ? "أقل من دقيقة" : m < 60 ? m + " دقيقة" : (m / 60).toFixed(1) + " ساعة"; };
  const ICONS = {
    user:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    phone:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    pin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    cap:'<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    pencil:'<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8"/><path d="m16 7 3 3"/>',
    book:'<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    play:'<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/>',
    award:'<circle cx="12" cy="8" r="6"/><path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5"/>',
    file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="m9 15 2 2 4-4"/>',
    out:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    video:'<rect x="2" y="5" width="14" height="14" rx="2"/><path d="m22 8-6 4 6 4z"/>',
    check:'<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
    quiz:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>'
  };
  const ico = (n) => `<svg class="upx-ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;

  // سجل الدخول على هذا الجهاز (أول فتح في كل جلسة)
  const logKey = () => "acc_log_" + ph();
  function device() {
    const u = navigator.userAgent;
    const os = /Windows NT 10/.test(u) ? "Windows 10/11" : /Windows/.test(u) ? "Windows" : /Android ([\d.]+)/.test(u) ? "Android " + RegExp.$1 : /iPhone|iPad/.test(u) ? "iOS" : /Mac OS X/.test(u) ? "macOS" : /Linux/.test(u) ? "Linux" : "غير معروف";
    const br = /Edg\/(\d+)/.test(u) ? "Edge " + RegExp.$1 : /OPR\/(\d+)/.test(u) ? "Opera " + RegExp.$1 : /SamsungBrowser\/(\d+)/.test(u) ? "Samsung " + RegExp.$1 : /Chrome\/(\d+)/.test(u) ? "Chrome " + RegExp.$1 : /Firefox\/(\d+)/.test(u) ? "Firefox " + RegExp.$1 : /Safari/.test(u) ? "Safari" : "متصفح";
    const type = /iPad|Tablet/.test(u) ? "Tablet" : /Mobi|Android|iPhone/.test(u) ? "Mobile" : "Desktop";
    return { type, os, br };
  }
  function getLog() { try { return JSON.parse(localStorage.getItem(logKey()) || "[]"); } catch (_) { return []; } }
  function logVisit() {
    if (!currentStudent || sessionStorage.getItem("acc_logged")) return;
    const l = getLog(), d = device(); l.unshift(Object.assign(d, { at: Date.now(), last: Date.now() }));
    try { localStorage.setItem(logKey(), JSON.stringify(l.slice(0, 30))); sessionStorage.setItem("acc_logged", "1"); } catch (_) {}
  }
  setInterval(() => { if (!currentStudent || document.hidden) return; const l = getLog(); if (l[0]) { l[0].last = Date.now(); try { localStorage.setItem(logKey(), JSON.stringify(l)); } catch (_) {} } else logVisit(); }, 60000);

  // حفظ أماكن النماذج الأصلية (كود التفعيل/كلمة المرور) عشان نعرضها جوه الصفحة ونرجّعها لمكانها
  const homes = {};
  function borrow(id, host) { const f = document.getElementById(id); if (!f || !host) return; if (!homes[id]) homes[id] = f.parentNode; host.appendChild(f); }
  function giveBack() { Object.keys(homes).forEach((id) => { const f = document.getElementById(id); if (f && f.parentNode !== homes[id]) homes[id].appendChild(f); }); }

  function table(cols, rows, name) {
    const n = rows.length, P = 10, pages = Math.max(1, Math.ceil(n / P)); if (page >= pages) page = pages - 1;
    const sl = rows.slice(page * P, page * P + P);
    return `<button class="up-xl" onclick="upCsv('${name}')">تحميل ملف اكسل</button><div class="up-tw"><table class="up-t"><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr>${sl.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>
      <div class="up-pg"><span>صفوف الصفحة: ${P}</span><span>${n ? page * P + 1 : 0}–${Math.min(n, page * P + P)} من ${n}</span>
      <button ${page ? "" : "disabled"} onclick="upPage(-1)">›</button><button ${page < pages - 1 ? "" : "disabled"} onclick="upPage(1)">‹</button></div></div>`;
  }
  let csvData = {};
  window.upCsv = function (name) {
    const d = csvData[name]; if (!d) return;
    const strip = (x) => String(x).replace(/<[^>]*>/g, "").replace(/"/g, '""');
    const csv = "\ufeff" + [d.cols].concat(d.rows).map((r) => r.map((c) => `"${strip(c)}"`).join(",")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = name + ".csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  window.upPage = function (d) { page += d; draw(); };
  window.upTab = function (t) { tab = t; page = 0; draw(); const m = document.querySelector(".up-main"); if (m && innerWidth < 760) m.scrollIntoView({ behavior: "smooth", block: "start" }); };

  function ring(p, c, lbl, tag) {
    return `<div class="upx-ring-card" style="--c:${c}"><div class="upx-ring" style="--p:${p}"><span>${p}%</span></div><small>${lbl}</small><em>${tag}</em></div>`;
  }

  function viewsRows() {
    const T = trk(), ids = Object.keys(T.lec || {});
    return ids.map((id) => ({ id, r: T.lec[id] })).sort((a, b) => (b.r.updated || 0) - (a.r.updated || 0));
  }

  function body() {
    const s = currentStudent || {}, img = typeof getAvatar === "function" ? getAvatar() : "";
    if (tab === "profile") {
      const vr = viewsRows(), watched = vr.filter((x) => x.r.done || x.r.legacy).length, tot = Math.max(vr.length, watched);
      const st = typeof profileStats === "function" ? profileStats() : { pct: 0 };
      const q = Object.values(typeof quizResults === "object" ? quizResults : {}), qp = q.filter((r) => r.passed).length;
      const avg = q.length ? Math.round(q.reduce((a, r) => a + Number(r.firstPercent || r.bestPercent || 0), 0) / q.length) : 0;
      const secs = vr.reduce((a, x) => a + rsum(x.r.ranges), 0);
      const grade = typeof gradeLabel === "function" ? gradeLabel(resolveGrade(s)) : "";
      const chip = (n, label, val, ltr) => `<div class="upx-chip">${ico(n)}<span class="upx-chip-l">${label}</span><b${ltr ? ' dir="ltr"' : ""}>${esc(val)}</b></div>`;
      const stat = (n, c, label, val) => `<div class="upx-stat" style="--c:${c}"><span class="upx-stat-i">${ico(n)}</span><div><small>${label}</small><b>${val}</b></div></div>`;
      return `<div class="upx-hero">
        <div class="upx-hero-top"></div>
        <div class="upx-hero-body">
          <div class="upx-av" style="background-image:url('${img || myDefaultAvatar()}')"></div>
          <div class="upx-id"><h3>${esc(s.name || "طالب")}</h3><span class="upx-grade">${esc(grade || "طالب")}</span></div>
          <div class="upx-actions">
            <button type="button" class="upx-btn" onclick="renderAccountEdit()">${ico("pencil")}تعديل البيانات</button>
            <button type="button" class="upx-btn ghost" onclick="upTab('pass')">${ico("lock")}تغيير كلمة المرور</button>
          </div>
        </div>
        <div class="upx-chips">
          ${chip("phone", "رقم الموبايل", s.phone || "—", true)}
          ${chip("users", "ولي الأمر", s.parentPhone || "—", true)}
          ${chip("pin", "المحافظة", s.governorate || "—")}
          ${chip("cap", "الصف الدراسي", grade || "—")}
        </div>
      </div>
      <h4 class="upx-sec">إحصائيات كورساتك</h4>
      <div class="upx-rings">${ring(st.pct || 0, "#1f6b4a", "نسبة المحاضرات اللي خلصتها", (st.done || 0) + " محاضرة")}${ring(q.length ? Math.round(qp / q.length * 100) : 0, "#1f6b4a", "الاختبارات اللي نجحت فيها", qp + " من " + q.length)}${ring(avg, "#1f6b4a", "متوسط درجاتك", avg >= 85 ? "ممتاز" : avg >= 50 ? "جيد" : "—")}</div>
      <h4 class="upx-sec">إحصائياتك على المنصة</h4>
      <div class="upx-stats">
        ${stat("clock", "#1f6b4a", "إجمالي مدة مشاهدة المحاضرات", fmtM(secs))}
        ${stat("video", "#1f6b4a", "عدد الفيديوهات اللي فتحتها", vr.length + " فيديو")}
        ${stat("check", "#1f6b4a", "عدد الفيديوهات اللي خلصتها", watched + " من " + tot)}
        ${stat("quiz", "#1f6b4a", "عدد الاختبارات اللي حليتها", q.length + " اختبار")}
      </div>
      <div class="acc-sync" id="accSync"></div>`;
    }
    if (tab === "code") return `<div class="up-form"><div class="up-h">شحن كود</div><p style="text-align:center;opacity:.8">اكتب كود التفعيل اللي معاك هنا عشان نشحنه على الأكونت بتاعك</p><div id="upCodeHost"></div></div>`;
    if (tab === "pass") return `<div class="up-form"><div class="up-h">🔒 تعديل <b>كلمة المرور</b></div><div id="upPassHost"></div></div>`;
    if (tab === "courses") {
      const on = COURSES.filter((c) => c.isActive(s));
      return on.length ? `<div class="up-cs">${on.map((c) => `<div class="up-c" onclick="closeAccount();enterCourse('${c.id}')"><div style="${c.cover ? `background-image:url('${c.cover}')` : ""}">${c.cover ? "" : c.icon}</div><p>${esc(c.title)}</p></div>`).join("")}</div>`
        : `<div class="up-empty">📚 مش مشترك في أي كورس لحد دلوقتي</div>`;
    }
    if (tab === "security") {
      const l = getLog(), today = new Date().toDateString(), wk = Date.now() - 7 * 864e5;
      const nT = l.filter((x) => new Date(x.at).toDateString() === today).length, nW = l.filter((x) => x.at > wk).length;
      const cols = ["نوع الجهاز", "نظام التشغيل", "المتصفح", "آخر نشاط", "تاريخ تسجيل الدخول"], rows = l.map((x) => [x.type, x.os, x.br, fmtD(x.last), fmtD(x.at)]);
      csvData.security = { cols, rows };
      return `<div style="text-align:center;margin-bottom:14px"><div>مرات الدخول خلال اليوم</div><span class="up-alert" style="background:#e53935">${nT} مرة</span>
        <div>مرات الدخول خلال الأسبوع</div><span class="up-alert" style="background:#e53935">${nW} مرة</span>
        <div><span class="up-alert" style="background:#f9a825">⚠️ الحساب مسموح على عدد محدود من الأجهزة — متدّيش بياناتك لحد</span></div></div>${table(cols, rows, "security")}`;
    }
    if (tab === "views") {
      const cols = ["المحاضرة", "المادة", "مدة المشاهدة", "نسبة المشاهدة", "وقت المشاهدة"];
      const rows = viewsRows().map(({ r }) => { const sec = rsum(r.ranges), p = r.legacy ? 100 : r.dur ? Math.min(100, Math.round(sec / r.dur * 100)) : (r.done ? 100 : 0);
        return [esc(r.title || "محاضرة"), esc(r.subject || "—"), sec ? fmtM(sec) : `<span class="up-red">— لم يتم تشغيل الفيديو —</span>`, p + "%", fmtD(r.updated || r.first)]; });
      csvData.views = { cols, rows };
      return rows.length ? table(cols, rows, "views") : `<div class="up-empty">🎬 لسه ما اتفرجتش على أي محاضرة</div>`;
    }
    if (tab === "subs") {
      const cols = ["اسم الطالب", "اسم الكورس", "طريقة الاشتراك", "الحالة"];
      const rows = COURSES.filter((c) => c.isActive(s)).map((c) => [esc(s.name || ""), esc(c.title), `<span class="up-tag">${c.free ? "مجاني" : "كود تفعيل"}</span>`, "مُفعّل ✅"]);
      csvData.subs = { cols, rows };
      return rows.length ? table(cols, rows, "subs") : `<div class="up-empty">لا يوجد اشتراكات مفعّلة</div>`;
    }
    if (tab === "exams") {
      const map = typeof quizResults === "object" ? quizResults : {}, idx = typeof lectureIndex === "object" ? lectureIndex : {};
      const cols = ["المحاضرة", "درجتك أول مرة", "النسبة", "عدد المحاولات", "الحالة"];
      const rows = Object.keys(map).map((id) => { const r = map[id]; return [esc((idx[id] && idx[id].title) || "واجب"), (r.firstScore != null ? r.firstScore + " / " + r.total : "—"), (r.firstPercent != null ? r.firstPercent : r.bestPercent || 0) + "%", r.attempts || 1, r.passed ? `<span class="up-tag">ناجح</span>` : `<span class="up-red">لم يجتز</span>`]; });
      csvData.exams = { cols, rows };
      let ex = ""; try { if (window.Exams && Exams.pageHTML) ex = `<div class="up-h">📝 امتحانات المنصة</div>` + Exams.pageHTML(); } catch (_) {}
      return (rows.length ? `<div class="up-h">نتائج الواجبات</div>` + table(cols, rows, "exams") : "") + ex || `<div class="up-empty">📝 مفيش نتائج امتحانات لحد دلوقتي</div>`;
    }
    return "";
  }

  function draw() {
    giveBack();
    const el = document.getElementById("accountPage"); if (!el) return;
    el.classList.add("up-on");
    const icoOf = { profile: "user", code: "key", pass: "lock", courses: "book", security: "shield", views: "play", subs: "award", exams: "file" };
    el.innerHTML = `<button class="acc-back" onclick="closeAccount()">← رجوع للمنصة</button>
      <div class="upx-shell">
        <aside class="upx-side"><nav class="upx-nav">${TABS.map((t) => `<button type="button" class="${t[0] === tab ? "on" : ""}" onclick="upTab('${t[0]}')">${ico(icoOf[t[0]])}<span>${t[1]}</span></button>`).join("")}<button type="button" class="out" onclick="logout()">${ico("out")}<span>تسجيل خروج</span></button></nav></aside>
        <section class="upx-panel up-main">${body()}</section>
      </div>`;
    if (tab === "code") borrow("codeForm", document.getElementById("upCodeHost"));
    if (tab === "pass") { const f = document.querySelector("#passModal form"); if (f) { f.id = f.id || "passForm"; borrow(f.id, document.getElementById("upPassHost")); } }
  }

  // استبدال عرض الحساب القديم بالتصميم الجديد (التعديل وحفظ البيانات وكلمة المرور بنفس الدوال الأصلية)
  window.renderAccountView = renderAccountView = function () { accMode = "view"; draw(); };
  const _edit = renderAccountEdit;
  window.renderAccountEdit = renderAccountEdit = function () { giveBack(); const el = document.getElementById("accountPage"); if (el) el.classList.remove("up-on"); _edit.apply(this, arguments); };
  const _close = closeAccount;
  window.closeAccount = closeAccount = function () { giveBack(); _close.apply(this, arguments); };
  const _cp = closePass; window.closePass = closePass = function () { _cp(); if (view === "account" && tab === "pass") { tab = "profile"; draw(); } };
  const _oc = openCodeModal; window.openCodeModal = openCodeModal = function () { giveBack(); _oc.apply(this, arguments); };
  const _op = openPass; window.openPass = openPass = function () { giveBack(); _op.apply(this, arguments); };
  window.upOpen = function (t) { tab = t || "profile"; openAccount(); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) logVisit(); });
  setTimeout(logVisit, 3000);
})();
