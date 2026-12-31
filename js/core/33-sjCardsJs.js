
(function () {
  // مسارات الصور: غيّرها لو رفعتها في مكان تاني (ممكن تحط رابط كامل)
  var IMG = {
    fiqhTab: "subj-fiqh.webp", tawheedTab: "subj-tawheed.webp", tafseerTab: "subj-tafseer.webp",
    osoolTab: "subj-hadith.webp", reviewTab: "subj-review.webp", quranQuizTab: "subj-quiz.webp"
  };
  // كروت مراجعة كل مادة تاخد صورة المادة نفسها
  var REV_IMG = { revTawheed: IMG.tawheedTab, revTafseer: IMG.tafseerTab, revHadith: IMG.osoolTab, revFiqh: IMG.fiqhTab };
  var MOVED = ["scheduleTab", "forumTab"]; // بتظهر في القائمة الجانبية مش في الشبكة

  function media(src, title, grad, icon, pill) {
    var p = pill ? '<span class="sj-pill">' + escapeHtml(pill) + "</span>" : "";
    if (src) return '<div class="sj-media"><img src="' + src + '" alt="' + escapeHtml(title) + '" loading="lazy" draggable="false">' + p + "</div>";
    return '<div class="sj-media sj-noimg" style="background:' + grad + '"><b>' + (icon || "") + " " + escapeHtml(title) + "</b>" + p + "</div>";
  }

  window.renderSubjectGrid = function () {
    var g = document.getElementById("subjectGrid"); if (!g) return;
    var list = SUBJECT_CARDS.filter(function (c) { return MOVED.indexOf(c.tab) < 0 && (!c.courses || c.courses.indexOf(currentCourse) >= 0); });
    g.innerHTML = list.map(function (c, i) {
      var ls = subjectLectures(c), total = ls.length, done = ls.filter(function (l) { return attendanceRecords[l.id]; }).length;
      var pct = total ? Math.round((done / total) * 100) : 0;
      var plain = c.forum || c.schedule || c.quiz;
      var pill = c.schedule ? "جدولك الأسبوعي" : c.quiz ? "10 أسئلة" : c.forum ? "نقاش مباشر" : total + " محاضرة";
      var prog = plain ? "" : '<div class="sj-prog"><span>أتممت ' + done + " من " + total + "</span><b>" + pct + '%</b></div><div class="sc-bar"><div class="sc-fill" style="width:' + pct + '%"></div></div>';
      return '<article class="subject-card sj-card" role="button" tabindex="0" style="animation-delay:' + (i * 60) + 'ms" onclick="openSubject(\'' + c.tab + '\')" onkeydown="if(event.key===\'Enter\')openSubject(\'' + c.tab + '\')">' +
        media(c.banner || IMG[c.tab], c.title, c.grad, c.icon, pill) +
        '<div class="sj-info"><div class="sj-teacher"><span>أ. أبو بكر الشافعي</span></div><h3 class="sj-title">' + escapeHtml(c.title) + '</h3><p class="sj-desc">' + escapeHtml(c.desc) + "</p>" + prog +
        '<button type="button" class="btn-submit btn-3d subject-enter">الدخول</button></div></article>';
    }).join("");
  };

  window.renderReviewCards = function () {
    var g = document.getElementById("revGrid"); if (!g) return;
    g.style.display = revOpen ? "none" : "";
    var h = document.querySelector("#reviewTab > .section-title"); if (h) h.style.display = revOpen ? "none" : "";
    g.innerHTML = revCardsFor().map(function (c, i) {
      var s = SUBJECTS.find(function (x) { return x.name === c.subj; }), ls = s ? visibleFor(s) : [];
      var total = ls.length, done = ls.filter(function (l) { return attendanceRecords[l.id]; }).length, pct = total ? Math.round((done / total) * 100) : 0;
      return '<article class="subject-card rev-card sj-card" role="button" tabindex="0" style="animation-delay:' + (i * 60) + 'ms" onclick="pickReview(\'' + c.id + '\')" onkeydown="if(event.key===\'Enter\')pickReview(\'' + c.id + '\')">' +
        media(REV_IMG[c.id], c.title, c.grad, "", total + " محاضرة") +
        '<div class="sj-info"><div class="sj-teacher"><span>أ. أبو بكر الشافعي</span></div><h3 class="sj-title">' + escapeHtml(c.title) + '</h3>' +
        '<div class="sj-prog"><span>أتممت ' + done + " من " + total + "</span><b>" + pct + '%</b></div><div class="sc-bar"><div class="sc-fill" style="width:' + pct + '%"></div></div>' +
        '<button type="button" class="btn-submit subject-enter">الدخول</button></div></article>';
    }).join("");
    document.querySelectorAll("#reviewTab .sub-content").forEach(function (e) { e.classList.toggle("active", e.id === revOpen); });
  };

  // لو الشبكة اترسمت قبل تحميل الموديول، ارسمها تاني بالشكل الجديد
  try { var sg = document.getElementById("subjectGrid"); if (sg && sg.children.length) renderSubjectGrid(); } catch (e) {}
  try { var rg = document.getElementById("revGrid"); if (rg && rg.children.length) renderReviewCards(); } catch (e) {}
})();
