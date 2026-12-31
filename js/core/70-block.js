
(function () {
  // صورة ووصف كل قسم: ضيف هنا رابط الصورة والنص. المفتاح = الكورس:القسم
  var SECTION_INFO = {
    "final:revTawheed": { cover: "", desc: "" },
    "final:revTafseer": { cover: "", desc: "" }
  };
  var main = document.getElementById("mainContainer");
  var bar = main && main.querySelector(".course-bar");
  if (!bar) return;
  var old = document.getElementById("chHero"); if (old) old.remove();
  var hero = document.createElement("section");
  hero.id = "chHero"; hero.hidden = true;
  hero.innerHTML = '<div class="ch-load" role="status"><i></i><span>يتم الآن تحميل بيانات الكورس…</span></div><div class="ch-box"><div class="ch-info"><div class="ch-chips"></div><h2></h2><div class="ch-about"></div><div class="ch-dates"></div></div></div><div class="ch-row"><div class="ch-main"><img class="ch-wide" alt="" hidden><div class="ch-desc"><h3></h3><p></p></div></div><aside class="ch-side"><div class="ch-cover"></div><button type="button" class="ch-sub"></button><dl class="ch-meta"></dl></aside></div>';
  bar.after(hero);
  var key = "", timer = 0;

  function section() {
    var course = COURSES.find(function (c) { return c.id === currentCourse; });
    if (!course || !currentSubjectTab) return null;
    if (currentSubjectTab === "reviewTab") {
      var r = REV_CARDS.find(function (x) { return x.id === revOpen; });
      if (!r) return null;
      var s = SUBJECTS.find(function (x) { return x.name === r.subj; });
      return { id: r.id, title: r.title, desc: "محاضرات " + r.title + " ضمن " + course.title, banner: "", list: s ? visibleFor(s) : [], course: course };
    }
    var c = SUBJECT_CARDS.find(function (x) { return x.tab === currentSubjectTab && (!x.courses || x.courses.includes(currentCourse)); });
    if (!c || !(c.subjects || []).length) return null;
    return { id: c.tab, title: c.title, desc: c.desc, banner: c.banner, list: subjectLectures(c), course: course };
  }

  function fill(x) {
    var n = { vid: 0, exam: 0, hw: 0, pdf: 0 };
    x.list.forEach(function (l) {
      n.vid += lpParseItems(l.link).length;
      n.hw += lpParseItems(l.homeworkLink).length;
      n.pdf += lpParseItems(l.pdfLink).length;
      if (qzHasQuiz(l) || l.quizId) n.exam++;
    });
    hero.querySelector(".ch-chips").innerHTML = [["فيديوهات", n.vid, "#22c3e6", "M8 5v14l11-7z"], ["امتحانات", n.exam, "#f43f5e", "M5 3h14v18H5zM8 8h8v2H8zm0 5h8v2H8z"], ["واجبات", n.hw, "#3b82f6", "M4 17l11-11 3 3L7 20H4z"], ["ملفات", n.pdf, "#22c3e6", "M6 2h9l5 5v15H6z"]]
      .map(function (c) { return '<div class="ch-chip" style="--c:' + c[2] + '"><b>+ ' + c[1] + ' <svg viewBox="0 0 24 24"><path d="' + c[3] + '"/></svg></b><span>' + c[0] + "</span></div>"; }).join("");
    var info = SECTION_INFO[x.course.id + ":" + x.id] || {};
    hero.querySelector("h2").textContent = x.title + " — " + x.course.title;
    var lines = [];
    if (x.list.length) {
      lines.push("● محتوى القسم خلال " + x.list.length + " محاضرة:");
      x.list.forEach(function (l) { lines.push("▪ " + l.title); });
    }
    if (info.desc) lines = [info.desc]; // وصفك الخاص (لو كتبته) بيظهر زي ما هو
    else {
      lines.push("", "🟧 اللي هتلاقيه في القسم:", "▪ فيديوهات شرح تشوفها وتراجعها في أي وقت ♡", "▪ ملفات PDF وواجبات مع المحاضرات ♡");
      if (x.list.some(qzHasQuiz)) lines.push("▪ اختبار على المحاضرة (لازم تجيب 30% أو أكتر عشان اللي بعدها تفتح) ♡");
      lines.push("", "⚠️ ملحوظة:", "▪ الدعم الفني وواتساب المستر معاك لأي مشكلة أو استفسار ♡", "▪ تابع الصفحات الرسمية وجروب صفك عشان يوصلك كل جديد ♡", "", "بسم الله نبدأ، ونسأل الله التوفيق والسداد ❤️", "ولا تنسوا ذكر الله والصلاة على النبي ﷺ ❤️");
    }
    hero.querySelectorAll(".ch-desc p").forEach(function (el) { el.textContent = lines.join("\n"); });
    // التواريخ بتظهر بس لو كتبتها في SECTION_INFO (created / updated)
    var dates = hero.querySelector(".ch-dates"); dates.textContent = "";
    [["تاريخ إنشاء القسم: ", info.created], ["آخر تحديث: ", info.updated]].forEach(function (d) {
      if (!d[1]) return;
      var sp = document.createElement("span"); sp.textContent = d[0] + d[1]; dates.append(sp);
    });
    // وصف القسم في الجزء الأخضر: لو كتبت desc في SECTION_INFO هيظهر بدل ده
    var about = [["توحيد", "هنفهم العقيدة خطوة بخطوة بأسلوب مبسط، ونعرف الدليل على كل مسألة، علشان تحفظ وإنت فاهم."],
      ["تفسير", "هنعيش مع الآيات: معاني الكلمات، وشرح الآية، وأهم ما يستفاد منها، بلغة سهلة."],
      ["فقه", "هنشرح الأحكام بأمثلة من حياتك، علشان تعرف الحكم وسببه وتقدر تطبقه."],
      ["حديث", "هنقرأ الحديث ونفهم ألفاظه ومعناه، ونطلع منه الفوائد، فيسهل عليك حفظه."],
      ["سيرة", "هنمشي مع سيرة النبي ﷺ حدث بحدث، ونتعلم من كل موقف درس."],
      ["تاريخ", "هنرتب الأحداث والشخصيات بشكل واضح، علشان تربط بينها ومتتلخبطش."]]
      .filter(function (a) { return x.title.indexOf(a[0]) > -1; })[0];
    hero.querySelector(".ch-about").textContent = info.desc || [about ? about[1] : (x.desc || ""),
      "في " + x.course.title + " هتلاقي محاضرات القسم مرتبة ورا بعضها تحت، ذاكرها بالترتيب وراجعها في أي وقت."].join("\n");
    hero.querySelector(".ch-desc h3").textContent = "محتوى " + x.title;
    var sub = hero.querySelector(".ch-sub"), on = isSubscribed();
    sub.textContent = on ? "أنت مشترك بهذا الكورس!" : "اشترك الآن";
    sub.disabled = on; sub.onclick = function () { requireSubscription(); };
    var q = x.list.reduce(function (t, l) { return t + (qzHasQuiz(l) ? l.quiz.questions.length : 0); }, 0);
    hero.querySelector(".ch-meta").innerHTML = [["المحتوى", x.list.length, "محاضرة"], ["إجمالي الأسئلة", q, "سؤال"]]
      .map(function (r) { return r[1] ? "<div><dt>" + r[0] + "</dt><dd>+ " + r[1] + " " + r[2] + "</dd></div>" : ""; }).join("");
    var box = hero.querySelector(".ch-cover"), url = (coverUrl(info.cover) || x.banner || x.course.cover || "").replace(/=w720-rw$/, "=w2000");
    var wide = hero.querySelector(".ch-wide");
    wide.onload = function () { wide.hidden = false; };
    wide.onerror = function () { wide.hidden = true; };
    if (wide.getAttribute("src") !== url) { wide.hidden = true; if (url) wide.src = url; else wide.removeAttribute("src"); }
    var sig = url + "|" + x.title;
    if (box.dataset.sig === sig) return;
    box.dataset.sig = sig; box.innerHTML = "";
    if (url) {
      var img = document.createElement("img"); img.alt = x.title; img.src = url;
      img.onerror = function () { img.remove(); };
      var name = document.createElement("strong"); name.textContent = x.title;
      var tag = document.createElement("em"); tag.textContent = x.title;
      box.append(name, img, tag);
    } else {
      var t = document.createElement("strong"); t.textContent = x.title; box.append(t);
    }
  }

  function done() { hero.classList.remove("loading"); main.classList.remove("ch-wait"); }
  function sync() {
    var x = section();
    var k = x ? currentCourse + ":" + x.id : "";
    main.classList.toggle("ch-section", !!x);
    hero.hidden = !x;
    if (!x) { key = ""; clearTimeout(timer); done(); return; }
    if (k === key) { if (!hero.classList.contains("loading")) fill(x); return; }
    key = k; clearTimeout(timer);
    hero.classList.add("loading"); main.classList.add("ch-wait");
    timer = setTimeout(function () { var y = section(); if (y) try { fill(y); } catch (e) { console.error(e); hero.hidden = true; } done(); }, 700);
  }
  ["showSubjectGrid", "openSubject", "renderReviewCards", "renderAll"].forEach(function (name) {
    var f = window[name];
    window[name] = function () { var r = f.apply(this, arguments); setTimeout(sync, 0); return r; };
  });
})();
