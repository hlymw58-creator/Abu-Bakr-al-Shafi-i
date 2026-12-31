
    // ============================================================
    // ===============  الميزات الإضافية المدمجة  ===============
    // ============================================================

    // ---------- 1) آية / حديث عن العلم (عشوائي عند كل فتح) ----------
    const VERSES_POOL = [
      { type: "quran", text: "وَقُل رَّبِّ زِدْنِي عِلْمًا", reference: "سورة طه - الآية 114" },
      { type: "quran", text: "قُلْ هَلْ يَسْتَوِي الَّذِينَ يَعْلَمُونَ وَالَّذِينَ لَا يَعْلَمُونَ ۗ إِنَّمَا يَتَذَكَّرُ أُولُو الْأَلْبَابِ", reference: "سورة الزمر - الآية 9" },
      { type: "quran", text: "يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ", reference: "سورة المجادلة - الآية 11" },
      { type: "quran", text: "إِنَّمَا يَخْشَى اللَّهَ مِنْ عِبَادِهِ الْعُلَمَاءُ", reference: "سورة فاطر - الآية 28" },
      { type: "quran", text: "نَرْفَعُ دَرَجَاتٍ مَّن نَّشَاءُ ۗ وَفَوْقَ كُلِّ ذِي عِلْمٍ عَلِيمٌ", reference: "سورة يوسف - الآية 76" },
      { type: "hadith", text: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا، سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ", reference: "صحيح مسلم (2699)" },
      { type: "hadith", text: "إِذَا مَاتَ الإِنْسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ إِلاَّ مِنْ ثَلاَثَةٍ: إِلاَّ مِنْ صَدَقَةٍ جَارِيَةٍ، أَوْ عِلْمٍ يُنْتَفَعُ بِهِ، أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ", reference: "صحيح مسلم (1631)" },
      { type: "hadith", text: "مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ", reference: "صحيح البخاري (71) ومسلم (1037)" },
      { type: "hadith", text: "فَضْلُ الْعَالِمِ عَلَى الْعَابِدِ كَفَضْلِي عَلَى أَدْنَاكُمْ", reference: "سنن الترمذي (2685) - حديث حسن صحيح" }
    ];
    // شريط الآيات والأحاديث: يتبدّل تلقائياً كل 14 ثانية بتلاشي ناعم، ولا يكرر نفس العنصر مرتين متتاليتين
    let verseIdx = -1, verseTimer = null;
    function renderVerse(el, v) {
      el.textContent = "";
      const t = document.createElement("span"); t.className = "vb-text"; t.textContent = v.text;
      const r = document.createElement("span"); r.className = "vb-ref";
      r.textContent = v.type === "quran" ? "﴿ " + v.reference + " ﴾" : v.reference;
      el.appendChild(t); el.appendChild(r);
    }
    function nextVerse(el, animate) {
      let i; do { i = Math.floor(Math.random() * VERSES_POOL.length); } while (i === verseIdx && VERSES_POOL.length > 1);
      verseIdx = i;
      if (!animate) { renderVerse(el, VERSES_POOL[i]); return; }
      el.classList.add("vb-fade");
      setTimeout(() => { renderVerse(el, VERSES_POOL[i]); el.classList.remove("vb-fade"); }, 450);
    }
    function initVerseBanner() {
      const el = document.getElementById("verseBanner");
      if (!el) return;
      nextVerse(el, false);
      if (verseTimer) clearInterval(verseTimer);
      verseTimer = setInterval(() => { if (!document.hidden) nextVerse(el, true); }, 14000);
    }

    // ---------- 2) تذكير "صلّ على محمد" كل 30 دقيقة (3 ثوانٍ ثم يختفي) ----------
    function showSalawatPopup() {
      const p = document.getElementById("salawatPopup");
      if (!p) return;
      p.classList.add("show");
      setTimeout(() => p.classList.remove("show"), 3000); // لا يوقف الفيديو ولا يعيد تحميل الصفحة
    }
    function initSalatReminder() { setInterval(showSalawatPopup, 30 * 60 * 1000); }

    // ---------- 3) مواقيت الصلاة (مصر) عبر Aladhan API ----------
    const PRAYERS_LIST = [["Fajr", "الفجر"], ["Dhuhr", "الظهر"], ["Asr", "العصر"], ["Maghrib", "المغرب"], ["Isha", "العشاء"]];
    const AZAN_LINES = ["الله أكبر الله أكبر", "أشهد أن لا إله إلا الله", "أشهد أن محمداً رسول الله", "حي على الصلاة", "حي على الفلاح", "الله أكبر الله أكبر", "لا إله إلا الله"];
    let prayerTimings = null, prayerShownMap = {}, azanTimer = null;

    async function loadPrayerTimes() {
      try {
        const r = await fetch("https://api.aladhan.com/v1/timingsByCity?city=Cairo&country=Egypt&method=5");
        const d = await r.json();
        if (d && d.data && d.data.timings) prayerTimings = d.data.timings;
      } catch (_) { /* نحتفظ بآخر مواقيت ناجحة */ }
    }
    function cairoParts() {
      const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
      const g = (t) => (parts.find((p) => p.type === t) || { value: "0" }).value;
      return { hm: g("hour") + ":" + g("minute"), mins: (+g("hour")) * 60 + (+g("minute")) };
    }
    function cairoDayKey() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date()); }

    function checkPrayerArrival() {
      if (!prayerTimings || document.hidden) return;
      const { mins } = cairoParts(), key = cairoDayKey();
      for (const [en, ar] of PRAYERS_LIST) {
        const t = (prayerTimings[en] || "").slice(0, 5);
        const [h, m] = t.split(":").map(Number);
        const pm = h * 60 + m;
        if (pm > 0 && mins >= pm && mins <= pm + 3 && !prayerShownMap[key + en]) {
          prayerShownMap[key + en] = 1;
          showPrayerModal(ar);
          break;
        }
      }
    }
    function showPrayerModal(name) {
      const modal = document.getElementById("prayerModal");
      document.getElementById("prayerName").textContent = name;
      modal.classList.add("active");
      const box = document.getElementById("azanText");
      box.textContent = "";
      let li = 0, ci = 0, out = "";
      if (azanTimer) clearInterval(azanTimer);
      azanTimer = setInterval(() => {
        const line = AZAN_LINES[li];
        ci++;
        box.textContent = AZAN_LINES.slice(0, li).join("\n") + (li ? "\n" : "") + line.slice(0, ci);
        if (ci >= line.length) {
          li++; ci = 0;
          if (li >= AZAN_LINES.length) { clearInterval(azanTimer); azanTimer = null; box.textContent = AZAN_LINES.join("\n"); }
        }
      }, 55);
    }
    function dismissPrayerModal() {
      const modal = document.getElementById("prayerModal");
      modal.classList.remove("active"); // يرجع الطالب لنشاطه فوراً دون المساس بالفيديو
      if (azanTimer) { clearInterval(azanTimer); azanTimer = null; }
    }
    function initPrayerSystem() {
      loadPrayerTimes();
      setInterval(loadPrayerTimes, 6 * 60 * 60 * 1000);
      setInterval(checkPrayerArrival, 20000);
    }

    // ---------- 4) علامات الإنجاز التلقائية (واجب / PDF / امتحان) ----------
    function markItemDone(key) {
      if (!currentStudent) return;
      if (attendanceRecords[key]) return;
      attendanceRecords[key] = true;
      try { localStorage.setItem("attendance_" + currentStudent.phone, JSON.stringify(attendanceRecords)); } catch (_) {}
      renderAll(); // تحديث علامة ✓ مباشرة
    }
    function markHomeworkDone(id) { markItemDone("hw_" + id); }

