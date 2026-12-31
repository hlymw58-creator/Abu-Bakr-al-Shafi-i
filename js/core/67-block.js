
(function () {
  var modal = document.getElementById("authModal"), form = document.getElementById("authForm");
  if (!modal || !form) return;
  var $ = function (id) { return document.getElementById(id); };
  var isReg = function () { return modal.getAttribute("data-mode") === "reg"; };
  var phone = function (v) {
    var p = typeof normalizePhone === "function" ? normalizePhone(v) : v.trim();
    return /^01[0125]\d{8}$/.test(p) ? p : "";
  };
  var IDS = ["regFirst","regSecond","regThird","regParentPhone","regGovernorate","regNationality","regGrade","studentPhone","studentPassword","confirmPassword"];
  var seen = {};

  // يرجّع "" لو القيمة صح، أو رسالة الغلط
  function check(el) {
    var v = el.value.trim(), id = el.id;
    if (/regFirst|regSecond|regThird/.test(id)) return v.length >= 2 ? "" : "كل اسم حرفين على الأقل";
    if (id === "studentPhone") return phone(v) ? "" : "الرقم 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015";
    if (id === "regParentPhone") {
      if (!phone(v)) return "الرقم 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015";
      return phone(v) === phone($("studentPhone").value) ? "لازم يكون غير رقم الطالب" : "";
    }
    if (id === "studentPassword") return v.length >= 6 ? "" : "6 أحرف على الأقل";
    if (id === "confirmPassword") return v && v === $("studentPassword").value.trim() ? "" : "كلمتا السر غير متطابقتين";
    return v ? "" : "اختار من القائمة";
  }

  var prog = document.createElement("div");
  prog.className = "vf-prog";
  prog.innerHTML = "<span></span><div><b></b></div>";
  form.insertBefore(prog, form.firstChild);

  function update() {
    var reg = isReg(), groups = new Map(), done = 0, total = 0;
    IDS.forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.classList.remove("vf-ok", "vf-bad");
      var g = el.closest(".form-group");
      if (!g) return;
      if (!groups.has(g)) groups.set(g, { bad: "", ok: 0, n: 0 });
      if (!el.offsetParent) return;                       // خانة مخفية
      if (!reg && id !== "studentPhone") return;          // الدخول: الموبايل بس
      var err = check(el), s = groups.get(g);
      total++; s.n++;
      if (!err) { done++; s.ok++; el.classList.add("vf-ok"); }
      else if (reg && seen[id]) { el.classList.add("vf-bad"); s.bad = s.bad || err; }
    });
    groups.forEach(function (s, g) {
      var m = g.querySelector(".vf-msg");
      if (!m) { m = document.createElement("div"); m.className = "vf-msg"; m.setAttribute("aria-live", "polite"); g.appendChild(m); }
      var t = s.bad ? "✕ " + s.bad : (reg && s.n && s.ok === s.n ? "✓ تمام" : "");
      if (m.textContent !== t) m.textContent = t;
      m.classList.toggle("bad", !!s.bad);
    });

    // مقياس قوة كلمة السر
    var pw = $("studentPassword"), pg = pw.closest(".form-group"), meter = pg.querySelector(".vf-meter");
    if (!meter) { meter = document.createElement("div"); meter.className = "vf-meter"; meter.innerHTML = "<i></i><i></i><i></i>"; pg.appendChild(meter); }
    var v = pw.value.trim();
    var score = !v ? 0 : v.length < 6 ? 1 : (v.length >= 8 && /\d/.test(v) && /\D/.test(v)) ? 3 : 2;
    var color = ["", "#e5484d", "#f5a623", "#2e9e4f"][score];
    meter.style.display = reg && v ? "flex" : "none";
    meter.querySelectorAll("i").forEach(function (b, i) { b.style.background = i < score ? color : ""; });

    prog.style.display = reg ? "block" : "none";
    prog.querySelector("span").textContent = done === total ? "كل البيانات جاهزة ✓" : "كمّلت " + done + " من " + total + " خانات";
    prog.querySelector("b").style.width = (total ? done / total * 100 : 0) + "%";
  }

  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("focusout", function (e) {
    if (e.target.id && e.target.value) seen[e.target.id] = 1;
    update();
  });
  new MutationObserver(function () { seen = {}; setTimeout(update, 0); })
    .observe(modal, { attributes: true, attributeFilter: ["data-mode", "style"] });

  // اهتزاز رسالة الخطأ
  ["authError","fgErr1","fgErrC","fgErr2","codeError"].forEach(function (id) {
    var box = $(id);
    if (!box) return;
    new MutationObserver(function () {
      if (!box.offsetParent || !box.textContent.trim()) return;
      box.classList.remove("vf-shake"); void box.offsetWidth; box.classList.add("vf-shake");
    }).observe(box, { childList: true, attributes: true, attributeFilter: ["style"] });
  });
  update();
})();
