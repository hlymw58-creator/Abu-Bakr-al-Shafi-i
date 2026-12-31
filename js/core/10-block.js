
/* ظهور الصورة: بعد الانترو + مع القائمة الجانبية (على الموبايل مع فتح القائمة) */
(function () {
  "use strict";
  var REQUIRE_SIDEBAR = true;   // false = تظهر حتى لو القائمة الجانبية مش موجودة (زي شاشة الدخول)
  var av = document.getElementById("hlAvatar");
  if (!av) return;
  var body = document.body, desk = window.matchMedia("(min-width:900px)"),
      touch = window.matchMedia("(hover:none)"), last = null, t = 0;
  body.classList.add("hl-av");

  function shouldShow() {
    if (document.getElementById("hlIntro")) return false;                      // استنى الانترو يخلص
    if (REQUIRE_SIDEBAR && !body.classList.contains("sb-on")) return false;    // مفيش قائمة = مفيش صورة
    return desk.matches || body.classList.contains("sb-open");                 // موبايل: مع فتح القائمة
  }
  function sync() {
    var s = shouldShow();
    if (s === last) return;
    last = s;
    av.classList.toggle("is-in", s);
    if (!s) av.classList.remove("show");
  }

  new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ["class"], childList: true });
  (desk.addEventListener ? desk.addEventListener("change", sync) : desk.addListener(sync));
  sync(); setTimeout(sync, 6200);

  /* على اللمس: ضغطة = يظهر الاسم ثواني */
  av.querySelector(".hl-av-btn").addEventListener("click", function (e) {
    if (!touch.matches) return;
    e.stopPropagation(); av.classList.add("show");
    clearTimeout(t); t = setTimeout(function () { av.classList.remove("show"); }, 2800);
  });
  document.addEventListener("click", function () { av.classList.remove("show"); });
})();
