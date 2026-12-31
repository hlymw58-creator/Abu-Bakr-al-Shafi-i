
(function () {
  "use strict";
  var _orig = window.renderCourses, tab = null;
  var $ = function (id) { return document.getElementById(id); };
  var pro = function () { try { return typeof fxFlag === "function" ? fxFlag("proCourses") : true; } catch (_) { return true; } };
  function fmt(ts) { try { return new Date(ts).toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); } catch (_) { return ""; } }
  function stats(c) { // آخر تحديث وعدد المحاضرات المنشورة في الكورس (من نفس القائمة المدمجة اللي بتظهر جوه الكورس: اليدوي + الجدول)
    var best = 0, n = 0;
    try {
      var now = nowMs();
      Object.keys(lectureIndex || {}).forEach(function (id) {
        var l = lectureIndex[id];
        var inC = (l.courses && l.courses.length) ? l.courses.indexOf(c.id) >= 0 : STRICT_COURSES.indexOf(c.id) < 0;
        if (!inC) return;
        n++;
        var t = timeOf(l);
        if (t && t <= now && t > best) best = t;
      });
    } catch (_) {}
    return { t: best, n: n };
  }
  function card(c, i) {
    if (window.shfNorm) shfNorm(c);
    var on = !!c.isActive(currentStudent), st = stats(c), add = c.added ? Date.parse(c.added) : 0, id = c.id;
    var enter = "enterCourse('" + id + "')", long = String(c.desc || "").length > 90;
    var main = on ? '<button type="button" class="pc-btn" onclick="' + enter + '">الدخول للكورس</button>'
      : c.free ? '<button type="button" class="pc-btn free" onclick="openFreeSub(\'' + id + '\')">اشترك مجاناً</button>'
      : '<button type="button" class="pc-btn sec" onclick="' + enter + '">عرض التفاصيل</button><button type="button" class="pc-btn pay" onclick="shfCart.add(\'' + id + '\')">إضافة إلى السلة</button>';
    var meta = (st.t ? '<div>آخر تحديث: ' + fmt(st.t) + '</div>' : '') + (add ? '<div>أُضيف: ' + fmt(add) + '</div>' : '') + (st.n ? '<div>' + st.n + ' محاضرة منشورة</div>' : '');
    return '<article class="pc-card' + (on ? " on" : "") + '" style="--d:' + (i * 0.06).toFixed(2) + 's">' +
      '<div class="pc-cover">' + escapeHtml(c.icon) + (c.cover ? '<img src="' + escapeHtml(c.cover) + '" alt="" loading="lazy" onerror="this.remove()">' : "") + (on ? '<span class="pc-tag">مشترك</span>' : "") + '</div>' +
      '<div class="pc-body"><h3>' + escapeHtml(c.title) + '</h3><hr><div class="pc-desc' + (long ? ' clamp' : '') + '">' + escapeHtml(c.desc) + '</div>' + (long ? '<button type="button" class="pc-more" onclick="togglePcDesc(this)">للمزيد اضغط هنا ▾</button>' : "") +
      (meta ? '<div class="pc-meta">' + meta + '</div>' : "") +
      '<div class="pc-foot">' + (on ? "" : '<span class="pc-price">' + (c.free ? "مجاني" : escapeHtml(c.price || "")) + '</span>') + '<div class="pc-btns">' + main + '</div></div></div></article>';
  }
  window.togglePcDesc = function (b) {
    var d = b.previousElementSibling; if (!d) return;
    var open = d.classList.toggle("clamp") === false;
    b.textContent = open ? "عرض أقل ▴" : "للمزيد اضغط هنا ▾";
  };
  window.renderCourses = function () {
    var g = $("coursesGrid"); if (!g) return;
    var title = $("coursesTitle"), hero = $("heroSec");
    if (title) title.style.display = "none";
    if (homeGrade && gradeLocked() && homeGrade !== viewGrade()) homeGrade = null;
    if (hero) hero.style.display = homeGrade ? "none" : "";
    if (!homeGrade) { g.innerHTML = gradeCardsHTML(); return; }
    var list = COURSES.filter(function (c) { return !c.grades || c.grades.indexOf(homeGrade) >= 0; });
    var mine = list.filter(function (c) { return c.isActive(currentStudent); });
    var other = list.filter(function (c) { return mine.indexOf(c) < 0; });
    var part = function (head, items, start) { return items.length ? '<h2 class="pc-head">' + head + '</h2>' + items.map(function (c, i) { return card(c, start + i); }).join("") : ""; };
    g.innerHTML = '<div class="gr-top"><button type="button" class="pc-btn sec" onclick="openGrade(null)">→ كل الصفوف</button><h2>' + gradeLabel(homeGrade) + '</h2></div>' +
      (list.length ? part('كورسات <b>مشترك فيها</b>', mine, 0) + part('كورسات <b>غير مشترك فيها</b>', other, mine.length)
        : '<div class="pc-empty">لا توجد كورسات لهذا الصف حالياً، وستُضاف قريباً إن شاء الله</div>');
  };
  try { if (typeof view !== "undefined" && view === "courses") renderCourses(); } catch (_) {}
})();
