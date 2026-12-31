
(function () {
  var T = function (s) {
    s = Math.round(s || 0); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + " س " : "") + (m ? m + " د " : "") + (h ? "" : x + " ث");
  };
  var lec = function (card) { return lectureIndex[card.id.replace(/^card-/, "")]; };
  function duration(l, w) {
    if (w && w.dur) return w.dur;
    var c = pvDurCache(), t = 0, v = lpParseItems(l.link);
    for (var i = 0; i < v.length; i++) { var d = c[extractYouTubeId(v[i].url)]; if (!d) return 0; t += d; }
    return t;
  }
  var opened = {};
  var pc = function (n) { return Math.round(Number(n) || 0) + "%"; };
  // بيانات كل صف: سطور التفاصيل + شريط النسبة (لو فيه)
  function info(l, row) {
    var ico = row.querySelector(".lp-ico"), kind = row.classList.contains("cx-watch") ? "video" : ico && ico.classList.contains("vid") ? "part" : ico && ico.classList.contains("hw") ? "hw" : ico && ico.classList.contains("qz") ? "qz" : "file";
    var t = row.querySelector(".lp-t") || row.querySelector("span"), name = t ? (t.firstChild ? t.firstChild.textContent : t.textContent).trim() : l.title;
    var lines = [["الوصف", name]], bar = null, done = !!row.querySelector(".lp-st.ok");
    if (kind === "video") {
      var w = window.shfWatch ? shfWatch(l.id) : null, d = duration(l, w);
      var all = w && w.done && (w.legacy || !w.watched), pct = all ? 100 : w && d ? Math.min(100, Math.round(w.watched / d * 100)) : 0;
      lines.push(["مدة الفيديو", d ? T(d) : "تظهر بعد أول تشغيل"]);
      if (w) lines.push(["عدد مرات المشاهدة", w.views], ["إجمالي وقت المشاهدة", T(w.total)], ["وقفت عند", w.last ? T(w.last) : "—"],
        ["الحالة", w.done ? "✅ سمعت المحاضرة" : w.watched ? "سمعت جزء منها" : "لسه ما سمعتهاش"]);
      else lines.push(["الحالة", "سجّل دخولك علشان نحسب مشاهدتك"]);
      if (pct) bar = [pct, "إجمالي ما سمعته من الفيديو " + pct + "%", "#f43f5e"];
    } else if (kind === "qz") {
      var q = qzHasQuiz(l) ? quizResults[l.id] : null;
      if (qzHasQuiz(l)) lines.push(["عدد الأسئلة", l.quiz.questions.length + " سؤال"], ["نسبة النجاح", quizPass + "%"]);
      if (q) {
        lines.push(["عدد محاولاتك", q.attempts || 1], ["أول نتيجة", pc(q.firstPercent)], ["أعلى نتيجة", pc(q.bestPercent)]);
        bar = [Math.round(q.bestPercent || 0), "أعلى نتيجة ليك " + pc(q.bestPercent), "#e8a50c"];
      } else {
        var sm = row.querySelector(".lp-t small");
        lines.push(["الحالة", sm && sm.textContent ? sm.textContent : done ? "✅ تم" : "لسه ما حلتوش"]);
      }
    } else if (kind !== "part") {
      lines.push(["النوع", kind === "hw" ? "واجب" : "ملف PDF"], ["الحالة", done ? "✅ فتحته قبل كده" : "لسه ما فتحتوش"]);
    } else {
      var v = lpParseItems(l.link).filter(function (x) { return x.title === name; })[0], sec = v && pvDurCache()[extractYouTubeId(v.url)];
      lines.push(["مدة الفيديو", sec ? T(sec) : "تظهر بعد أول تشغيل"]);
    }
    return { key: l.id + "|" + kind + "|" + name, lines: lines, bar: bar };
  }
  function fillPanel(panel, data) {
    panel.textContent = "";
    data.lines.forEach(function (r) {
      var p = document.createElement("div"), b = document.createElement("b"), v = document.createElement("span");
      b.textContent = r[0] + " :"; v.textContent = r[1]; p.append(b, v); panel.append(p);
    });
  }
  function addRow(l, row) {
    if (row.querySelector(".ld-chev")) return;
    var data = info(l, row), chev = document.createElement("span"), panel = document.createElement("div"), last = row;
    chev.className = "ld-chev"; chev.tabIndex = 0; chev.setAttribute("role", "button"); chev.setAttribute("aria-label", "تفاصيل"); chev.innerHTML = "<i></i>";
    panel.className = "ld-panel";
    var set = function (on) { opened[data.key] = on; panel.hidden = !on; chev.setAttribute("aria-expanded", String(on)); if (on) fillPanel(panel, info(l, row)); };
    var toggle = function (e) { e.preventDefault(); e.stopPropagation(); set(panel.hidden); };
    chev.addEventListener("click", toggle);
    chev.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") toggle(e); });
    row.append(chev);
    if (data.bar) {
      var bar = document.createElement("div"), fill = document.createElement("i"), txt = document.createElement("span");
      bar.className = "ld-bar"; fill.style.width = data.bar[0] + "%"; fill.style.background = data.bar[2]; txt.textContent = data.bar[1];
      bar.append(fill, txt); row.after(bar); row.classList.add("ld-hasbar"); last = bar;
    }
    panel.onclick = function (e) { e.stopPropagation(); };
    last.after(panel); set(!!opened[data.key]);
  }
  function enhance() {
    document.querySelectorAll(".lecture-card.lc-row").forEach(function (card) {
      var l = lec(card); if (!l) return;
      if (!card.querySelector(".ld-meta")) {
        var parts = [["فيديو", lpParseItems(l.link).length], ["ملف", lpParseItems(l.pdfLink).length], ["واجب", lpParseItems(l.homeworkLink).length], ["اختبار", qzHasQuiz(l) || l.quizId ? 1 : 0]];
        var meta = document.createElement("div"); meta.className = "ld-meta";
        parts.forEach(function (p) { if (p[1]) { var sp = document.createElement("span"); sp.textContent = p[1] + " " + p[0]; meta.append(sp); } });
        card.querySelector(".lecture-header").append(meta);
      }
      card.querySelectorAll(".cx-watch, .cx-contents .lp-row").forEach(function (row) { addRow(l, row); });
    });
  }
  var queued = false;
  new MutationObserver(function () { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; enhance(); }); } })
    .observe(document.body, { childList: true, subtree: true });
  enhance();
})();
