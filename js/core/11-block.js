
// ===== نافذة الدخول (شاشة اختيار) + وضع الزائر + الجولة التعريفية + تسخين اتصال الفيديو =====
let pendingAfterAuth = null;
function updateGuestUI() { document.body.classList.toggle("is-guest", !currentStudent); }
function openAuth(after) {
  pendingAfterAuth = typeof after === "function" ? after : null;
  openAuthChoice();
  document.getElementById("authModal").style.display = "flex";
}
function openAuthChoice() {
  authTourStop();
  document.getElementById("modalTitle").innerText = "أهلاً بك في المنصة 👋";
  document.getElementById("authChoice").style.display = "block";
  document.getElementById("authForm").style.display = "none";
  document.getElementById("authError").style.display = "none";
}
function showAuthForm(reg) {
  document.getElementById("authChoice").style.display = "none";
  document.getElementById("authForm").style.display = "block";
  setAuthMode(reg);
}
function closeAuth() { authTourStop(); pendingAfterAuth = null; document.getElementById("authModal").style.display = "none"; }
function runPendingAfterAuth() { const f = pendingAfterAuth; pendingAfterAuth = null; if (f) { try { f(); } catch (e) { console.error(e); } } }
(function () {
  const m = document.getElementById("authModal");
  m.addEventListener("mousedown", (e) => { if (e.target === m && document.getElementById("authChoice").style.display !== "none") closeAuth(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && m.style.display !== "none" && document.getElementById("authChoice").style.display !== "none") closeAuth(); });
})();

// ---- الجولة التعريفية لنموذج إنشاء الحساب (بدون أي مكتبات) ----
const AUTH_TOUR_STEPS = [
  { sel: ".name-row", text: "هنا تكتب اسمك الثلاثي: الأول والتاني والتالت ✍️" },
  { sel: "#regParentPhone", text: "هنا تكتب رقم ولي أمرك 📱 (لازم يكون مختلف عن رقمك)" },
  { sel: "#regGovernorate", text: "هنا تختار محافظتك 📍" },
  { sel: "#regNationality", text: "هنا تقولنا هل إنت من مصر ولا لأ 🌍" },
  { sel: "#regGrade", text: "هنا تختار صفك الدراسي 🎓 وهيظهرلك كورسات صفك بس" },
  { sel: "#studentPhone", text: "هنا تكتب رقم موبايلك 📞 هو اللي هتدخل بيه كل مرة" },
  { sel: "#studentPassword", text: "هنا تكتب كلمة سر تكون حافظها كويس 🔑 (6 حروف أو أكتر)" },
  { sel: "#confirmPassword", text: "وهنا تكتبها تاني للتأكيد ✅" }
];
const AUTH_TOUR_SEEN = "shafeei_auth_tour_seen";
let tourIdx = -1, tourEl = null, tourTarget = null;
function authTourMaybeStart() { let seen = false; try { seen = localStorage.getItem(AUTH_TOUR_SEEN) === "1"; } catch (_) {} if (!seen) setTimeout(() => authTourStart(false), 450); }
function authTourStop() {
  if (tourTarget) { tourTarget.classList.remove("at-hl"); tourTarget = null; }
  if (tourEl) { tourEl.remove(); tourEl = null; }
  tourIdx = -1;
}
function authTourDone() { try { localStorage.setItem(AUTH_TOUR_SEEN, "1"); } catch (_) {} authTourStop(); }
function authTourStart() {
  if (!isRegisterMode) return;
  const m = document.getElementById("authModal");
  if (m.style.display === "none" || document.getElementById("authForm").style.display === "none") return;
  authTourStop();
  tourIdx = 0;
  tourEl = document.createElement("div");
  tourEl.id = "authTour"; tourEl.setAttribute("role", "dialog");
  tourEl.innerHTML = '<div class="at-step"></div><div class="at-text"></div><div class="at-btns"><button type="button" class="at-prev">السابق</button><button type="button" class="at-next">التالي</button><button type="button" class="at-skip">تخطي</button></div>';
  document.body.appendChild(tourEl);
  tourEl.querySelector(".at-next").onclick = () => { if (tourIdx >= AUTH_TOUR_STEPS.length - 1) authTourDone(); else { tourIdx++; authTourShow(); } };
  tourEl.querySelector(".at-prev").onclick = () => { if (tourIdx > 0) { tourIdx--; authTourShow(); } };
  tourEl.querySelector(".at-skip").onclick = authTourDone;
  authTourShow();
}
function authTourShow() {
  if (!tourEl) return;
  const st = AUTH_TOUR_STEPS[tourIdx];
  const el = st && document.querySelector("#authForm " + st.sel);
  if (!el) { authTourDone(); return; }
  if (tourTarget) tourTarget.classList.remove("at-hl");
  tourTarget = el.closest(".form-group") || el;
  tourTarget.classList.add("at-hl");
  tourEl.querySelector(".at-step").textContent = (tourIdx + 1) + " / " + AUTH_TOUR_STEPS.length;
  tourEl.querySelector(".at-text").textContent = st.text;
  tourEl.querySelector(".at-prev").style.display = tourIdx === 0 ? "none" : "";
  tourEl.querySelector(".at-next").textContent = tourIdx === AUTH_TOUR_STEPS.length - 1 ? "تمام ✔" : "التالي";
  try { tourTarget.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (_) {}
  authTourPlace();
  setTimeout(authTourPlace, 300);
}
function authTourPlace() {
  if (!tourEl || !tourTarget) return;
  if (!isRegisterMode || document.getElementById("authModal").style.display === "none") { authTourStop(); return; }
  const r = tourTarget.getBoundingClientRect(), tw = tourEl.offsetWidth, th = tourEl.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
  const below = r.bottom + th + 14 < vh || r.top - th - 14 < 0;
  let top = below ? r.bottom + 12 : r.top - th - 12;
  top = Math.max(8, Math.min(top, vh - th - 8));
  let left = r.left + r.width / 2 - tw / 2;
  left = Math.max(8, Math.min(left, vw - tw - 8));
  tourEl.style.top = top + "px"; tourEl.style.left = left + "px";
  tourEl.className = below ? "below" : "above";
  tourEl.style.setProperty("--ax", Math.max(18, Math.min(tw - 18, r.left + r.width / 2 - left)) + "px");
}
window.addEventListener("resize", authTourPlace);
(function () { const c = document.querySelector("#authModal .modal-content"); if (c) c.addEventListener("scroll", authTourPlace, { passive: true }); })();

// ---- تسخين الاتصال بسيرفرات الفيديو (اتصال فقط، بدون تحميل أي فيديو) لحظة فتح نافذة المحاضرة ----
(window.requestIdleCallback || function (f) { setTimeout(f, 2000); })(function () {
  try { if (navigator.onLine === false) return; const c = navigator.connection; if (c && c.saveData) return;
    pvWarm();
    const l = document.createElement("link"); l.rel = "preload"; l.as = "script"; l.href = "https://www.youtube.com/iframe_api"; document.head.appendChild(l);
    if (typeof loadPlyr === "function") loadPlyr(); } catch (_) {}
});
(function () { const f = () => document.documentElement.classList.toggle("is-offline", navigator.onLine === false); window.addEventListener("online", f); window.addEventListener("offline", f); f(); })();
function pvWarm() {
  if (window.__pvWarm) return; window.__pvWarm = 1;
  ["https://www.youtube-nocookie.com", "https://www.youtube.com", "https://s.ytimg.com", "https://i.ytimg.com", "https://cdn.plyr.io", "https://cdn.jsdelivr.net"].forEach((h) => {
    const l = document.createElement("link"); l.rel = "preconnect"; l.href = h; l.crossOrigin = ""; document.head.appendChild(l);
  });
}
