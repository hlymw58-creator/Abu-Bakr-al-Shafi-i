
(function () {
  var orig = window.handleAuthSubmit;
  if (typeof orig !== "function") return;
  function box(msg) {
    var d = document.getElementById("authError");
    if (d) { d.innerText = msg; d.style.display = "block"; }
  }
  function unlock() {
    try { authInFlight = false; } catch (_) {}
    var b = document.getElementById("authSubmitBtn");
    if (b) { b.disabled = false; b.innerText = "دخول المنصة"; }
  }
  window.handleAuthSubmit = function (e) {
    if (e && e.preventDefault) e.preventDefault();
    var done = false, t = setTimeout(function () {
      if (done) return;
      unlock();
      box("الاتصال بالسيرفر بطيء أو واقف. جرّب تاني، ولو اتكررت ابعتلي الكود: T1-" + (navigator.onLine ? "on" : "off") + "-" + (window.isSecureContext ? "s" : "ns"));
    }, 30000);
    var r;
    try { r = orig.call(this, e); }
    catch (err) { clearTimeout(t); done = true; unlock(); box("حصلت مشكلة: " + (err && err.name) + " - " + (err && err.message)); return; }
    Promise.resolve(r).then(function () { done = true; clearTimeout(t); }, function (err) {
      done = true; clearTimeout(t); unlock(); box("حصلت مشكلة: " + (err && err.name) + " - " + (err && err.message));
    });
  };
})();
