
/* ===== المفضلة ===== */
const favKey = () => "favs_" + (currentStudent ? currentStudent.phone : "guest");
const favList = () => { try { return JSON.parse(localStorage.getItem(favKey()) || "[]"); } catch (_) { return []; } };
const favSave = (l) => { try { localStorage.setItem(favKey(), JSON.stringify(l)); } catch (_) {} };
function favSync() {
  const b = document.getElementById("lpFavBtn"); if (!b || !lpState) return;
  const on = favList().some((f) => f.id === lpState.id);
  b.innerHTML = on ? "❤️ <span>في المفضلة</span>" : "🤍 <span>إضافة إلى المفضلة</span>";
  b.setAttribute("aria-pressed", on);
}
function favToggle() {
  if (!lpState) return;
  const id = lpState.id, list = favList(), i = list.findIndex((f) => f.id === id);
  if (i >= 0) list.splice(i, 1);
  else { const l = lectureIndex[id] || {}; list.unshift({ id: id, title: l.title || "محاضرة", subject: l.subject || "", course: currentCourse }); }
  favSave(list); favSync();
}
function lxModal(id, title, closeText, onClose) {
  const old = document.getElementById(id); if (old) old.remove();
  const m = document.createElement("div"); m.id = id; m.className = "lx-back";
  m.innerHTML = '<div class="lx-box" role="dialog" aria-modal="true"><div class="lx-top"><b>' + title + '</b><button type="button" class="lx-btn">' + closeText + '</button></div><div class="lx-body"></div></div>';
  m.querySelector(".lx-btn").onclick = () => { m.remove(); if (onClose) onClose(); };
  document.body.appendChild(m);
  return m;
}
function favOpen() {
  const m = lxModal("favModal", "❤️ المحاضرات المفضلة", "إغلاق"), body = m.querySelector(".lx-body"), list = favList();
  if (!list.length) { body.innerHTML = '<p style="padding:16px 0">لسه مفيش محاضرات هنا. افتح أي محاضرة واضغط «إضافة إلى المفضلة».</p>'; return; }
  list.forEach((f) => {
    const row = document.createElement("div"); row.className = "lx-row";
    row.innerHTML = '<button type="button" class="lx-btn lx-open">▶ ' + escapeHtml(f.title) + (f.subject ? "<br><small>" + escapeHtml(f.subject) + "</small>" : "") + '</button><button type="button" class="lx-btn lx-del" aria-label="حذف من المفضلة">✕</button>';
    row.querySelector(".lx-open").onclick = () => { m.remove(); favPlay(f); };
    row.querySelector(".lx-del").onclick = () => { favSave(favList().filter((x) => x.id !== f.id)); favOpen(); };
    body.appendChild(row);
  });
}
async function favPlay(f) {
  if (!lectureIndex[f.id]) { alert("المحاضرة دي مش متاحة دلوقتي."); return; }
  if (currentCourse !== f.course) enterCourse(f.course);
  if (currentCourse !== f.course) return; // محتاج اشتراك في الكورس الأول
  if (SUBS_ON()) { await loadSubs(); if (subState(f.id).st === "expired") { alert("انتهى وقت مشاهدة المحاضرة دي."); return; } }
  openLectureById(f.id);
}

/* ===== واجهتني مشكلة ===== */
const LEC_HELP = [
  ["ظهرت رسالة «سجّل الدخول للتأكد أنك لست روبوت»", "سجّل دخول يوتيوب بحسابك في نفس المتصفح، وبعدين ارجع افتح المحاضرة."],
  ["مشغّل VPN أو برنامج تغيير IP", "اقفله خالص، وبعدين ارجع للمحاضرة."],
  ["النت ضعيف والمحاضرة بتقف وتحمّل", "استنى ثواني، أو بدّل بين الواي فاي وبيانات الموبايل، وقلّل الجودة من الترس لو ظاهر."],
  ["المحاضرة مش بتقلب بالعرض", "نزّل الشريط اللي فوق في الموبايل وفعّل «التدوير التلقائي»، وبعدين لف الموبايل واضغط زرار ملء الشاشة."],
  ["شاشة سودا أو الفيديو مش بيبدأ", "اضغط تشغيل، ولو لسه اقفل المحاضرة وافتحها تاني أو اعمل تحديث للصفحة."],
  ["مفيش صوت", "ارفع صوت الموبايل، واتأكد إن زرار الكتم في المشغل مش مقفول، وجرّب من غير السماعة أو البلوتوث."],
  ["فاتح المنصة من جوه فيسبوك أو واتساب أو تليجرام", "انسخ الرابط وافتحه في متصفح Chrome أو Safari."],
  ["خطأ 153 (خطأ في إعدادات مشغّل الفيديو)", "افتح المنصة من رابطها على الإنترنت، مش من ملف متحمّل على الجهاز."],
  ["المشغّل مش ظاهر أو الأزرار مش شغالة", "اقفل مانع الإعلانات، وحدّث المتصفح، وامسح ذاكرة التخزين المؤقت (Cache)."],
  ["لسه المشكلة موجودة", 'ابعت صورة للمشكلة على <a href="https://wa.me/201099442329" target="_blank" rel="noopener">الدعم الفني 01099442329</a>.']
];
function lecHelpOpen() {
  try { if (pvPlayerInstance) pvPlayerInstance.pause(); } catch (_) {}
  const m = lxModal("lecHelp", "حل مشاكل المحاضرات", "الرجوع للمحاضرة ←", lecRestart);
  m.querySelector(".lx-body").innerHTML = LEC_HELP.map((h) => "<h4>" + h[0] + "</h4><p>" + h[1] + "</p>").join("");
}
function lecRestart() {
  if (!lpState) return;
  const v = lpState.vids[lpState.idx]; if (!v || v.pub) return;
  let at = 0; try { at = pvPlayerInstance ? pvPlayerInstance.currentTime || 0 : 0; } catch (_) {}
  openProtectedPlayer(v.url, document.getElementById("pvLectureTitle").innerText);
  pvStartPlayback();
  if (at > 5) { // يكمّل من نفس المكان
    let n = 0; const iv = setInterval(() => {
      const p = pvPlayerInstance; if (++n > 60) return clearInterval(iv);
      if (p && p.playing && p.duration > at) { p.currentTime = at; clearInterval(iv); }
    }, 500);
  }
}
