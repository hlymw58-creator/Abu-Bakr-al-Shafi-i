
/* SHF-ADMIN-SHELL — بيلف لوحة التحكم الموجودة بس، وما بيعيدش تعريف أي دالة قديمة */
(function () {
  var modal = document.getElementById("admin-dashboard-view"), body = document.getElementById("adminBody");
  if (!modal || !body) return;
  var tabs = modal.querySelectorAll(".shf-adm-tab");

  function setActive(k) { tabs.forEach(function (t) { var on = t.dataset.shfTab === k; t.classList.toggle("is-active", on); if (on) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current"); }); }

  function hub(title, btns) {
    body.innerHTML = '<h3 class="modal-title">' + title + '</h3>' + btns.map(function (b) {
      return '<button class="btn-submit" style="background:' + b[0] + '" onclick="' + b[1] + '">' + b[2] + '<small style="display:block;opacity:.85;font-weight:normal">' + b[3] + '</small></button>';
    }).join("");
  }

  var OPEN = {
    overview: function () { if (window.shfAdmOverview) window.shfAdmOverview(); },
    videos: function () { admGrade = null; admCourseId = null; admSection = null; loadAdminList(); },
    students: function () { admGrade = null; renderStudentsAdmin(); },
    codes: function () {
      hub("الأكواد والحسابات", [
        ["#b71c1c", "renderBlockedAdmin()", "🚨 الحظر وتنبيهات مشاركة الأكواد", "محاولات التسجيل الجديد وتجاوز حد الأجهزة، وقائمة الأرقام المحظورة"],
        ["#00695c", "admGrade=null;renderStudentsAdmin()", "🔑 تفعيلات الطلاب", "إلغاء تفعيل كود طالب أو تغيير كلمة السر من قائمة الطلاب"],
        ["#1b5e20", "shfAdmCodes()", "توليد أكواد التفعيل", "إنشاء دفعة أكواد جديدة مع تاريخ انتهاء اختياري"]
      ]);
    },
    settings: function () {
      hub("الإعدادات والحماية", [
        ["#0d47a1", "fxOpenAdmin()", "🛡️ الحماية والمؤثرات", "تشغيل وإيقاف الحماية والمؤثرات لكل الطلاب"],
        ["#4a148c", "renderAnnouncementsAdmin()", "📣 التنبيهات العامة", "الإعلانات اللي بتظهر للطلاب في الموقع"],
        ["#e65100", "shfAdmMaintenance()", "وضع الصيانة", "إيقاف دخول الطلاب مؤقتاً مع رسالة توضيحية"],
        ["#087D4B", "shfAdmFeatureCenter()", "التحكم في الخصائص والمجموعات", "إعداد الملاحظات والمهام حسب الصف والكورس والمجموعة والطالب"],
        ["#2878D0", "shfAdmAudit()", "سجل النشاط والأمان", "الجلسات ومحاولات الدخول والعمليات الإدارية"]
      ]);
    }
  };

  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      var k = t.dataset.shfTab;
      if (!adminToken) { renderAdminLogin(); return; }
      setActive(k); if (typeof mAdmin === "function") mAdmin({ action:"adminNav", tab:k }); OPEN[k](); modal.querySelector(".shf-adm-main").scrollTop = 0;
    });
  });

  // التاب النشط بيتحدد من عنوان الصفحة المعروضة، فيفضل صح حتى لو اتنقلت من جوه اللوحة
  function syncTab() {
    var h = body.querySelector(":scope > h3.modal-title"); if (!h) return;
    var t = h.textContent.trim();
    if (t === "لوحة التحكم") setActive("");
    else if (/الطلاب|الطالب/.test(t)) setActive("students");
    else if (/الحظر|الأكواد/.test(t)) setActive("codes");
    else if (/الحماية|التنبيهات العامة|الإعدادات|الصيانة/.test(t)) setActive("settings");
    else if (/ملخص المنصة/.test(t)) setActive("overview");
    else setActive("videos");
  }

  // ---------- معاينة فيديو يوتيوب ----------
  // watch?v= (حتى لو v مش أول باراميتر) / youtu.be / embed / shorts / live / m. / music. / nocookie
  function shfYtId(u) {
    u = String(u || "").trim(); if (!u) return "";
    var m = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/|e\/))([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/i);
    if (m) return m[1];
    return /^[A-Za-z0-9_-]{11}$/.test(u) ? u : "";
  }
  window.shfYtId = shfYtId;

  function preview(input) {
    var row = input.closest(".adm-item-row"); if (!row || !row.closest("#admBox_yt")) return;
    var box = row.querySelector(".shf-ytp"), v = input.value.trim();
    if (!v) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement("div"); box.setAttribute("aria-live", "polite"); row.appendChild(box); }
    var id = shfYtId(v);
    if (id) {
      if (box.dataset.id === id) return;
      box.dataset.id = id; box.className = "shf-ytp"; box.innerHTML = "";
      var img = document.createElement("img");
      img.src = "https://img.youtube.com/vi/" + id + "/hqdefault.jpg"; img.alt = "صورة الفيديو"; img.loading = "lazy";
      img.onerror = function () { box.className = "shf-ytp is-bad"; box.textContent = "مفيش صورة لرقم الفيديو ده. راجع الرابط."; box.dataset.id = ""; };
      var info = document.createElement("div");
      info.innerHTML = "<b>معاينة الفيديو</b><small dir=\"ltr\">ID: " + id + "</small>";
      var a = document.createElement("a");
      a.href = "https://www.youtube.com/watch?v=" + id; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "فتح الفيديو";
      info.appendChild(a); box.appendChild(img); box.appendChild(info);
      return;
    }
    box.dataset.id = "";
    if (/drive\.google\.com|docs\.google\.com/i.test(v)) { box.className = "shf-ytp is-note"; box.textContent = "رابط Google Drive: مفيش معاينة، وهيشتغل بمشغّل درايف."; }
    else if (/youtu/i.test(v)) { box.className = "shf-ytp is-bad"; box.textContent = "رابط يوتيوب ناقص: رقم الفيديو (11 حرف) مش موجود فيه."; }
    else { box.className = "shf-ytp is-bad"; box.textContent = "الرابط ده مش يوتيوب ولا درايف."; }
  }

  modal.addEventListener("input", function (e) { if (e.target.matches && e.target.matches("#admBox_yt .ai-url")) preview(e.target); });

  new MutationObserver(function () {
    syncTab();
    body.querySelectorAll("#admBox_yt .ai-url").forEach(preview);
  }).observe(body, { childList: true });

  // قفل سكرول الموقع وهي مفتوحة (openAdminPanel/closeAdminPanel بيغيروا display زي ما هما)
  new MutationObserver(function () {
    var open = modal.style.display !== "none";
    document.documentElement.classList.toggle("shf-adm-open", open);
    if (open) setActive("overview");
  }).observe(modal, { attributes: true, attributeFilter: ["style"] });
})();
