
/* ===== إدارة الكورسات والأقسام من لوحة التحكم (إضافة وتعديل وحذف) — لا تحذف أي ميزة قديمة ===== */
(function () {
  "use strict";
  var KEY = "shf_ccfg_v1";
  var cfg = { courses: [] };
  try { var c0 = JSON.parse(localStorage.getItem(KEY) || "null"); if (c0 && Array.isArray(c0.courses)) cfg = c0; } catch (_) {}

  // لقطة من الإعدادات الأصلية في الكود (نرجع لها دائماً، فلا يضيع شيء)
  var baseCourses = COURSES.slice(), baseMeta = {}, baseSections = {}, baseCover = Object.assign({}, COURSE_COVERS);
  baseCourses.forEach(function (c) { baseMeta[c.id] = { title: c.title, sub: c.sub, desc: c.desc, icon: c.icon, price: c.price, grades: (c.grades || []).slice() }; });
  Object.keys(COURSE_SECTIONS).forEach(function (k) { baseSections[k] = COURSE_SECTIONS[k].slice(); });
  var baseRev = REV_CARDS.slice(), baseCards = SUBJECT_CARDS.slice();
  var customObjs = {}, dynSubj = {};

  var entry = function (id) { return cfg.courses.filter(function (x) { return x.id === id; })[0]; };
  var uniq = function (a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); };
  function sectionsOf(id) {
    var o = entry(id) || {}, hide = o.hideSections || [], add = o.addSections || [];
    return uniq((baseSections[id] || []).filter(function (n) { return hide.indexOf(n) < 0; }).concat(add));
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  var PALETTE = ["#1a237e,#5c6bc0", "#004d40,#26a69a", "#880e4f,#d81b60", "#e65100,#ffa726", "#33691e,#7cb342", "#311b92,#7e57c2"];
  function ensureSubject(name) {
    if (SUBJECTS.some(function (x) { return x.name === name; })) return;
    var h = hash(name), wrap = "revDyn_" + h, cont = wrap + "Container";
    var tab = document.getElementById("reviewTab");
    if (tab && !document.getElementById(wrap)) {
      var d = document.createElement("div"); d.id = wrap; d.className = "sub-content";
      var i = document.createElement("div"); i.id = cont; d.appendChild(i); tab.appendChild(d);
    }
    SUBJECTS.push({ name: name, container: cont, manual: function () { return []; } });
    dynSubj[name] = { id: wrap, grad: "linear-gradient(135deg," + PALETTE[parseInt(h.slice(-2), 36) % PALETTE.length] + ")" };
  }
  function mkCustom(id) {
    var c = { id: id, price: "0 جنيه", grades: [], icon: "📘", title: "", sub: "", desc: "", free: true,
      isActive: function (u) { return !!u && (isEnrolled(id) || !!u.isAdmin); } };
    Object.defineProperty(c, "cover", { get: function () { return coverUrl(COURSE_COVERS[id]); } });
    if (STRICT_COURSES.indexOf(id) < 0) STRICT_COURSES.push(id);
    return c;
  }

  function apply() {
    var list = [];
    baseCourses.forEach(function (b) {
      var o = entry(b.id) || {}, m = baseMeta[b.id];
      if (o.hidden) return;
      ["title", "sub", "desc", "icon", "price"].forEach(function (k) { b[k] = o[k] || m[k]; });
      b.grades = (o.grades && o.grades.length) ? o.grades.slice() : m.grades.slice();
      if (o.cover) COURSE_COVERS[b.id] = o.cover; else if (baseCover[b.id]) COURSE_COVERS[b.id] = baseCover[b.id]; else delete COURSE_COVERS[b.id];
      list.push(b);
    });
    cfg.courses.forEach(function (o) {
      if (!o.custom || o.hidden) return;
      var c = customObjs[o.id] || (customObjs[o.id] = mkCustom(o.id));
      c.title = o.title || o.id; c.sub = o.sub || ""; c.desc = o.desc || ""; c.icon = o.icon || "📘"; c.price = o.price || "0 جنيه"; c.grades = (o.grades || []).slice();
      if (o.cover) COURSE_COVERS[o.id] = o.cover; else delete COURSE_COVERS[o.id];
      list.push(c);
    });
    COURSES.length = 0; list.forEach(function (c) { COURSES.push(c); });
    var ids = list.map(function (c) { return c.id; });

    Object.keys(COURSE_SECTIONS).forEach(function (k) { if (!baseSections[k]) delete COURSE_SECTIONS[k]; });
    ids.forEach(function (id) { COURSE_SECTIONS[id] = sectionsOf(id); });
    ids.forEach(function (id) { COURSE_SECTIONS[id].forEach(ensureSubject); });

    var revNames = {}; baseRev.forEach(function (b) { revNames[b.subj] = 1; }); Object.keys(dynSubj).forEach(function (n) { revNames[n] = 1; });
    // كروت أقسام المراجعات
    REV_CARDS.length = 0;
    baseRev.forEach(function (b) {
      var cids = ids.filter(function (id) { return (!b.courses || b.courses.indexOf(id) >= 0) && COURSE_SECTIONS[id].indexOf(b.subj) >= 0; });
      if (!cids.length) return;
      var cp = Object.assign({}, b);
      if (!b.courses && cids.length === ids.length) delete cp.courses; else cp.courses = cids;
      REV_CARDS.push(cp);
    });
    Object.keys(dynSubj).forEach(function (n) {
      var cids = ids.filter(function (id) { return COURSE_SECTIONS[id].indexOf(n) >= 0; });
      if (cids.length) REV_CARDS.push({ id: dynSubj[n].id, subj: n, title: n, grad: dynSubj[n].grad, courses: cids });
    });
    // كروت المواد داخل الكورس
    SUBJECT_CARDS.length = 0;
    baseCards.forEach(function (b) {
      var cs = (b.courses || ids).filter(function (id) { return ids.indexOf(id) >= 0; });
      if (!cs.length) return;
      var cp = Object.assign({}, b);
      if (b.tab === "reviewTab") {
        var subs = uniq([].concat.apply([], cs.map(function (id) { return COURSE_SECTIONS[id].filter(function (n) { return revNames[n]; }); })));
        if (!subs.length) return;
        cp.subjects = subs; cp.courses = cs;
      } else if (b.subjects && b.subjects.length && !b.quiz && !b.forum) {
        cs = cs.filter(function (id) { return b.subjects.some(function (n) { return COURSE_SECTIONS[id].indexOf(n) >= 0; }); });
        if (!cs.length) return;
        if (b.courses || cs.length !== ids.length) cp.courses = cs;
      } else if (b.courses) cp.courses = cs;
      SUBJECT_CARDS.push(cp);
    });
    cfg.courses.forEach(function (o) {
      if (!o.custom || o.hidden) return;
      var subs = COURSE_SECTIONS[o.id] || [];
      if (subs.length) SUBJECT_CARDS.push({ tab: "reviewTab", courses: [o.id], title: o.title || o.id, icon: o.icon || "📘", short: o.title || o.id, subjects: subs, banner: "", grad: "linear-gradient(135deg,#1b5e20,#2e7d32)", desc: o.desc || "محاضرات وملفات الكورس." });
    });
  }
  function refresh() { try { if (typeof renderAll === "function") renderAll(); } catch (e) { console.error("cfg-refresh", e); } }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (_) {} }

  try { apply(); } catch (e) { console.error("cfg-apply", e); }
  (async function load() {
    try {
      var r = await callScript(GOOGLE_SCRIPT_URL, { action: "coursesCfg" });
      if (r && r.type === "ok" && r.data && r.data.cfg) {
        var n = r.data.cfg; if (!Array.isArray(n.courses)) n = { courses: [] };
        if (JSON.stringify(n) !== JSON.stringify(cfg)) { cfg = n; store(); apply(); refresh(); }
      }
    } catch (e) { console.error("cfg-load", e); }
  })();

  async function save(next) {
    var r = await mAdmin({ action: "adminSetCoursesCfg", cfg: next });
    if (!r) return false;
    if (r.type !== "ok") { alert(admErrMsg(r)); return false; }
    cfg = (r.data && r.data.cfg && Array.isArray(r.data.cfg.courses)) ? r.data.cfg : next; store(); apply(); refresh(); return true;
  }
  var clone = function () { return JSON.parse(JSON.stringify(cfg)); };
  function entryIn(c, id, custom) { var o = c.courses.filter(function (x) { return x.id === id; })[0]; if (!o) { o = { id: id }; if (custom) o.custom = 1; c.courses.push(o); } return o; }

  /* ---------- شاشات اللوحة ---------- */
  var ib = function () { return adminBody(); };
  function metaOf(id) {
    var o = entry(id) || {}, m = baseMeta[id] || {};
    return { id: id, custom: !!o.custom, hidden: !!o.hidden, title: o.title || m.title || id, sub: o.sub || m.sub || "", desc: o.desc || m.desc || "", icon: o.icon || m.icon || "📘", price: o.price || m.price || "", cover: o.cover || baseCover[id] || "", grades: (o.grades && o.grades.length) ? o.grades : (m.grades || []) };
  }
  function allIds() { return uniq(Object.keys(baseMeta).concat(cfg.courses.filter(function (x) { return x.custom; }).map(function (x) { return x.id; }))); }

  window.shfCmGrade = function (g) {
    var rows = allIds().map(metaOf).filter(function (m) { return m.grades.indexOf(g) >= 0; }).map(function (m) {
      return '<div class="adm-row"><div><b>' + escapeHtml(m.icon + " " + m.title) + '</b>' + (m.hidden ? ' <span class="ann-badge expired">محذوف</span>' : '') + '<small>' + (m.custom ? "كورس مُضاف" : "كورس أساسي") + ' — ' + sectionsOf(m.id).length + ' قسم</small></div><div>' +
        (m.hidden ? '<button class="adm-btn adm-edit" onclick="shfCmRestore(\'' + m.id + '\',\'' + g + '\')">استعادة</button>' :
          '<button class="adm-btn adm-edit" onclick="shfCmEdit(\'' + m.id + '\',\'' + g + '\')">تعديل</button><button class="adm-btn adm-edit" onclick="shfCmSec(\'' + m.id + '\',\'' + g + '\')">الأقسام</button><button class="adm-btn adm-del" onclick="shfCmDel(\'' + m.id + '\',\'' + g + '\')">حذف</button>') + '</div></div>';
    }).join("") || '<p style="text-align:center;color:#666;padding:12px">لا توجد كورسات لهذا الصف.</p>';
    ib().innerHTML = '<h3 class="modal-title">🛠️ إدارة كورسات ' + escapeHtml(gradeLabel(g)) + '</h3>' + rows +
      '<button class="btn-submit" style="background:#2e7d32" onclick="shfCmEdit(null,\'' + g + '\')">➕ إضافة كورس جديد</button>' +
      '<button class="btn-submit" style="background:#757575" onclick="renderGradePanel(\'' + g + '\')">← رجوع</button>';
  };

  window.shfCmEdit = function (id, g) {
    var m = id ? metaOf(id) : { custom: true, title: "", sub: "", desc: "", icon: "📘", price: "0 جنيه", cover: "", grades: [g] };
    var gr = GRADES.map(function (x) { return '<label style="display:inline-block;margin:3px 8px"><input type="checkbox" class="cmG" value="' + x.id + '"' + (m.grades.indexOf(x.id) >= 0 ? " checked" : "") + '> ' + escapeHtml(x.label) + '</label>'; }).join("");
    var f = function (k, label, val, ph) { return '<div class="form-group"><label>' + label + '</label><input type="text" id="cm_' + k + '" value="' + escapeHtml(val) + '" placeholder="' + escapeHtml(ph || "") + '"></div>'; };
    ib().innerHTML = '<h3 class="modal-title">' + (id ? "✏️ تعديل الكورس" : "➕ كورس جديد") + '</h3>' +
      f("title", "اسم الكورس", m.title) + f("sub", "سطر فرعي (مثال: كورس مجاني)", m.sub) + f("desc", "وصف الكورس", m.desc) + f("icon", "أيقونة (إيموجي)", m.icon) + f("price", "السعر بالجنيه (0 = مجاني)", m.price) +
      f("cover", "رابط صورة الغلاف (درايف أو Cloudflare) — فاضي = أيقونة بدون صورة", m.cover, "https://...") +
      '<div class="form-group"><label>الصفوف اللي يظهر لها الكورس</label><div>' + gr + '</div></div>' +
      (id && !m.custom ? '' : '<small style="display:block;color:#555;margin-bottom:8px">الكورسات المُضافة مجانية (اشتراك بزر «اشترك مجاناً»). الكورس المدفوع بكود يتم في خطوة لاحقة.</small>') +
      '<button class="btn-submit" id="cmSaveBtn" onclick="shfCmSave(' + (id ? "'" + id + "'" : "null") + ',\'' + g + '\')">حفظ</button>' +
      '<button class="btn-submit" style="background:#757575" onclick="shfCmGrade(\'' + g + '\')">إلغاء</button>';
  };
  window.shfCmSave = async function (id, g) {
    var v = function (k) { return (document.getElementById("cm_" + k).value || "").trim(); };
    var gr = [].slice.call(document.querySelectorAll(".cmG:checked")).map(function (x) { return x.value; });
    if (v("title").length < 2) return alert("اكتب اسم الكورس.");
    if (!gr.length) return alert("اختر صفاً واحداً على الأقل.");
    if (v("cover") && !/^https:\/\//i.test(v("cover"))) return alert("رابط الصورة لازم يبدأ بـ https://");
    var c = clone(), custom = !id || !!(entry(id) && entry(id).custom);
    if (!id) id = "c" + Math.random().toString(36).slice(2, 8);
    var o = entryIn(c, id, custom);
    ["title", "sub", "desc", "icon", "price", "cover"].forEach(function (k) { o[k] = v(k); });
    o.grades = gr; if (custom) o.custom = 1;
    var b = document.getElementById("cmSaveBtn"); if (b) { b.disabled = true; b.textContent = "جاري الحفظ..."; }
    if (await save(c)) shfCmGrade(g); else if (b) { b.disabled = false; b.textContent = "حفظ"; }
  };
  window.shfCmDel = async function (id, g) {
    var m = metaOf(id);
    if (!confirm("حذف كورس «" + m.title + "»؟\nالمحاضرات المسجلة في الشيت لن تُحذف، ويمكنك استعادة الكورس لاحقاً.")) return;
    var c = clone(), o = entryIn(c, id, m.custom); o.hidden = 1;
    if (await save(c)) shfCmGrade(g);
  };
  window.shfCmRestore = async function (id, g) {
    var c = clone(), o = entryIn(c, id, metaOf(id).custom); delete o.hidden;
    if (await save(c)) shfCmGrade(g);
  };

  window.shfCmSec = function (id, g) {
    var m = metaOf(id), o = entry(id) || {}, hid = o.hideSections || [];
    var rows = sectionsOf(id).map(function (n, i) {
      return '<div class="adm-row"><div><b>📂 ' + escapeHtml(n) + '</b></div><div><button class="adm-btn adm-del" onclick="shfCmSecDel(\'' + id + '\',' + i + ',\'' + g + '\')">حذف</button></div></div>';
    }).join("") || '<p style="text-align:center;color:#666;padding:12px">لا توجد أقسام بعد.</p>';
    var restore = hid.map(function (n, i) { return '<button class="adm-btn adm-edit" onclick="shfCmSecBack(\'' + id + '\',' + i + ',\'' + g + '\')">استعادة: ' + escapeHtml(n) + '</button>'; }).join(" ");
    ib().innerHTML = '<h3 class="modal-title">📂 أقسام ' + escapeHtml(m.title) + '</h3>' + rows +
      (restore ? '<div style="margin:8px 0">' + restore + '</div>' : '') +
      '<div class="form-group"><label>إضافة قسم جديد (اسم المادة، مثال: مراجعة سيرة)</label><input type="text" id="cmNewSec" maxlength="40"></div>' +
      '<button class="btn-submit" style="background:#2e7d32" onclick="shfCmSecAdd(\'' + id + '\',\'' + g + '\')">➕ إضافة القسم</button>' +
      '<small style="display:block;color:#555;margin:6px 0">حذف القسم يخفيه فقط؛ محاضراته تفضل محفوظة في الشيت.</small>' +
      '<button class="btn-submit" style="background:#757575" onclick="shfCmGrade(\'' + g + '\')">← رجوع</button>';
  };
  window.shfCmSecAdd = async function (id, g) {
    var n = (document.getElementById("cmNewSec").value || "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
    if (n.length < 2 || n.length > 40) return alert("اسم القسم من 2 إلى 40 حرفاً.");
    if (sectionsOf(id).indexOf(n) >= 0) return alert("القسم موجود بالفعل.");
    var c = clone(), o = entryIn(c, id, metaOf(id).custom);
    if (o.hideSections && o.hideSections.indexOf(n) >= 0) o.hideSections = o.hideSections.filter(function (x) { return x !== n; });
    else if ((baseSections[id] || []).indexOf(n) < 0) o.addSections = (o.addSections || []).concat([n]);
    if (await save(c)) shfCmSec(id, g);
  };
  window.shfCmSecDel = async function (id, i, g) {
    var n = sectionsOf(id)[i]; if (!n || !confirm("حذف قسم «" + n + "» من الكورس؟")) return;
    var c = clone(), o = entryIn(c, id, metaOf(id).custom);
    if ((baseSections[id] || []).indexOf(n) >= 0) o.hideSections = uniq((o.hideSections || []).concat([n]));
    else o.addSections = (o.addSections || []).filter(function (x) { return x !== n; });
    if (await save(c)) shfCmSec(id, g);
  };
  window.shfCmSecBack = async function (id, i, g) {
    var o0 = entry(id) || {}, n = (o0.hideSections || [])[i]; if (!n) return;
    var c = clone(), o = entryIn(c, id, metaOf(id).custom); o.hideSections = o.hideSections.filter(function (x) { return x !== n; });
    if (await save(c)) shfCmSec(id, g);
  };

  /* ---------- أزرار داخل اللوحة الحالية (تُضاف بدون تغيير شيء قديم) ---------- */
  var oG = window.renderGradePanel;
  window.renderGradePanel = async function (g) {
    await oG.apply(this, arguments);
    var b = ib();
    if (b && admGrade === g && !admCourseId && !b.querySelector("#shfCmBtn")) b.insertAdjacentHTML("beforeend", '<button id="shfCmBtn" class="btn-submit" style="background:#4527a0" onclick="shfCmGrade(\'' + g + '\')">🛠️ إدارة الكورسات (إضافة / تعديل / حذف)</button>');
  };
  var oC = window.renderCoursePanel;
  window.renderCoursePanel = function (cid) {
    oC.apply(this, arguments);
    var b = ib(); if (!b || b.querySelector("#shfCmBtn2")) return;
    var g = admGrade || (metaOf(cid).grades[0] || "");
    b.insertAdjacentHTML("beforeend", '<button id="shfCmBtn2" class="btn-submit" style="background:#4527a0" onclick="shfCmSec(\'' + cid + '\',\'' + g + '\')">🛠️ إدارة أقسام الكورس (إضافة / حذف)</button><button class="btn-submit" style="background:#4527a0" onclick="shfCmEdit(\'' + cid + '\',\'' + g + '\')">✏️ تعديل بيانات الكورس</button>');
  };
})();
