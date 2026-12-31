
/* ===== عين إظهار/إخفاء كلمة السر لكل خانات الباسورد (حتى اللي بتتعمل ديناميكياً) ===== */
(function () {
  var EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYEOFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  function init(root) {
    (root || document).querySelectorAll("input[type=password]:not([data-eye])").forEach(function (inp) {
      if (!inp.parentNode) return;
      inp.setAttribute("data-eye", "1");
      var w = document.createElement("div"); w.className = "pw-wrap";
      inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
      var b = document.createElement("button"); b.type = "button"; b.className = "pw-eye"; b.tabIndex = -1;
      b.setAttribute("aria-label", "إظهار/إخفاء كلمة السر"); b.innerHTML = EYE;
      b.onclick = function () { var show = inp.type === "password"; inp.type = show ? "text" : "password"; b.innerHTML = show ? EYEOFF : EYE; };
      w.appendChild(b);
    });
  }
  init();
  try { new MutationObserver(function () { init(); }).observe(document.body, { childList: true, subtree: true }); } catch (_) {}
})();

/* ===== نسيت كلمة السر ===== */
var RESET_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyozvDjaUTCD7-iPK9y-9v5jm04maJ3BViykmtmS7IjEw4sm57omgWspL1-1T33ZcgS/exec";
var fgToken = "", fgBusy = false;
function fgEl(id) { return document.getElementById(id); }
function fgErr(id, msg) { var e = fgEl(id); e.innerText = msg; e.style.display = msg ? "block" : "none"; }
function fgShow(id) { ["fgStep1", "fgStepCode", "fgStep2", "fgStep3"].forEach(function (s) { fgEl(s).style.display = s === id ? "block" : "none"; }); }
function openForgot() {
  ["fgEmail", "fgCode", "fgNew", "fgNew2"].forEach(function (i) { fgEl(i).value = ""; });
  ["fgErr1", "fgErrC", "fgErr2"].forEach(function (i) { fgErr(i, ""); });
  fgEl("fgPhone").value = fgEl("studentPhone").value || "";
  fgToken = ""; fgShow("fgStep1");
  fgEl("fgModal").style.display = "flex";
}
function closeForgot() { fgEl("fgModal").style.display = "none"; fgToken = ""; }
function fgDone() {
  var ph = fgEl("fgPhone").value;
  closeForgot();
  fgEl("studentPhone").value = ph; fgEl("studentPassword").value = "";
  try { fgEl("forgotWrap").style.display = "none"; fgEl("authError").style.display = "none"; } catch (_) {}
}
/* طلب واحد بدون إعادة محاولة، عشان ما يتبعتش أكتر من إيميل */
async function fgCall(data, btnId, errId, onOk) {
  if (fgBusy) return;
  var btn = fgEl(btnId), label = btn.innerText;
  fgBusy = true; btn.disabled = true; btn.innerText = "لحظات..."; fgErr(errId, "");
  try {
    data.phone = normalizePhone(fgEl("fgPhone").value);
    var r = await (await fetch(RESET_SCRIPT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) })).json();
    if (r.status === "success") onOk(r); else fgErr(errId, r.message || GENERIC_ERROR);
  } catch (_) { fgErr(errId, GENERIC_ERROR); }
  finally { fgBusy = false; btn.disabled = false; btn.innerText = label; }
}
function fgSend(e) {
  e.preventDefault();
  fgCall({ action: "send", email: fgEl("fgEmail").value.trim() }, "fgBtn1", "fgErr1", function () { fgShow("fgStepCode"); });
}
function fgCheck(e) {
  e.preventDefault();
  fgCall({ action: "verify", code: fgEl("fgCode").value.trim() }, "fgBtnC", "fgErrC", function (r) { fgToken = r.token; fgShow("fgStep2"); });
}
async function fgReset(e) {
  e.preventDefault();
  var p1 = fgEl("fgNew").value.trim();
  if (p1.length < 6) return fgErr("fgErr2", "كلمة السر يجب ألا تقل عن 6 أحرف.");
  if (p1 !== fgEl("fgNew2").value.trim()) return fgErr("fgErr2", "كلمتا السر غير متطابقتين");
  var h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("shafei-pw-v1:" + p1));
  var hashed = "c1:" + Array.from(new Uint8Array(h), function (x) { return x.toString(16).padStart(2, "0"); }).join("");
  fgCall({ action: "reset", token: fgToken, newPassword: hashed }, "fgBtn2", "fgErr2", function () { fgShow("fgStep3"); });
}
