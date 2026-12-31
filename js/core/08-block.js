
/* ===== دخول المنصة + انتقالات الشاشات + فتح المحاضرة بانسيابية ===== */
(function () {
  "use strict";
  var intro = document.getElementById("hlIntro");
  function writeBrand() {
    var el = document.querySelector("#brandHome span"); if (!el) return;
    el.classList.remove("hl-write", "done"); void el.offsetWidth; el.classList.add("hl-write");
    setTimeout(function () { el.classList.add("done"); }, 2000);
  }
  function endIntro() { try { sessionStorage.setItem("hlIntro", "1"); } catch (e) {} if (intro) { intro.remove(); intro = null; } document.documentElement.style.overflow = ""; writeBrand(); }
  if (intro && sessionStorage.getItem("hlIntro")) endIntro();
if (intro) {
    document.documentElement.style.overflow = "hidden";

    setTimeout(function () { writeBrand(); }, 1300);               // بدء كتابة اسم المنصة فوق مع انكشاف الشاشة
    setTimeout(endIntro, 1700);
    intro.addEventListener("click", function () { endIntro(); });  // ضغطة = تخطي
  } else { setTimeout(writeBrand, 300); }

  function wrapFn(name, fn) {
    var o = window[name]; if (typeof o !== "function") return;
    window[name] = function () { var r = o.apply(this, arguments); try { fn.apply(this, arguments); } catch (e) {} return r; };
  }
  function play(el, cls) { if (!el) return; el.classList.remove("hl-fwd", "hl-bwd"); void el.offsetWidth; el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, 520); }
  function stagger(el) { if (!el) return; el.classList.add("hl-stagger"); setTimeout(function () { el.classList.remove("hl-stagger"); }, 1100); }
  var VIEWS = { courses: "coursesPage", course: "mainContainer", account: "accountPage" };
  wrapFn("setView", function (v) { var el = document.getElementById(VIEWS[v]); play(el, v === "courses" ? "hl-bwd" : "hl-fwd"); if (v !== "account") stagger(el); });
  wrapFn("openSubject", function () { play(document.querySelector(".tab-content.active"), "hl-fwd"); });
  wrapFn("showSubjectGrid", function () { var g = document.getElementById("subjectGrid"); play(g, "hl-bwd"); stagger(g); });

  /* المحاضرة تنفتح كنقطة من مكان الضغطة وتكبر لحد ما تملأ الشاشة */
  var last = { x: 0, y: 0, t: 0 };
  addEventListener("pointerdown", function (e) { last = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
  function grow() {
    var ov = document.getElementById("pvOverlay"); if (!ov || !ov.classList.contains("active")) return false;
    var fresh = Date.now() - last.t < 4000;
    ov.style.setProperty("--ox", (fresh ? last.x : innerWidth / 2) + "px");
    ov.style.setProperty("--oy", (fresh ? last.y : innerHeight / 2) + "px");
    ov.classList.remove("hl-grow"); void ov.offsetWidth; ov.classList.add("hl-grow");
    setTimeout(function () { ov.classList.remove("hl-grow"); }, 900);
    return true;
  }
  wrapFn("openProtectedPlayer", function () { if (!grow()) requestAnimationFrame(grow); });
})();
