
/* SHF-ADMIN-EXT — يضيف صفحات (توليد الأكواد / وضع الصيانة) وشاشة الصيانة للطلاب. لا يعيد تعريف أي دالة قديمة */
(function () {
  if (window.__shfAdminExt) return; window.__shfAdminExt = true;
  var box = function () { return document.getElementById("adminBody"); };
  var esc = function (v) { return escapeHtml(v == null ? "" : String(v)); };
  var BACK = function (tab) { return '<button class="btn-submit" type="button" style="background:#757575" onclick="shfAdmBack(\'' + tab + '\')">رجوع</button>'; };
  var LOADING = '<p style="text-align:center;padding:20px">جاري التحميل...</p>';

  window.shfAdmBack = function (tab) {
    var t = document.querySelector('#admin-dashboard-view [data-shf-tab="' + tab + '"]');
    if (t) t.click(); else renderAdminList();
  };

  // ---------- توليد أكواد التفعيل ----------
  window.shfAdmCodes = function () {
    box().innerHTML = '<h3 class="modal-title">توليد أكواد التفعيل</h3>' +
      '<form class="shf-x-form" onsubmit="shfAdmGenerate(event)" novalidate>' +
      '<div class="form-group"><label for="shfGenCount">عدد الأكواد (من 1 إلى 500):</label><input id="shfGenCount" type="number" min="1" max="500" value="10" inputmode="numeric" required></div>' +
      '<div class="form-group"><label for="shfGenCourse">الكورس الخاص بالأكواد:</label><select id="shfGenCourse">' + shfGenCourseOptions() + '</select></div>' +
      '<div class="form-group"><label for="shfGenExp">تاريخ انتهاء الصلاحية (اختياري):</label><input id="shfGenExp" type="date"></div>' +
      '<div class="form-group"><label for="shfGenNote">ملاحظة للدفعة (اختياري):</label><input id="shfGenNote" maxlength="60" autocomplete="off"></div>' +
      '<button class="btn-submit" type="submit" id="shfGenBtn">توليد الأكواد</button>' + BACK("codes") +
      '</form><div id="shfGenOut" class="shf-x-out" aria-live="polite"></div>';
  };

  function shfGenCourseOptions() {
    var o = '<option value="ALL">كل الكورسات (كود عام)</option>';
    (typeof COURSES !== "undefined" ? COURSES : []).forEach(function (c) { o += '<option value="' + esc(c.id) + '">' + esc(c.title + " (" + (c.grades || []).map(gradeLabel).join("، ") + ")") + '</option>'; });
    return o;
  }

  function showMsg(id, text, bad) {
    var o = document.getElementById(id); if (!o) return;
    o.innerHTML = '<div class="shf-x-msg' + (bad ? ' is-bad' : '') + '" role="' + (bad ? 'alert' : 'status') + '">' + esc(text) + '</div>';
  }

  window.shfAdmGenerate = async function (e) {
    e.preventDefault();
    var n = parseInt(document.getElementById("shfGenCount").value, 10);
    var exp = document.getElementById("shfGenExp").value;
    var note = document.getElementById("shfGenNote").value.trim();
    var courseId = document.getElementById("shfGenCourse").value || "ALL";
    if (!(n >= 1 && n <= 500)) return showMsg("shfGenOut", "اكتب عدداً صحيحاً بين 1 و 500.", true);
    if (exp) {
      var today = new Date(); today.setHours(0, 0, 0, 0);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(exp) || new Date(exp + "T00:00:00") < today) return showMsg("shfGenOut", "تاريخ الانتهاء لازم يكون اليوم أو بعده.", true);
    }
    var btn = document.getElementById("shfGenBtn"); btn.disabled = true; btn.textContent = "جاري التوليد...";
    var r = await mAdmin({ action: "adminGenerateCodes", count: n, expiry: exp, note: note, courseId: courseId });
    if (!r) return;
    var b2 = document.getElementById("shfGenBtn"); if (b2) { b2.disabled = false; b2.textContent = "توليد الأكواد"; }
    if (r.type === "transient") return showMsg("shfGenOut", "لم يصل رد من السيرفر. افتح شيت الأكواد وتأكد هل اتضافت أكواد قبل ما تعيد المحاولة، عشان ما يتكررش التوليد.", true);
    if (r.type !== "ok") return showMsg("shfGenOut", admErrMsg(r), true);
    var codes = Array.isArray(r.data.codes) ? r.data.codes : [];
    var out = document.getElementById("shfGenOut");
    out.innerHTML = '<div class="shf-x-msg" role="status">تم إنشاء ' + codes.length + ' كود.</div>' +
      '<div class="form-group"><label for="shfGenList">الأكواد:</label><textarea id="shfGenList" readonly dir="ltr"></textarea></div>' +
      '<div class="shf-x-actions"><button type="button" class="btn-submit" id="shfGenCopy">نسخ الكل</button><button type="button" class="btn-submit" id="shfGenDl" style="background:#37474f">تحميل ملف نصي</button></div>';
    var ta = document.getElementById("shfGenList"); ta.value = codes.join("\n");
    document.getElementById("shfGenCopy").onclick = function () {
      var done = function () { showMsgKeep("تم النسخ."); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); try { document.execCommand("copy"); done(); } catch (_) {} });
      else { ta.select(); try { document.execCommand("copy"); done(); } catch (_) {} }
    };
    document.getElementById("shfGenDl").onclick = function () {
      var a = document.createElement("a"), url = URL.createObjectURL(new Blob([ta.value + "\n"], { type: "text/plain;charset=utf-8" }));
      a.href = url; a.download = "codes-" + new Date().toISOString().slice(0, 10) + ".txt"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    };
    function showMsgKeep(t) { var m = out.querySelector(".shf-x-msg"); if (m) m.textContent = t; }
  };

  // ---------- وضع الصيانة ----------
  window.shfAdmMaintenance = async function () {
    box().innerHTML = LOADING;
    var r = await mAdmin({ action: "adminGetMaintenance" }); if (!r) return;
    if (r.type !== "ok") { box().innerHTML = '<h3 class="modal-title">وضع الصيانة</h3><p style="text-align:center;color:#c62828;padding:16px">' + esc(GENERIC_ERROR) + '</p><button class="btn-submit" onclick="shfAdmMaintenance()">إعادة المحاولة</button>' + BACK("settings"); return; }
    var on = !!r.data.enabled, msg = r.data.message || "";
    box().innerHTML = '<h3 class="modal-title">وضع الصيانة</h3>' +
      '<p>الحالة الحالية: <span class="shf-x-state ' + (on ? 'on' : 'off') + '" id="shfMaintState">' + (on ? 'مفعّل' : 'متوقف') + '</span></p>' +
      '<p class="shf-x-note">عند التفعيل يظهر للطلاب شاشة صيانة ولا يستطيعون تسجيل الدخول أو المتابعة. حساب الأدمن يفضل شغال.</p>' +
      '<form class="shf-x-form" onsubmit="shfAdmSaveMaintenance(event)">' +
      '<label class="shf-x-switch" for="shfMaintOn"><input type="checkbox" id="shfMaintOn" role="switch"' + (on ? ' checked' : '') + '><span class="shf-x-track" aria-hidden="true"></span><span>تفعيل وضع الصيانة</span></label>' +
      '<div class="form-group"><label for="shfMaintMsg">الرسالة اللي تظهر للطلاب (اختياري):</label><textarea id="shfMaintMsg" rows="3" maxlength="200" placeholder="الموقع تحت الصيانة حالياً، نعود قريباً.">' + esc(msg) + '</textarea></div>' +
      '<button class="btn-submit" type="submit" id="shfMaintSave">حفظ</button>' + BACK("settings") + '</form><div id="shfMaintOut" aria-live="polite"></div>';
  };

  window.shfAdmSaveMaintenance = async function (e) {
    e.preventDefault();
    var on = document.getElementById("shfMaintOn").checked, msg = document.getElementById("shfMaintMsg").value.trim();
    if (on && !confirm("تفعيل الصيانة هيمنع كل الطلاب من الدخول فوراً. متأكد؟")) return;
    var btn = document.getElementById("shfMaintSave"); btn.disabled = true;
    var r = await mAdmin({ action: "adminSetMaintenance", enabled: on, message: msg });
    if (!r) return;
    btn = document.getElementById("shfMaintSave"); if (btn) btn.disabled = false;
    if (r.type !== "ok") return showMsg("shfMaintOut", r.type === "transient" ? GENERIC_ERROR : admErrMsg(r), true);
    var st = document.getElementById("shfMaintState"); if (st) { st.className = "shf-x-state " + (on ? "on" : "off"); st.textContent = on ? "مفعّل" : "متوقف"; }
    showMsg("shfMaintOut", on ? "تم تفعيل وضع الصيانة." : "تم إيقاف وضع الصيانة.", false);
  };

  // ---------- شاشة الصيانة للطلاب ----------
  var pollTimer = null;
  function overlay() {
    var o = document.getElementById("shfMaint");
    if (o) return o;
    o = document.createElement("div"); o.id = "shfMaint"; o.setAttribute("role", "alertdialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-labelledby", "shfMaintTitle");
    o.innerHTML = '<div class="shf-m-box"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M40 12a14 14 0 0 0-12 20L10 50a5 5 0 0 0 7 7l18-18a14 14 0 0 0 20-12l-8 8-7-1-1-7z"/></svg><h2 id="shfMaintTitle">الموقع تحت الصيانة</h2><p id="shfMaintText"></p><button type="button" class="btn-submit" id="shfMaintRetry">إعادة المحاولة</button></div>';
    document.body.appendChild(o);
    document.getElementById("shfMaintRetry").onclick = function () { location.reload(); };
    return o;
  }
  window.shfShowMaintenance = function (msg) {
    var o = overlay(); document.getElementById("shfMaintText").textContent = msg || "نقوم ببعض التحديثات الآن. برجاء المحاولة بعد قليل.";
    o.style.display = "flex"; document.body.style.overflow = "hidden";
    if (!pollTimer) pollTimer = setInterval(async function () {
      var r = await callScript(GOOGLE_SCRIPT_URL, { action: "maintenanceStatus" });
      if (r.type === "ok" && !r.data.enabled) { clearInterval(pollTimer); pollTimer = null; location.reload(); }
    }, 60000);
  };
})();
