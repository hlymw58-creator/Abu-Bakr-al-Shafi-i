
/* ===== صفحة الدخول الكاملة: ربط الشكل الجديد بمنطق الدخول/التسجيل الموجود (من غير تغيير فيه) ===== */
(function () {
  var modal = document.getElementById("authModal");
  if (!modal) return;
  var title = document.getElementById("modalTitle");
  var sub = document.getElementById("auSub");
  var themeBtn = document.getElementById("auThemeBtn");

  var TEXT = {
    login: {
      title: 'تسجيل <span class="au-hl">الدخول</span>',
      sub: "ادخل على حسابك برقم الهاتف وكلمة السر اللي سجّلت بيهم قبل كده"
    },
    reg: {
      title: 'أنشئ <span class="au-hl">حسابك الآن</span>',
      sub: "اكتب بياناتك صح عشان تتابع كورساتك"
    }
  };

  function loadSheikh() {
    var t = document.getElementById("auSheikh");
    if (!t || t.getAttribute("src")) return;
    var s = document.querySelector("#hlAvatar .hl-av-img");
    if (s && s.getAttribute("src")) t.src = s.getAttribute("src");
    else t.style.display = "none";
  }
  function syncTheme() {
    if (themeBtn) themeBtn.textContent = document.documentElement.dataset.theme === "dark" ? "☀️" : "🌙";
  }
  function paint(reg) {
    var k = reg ? "reg" : "login";
    modal.setAttribute("data-mode", k);
    if (title) title.innerHTML = TEXT[k].title;
    if (sub) sub.textContent = TEXT[k].sub;
    syncTheme();
    loadSheikh();
    try { modal.querySelector(".modal-content").scrollTo({ top: 0 }); } catch (_) {}
  }

  // نغلّف setAuthMode الأصلية: المنطق زي ما هو + نحدّث الشكل
  var origSet = window.setAuthMode;
  window.setAuthMode = function (reg) {
    var r = origSet.apply(this, arguments);
    paint(!!reg);
    return r;
  };

  // مفيش شاشة اختيار تانية: الصفحة نفسها فيها زرار "حساب جديد" و"تسجيل دخول" فوق
  window.openAuthChoice = function () {
    try { authTourStop(); } catch (_) {}
    window.showAuthForm(false);
  };

  window.auToggleTheme = function () {
    try { toggleTheme(); } catch (_) {}
    syncTheme();
  };

  // لو الصفحة اتفتحت قبل ما الصورة تتحمل
  new MutationObserver(function () {
    if (modal.style.display !== "none") { loadSheikh(); syncTheme(); }
  }).observe(modal, { attributes: true, attributeFilter: ["style"] });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal.style.display !== "none" && !document.getElementById("authTour")) {
      try { closeAuth(); } catch (_) {}
    }
  });

  paint(false);
})();

