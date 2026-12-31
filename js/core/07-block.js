
/* ===== أنيميشن المنصة: انقطاع النت + حالات الفراغ (مكتبة hairline) + ضغطات الأزرار ===== */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HL = null, loading = null;
  function loadHL() { // تحميل مرة واحدة والنت شغال؛ بعدها تفضل الأشكال متاحة حتى لو النت قطع
    if (HL) return Promise.resolve(HL);
    if (!loading) loading = import("https://esm.sh/@lucasmarkes/hairline").then(function (m) { return (HL = m); }).catch(function () { loading = null; return null; });
    return loading;
  }
  function mount(host, name, opts) {
    return loadHL().then(function (m) {
      if (!m || !m[name] || !host.isConnected) return null;
      try { return m[name](host, Object.assign({ play: true, intensity: 0.6 }, opts || {})); } catch (e) { return null; }
    });
  }
  (window.requestIdleCallback || function (f) { setTimeout(f, 2500); })(function () { if (navigator.onLine !== false) loadHL(); });

  /* ---- انقطاع الإنترنت ---- */
  var bar = document.createElement("div"); bar.className = "hl-bar"; document.body.appendChild(bar);
  var back = document.createElement("div"); back.className = "hl-back";
  back.innerHTML = '<div class="hl-box" role="dialog" aria-live="polite"><div class="hl-fig" id="hlOffFig"></div><h3>انقطع الاتصال بالإنترنت</h3><p>تأكد من الواي فاي أو بيانات الموبايل. تقدمك محفوظ، وهيتزامن لوحده أول ما النت يرجع.</p><button type="button" class="btn-submit" id="hlOffBtn">حسناً</button></div>';
  document.body.appendChild(back);
  var figHost = back.querySelector("#hlOffFig"), figCtl = null, barT = null;
  var FALLBACK = '<div class="hl-fb">🔌</div>';
  function showOffline() {
    clearTimeout(barT); bar.className = "hl-bar show"; bar.textContent = "لا يوجد اتصال بالإنترنت";
    back.classList.add("show");
    if (!figCtl) {
      figHost.innerHTML = FALLBACK;
      if (HL && HL.plug) { figHost.innerHTML = ""; mount(figHost, "plug", { label: "فيش كهرباء مفصول", intensity: 0.8 }).then(function (c) { figCtl = c; if (!c) figHost.innerHTML = FALLBACK; }); }
    }
  }
  function showOnline() {
    back.classList.remove("show");
    bar.className = "hl-bar ok show"; bar.textContent = "رجع الاتصال ✅ جاري مزامنة تقدمك";
    barT = setTimeout(function () { bar.className = "hl-bar ok"; }, 2600);
    try { window.dispatchEvent(new Event("focus")); } catch (e) {}
    loadHL();
  }
  back.querySelector("#hlOffBtn").onclick = function () { back.classList.remove("show"); };
  window.addEventListener("offline", showOffline);
  window.addEventListener("online", showOnline);
  if (navigator.onLine === false) setTimeout(showOffline, 600);

  /* ---- حالة الفراغ: حاوية محاضرات من غير محتوى ---- */
  var IDS = ["tawheedContainer", "tafseerContainer", "fiqhContainer", "osoolContainer", "revTawheedContainer", "revTafseerContainer", "revHadithContainer", "revFiqhContainer", "revHistoryContainer", "revLogicContainer"];
  var ctl = new WeakMap(), busy = false;
  function check(c) {
    var e = c.querySelector(":scope > .hl-empty"), others = Array.prototype.filter.call(c.children, function (x) { return !x.classList.contains("hl-empty"); });
    if (others.length && e) { var o = ctl.get(e); if (o && o.destroy) o.destroy(); e.remove(); return; }
    if (!others.length && !e && !c.textContent.trim()) {
      e = document.createElement("div"); e.className = "hl-empty";
      e.innerHTML = '<div class="hl-fig"><div class="hl-fb" style="font-size:48px">📭</div></div><h4>لا توجد محاضرات هنا بعد</h4><p>هتظهر هنا أول ما تنزل، ونبلغك.</p>';
      c.appendChild(e);
      var host = e.querySelector(".hl-fig");
      loadHL().then(function (m) {
        if (!m || !m.sieve || !e.isConnected) return;
        host.innerHTML = ""; mount(host, "sieve", { label: "مصفاة فاضية", intensity: 0.7 }).then(function (cc) { if (cc) ctl.set(e, cc); else host.innerHTML = '<div class="hl-fb" style="font-size:48px">📭</div>'; });
      });
    }
  }
  function checkAll() { if (busy) return; busy = true; try { IDS.forEach(function (id) { var c = document.getElementById(id); if (c) check(c); }); } finally { busy = false; } }
  var mo = new MutationObserver(function () { setTimeout(checkAll, 30); });
  IDS.forEach(function (id) { var c = document.getElementById(id); if (c) mo.observe(c, { childList: true }); });
  setTimeout(checkAll, 800);
  ["renderAll", "openSubject", "switchSub"].forEach(function (n) {
    var f = window[n]; if (typeof f !== "function") return;
    window[n] = function () { var r = f.apply(this, arguments); setTimeout(checkAll, 60); return r; };
  });

  /* ---- ضغطة: موجة + نبضة صغيرة ---- */
  var SEL = "button,.btn-submit,.btn-3d,.subject-card,.course-card,.sub-btn,.tab-btn,.nav-item,[role=button],.dropdown-item,.sb-item";
  document.addEventListener("pointerdown", function (ev) {
    if (reduce || ev.button > 0) return;
    var t = ev.target && ev.target.closest && ev.target.closest(SEL); if (!t) return;
    var r = document.createElement("span"); r.className = "hl-rip"; r.style.left = ev.clientX + "px"; r.style.top = ev.clientY + "px";
    document.body.appendChild(r); setTimeout(function () { r.remove(); }, 620);
    t.classList.remove("hl-pop"); void t.offsetWidth; t.classList.add("hl-pop");
    setTimeout(function () { t.classList.remove("hl-pop"); }, 320);
  }, { passive: true });
})();
