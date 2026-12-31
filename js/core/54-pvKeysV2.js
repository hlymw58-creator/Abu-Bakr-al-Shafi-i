
(function () {
  var STEP = 5, CHAIN_MS = 900, HOLD_MS = 350;
  var run = null, space = null;

  function ready(e) {
    if (typeof pvPlayerInstance === "undefined" || !pvPlayerInstance || !pvIsOpen()) return false;
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return false;
    var q = document.getElementById("pvAttentionModal");
    return !(q && q.classList.contains("active"));
  }
  function stop(e) { e.preventDefault(); e.stopImmediatePropagation(); }

  // ترجع السرعة الأصلية بعد ما الطالب يسيب المسطرة
  function release() {
    if (!space) return false;
    var s = space; space = null;
    clearTimeout(s.timer);
    if (s.held) {
      try { s.player.speed = s.speed; if (s.wasPaused) s.player.pause(); } catch (_) {}
    }
    return !s.held;            // ضغطة قصيرة
  }

  window.addEventListener("keydown", function (e) {
    var k = e.code;
    if ((k !== "Space" && k !== "ArrowRight" && k !== "ArrowLeft") || !ready(e)) return;
    stop(e);
    var p = pvPlayerInstance;
    if (k === "Space") {
      if (space || e.repeat) return;
      space = { player: p, held: false };
      space.timer = setTimeout(function () {
        space.held = true;
        space.speed = p.speed;
        space.wasPaused = p.paused;
        p.speed = 2;
        if (p.paused) p.play();
        pvNetToast("⏩ سرعة 2x");
      }, HOLD_MS);
      return;
    }
    var dir = k === "ArrowRight" ? 1 : -1, now = Date.now();
    if (!run || run.dir !== dir || run.player !== p || now - run.time > CHAIN_MS) {
      run = { dir: dir, player: p, target: p.currentTime || 0, total: 0 };
    }
    run.time = now;
    run.total += STEP;
    run.target = Math.max(0, run.target + dir * STEP);
    if (p.duration) run.target = Math.min(run.target, p.duration - 1);
    p.currentTime = run.target;
    pvNetToast((dir > 0 ? "⏩ +" : "⏪ −") + run.total + " ثانية");
  }, true);

  window.addEventListener("keyup", function (e) {
    if (e.code !== "Space" || !space) return;
    stop(e);
    var p = space.player;
    if (release()) p.togglePlay();
  }, true);

  window.addEventListener("blur", release);
})();
