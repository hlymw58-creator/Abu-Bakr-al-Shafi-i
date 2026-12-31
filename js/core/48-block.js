
(function () {
  let lastMsg = 0, checkAt = 0, autoCount = 0, countFor = null, busy = false;

  const frame = () => document.querySelector("#pvVideoBox .plyr iframe");
  const isYt = () => !!(pvPendingVideoId && pvPlayerInstance && frame());

  // أي رسالة جاية من إطار يوتيوب معناها إنه لسه شغال
  window.addEventListener("message", (e) => {
    const f = frame();
    if (f && e.source === f.contentWindow) { lastMsg = Date.now(); checkAt = 0; }
  });

  function ping() {
    const f = frame(); if (!f) return;
    try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: f.id, channel: "widget" }), "*"); } catch (_) {}
  }
  // نسأل الإطار، ولو ماردّش خلال 4 ثواني يبقى وقع
  function suspect() { if (!checkAt && lastMsg) { checkAt = Date.now(); ping(); } }

  async function recover() {
    if (busy || !pvPendingVideoId) return;
    busy = true;
    try {
      let p = pvPlayerInstance, pos = 0;
      try { pos = p ? p.currentTime || 0 : 0; } catch (_) {}
      try { if (p && p.fullscreen.active) p.fullscreen.exit(); } catch (_) {}
      pvResetPlayer();
      const box = document.getElementById("pvVideoBox");
      box.querySelectorAll(".plyr").forEach((n) => n.remove());
      if (!document.getElementById("pvPlayer")) {
        const d = document.createElement("div"); d.id = "pvPlayer"; box.appendChild(d);
      }
      const facade = document.getElementById("pvFacade");
      facade.style.display = "flex";
      lastMsg = 0; checkAt = 0;
      await window.pvStartPlayback();
      p = pvPlayerInstance;
      if (p && pos > 3) {
        let done = false;
        p.on("playing", () => { if (done) return; done = true; setTimeout(() => { try { p.currentTime = pos; } catch (_) {} }, 600); });
      }
    } finally { busy = false; }
  }

  // زرار يدوي جوه المشغل (يفضل ظاهر في ملء الشاشة)
  function addButton() {
    const root = document.querySelector("#pvVideoBox .plyr");
    if (!root || root.querySelector("#pvRecoverBtn")) return;
    const b = document.createElement("button");
    b.type = "button"; b.id = "pvRecoverBtn"; b.textContent = "🔄 الفيديو وقف؟";
    b.addEventListener("click", (e) => { e.stopPropagation(); recover(); });
    root.appendChild(b);
  }

  // الطالب داس تشغيل أو تقديم/تأخير: المفروض يوتيوب يرد فوراً
  document.getElementById("pvVideoBox").addEventListener("click", (e) => {
    if (e.target.closest('[data-plyr="play"],[data-plyr="rewind"],[data-plyr="fast-forward"],#pvZoneCenter')) suspect();
  }, true);

  setInterval(() => {
    if (countFor !== pvPendingVideoId) { countFor = pvPendingVideoId; autoCount = 0; lastMsg = 0; checkAt = 0; }
    if (!isYt()) return;
    addButton();
    const now = Date.now();
    if (document.hidden || navigator.onLine === false) { checkAt = 0; if (lastMsg) lastMsg = now; return; }
    if (checkAt && now - checkAt > 4000) {
      checkAt = 0;
      if (autoCount < 2) { autoCount++; try { pvNetToast("الفيديو وقف.. بنعيد تشغيله من نفس المكان"); } catch (_) {} recover(); }
    } else if (pvPlayerInstance.playing && lastMsg && now - lastMsg > 8000) suspect();
  }, 1000);
})();
