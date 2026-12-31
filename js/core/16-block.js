
/* ===== صفحة المحاضرة: المحتويات تحت الفيديو ===== */
var lpCurId = null, lpPushed = false, lpIgnorePop = false;
function lpSubActive(id) { try { return !SUBS_ON() || subState(id).st === "active"; } catch (_) { return true; } }
function lpCardTap(ev, id) {
  if (ev && ev.target && ev.target.closest && ev.target.closest("button,a,input,select,textarea")) return;
  var card = document.getElementById("card-" + id); if (!card) return;
  if (card.classList.contains("lc-row")) { // الضغط على أي مكان في الكارت بيفتح ويطوي بس، مش بيشغّل المحاضرة
    var h = ev && ev.target && ev.target.closest && ev.target.closest(".lc-more"); if (!h) { var c = card.querySelector(".lc-chev"); if (c) c.click(); }
    return;
  }
  var list = card.querySelectorAll(".btn-open-lecture,.btn-subscribe");
  for (var i = 0; i < list.length; i++) {
    var b = list[i];
    if (b.disabled || /00838f/i.test(b.getAttribute("style") || "")) continue;
    b.click(); return;
  }
}
function lpProgress(id) {
  var el = document.getElementById("lpProg"); if (!el) return;
  try {
    var l = lectureIndex[id], s = SUBJECTS.find(function (x) { return x.name === l.subject; });
    var list = s ? visibleFor(s) : [], total = list.length;
    var idx = list.findIndex(function (x) { return x.id === id; }) + 1;
    var done = list.filter(function (x) { return attendanceRecords[x.id]; }).length;
    var pct = total ? Math.round(done / total * 100) : 0;
    el.innerHTML = total ? (idx + " / " + total + " &nbsp;|&nbsp; <b>" + pct + "%</b> مكتمل") : "";
  } catch (_) { el.innerHTML = ""; }
}
var lpState = null, lpLinkCache = {};
/* الصيغة المخزّنة: كل سطر = رابط، أو «عنوان :: رابط» — سطر لكل عنصر (فيديو/ملف/واجب) */
function lpParseItems(raw) {
  var out = [];
  String(raw || "").split(/\r?\n/).forEach(function (line) {
    line = line.trim(); if (!line) return;
    var m = /^(.*?)\s*::\s*(https?:\/\/\S+)\s*$/.exec(line);
    if (m) out.push({ title: m[1].trim(), url: m[2] });
    else if (/https?:\/\//i.test(line)) out.push({ title: "", url: line });
  });
  return out;
}
function lpSerialize(items) {
  return items.filter(function (i) { return i && i.url; }).map(function (i) { return i.title ? i.title.replace(/\s*::\s*/g, " ") + " :: " + i.url : i.url; }).join("\n");
}
function admItemRow(kind, it) {
  var ph = kind === "yt" ? "عنوان الفيديو (اختياري)" : kind === "pdf" ? "اسم الملف (اختياري)" : "اسم الواجب (اختياري)";
  return '<div class="adm-item-row"><input class="ai-title" maxlength="120" placeholder="' + ph + '" value="' + escapeHtml(it.title || "") + '">' +
    '<input class="ai-url" type="url" dir="ltr" placeholder="https://..." value="' + escapeHtml(it.url || "") + '">' +
    '<button type="button" class="adm-btn adm-del" onclick="this.parentNode.remove()" title="حذف">✕</button></div>';
}
function admItemsBox(kind, raw) {
  var items = lpParseItems(raw); if (!items.length) items = [{}];
  var label = kind === "yt" ? "🎬 الفيديوهات (يوتيوب أو درايف) — تقدر تضيف أكتر من فيديو:" : kind === "pdf" ? "📄 الملفات (روابط PDF) — تقدر تضيف أكتر من ملف:" : "📝 الواجبات (اختياري) — تقدر تضيف أكتر من واجب:";
  var add = kind === "yt" ? "➕ إضافة فيديو" : kind === "pdf" ? "➕ إضافة ملف" : "➕ إضافة واجب";
  return '<div class="form-group" id="admBox_' + kind + '"><label>' + label + '</label><div class="adm-items-list">' + items.map(function (i) { return admItemRow(kind, i); }).join("") +
    '</div><button type="button" class="adm-btn" style="background:#00838f" onclick="admItemAdd(\'' + kind + '\')">' + add + '</button></div>';
}
function admItemAdd(kind) {
  var l = document.querySelector("#admBox_" + kind + " .adm-items-list"); if (!l) return;
  l.insertAdjacentHTML("beforeend", admItemRow(kind, {}));
  var r = l.lastElementChild && l.lastElementChild.querySelector(".ai-url"); if (r) r.focus();
}
function admItemsCollect(kind) {
  var out = [];
  document.querySelectorAll("#admBox_" + kind + " .adm-item-row").forEach(function (row) {
    var u = row.querySelector(".ai-url").value.trim(); if (!u) return;
    out.push({ title: row.querySelector(".ai-title").value.trim(), url: u });
  });
  return out;
}
function lpRender(id) {
  var box = document.getElementById("lpContents"), l = lectureIndex[id];
  if (!box || !l) return;
  var done = function (k) { return !!attendanceRecords[k]; };
  var rows = [], doneN = 0;
  var add = function (html, ok) { rows.push(html); if (ok) doneN++; };
  var rowTag = function (cls, ico, icoCls, title, sub, status, ok, attrs, tag) {
    return '<' + tag + ' class="lp-row ' + cls + '" ' + attrs + '><span class="lp-ico ' + icoCls + '">' + ico + '</span>' +
      '<span class="lp-t">' + title + (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
      '<span class="lp-st ' + (ok ? 'ok' : '') + '">' + status + '</span></' + tag + '>';
  };
  var eid = escapeHtml(id);
  var files = lpParseItems(l.pdfLink);
  files.forEach(function (f, i) {
    var key = i ? "hw_pdf_" + id + "_" + i : "hw_pdf_" + id, ok = done(key);
    add(rowTag("", "📄", "pdf", escapeHtml(f.title || (files.length > 1 ? "ملف " + (i + 1) : "ملف المحاضرة")), "", ok ? "تم" : "", ok,
      'href="' + escapeHtml(safeUrl(f.url)) + '" target="_blank" rel="noopener noreferrer" data-pdf data-title="' + escapeHtml(f.title || (files.length > 1 ? "ملف " + (i + 1) : l.title || "ملف المحاضرة")) + '" onclick="markItemDone(\'' + escapeHtml(key) + '\')"', "a"), ok);
  });
  var vids = (lpState && lpState.id === id) ? lpState.vids : [], cur = lpState ? lpState.idx : 0;
  vids.forEach(function (v, i) {
    var ok = i === cur || (i === 0 ? done(id) : done("vid_" + id + "_" + i));
    var t = v.title || (vids.length > 1 ? "الفيديو " + (i + 1) : l.title);
    add(rowTag(i === cur ? "cur" : "", "🎬", "vid", escapeHtml(t), "", v.pub ? "يوتيوب ↗" : (ok ? "تم" : ""), ok, i === cur ? 'onclick="lpToTop()"' : 'onclick="lpPlayVideo(' + i + ')"', "div"), ok);
  });
  var hws = lpParseItems(l.homeworkLink);
  hws.forEach(function (h, i) {
    var arg = i ? id + "_" + i : id, ok = done("hw_" + arg);
    add(rowTag("", "📝", "hw", escapeHtml(h.title || (hws.length > 1 ? "الواجب " + (i + 1) : "الواجب")), "", ok ? "تم" : "", ok,
      'href="' + escapeHtml(safeUrl(h.url)) + '" target="_blank" rel="noopener noreferrer" onclick="markHomeworkDone(\'' + escapeHtml(arg) + '\')"', "a"), ok);
  });
  if (qzHasQuiz(l) && !isAdminUser()) {
    var r = quizResults[id], okQ = qzPassed(id), n = l.quiz.questions.length;
    var sub = r ? (okQ ? "" : "أعد الاختبار وحقّق " + quizPass + "% أو أكثر") : "اجتز الاختبار (" + quizPass + "% أو أكثر) لفتح المحاضرة التالية";
    add(rowTag("", "✅", "qz", "اختبار المحاضرة (" + n + " سؤال)", sub, okQ ? "تم" : (r ? Number(r.firstPercent) + "%" : ""), okQ,
      'onclick="openQuiz(\'' + eid + '\')"', "div"), okQ);
  }
  if (l.quizId && window.Exams && !isAdminUser()) { // ★ الامتحان الخارجي (Quiz ID)
    var er = Exams.resultFor ? Exams.resultFor(l.quizId) : null;
    add(rowTag("", "📝", "qz", "امتحان المحاضرة", er ? "نتيجتك: " + er.score + " / " + er.total + " (" + er.percent + "%)" : "ابدأ الامتحان وسلّم إجاباتك", er ? "تم" : "", !!er,
      'onclick="Exams.open(\'' + escapeHtml(l.quizId) + '\',\'' + eid + '\')"', "div"), !!er);
  }
  var timer = "";
  try { var S = subState(id); if (SUBS_ON() && S.st === "active") timer = '<div class="sub-timer" data-exp="' + S.until + '">⏳ ' + fmtDhms(S.left) + '</div>'; } catch (_) {}
  box.innerHTML = '<div class="lp-box-h"><span>محتويات المحاضرة — ' + escapeHtml(l.title) + '</span><small>' + doneN + ' / ' + rows.length + '</small></div>' + timer + rows.join("");
}
document.addEventListener("exams:updated", function () { try { if (lpCurId && lectureIndex[lpCurId] && document.getElementById("lpContents")) lpRender(lpCurId); } catch (_) {} });
function lpPlayVideo(i) { if (lpState) openLectureById(lpState.id, i); }
function lpToTop() { var s = document.getElementById("lpScroll"); if (s) s.scrollTo({ top: 0, behavior: "smooth" }); }
function lpPush() { try { if (!lpPushed) { history.pushState({ lp: 1 }, "", location.href); lpPushed = true; } } catch (_) {} }
function lpOpen(id, vids, vi) {
  lpCurId = id; lpState = { id: id, vids: vids || [], idx: vi || 0 }; lpRender(id); lpProgress(id); favSync();
  if (vi > 0) { try { markItemDone("vid_" + id + "_" + vi); } catch (_) {} }
  var s = document.getElementById("lpScroll"); if (s) s.scrollTop = 0;
  lpPush();
}
function lpBack() { if (lpPushed) { try { history.back(); return; } catch (_) {} } closeProtectedPlayer(); }
window.lpPopGuard = function () {
  if (lpIgnorePop) { lpIgnorePop = false; return true; }
  if (lpPushed) { lpPushed = false; if (document.getElementById("pvOverlay").classList.contains("active")) closeProtectedPlayer(); return true; }
  return false;
};
(function () {
  var _cpp = window.closeProtectedPlayer;
  window.closeProtectedPlayer = function () {
    _cpp.apply(this, arguments);
    lpCurId = null; lpState = null;
    if (lpPushed) { lpPushed = false; lpIgnorePop = true; try { history.back(); } catch (_) { lpIgnorePop = false; } }
  };
  var _ra = window.renderAll;
  window.renderAll = function () {
    var r = _ra.apply(this, arguments);
    try { if (lpCurId && document.getElementById("pvOverlay").classList.contains("active")) { lpRender(lpCurId); lpProgress(lpCurId); } } catch (_) {}
    return r;
  };
})();
