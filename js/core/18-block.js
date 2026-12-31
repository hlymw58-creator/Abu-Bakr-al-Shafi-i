
(function () {
  var KEY = "shf_cart", PAY = "01101662590", page;
  var SUP = [["مس أروى", "arwa.084"], ["مس ملاك", "201157948016"]];
  var I = function (p) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + p + '"/></svg>'; };
  var CART = I("M3 4h2l2.5 11h10L20 7H6M9 20h.01M17 20h.01"), WAL = I("M3 6h15v3M3 6v13h18V9H3zM16 14h2");
  var VID = I("M3 5h18v14H3zM10 9l5 3-5 3z"), FILE = I("M6 3h8l4 4v14H6zM14 3v4h4"), QZ = I("M5 3h14v18H5zM8 9l2 2 4-4M8 16h8");
  function items() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (_) {} badge(); }
  function badge() { var b = document.getElementById("cartBadge"), n = items().length; if (b) { b.textContent = n; b.hidden = !n; } }
  function price(c) {
    var p = String(c.price || "").replace(/[٠-٩]/g, function (x) { return x.charCodeAt(0) - 1632; });
    if (/مجاني/.test(p)) return 0;
    var m = p.match(/\d+(\.\d+)?/); return m ? Number(m[0]) : null;
  }
  window.shfNorm = function (c) {
    if (!c) return;
    var p = price(c); c.free = p === 0 || (p === null && !!c.free);
    if (c._n) return; c._n = 1;
    var orig = c.isActive;
    c.isActive = function (u) {
      if (!u) return false;
      if (u.isAdmin) return true;
      var has = Array.isArray(u.courses) && u.courses.indexOf(c.id) >= 0;
      if (c.free) return has || isEnrolled(c.id);
      return /^(term1|prep[123])$/.test(c.id) ? orig(u) : has;
    };
  };
  window.updateWalletBalance = function (amount) {
    var el = document.getElementById("walletAmount");
    if (el) el.textContent = (Number(amount) || 0).toLocaleString("en-US") + " ج.م";
  };
  var opened = {}, SHOW = 5;
  var PATHS = {
    vid: "M8 5.5v13l11-6.5z", pdf: "M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6",
    hw: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3", qz: "M9 4h6v3H9zM9 5H6v16h12V5h-3M9 14l2 2 4-4",
    ex: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5c0 3 1 4 3 4M16 6h3c0 3-1 4-3 4M12 13v4M8 20h8"
  };
  var ico = function (k) { return '<i class="cl-i cl-' + k + '">' + I(PATHS[k]) + "</i>"; };
  function contents(id) {
    var man = SUBJECTS.reduce(function (acc, s) { return acc.concat(s.manual().filter(function (l) { return timeOf(l) <= nowMs(); })); }, []);
var seen = {};
var ls = man.concat(typeof sheetLectures !== "undefined" ? sheetLectures : []).filter(function (l) { if (seen[l.id]) return false; seen[l.id] = 1; return true; }).filter(function (l) { return l.courses && l.courses.length ? l.courses.indexOf(id) >= 0 : id === "term1"; });
    if (!ls.length) return '<p class="cl-empty">محتوى الكورس يضاف تباعاً.</p>';
    var n = { vid: ls.length, pdf: 0, hw: 0, qz: 0 };
    var chip = function (k, t) { return '<span class="cl-chip cl-' + k + '">' + ico(k) + t + "</span>"; };
    var rows = ls.map(function (l, i) {
      var c = "";
      if (l.pdfLink) { n.pdf++; c += chip("pdf", "ملف الشرح"); }
      if (l.homeworkLink) { n.hw++; c += chip("hw", "الواجب"); }
      if (l.quiz && l.quiz.questions) { n.qz++; c += chip("qz", "اختبار " + l.quiz.questions.length + " سؤال"); }
      if (l.quizId) { n.qz++; c += chip("ex", "امتحان"); }
      return '<div class="cl-item' + (i >= SHOW ? " cl-extra" : "") + '"><span class="cl-num">' + (i + 1) + '</span><div class="cl-main"><div class="cl-title">' + ico("vid") + "<b>" + escapeHtml(l.title) + "</b></div>" + (c ? '<div class="cl-chips">' + c + "</div>" : "") + "</div></div>";
    }).join("");
    var stat = function (k, t) { return n[k] ? '<div class="cl-stat cl-' + k + '">' + ico(k) + "<b>" + n[k] + "</b><small>" + t + "</small></div>" : ""; };
    return '<div class="cl' + (opened[id] ? " cl-open" : "") + '"><div class="cl-stats">' + stat("vid", "محاضرة") + stat("pdf", "ملف شرح") + stat("hw", "واجب") + stat("qz", "اختبار") + "</div>" + rows +
      (ls.length > SHOW ? '<button type="button" class="cl-more" data-a="more">' + (opened[id] ? "عرض أقل" : "عرض كل المحاضرات (" + ls.length + ")") + "</button>" : "") + "</div>";
  }
  function gate() {
    return '<h2>سلة الكورسات</h2><div class="cl-gate">' + ico("qz") + "<h3>سجّل حسابك الأول</h3><p>لازم يكون عندك حساب عشان تضيف كورس للسلة وتفعّله.</p>" +
      '<button type="button" class="btn-submit" data-a="reg">إنشاء حساب</button><button type="button" class="cl-more" data-a="login">عندي حساب، تسجيل الدخول</button></div>';
  }
  function askAuth(after, reg) {
    openAuth(after);
    if (typeof reg === "boolean") return showAuthForm(reg);
    var t = document.getElementById("modalTitle"); if (t) t.textContent = "سجّل الأول عشان تضيف الكورس";
  }
  function card(c) {
    shfNorm(c);
    var p = price(c), amount = p === null ? "" : p + " ج.م", on = c.isActive(currentStudent);
    var msg = encodeURIComponent("السلام عليكم، حوّلت " + amount + " لكورس: " + c.title + "\nالرقم المحول منه: \nمرفق سكرين شوت التحويل.");
    var act = on || c.free
      ? '<button class="btn-submit" data-a="' + (on ? "open" : "free") + '">' + (on ? "دخول الكورس" : "ابدأ الكورس مجاناً") + "</button>"
      : '<input placeholder="كود التفعيل" dir="ltr" autocomplete="off"><button class="btn-submit" data-a="code">تفعيل الكود</button><p class="cp-msg" role="status"></p>' +
        '<button class="btn-submit" data-a="how" style="font-size:18px">إزاي أجيب الكود؟</button><div hidden><p><b>حوّل مبلغ ' + (amount || "الكورس") + " فودافون كاش على الرقم: <bdi>" + PAY + '</bdi></b></p><button class="btn-submit" data-a="copy">نسخ الرقم</button><p>ابعت: سكرين شوت التحويل + الرقم المحول منه + اسم الكورس المطلوب.</p>' +
        SUP.map(function (s) { return '<a class="btn-submit" target="_blank" rel="noopener" href="https://wa.me/' + s[1] + "?text=" + msg + '">واتساب ' + s[0] + "</a>"; }).join("") + "</div>";
    return '<article class="cp" data-id="' + escapeHtml(c.id) + '"><div class="cp-img"' + (c.cover ? ' style="background-image:url(\'' + escapeHtml(c.cover).replace(/'/g, "%27") + "')\"" : "") + ">" + (c.cover ? "" : escapeHtml(c.icon)) + "</div><div><h3>" + escapeHtml(c.title) + "</h3><b>" + (c.free ? "مجاني" : amount) + "</b>" + contents(c.id) + act +
      '<button type="button" class="cart-del" data-a="del"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>إزالة من السلة</button></div></article>';
  }
  function render() {
    if (!window.shfCart.open) return;
    if (!currentStudent) { page.innerHTML = gate(); return; }
    if (page.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    var list = items().map(function (id) { return COURSES.find(function (c) { return c.id === id; }); }).filter(Boolean);
    page.innerHTML = "<h2>سلة الكورسات</h2>" + (list.length ? list.map(card).join("") : '<div class="cart-empty"><svg viewBox="0 0 360 260" aria-hidden="true"><defs><linearGradient id="ceG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fd9b0"/><stop offset="1" stop-color="#178a5a"/></linearGradient></defs><ellipse cx="180" cy="236" rx="128" ry="16" fill="#1f9d68" opacity=".16"/><path d="M42 150C5 90 70 55 108 80s50-10 28-28-10-42 60-40 55 55 92 40 70 60 30 100" fill="none" stroke="#8fd9b0" stroke-width="2" stroke-dasharray="5 7"/><path d="M76 82h30l34 106h116" fill="none" stroke="#2aa974" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M112 100h170l-24 68H134z" fill="url(#ceG)" opacity=".35" stroke="#2aa974" stroke-width="8" stroke-linejoin="round"/><path d="M146 103l10 62M180 103l3 62M214 103l-4 62M248 103l-11 62M119 122h155M127 145h139" fill="none" stroke="#2aa974" stroke-width="4" stroke-linecap="round"/><g fill="#0f6b45"><circle cx="152" cy="214" r="15"/><circle cx="240" cy="214" r="15"/></g><g fill="#dcf4e7"><circle cx="152" cy="214" r="6"/><circle cx="240" cy="214" r="6"/></g><path d="M140 188l8 16M244 188l-3 14" stroke="#2aa974" stroke-width="7" stroke-linecap="round"/><circle cx="196" cy="55" r="27" fill="url(#ceG)"/><path d="M187 48c0-13 20-13 19 0 0 8-10 8-10 16M196 72v.5" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><g transform="rotate(-12 67 49)"><rect x="42" y="26" width="50" height="46" rx="12" fill="url(#ceG)"/><path d="M60 38v22l19-11z" fill="#fff"/></g><g transform="rotate(10 302 62)"><rect x="278" y="32" width="48" height="60" rx="8" fill="#dcf4e7" stroke="#2aa974" stroke-width="3"/><path d="M289 48h27M289 60h27M289 72h16" stroke="#2aa974" stroke-width="4" stroke-linecap="round"/></g><path d="M67 182h50l5 50H62z" fill="#ffd9ad"/><path d="M79 190v-14c0-18 26-18 26 0v14" fill="none" stroke="#e8a75f" stroke-width="4" stroke-linecap="round"/><g fill="#ffbd70"><path d="M104 38l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path d="M308 150l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><circle cx="245" cy="22" r="5"/><circle cx="42" cy="180" r="4"/></g></svg><h3>السلة فارغة</h3><p>اختار كورس وضيفه للسلة عشان تفعّله.</p><button type="button" class="btn-submit" onclick="goHome()">تصفح الكورسات</button></div>');
  }
  window.shfCart = {
    open: false,
    add: function (id) {
      if (!currentStudent) return askAuth(function () { window.shfCart.add(id); });
      var a = items(); if (a.indexOf(id) < 0) a.push(id); save(a); location.hash = "#/cart"; render();
    },
    toggle: function (on) { this.open = on; document.body.classList.toggle("shf-cart", on); if (on) render(); }
  };
  function sync() { if (currentStudent && !currentStudent.isAdmin) return callScript(GOOGLE_SCRIPT_URL, { action: "checkStatus", studentPhone: currentStudent.phone, deviceId: getDeviceId() }); }
  var baseCall = callScript;
  callScript = async function (url, payload) {
    var r = await baseCall(url, payload), d = r && r.data, s = currentStudent;
    if (url === GOOGLE_SCRIPT_URL && payload.action === "checkStatus" && r.type === "ok" && s && normalizePhone(payload.studentPhone) === normalizePhone(s.phone)) {
      var before = JSON.stringify([s.grade, s.code, s.courses]);
      s.code = d.code; s.courses = d.courses; s.ct = d.ct;
      (d.removed || []).forEach(function (id) { var e = getEnr(); delete e[id]; setEnr(e); if (s.enrolled) delete s.enrolled[id]; });
      if (d.grade && s.grade !== d.grade) { s.grade = d.grade; saveGradeLocal(s.phone, d.grade); }
      if (before !== JSON.stringify([s.grade, s.code, s.courses])) { saveStudentLocal(); setTimeout(function () { renderAll(); renderCourses(); render(); }, 0); }
    }
    return r;
  };
  var last = 0;
  document.addEventListener("visibilitychange", function () { if (!document.hidden && Date.now() - last > 30000) { last = Date.now(); sync(); } });
  document.querySelector(".hdr-actions").insertAdjacentHTML("afterbegin",
    '<button type="button" class="shf-hbtn" title="المحفظة">' + WAL + '<span id="walletAmount">0 ج.م</span></button><button type="button" class="shf-hbtn" title="سلة الكورسات" onclick="location.hash=\'#/cart\'">' + CART + '<span id="cartBadge" hidden></span></button>');
  page = document.createElement("main"); page.id = "cartPage";
  document.querySelector("header").after(page);
  page.addEventListener("click", async function (e) {
    var b = e.target.closest("[data-a]"); if (!b) return;
    if (b.dataset.a === "reg" || b.dataset.a === "login") return askAuth(function () { location.hash = "#/cart"; render(); }, b.dataset.a === "reg");
    var box = b.closest(".cp"), id = box.dataset.id, a = b.dataset.a;
    if (a === "more") {
      var list = b.closest(".cl"); opened[id] = list.classList.toggle("cl-open");
      b.textContent = opened[id] ? "عرض أقل" : "عرض كل المحاضرات (" + list.querySelectorAll(".cl-item").length + ")";
    }
    else if (a === "del") { save(items().filter(function (x) { return x !== id; })); render(); }
    else if (a === "how") b.nextElementSibling.hidden = !b.nextElementSibling.hidden;
    else if (a === "copy") navigator.clipboard.writeText(PAY).then(function () { b.textContent = "تم النسخ"; });
    else if (a === "open") enterCourse(id);
    else if (a === "free") openFreeSub(id);
    else if (a === "code") {
      if (!currentStudent) return openAuth(function () { location.hash = "#/cart"; });
      var code = box.querySelector("input").value.trim(), out = box.querySelector(".cp-msg");
      if (!code) { out.textContent = "اكتب الكود أولاً."; return; }
      b.disabled = true; out.textContent = "جاري التفعيل…";
      var r = await callScript(GOOGLE_SCRIPT_URL, { action: "activateCode", studentPhone: currentStudent.phone, code: code, courseId: id, requestId: Date.now().toString(36) + Math.random().toString(36).slice(2) });
      b.disabled = false;
      if (r.type !== "ok") { out.textContent = r.message || "تعذر الاتصال، حاول مرة أخرى."; return; }
      await sync(); save(items().filter(function (x) { return x !== id; })); enterCourse(id);
    }
  });
  window.shfUnenroll = async function (i, id) { if (confirm("إلغاء تفعيل هذا الكورس فقط؟") && await admDo({ action: "adminUnenroll", phone: admStudents[i].phone, course: id })) renderStudentsAdmin(); };
  window.shfSetGrade = async function (i, g) { if (g && await admDo({ action: "adminSetGrade", phone: admStudents[i].phone, grade: g }, "تم تغيير الصف.")) renderStudentsAdmin(); };
  var baseAll = renderAll;
  renderAll = function () { var r = baseAll.apply(this, arguments); render(); return r; };
  window.addEventListener("load", function () { badge(); render(); });
  badge();
})();
