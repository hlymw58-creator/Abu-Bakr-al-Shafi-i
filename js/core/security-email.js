
(function () {
  var API = GOOGLE_SCRIPT_URL, realFetch = window.fetch.bind(window), WEEK = 7 * 864e5, shown = false;
  var pk = function (v) {
    var p = String(v || "").replace(/\D/g, "").replace(/^0+/, "");
    return p.length === 12 && p.indexOf("20") === 0 ? p.slice(2) : p;
  };
  var get = function (k) { try { return localStorage.getItem(k); } catch (_) { return null; } };
  var put = function (k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) {} };
  var emailOk = function (v) { return v.length <= 120 && /^[^\s@<>"\']+@(?:(?:gmail|googlemail|icloud|me|proton|protonmail|msn|aol|ymail|rocketmail|windowslive)\.com|proton\.me|pm\.me|(?:hotmail|outlook|live|yahoo)\.(?:com|[a-z]{2}|com?\.[a-z]{2}))$/i.test(v); };
  async function hash(pw) {
    var b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("shafei-pw-v1:" + pw));
    return "c1:" + Array.from(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, "0"); }).join("");
  }
  var reply = function (message) { return new Response(JSON.stringify({ status: "error", message: message })); };

  /* كل طلب للسيرفر: كلمة السر تتشفّر قبل ما تخرج من الجهاز */
  window.fetch = async function (url, opt) {
    if (url !== API || !opt || typeof opt.body !== "string") return realFetch(url, opt);
    var d;
    try { d = JSON.parse(opt.body); } catch (_) { return realFetch(url, opt); }
    var a = d.action, who = pk(d.studentPhone);
    var fresh = a === "register" ? d.studentPassword : /^(changePassword|forgotReset|adminSetPassword)$/.test(a) ? d.newPassword : null;
    if (fresh !== null && String(fresh || "").trim().length < 6) return reply("كلمة السر يجب ألا تقل عن 6 أحرف.");
    var main = String((a === "changePassword" ? d.oldPassword : d.studentPassword) || "").trim();
    if (/^(login|changePassword|setEmail)$/.test(a) && /^0+\d+$/.test(main)) d.altPassword = await hash(main.replace(/^0+/, ""));
    for (var f of ["studentPassword", "password", "oldPassword", "newPassword"]) {
      if (typeof d[f] === "string" && d[f].trim()) d[f] = await hash(d[f].trim());
    }
    if (a === "register") {
      var el = document.getElementById("regEmail");
      if (el) d.email = el.value.trim();
    }
    if (who && /^(updateProfile|setEmail)$/.test(a)) d.st = get("shf_st_" + who) || "";
    var res = await realFetch(url, Object.assign({}, opt, { body: JSON.stringify(d) }));
    if (a === "logout" && who) put("shf_st_" + who, null);
    res.clone().json().then(function (r) {
      if (!r || r.status !== "success" || !who) return;
      if (r.st) put("shf_st_" + pk(d.newPhone || d.studentPhone), r.st);
      if (r.hasEmail === false && /^(login|checkStatus)$/.test(a)) askEmail(d.studentPhone);
    }).catch(function () {});
    return res;
  };

  /* خانة الإيميل في حساب جديد */
  var reg = document.getElementById("registerFields");
  if (reg) {
    var g = document.createElement("div");
    g.className = "form-group";
    g.innerHTML = '<label for="regEmail"><span class="au-i">📧</span> البريد الإلكتروني:</label><input type="email" id="regEmail" placeholder="name@gmail.com" dir="ltr" autocomplete="email">';
    reg.appendChild(g);
  }
  document.addEventListener("submit", function (e) {
    if (e.target.id !== "authForm" || !isRegisterMode) return;
    if (emailOk(document.getElementById("regEmail").value.trim())) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var box = document.getElementById("authError");
    box.innerText = "اكتب إيميل صحيح من Gmail أو Outlook أو Hotmail أو Yahoo أو iCloud.";
    box.style.display = "block";
  }, true);

  /* نافذة طلب الإيميل من الطلاب الحاليين: "لاحقاً" = ترجع بعد أسبوع */
  function askEmail(phone) {
    var who = pk(phone), snooze = "shf_email_later_" + who;
    if (shown || Number(get(snooze) || 0) > Date.now()) return;
    shown = true;
    setTimeout(function wait() {
      var auth = document.getElementById("authModal");
      if (document.fullscreenElement || (auth && getComputedStyle(auth).display !== "none")) return setTimeout(wait, 3000);
      if (!currentStudent || currentStudent.isAdmin || pk(currentStudent.phone) !== who) { shown = false; return; }
      var o = document.createElement("div");
      o.id = "shfEmailBox";
      o.setAttribute("dir", "rtl");
      o.style.cssText = "position:fixed;inset:0;z-index:2147481000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px";
      var inp = "width:100%;box-sizing:border-box;padding:12px;margin-top:10px;border:1px solid #bbb;border-radius:10px;font-size:16px;background:#fff;color:#111";
      var btn = "flex:1;padding:12px;border:0;border-radius:10px;font:inherit;font-weight:800;cursor:pointer;";
      o.innerHTML = '<form novalidate style="background:#fff;color:#111;width:100%;max-width:380px;border-radius:18px;padding:22px;text-align:center">' +
        '<h3 style="margin:0 0 8px;color:#2e6b2a">📧 ضيف بريدك الإلكتروني</h3>' +
        '<p style="margin:0;line-height:1.8">هيساعدك بعد كده في استعادة حسابك.</p>' +
        '<input id="shfEm" type="email" dir="ltr" placeholder="name@gmail.com" style="' + inp + '">' +
        '<input id="shfPw" type="password" placeholder="كلمة السر للتأكيد" style="' + inp + (get("shf_st_" + who) ? ";display:none" : "") + '">' +
        '<div id="shfMsg" style="color:#b71c1c;min-height:22px;margin-top:8px"></div>' +
        '<div style="display:flex;gap:10px"><button type="submit" style="' + btn + 'background:#2e6b2a;color:#fff">حفظ</button>' +
        '<button type="button" id="shfLater" style="' + btn + 'background:#eee;color:#333">لاحقاً</button></div></form>';
      document.body.appendChild(o);
      var q = function (s) { return o.querySelector(s); };
      q("#shfLater").onclick = function () { put(snooze, String(Date.now() + WEEK)); o.remove(); };
      q("form").onsubmit = async function (e) {
        e.preventDefault();
        var email = q("#shfEm").value.trim();
        if (!emailOk(email)) { q("#shfMsg").textContent = "اكتب إيميل صحيح من Gmail أو Outlook أو Hotmail أو Yahoo أو iCloud."; return; }
        q("#shfMsg").textContent = "جاري الحفظ…";
        try {
          var res = await window.fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "setEmail", studentPhone: phone, email: email, studentPassword: q("#shfPw").value }) });
          var r = await res.json();
          if (r.status === "success") return o.remove();
          if (r.code === "NEED_PASS") q("#shfPw").style.display = "";
          q("#shfMsg").textContent = r.message || "تعذر الحفظ.";
        } catch (_) { q("#shfMsg").textContent = "مفيش اتصال، جرّب تاني."; }
      };
    }, 2500);
  }

})();
