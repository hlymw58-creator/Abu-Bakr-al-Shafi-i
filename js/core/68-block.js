
(function () {
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var BITS = ["🌙","💛","📚","🌙","🎉","💚"];
  function burst(x, y, n) {
    if (calm || !document.body.animate) return;
    for (var i = 0; i < n; i++) {
      var s = document.createElement("span");
      s.className = "joy-bit";
      s.textContent = BITS[i % BITS.length];
      s.style.cssText = "left:" + x + "px;top:" + y + "px;font-size:" + (14 + Math.random() * 16) + "px";
      document.body.appendChild(s);
      var a = Math.random() * 6.28, d = 80 + Math.random() * 170;
      s.animate([
        { transform: "translate(0,0) scale(.3)", opacity: 1 },
        { transform: "translate(" + Math.cos(a) * d + "px," + Math.sin(a) * d + "px) scale(1.2) rotate(180deg)", opacity: 1, offset: .6 },
        { transform: "translate(" + Math.cos(a) * d + "px," + (Math.sin(a) * d + 120) + "px) rotate(300deg)", opacity: 0 }
      ], { duration: 1300 + Math.random() * 600, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = s.remove.bind(s);
    }
  }
  // نجوم صغيرة مع كل ضغطة على زرار أساسي
  document.addEventListener("click", function (e) {
    var b = e.target.closest("#authModal .btn-submit,#authModal .au-tab");
    if (b && e.clientX) burst(e.clientX, e.clientY, 8);
  }, true);
  // احتفال لما كل الخانات تكمل
  var was = false, form = document.getElementById("authForm");
  if (form) form.addEventListener("focusout", function () {
    var p = form.querySelector(".vf-prog b");
    var full = !!p && p.offsetParent !== null && p.style.width === "100%";
    if (full && !was) burst(innerWidth / 2, innerHeight / 2, 30);
    was = full;
  });
})();
