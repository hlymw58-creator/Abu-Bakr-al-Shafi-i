
(function () {
  const KEY = "shf_stats";
  const els = document.querySelectorAll("#shfStats .st-n[data-k]");
  function show(d) {
    els.forEach((el) => {
      let v = el.dataset.k === "hours" ? (d.seconds == null ? null : d.seconds / 60) : d[el.dataset.k];
      if (v == null) { if (el.textContent === "...") el.textContent = "—"; return; }
      v = Math.round(v);
      const old = el.dataset.v;
      if (old === String(v)) return;
      if (el.dataset.k === "hours") el.innerHTML = `${Math.floor(v / 60).toLocaleString("ar-EG")} <em>ساعة</em> ${(v % 60).toLocaleString("ar-EG")} <em>دقيقة</em>`; else el.textContent = v.toLocaleString("ar-EG");
      el.dataset.v = v;
      el.classList.remove("up", "down");
      if (old !== undefined) { void el.offsetWidth; el.classList.add(v > Number(old) ? "up" : "down"); }
    });
  }
  async function load() {
    try {
      const r = await fetch(LECTURES_SCRIPT_URL + "?action=publicStats");
      if (!r.ok) throw 0;
      const d = await r.json();
      if (d.status !== "success") throw 0;
      show({ seconds: d.seconds });
      try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (_) {}
    } catch (_) { show({}); }
  }
  try { const c = JSON.parse(localStorage.getItem(KEY)); if (c && c.seconds != null) show({ seconds: c.seconds }); } catch (_) {}
  // عدد الدروس = الفيديوهات النازلة (من قائمة المحاضرات اللي المنصة بتحمّلها أصلاً)
  function count() {
    // نفس قائمة كروت الكورسات: محاضرات الكود + محاضرات الشيت المنشورة
    const n = Object.keys(lectureIndex || {}).length;
    if (n) show({ lessons: n });
  }
  setInterval(count, window.shfMobile ? 10000 : 2000);
  count();
  load();
})();
