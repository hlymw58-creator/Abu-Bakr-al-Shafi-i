
(function () {
  var seenSubmit = false;
  document.addEventListener("submit", function (e) {
    if (e.target && e.target.id === "authForm") seenSubmit = true;
  }, true);
  function say(msg) {
    var d = document.getElementById("authError");
    if (d) { d.innerText = msg; d.style.display = "block"; }
  }
  function desc(el) {
    if (!el) return "لا شيء";
    return el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : "");
  }
  document.addEventListener("pointerup", function (ev) {
    var btn = document.getElementById("authSubmitBtn");
    var form = document.getElementById("authForm");
    if (!btn || !form || form.style.display === "none") return;
    var r = btn.getBoundingClientRect();
    if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return;
    var top = document.elementFromPoint(ev.clientX, ev.clientY);
    var covered = top && top !== btn && !btn.contains(top);
    seenSubmit = false;
    setTimeout(function () {
      var errBox = document.getElementById("authError");
      var started = btn.disabled || (errBox && errBox.style.display === "block");
      if (seenSubmit && started) return;
      var why = covered ? "غطاء فوق الزرار: " + desc(top)
              : !seenSubmit ? "الضغطة ماوصلتش للفورم"
              : "الدالة رجعت بدري (inFlight=" + (typeof authInFlight !== "undefined" ? authInFlight : "?") + ")";
      try { authInFlight = false; } catch (_) {}
      try { window.handleAuthSubmit({ preventDefault: function () {} }); } catch (err) { say("خطأ: " + err.name + " - " + err.message); return; }
      setTimeout(function () {
        var d = document.getElementById("authError");
        if (d && d.style.display !== "block") say("T2: " + why);
      }, 1500);
    }, 450);
  }, true);
})();
