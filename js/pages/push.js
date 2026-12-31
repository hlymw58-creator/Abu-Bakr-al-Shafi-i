
// إشعارات جوجل (Firebase Cloud Messaging): تظهر في شريط إشعارات الموبايل حتى لو المنصة مقفولة
(function () {
  var C = window.PUSH_CONFIG;
  var bad = function (v) { return !v || /^PASTE/.test(String(v)); };
  if (!C || !C.firebase || bad(C.firebase.apiKey) || bad(C.vapidKey) || bad(C.scriptUrl)) return;
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
  var SDK = "https://www.gstatic.com/firebasejs/10.12.2/", SNOOZE_MS = 3 * 864e5;
  var loading = null, busy = false, messaging = null, shown = false;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; }
  function load(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function sdk() {
    if (!loading) loading = load(SDK + "firebase-app-compat.js").then(function () { return load(SDK + "firebase-messaging-compat.js"); })
      .then(function () { if (!firebase.apps.length) firebase.initializeApp(C.firebase); messaging = firebase.messaging(); })
      .catch(function (e) { loading = null; throw e; });
    return loading;
  }
  function courses() { try { return currentStudent ? studentCourseIds() : []; } catch (_) { return []; } }
  async function sync(force) {
    if (busy || Notification.permission !== "granted") return;
    var st = currentStudent, sig = (st ? st.phone : "guest") + "|" + courses().join(",") + "|" + (st && st.isAdmin ? "a" : "") + "|" + Math.floor(Date.now() / (5 * 864e5));
    if (!force && ls("push_sig") === sig) return;
    busy = true;
    try {
      await sdk();
      var reg = await navigator.serviceWorker.register("firebase-messaging-sw.js", { scope: "./" });
      await navigator.serviceWorker.ready;
      var token = await messaging.getToken({ vapidKey: C.vapidKey, serviceWorkerRegistration: reg });
      if (!token) return;
      var r = await callScript(C.scriptUrl, { action: "registerToken", token: token, phone: st ? st.phone : "", courses: courses(), all: !!(st && st.isAdmin === true) });
      if (r.type === "ok") ls("push_sig", sig);
    } catch (_) {} finally { busy = false; }
  }
  function hideAsk() { var e = document.getElementById("pushAsk"); if (e) e.classList.remove("show"); }
  function showAsk() {
    shown = true;
    var e = document.getElementById("pushAsk");
    if (!e) {
      e = document.createElement("div"); e.id = "pushAsk"; e.setAttribute("role", "dialog");
      e.innerHTML = '<b>🔔 فعّل إشعارات المنصة</b>هيوصلك إشعار على موبايلك أول ما تنزل محاضرة جديدة، حتى لو المنصة مقفولة.<div class="pa-row"><button type="button" class="pa-yes">تفعيل الإشعارات</button><button type="button" class="pa-no">مش دلوقتي</button></div>';
      e.querySelector(".pa-yes").onclick = function () {
        hideAsk();
        try { Notification.requestPermission().then(function (p) { if (p === "granted") sync(true); }); } catch (_) {}
      };
      e.querySelector(".pa-no").onclick = function () { ls("push_snooze", String(Date.now())); hideAsk(); };
      document.body.appendChild(e);
    }
    e.classList.add("show");
  }
  setInterval(function () {
    if (document.hidden) return;
    if (Notification.permission === "granted") sync(false);
    else if (Notification.permission === "default" && !shown && Date.now() - Number(ls("push_snooze") || 0) > SNOOZE_MS) setTimeout(function () { if (Notification.permission === "default") showAsk(); }, 2500);
  }, window.shfMobile ? 30000 : 5000);
})();
