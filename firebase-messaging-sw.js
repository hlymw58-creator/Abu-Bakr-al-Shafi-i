// ملف لازم يتحط في نفس مكان index.html (الجذر) بالاسم ده بالظبط.
/* ===== تخزين واجهة المنصة على الجهاز: تفتح من الكاش وتتحدث في الخلفية ===== */
var SHF_CACHE = "shf-shell-v1";
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || r.headers.has("range")) return;
  var page = r.mode === "navigate" && /\/(index\.html)?$/.test(u.pathname);
  var file = /\.(css|js|woff2?|png|jpe?g|webp|ico|svg)$/i.test(u.pathname) && !/(firebase-messaging-sw|push-config)\.js$/.test(u.pathname);
  if (!page && !file) return;
  var key = page ? new URL("index.html", location.href).href : r.url;
  e.respondWith(caches.open(SHF_CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      var net = fetch(r, page ? { cache: "no-cache" } : undefined).then(function (res) {
        if (!res.ok || res.redirected || res.status !== 200) return res;
        var copy = res.clone();
        e.waitUntil(c.keys().then(function (ks) {
          return Promise.all(ks.filter(function (k) { var o = new URL(k.url); return o.pathname === new URL(key).pathname && k.url !== key; }).map(function (k) { return c.delete(k); }));
        }).then(function () { return c.put(key, copy); }));
        return res;
      });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
      return net;
    });
  }));
});

importScripts(
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js",
  "push-config.js"
);

firebase.initializeApp(self.PUSH_CONFIG.firebase);
var messaging = firebase.messaging();

// الإشعار بيوصل "data فقط" من السيرفر، وإحنا اللي بنعرضه هنا (يشتغل والمنصة مقفولة)
messaging.onBackgroundMessage(function (payload) {
  var d = (payload && payload.data) || {};
  return self.registration.showNotification(d.title || "منصة الشافعي الصغير", {
    body: d.body || "",
    icon: "favicon.png",
    badge: "favicon-48.png",
    tag: d.tag || undefined,
    dir: "rtl",
    lang: "ar",
    data: { url: d.url || "./" }
  });
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || "./";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ("focus" in list[i]) return list[i].focus();
      }
      return clients.openWindow(url);
    })
  );
});
