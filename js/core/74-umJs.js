
(function () {
  var menu = document.getElementById("profileMenu"); if (!menu) return;
  var P = {
    home: '<path d="M3.5 11L12 4l8.5 7M6 9.5V20h12V9.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/>',
    code: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M7 12h10"/>',
    book: '<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13"/>',
    out: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>'
  };
  function account(tab) { openAccount(); if (tab) window.upTab(tab); }
  function item(icon, label, fn) {
    var b = document.createElement("button"); b.type = "button";
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + P[icon] + "</svg>";
    var s = document.createElement("span"); s.textContent = label; b.appendChild(s); b.onclick = fn; menu.appendChild(b); return s;
  }
  menu.textContent = "";
  item("home", "الصفحة الرئيسية", function () { goHome(); scrollTo({ top: 0, behavior: "smooth" }); });
  menu.appendChild(document.createElement("hr"));
  var hello = item("user", "أهلاً بك", function () { account("profile"); });
  item("user", "حسابي", function () { account("profile"); });
  item("code", "شحن كود", function () { account("code"); });
  item("book", "كورساتي", function () { account("courses"); });
  item("out", "تسجيل الخروج", function () { logout(); });
  function name() {
    var n = currentStudent && currentStudent.name ? String(currentStudent.name).trim().split(/\s+/).slice(0, 3).join(" ") : "";
    hello.textContent = n ? "أهلاً " + n : "أهلاً بك";
  }
  var base = window.toggleMenu;
  window.toggleMenu = function (id, ev) { if (id === "profileMenu") name(); return base(id, ev); };
})();
