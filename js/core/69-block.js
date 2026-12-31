
(function () {
  var modal = document.getElementById("authModal");
  if (!modal || document.getElementById("a3d")) return;
  var calm = window.shfMobile || matchMedia("(prefers-reduced-motion: reduce)").matches;
  var layer = document.createElement("div");
  layer.id = "a3d"; layer.setAttribute("aria-hidden", "true");
  var cv = document.createElement("canvas"); layer.appendChild(cv);
  // مكعبات العلوم: [النص، يسار%، فوق%، الحجم، مدة اللفة]
  [["فقه",2,14,78,16],["توحيد",45,11,58,21],["تفسير",3,72,92,24],["حديث",46,76,66,18]].forEach(function (c, n) {
    var box = document.createElement("div");
    box.className = "a3d-cube";
    box.style.cssText = "left:" + c[1] + "%;top:" + c[2] + "%;--s:" + c[3] + "px;--t:" + c[4] + "s;animation-delay:-" + n * 3 + "s";
    ["rotateY(0deg)","rotateY(90deg)","rotateY(180deg)","rotateY(-90deg)","rotateX(90deg)","rotateX(-90deg)"].forEach(function (r) {
      var f = document.createElement("i");
      f.textContent = c[0];
      f.style.transform = r + " translateZ(" + "calc(var(--s) / 2))";
      box.appendChild(f);
    });
    layer.appendChild(box);
  });
  modal.insertBefore(layer, modal.firstChild);

  var g = cv.getContext("2d"), raf = 0, mx = 0, my = 0;
  function draw(ms) {
    var t = calm ? 0 : ms / 1000, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.clearRect(0, 0, w, h);
    // خطوط موجية
    for (var k = 0; k < 9; k++) {
      g.beginPath();
      for (var x = 0; x <= w + 20; x += 20) {
        var y = h * (.18 + k * .09) + Math.sin(x / 170 + t * .8 + k * .6) * 34 + my * k * 2;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = k % 3 ? "rgba(46,140,70,.22)" : "rgba(240,170,20,.42)";
      g.lineWidth = k % 3 ? 1.2 : 2;
      g.stroke();
    }
    // أرضية 3D منظورية
    var hz = h * .7, cx = w / 2 + mx * 60;
    g.strokeStyle = "rgba(46,140,70,.20)"; g.lineWidth = 1;
    g.beginPath();
    for (var i = -12; i <= 12; i++) { g.moveTo(cx + i * 14, hz); g.lineTo(cx + i * w * .16, h); }
    for (var j = 0; j < 9; j++) {
      var d = ((j + t * .5) % 9) / 9, yy = hz + d * d * (h - hz);
      g.moveTo(0, yy); g.lineTo(w, yy);
    }
    g.stroke();
    // نقاط منورة طالعة لفوق
    for (var p = 0; p < 45; p++) {
      var px = (p * 137.5 % 100) / 100 * w + mx * (p % 5) * 8;
      var py = h - ((p * 61 + t * (12 + p % 7 * 4)) % (h + 20));
      g.fillStyle = p % 2 ? "rgba(255,183,0,.55)" : "rgba(46,150,75,.45)";
      g.beginPath(); g.arc(px, py, 1.5 + p % 3, 0, 7); g.fill();
    }
  }
  function loop(ms) {
    if (modal.style.display === "none") { raf = 0; return; }
    draw(ms);
    raf = calm ? 0 : requestAnimationFrame(loop);
  }
  function start() { if (!raf && modal.style.display !== "none") raf = requestAnimationFrame(loop); }
  new MutationObserver(start).observe(modal, { attributes: true, attributeFilter: ["style"] });
  addEventListener("resize", start);
  // ميل 3D لصورة الشيخ مع حركة الماوس
  var hero = modal.querySelector(".au-hero");
  if (!calm) modal.addEventListener("mousemove", function (e) {
    mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5;
    if (hero && innerWidth > 900) hero.style.transform = "perspective(1100px) rotateY(" + mx * 9 + "deg) rotateX(" + -my * 7 + "deg)";
  });
  start();
})();
