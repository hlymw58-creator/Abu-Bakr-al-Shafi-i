
(function () {
  const TABS = { mine: "كورساتي", all: "جميع الكورسات", new: "كورساتنا المُقترحة" };
  const BOOK = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 6C10 4 6 4 3 5v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1zM12 6v14"/></svg>';
  let tab = null; // null = الافتراضي | "home" = الصفحة الرئيسية
  const student = () => !!currentStudent && !currentStudent.isAdmin;
  const gradeList = () => COURSES.filter((c) => !c.grades || c.grades.includes(viewGrade()));
  const member = () => student() || (!!currentStudent && !!tab && tab !== "home"); // المشرف يدخل كورساته لما يطلبها
  const mine = () => (member() ? gradeList().filter((c) => c.isActive(currentStudent)) : []);
  const active = () => (!member() ? "home" : tab || "mine");

  // تاريخ نزول الكورس = أول محاضرة نزلت فيه (الكورس اللي لسه من غير محاضرات يعتبر الأحدث)
  function startedAt(c) {
    let first = Infinity;
    (sheetLectures || []).forEach((l) => { if (l.courses && l.courses.includes(c.id)) first = Math.min(first, Date.parse(l.releaseAt) || Infinity); });
    return first === Infinity ? 8640000000000000 : first;
  }

  function el(tag, cls, text) { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; }
  function open(t) { tab = t; openGrade(t === "home" ? null : viewGrade()); }

  function menu(cur) {
    const m = document.createElement("nav");
    m.id = "shfMenu"; m.setAttribute("aria-label", "الكورسات");
    m.innerHTML = '<div class="m-h">' + BOOK + "<span>الكورسات</span></div>";
    Object.keys(TABS).forEach((t) => {
      const b = el("button", "", TABS[t]); b.type = "button";
      b.setAttribute("aria-pressed", String(t === cur));
      b.onclick = () => open(t);
      m.appendChild(b);
    });
    return m;
  }

  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const open_ = (c) => (sheetLectures || []).filter((l) => lecInCourse(l, c.id) && !(Date.parse(l.releaseAt) > Date.now()));
  const prog = (id) => (window.TRK && TRK.progress ? TRK.progress(id) : { done: false, pct: 0 });

  function stat(title, sub, value) {
    const d = el("div", "pg-stat", "");
    const ic = title === "الدروس" ? ["g", "M12 6C10 4 6 4 3 5v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1zM12 6v14"] : title === "الاختبارات" ? ["a", "M9 4h6v3H9zM9 5H5v16h14V5h-4M8 14l3 3 5-6"] : ["t", "M3 5h18v14H3zM10 9l5 3-5 3z"];
    d.innerHTML = '<span class="pg-ico ' + ic[0] + '" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="' + ic[1] + '"/></svg></span><div class="pg-txt"><b>' + title + "</b><small>" + sub + '</small></div><strong class="pg-num">' + value + '%</strong><div class="pg-mini" role="progressbar" aria-label="' + title + '" aria-valuenow="' + value + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + value + '%"></i></div>';
    return d;
  }
  function progress(g, my) {
    const all = new Map();
    const cards = my.map((x) => {
      const lecs = open_(x.c);
      lecs.forEach((l) => all.set(l.id, l));
      const done = lecs.filter((l) => prog(l.id).done).length, v = pct(done, lecs.length);
      const line = el("div", "pg-prog", "");
      line.innerHTML = '<div class="pg-line"><span>تقدمك (' + done + " من " + lecs.length + ")</span><b>" + v + '%</b></div><div class="pg-bar"><i style="width:' + v + '%"></i></div>';
      const foot = x.node.querySelector(".pc-foot"), btn = x.node.querySelector(".pc-btns .pc-btn");
      if (foot) foot.before(line);
      if (btn) btn.innerHTML = '<span aria-hidden="true">▶</span><span>كمّل التعلم</span>';
      return x.node;
    });
    const lecs = Array.from(all.values());
    const done = lecs.filter((l) => prog(l.id).done).length;
    const vids = lecs.filter((l) => l.link), seen = vids.filter((l) => prog(l.id).pct > 0).length;
    const avg = vids.length ? Math.round(vids.reduce((n, l) => n + prog(l.id).pct, 0) / vids.length) : 0;
    const quizzes = lecs.filter((l) => l.quiz && l.quiz.questions && l.quiz.questions.length);
    const solved = quizzes.filter((l) => quizResults[l.id]);
    const score = solved.length ? Math.round(solved.reduce((n, l) => n + (Number(quizResults[l.id].firstPercent) || 0), 0) / solved.length) : 0;
    const box = el("div", "", ""); box.id = "shfProg";
    box.append(
      stat("الدروس", "مكتمل " + done + " من " + lecs.length, pct(done, lecs.length)),
      stat("الاختبارات", "محلول " + solved.length + " من " + quizzes.length + " • متوسط الدرجات", score),
      stat("الفيديوهات", "بدأت " + seen + " من " + vids.length + " • نسبة المشاهدة", avg));
    g.append(box, ...cards);
  }

  const render = window.renderCourses;
  window.renderCourses = function () {
    const cur = active(), inside = cur !== "home";
    const changed = document.body.classList.contains("shf-mine") !== inside;
    document.body.classList.toggle("shf-mine", inside);
    if (changed) requestAnimationFrame(() => window.dispatchEvent(new Event("resize"))); // يظبط الصورة والهيدر
    if (inside) homeGrade = viewGrade();
    render.apply(this, arguments);
    const g = document.getElementById("coursesGrid");
    if (!g || !(student() || currentStudent)) return;
    if (!inside) { g.prepend(menu(cur)); return; }

    // الكروت مترتبة: المشترك فيها الأول ثم الباقي
    const list = gradeList(), my = list.filter((c) => c.isActive(currentStudent));
    const order = my.concat(list.filter((c) => !my.includes(c)));
    const cards = Array.from(g.children).filter((n) => !n.matches(".gr-top,.pc-head,.pc-empty"));
    let show = order.map((c, i) => ({ c: c, node: cards[i] })).filter((x) => x.node);
    if (cur === "mine") show = show.filter((x) => my.includes(x.c));
    if (cur === "new") show = show.sort((a, b) => startedAt(b.c) - startedAt(a.c)).slice(0, 3);

    g.textContent = "";
    g.appendChild(menu(cur));
    if (cur === "mine") { if (show.length) progress(g, show); }
    else show.forEach((x) => g.appendChild(x.node));
    if (!show.length) g.appendChild(el("p", "shf-note", cur === "mine" ? "لسه ما اشتركتش في كورسات. افتح «جميع الكورسات» واختار اللي يناسبك." : "لا توجد كورسات لصفك حالياً."));
    const back = el("button", "pc-btn sec", "🏠 الصفحة الرئيسية"); back.id = "shfMore"; back.type = "button";
    back.onclick = () => open("home");
    g.appendChild(back);
  };
  window.shfNavMine = () => { tab = "mine"; home.apply(window); if (view === "courses") window.renderCourses(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  window.shfNavHome = () => { tab = "home"; home.apply(window); if (view === "courses") window.renderCourses(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  // اسم المنصة يرجّع الطالب على الوضع الافتراضي
  const home = window.goHome;
  window.goHome = function () { tab = null; return home.apply(this, arguments); };

  // الطالب المسجل يلاقي كورساته على طول، من غير الصورة الكبيرة
  let was = false;
  setInterval(() => {
    const now = student();
    document.body.classList.toggle("shf-student", now);
      document.body.classList.toggle("shf-logged", !!currentStudent);
    if (!currentStudent) tab = null;
    if (now === was) return;
    was = now;
    if (view === "courses") window.renderCourses();
    window.dispatchEvent(new Event("resize")); // يظبط الهيدر بعد إخفاء الصورة
  }, 300);

  if (view === "courses") window.renderCourses();
})();
