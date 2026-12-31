
(function () {
  var box = document.getElementById("shfStats");
  if (!box) return;
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ar = function (n) { return n.toLocaleString("ar-EG", { useGrouping: false }); };
  var cards = [].map.call(box.querySelectorAll(".st-card"), function (card) {
    var src = card.querySelector(".st-n"), out = document.createElement("div");
    out.className = "sc-num";
    src.after(out);
    return { card: card, src: src, out: out, kind: src.dataset.k || "students", shown: -1, raf: 0 };
  });
  var visible = false;
  // الأرقام نفسها بيجيبها الكود الأصلي ويحطها في data-v
  function target(c) { return c.kind === "students" ? 4000 : (c.src.dataset.v == null ? null : Number(c.src.dataset.v)); }
  function paint(c, v) {
    if (c.kind === "hours") {
      c.out.innerHTML = '<span class="sc-unit"><b>' + ar(Math.floor(v / 60)) + '</b><u>ساعة</u></span><span class="sc-sep">:</span><span class="sc-unit"><b>' + ar(v % 60) + "</b><u>دقيقة</u></span>";
    } else {
      c.out.innerHTML = "<b>" + (c.kind === "students" ? "+" : "") + ar(v) + "</b>";
    }
  }
  function run(c) {
    var to = target(c);
    if (to == null) { c.out.innerHTML = "<b>…</b>"; return; }
    cancelAnimationFrame(c.raf);
    c.shown = to;
    c.card.classList.remove("sc-done");
    var icon = c.card.querySelector(".st-i"), start = null, time = calm ? 1 : 2200;
    c.raf = requestAnimationFrame(function step(ms) {
      start = start || ms;
      var k = Math.min(1, (ms - start) / time), e = 1 - Math.pow(1 - k, 3);
      paint(c, Math.round(to * e));
      icon.style.setProperty("--p", e);
      if (k < 1) c.raf = requestAnimationFrame(step);
      else c.card.classList.add("sc-done");
    });
  }
  function reset(c) { cancelAnimationFrame(c.raf); c.shown = -1; c.card.classList.remove("sc-done"); paint(c, 0); c.card.querySelector(".st-i").style.setProperty("--p", 0); }
  cards.forEach(reset);
  new IntersectionObserver(function (es) {
    var e = es[es.length - 1];
    if (e.intersectionRatio >= .35 && !visible) { visible = true; box.classList.add("sc-on"); cards.forEach(run); }
    else if (!e.isIntersecting && visible) { visible = false; box.classList.remove("sc-on"); cards.forEach(reset); }
  }, { threshold: [0, .35] }).observe(box);
  // لو الرقم وصل أو اتغير والقسم ظاهر
  new MutationObserver(function () {
    if (visible) cards.forEach(function (c) { var t = target(c); if (t != null && t !== c.shown) run(c); });
  }).observe(box, { subtree: true, attributes: true, attributeFilter: ["data-v"] });
})();
