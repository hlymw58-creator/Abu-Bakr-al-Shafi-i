
(function () {
  var STEP = 15, DOUBLE_MS = 350, CHAIN_MS = 700;
  var tap = { zone: null, time: 0 };
  var run = null;
  var fbTimer;

  function player() {
    return typeof pvPlayerInstance !== "undefined" ? pvPlayerInstance : null;
  }
  function zoneOf(e) {
    return e.target.closest && e.target.closest("#pvVideoBox .pv-touch-zone");
  }
  function showBar() {
    try { player().toggleControls(true); } catch (_) {}
  }
  function exitFull() {
    var p = player();
    try { if (p && p.fullscreen.active) p.fullscreen.exit(); } catch (_) {}
    try { if (typeof pvFull !== "undefined" && pvFull) pvSetFull(false); } catch (_) {}
  }
  function togglePlay() {
    var btn = document.querySelector('#pvVideoBox .plyr__controls [data-plyr="play"]');
    if (btn) btn.click(); else if (player()) player().togglePlay();
  }
  function seek(zone) {
    var p = player();
    if (!p) return;
    var box = zone.parentElement.getBoundingClientRect(), r = zone.getBoundingClientRect();
    var dir = (r.left + r.width / 2) > (box.left + box.width / 2) ? 1 : -1;
    var target = run.target + dir * STEP;
    if (p.duration) target = Math.min(target, p.duration - 1);
    run.target = Math.max(0, target);
    run.total += STEP;
    p.currentTime = run.target;

    var fb = zone.querySelector(".pv-seek-feedback");
    if (fb) {
      fb.textContent = (dir > 0 ? "+" : "-") + run.total + "s";
      fb.classList.add("show");
      clearTimeout(fbTimer);
      fbTimer = setTimeout(function () { fb.classList.remove("show"); }, CHAIN_MS);
    }
  }

  window.addEventListener("click", function (e) {
    var zone = zoneOf(e);
    if (!zone) return;
    e.preventDefault();
    e.stopImmediatePropagation();

    var menu = document.querySelector("#pvVideoBox .pv-spd-menu:not([hidden])");
    if (menu) { var b = document.querySelector("#pvVideoBox .pv-spd-btn"); if (b) b.click(); return; }

    var now = Date.now();
    var gap = now - tap.time, same = tap.zone === zone;
    tap = { zone: zone, time: now };

    if (zone.id === "pvZoneCenter") {
      run = null;
      if (same && gap <= DOUBLE_MS) { tap.time = 0; exitFull(); return; }
      if (window.__pvPointer !== "touch") { togglePlay(); tap.toggled = true; }   // ماوس: إيقاف/تشغيل في كل الأوضاع
      showBar();                                          // تليفون: يظهر الشريط وزرار النص
      return;
    }
    if (run && run.zone === zone && gap <= CHAIN_MS) { seek(zone); return; }
    run = null;
    if (same && gap <= DOUBLE_MS) {
      var p = player();
      if (!p) return;
      run = { zone: zone, target: p.currentTime || 0, total: 0 };
      seek(zone);
    } else showBar();
  }, true);

  window.addEventListener("click", function (e) {
    if (!(e.target.closest && e.target.closest("#pvMidBtn"))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var now = Date.now(), twice = tap.zone && tap.zone.id === "pvZoneCenter" && now - tap.time <= DOUBLE_MS;
    var c = document.getElementById("pvZoneCenter");
    if (twice) { if (tap.toggled) togglePlay(); tap = { zone: c, time: 0 }; exitFull(); return; }
    var justShown = window.__pvPointer === "touch" && window.__pvMidHidden && window.__pvMidHidden();
    if (!justShown) togglePlay();
    tap = { zone: c, time: now, toggled: !justShown };
    showBar();
  }, true);

  window.addEventListener("dblclick", function (e) {
    if (!zoneOf(e) && !(e.target.closest && e.target.closest("#pvMidBtn"))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
})();
