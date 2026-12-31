
(function () {
  var ctl = {}, sentP = "";
  var api = function (b) { return callScript(GOOGLE_SCRIPT_URL, b); };
  var me = function () { return currentStudent && !currentStudent.isAdmin && currentStudent.phone; };
  var has = function (k, id) { return !!me() && (ctl[k] || []).indexOf(String(id)) >= 0; };
  COURSES.forEach(function (c) { var f = c.isActive; c.isActive = function (u) { return has("revoke", c.id) ? false : has("grant", c.id) ? true : f(u); }; });
  window.ctlBlocked = function (id) { return has("blocked", id); };

  function progress() {
    var t = {}; try { t = JSON.parse(localStorage.getItem("trk_v1_" + me()) || "{}"); } catch (_) {}
    var o = {};
    Object.keys(t.lec || {}).forEach(function (id) {
      var r = t.lec[id], w = (r.ranges || []).reduce(function (n, x) { return n + x[1] - x[0]; }, 0);
      o[id] = r.done ? 100 : r.dur ? Math.min(100, Math.round(w / r.dur * 100)) : 0;
    });
    return o;
  }
  function sync() {
    if (!me()) { document.getElementById("ctlBar").style.display = "none"; return; }
    if (document.hidden) return;
    var ph = me();
    var p = progress(), j = ph + JSON.stringify(p);
    api({ action: "sync", studentPhone: ph, deviceId: getDeviceId(), progress: j !== sentP && Object.keys(p).length ? p : null }).then(function (r) {
      if (ph !== me() || r.type !== "ok") return;
      var d = r.data;
      if (d.gone) { clearSession(); sessionCreds = null; alert(d.gone); location.reload(); return; }
      sentP = j;
      var changed = JSON.stringify(ctl) !== JSON.stringify(d.ctl); ctl = d.ctl;
      if (ctl.restart > Number(localStorage.getItem("ctl_rs") || 0)) { localStorage.setItem("ctl_rs", ctl.restart); location.reload(); return; }
      var bar = document.getElementById("ctlBar"), show = ctl.notice && localStorage.getItem("ctl_seen") !== String(ctl.noticeId);
      bar.style.display = show ? "block" : "none";
      bar.querySelector("span").textContent = "🔔 " + (ctl.notice || "");
      bar.querySelector("button").onclick = function () { localStorage.setItem("ctl_seen", ctl.noticeId); bar.style.display = "none"; };
      if (changed) renderAll();
    });
  }
  setInterval(sync, 60000); setTimeout(sync, 2500);
  document.addEventListener("visibilitychange", sync);

  window.ctlOpen = function (u) {
    var body = adminBody(); body.innerHTML = '<p style="text-align:center;padding:20px">جاري التحميل...</p>';
    var back = '<button class="btn-submit" style="background:#757575" onclick="renderStudentsAdmin()">رجوع</button>';
    mAdmin({ action: "adminGetControl", phone: u.phone }).then(function (r) {
      if (!r) return;
      var d = r.data || {};
      if (r.type !== "ok") { body.innerHTML = '<p style="text-align:center;color:red">' + escapeHtml(admErrMsg(r)) + "</p>" + back; return; }
      var c = d.ctl, pr = d.progress, inc = function (k, id) { return (c[k] || []).indexOf(String(id)) >= 0; };
      var courses = COURSES.map(function (x) {
        var v = inc("grant", x.id) ? "grant" : inc("revoke", x.id) ? "revoke" : "";
        return '<div class="adm-row"><b>' + escapeHtml(x.title) + '</b><select data-course="' + x.id + '">' + [["", "عادي"], ["grant", "مفعّل"], ["revoke", "ملغي"]].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></div>";
      }).join("");
      var lecs = adminLectures.map(function (l) {
        return '<label class="adm-row"><span><input type="checkbox" data-lec="' + escapeHtml(l.id) + '"' + (inc("blocked", l.id) ? "" : " checked") + "> " + escapeHtml(l.title) + " <small>" + escapeHtml(l.subject) + "</small></span><b>" + (pr[l.id] || 0) + "%</b></label>";
      }).join("");
      body.innerHTML = '<h3 class="modal-title">🎛️ ' + escapeHtml(u.name) + "</h3><p>🔑 الرقم السري: <b dir=\"ltr\">" + escapeHtml(d.studentPassword) + "</b></p>" +
        '<div class="form-group"><label>تنبيه يظهر للطالب (اتركه فارغاً لإلغائه):</label><input id="ctlNote" value="' + escapeHtml(c.notice || "") + '"></div>' +
        "<h4>الكورسات</h4>" + courses + "<h4>الفيديوهات (✔ = مسموح) ونسبة المشاهدة</h4>" + lecs +
        '<button class="btn-submit" id="ctlSave">💾 حفظ</button><button class="btn-submit" id="ctlRs" style="background:#ef6c00">🔄 إعادة تشغيل المنصة عند الطالب</button>' + back;
      var save = function (restart) {
        var pick = function (q, f) { return Array.prototype.filter.call(body.querySelectorAll(q), f); };
        var by = function (val) { return pick("[data-course]", function (e) { return e.value === val; }).map(function (e) { return e.dataset.course; }); };
        var note = document.getElementById("ctlNote").value.trim();
        c = { grant: by("grant"), revoke: by("revoke"), blocked: pick("[data-lec]", function (e) { return !e.checked; }).map(function (e) { return e.dataset.lec; }),
          notice: note, noticeId: note === c.notice ? c.noticeId : Date.now(), restart: restart ? Date.now() : c.restart || 0 };
        mAdmin({ action: "adminSetControl", phone: u.phone, ctl: c }).then(function (r) { if (r) alert(r.type === "ok" ? "تم ✅ يصل للطالب خلال دقيقة" : admErrMsg(r)); });
      };
      document.getElementById("ctlSave").onclick = function () { save(false); };
      document.getElementById("ctlRs").onclick = function () { save(true); };
    });
  };
})();
