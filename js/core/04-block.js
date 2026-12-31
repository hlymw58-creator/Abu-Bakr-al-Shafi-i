
    // ============================================================
    // ===========  وحدات الواجهة الجديدة (الإصدار 2)  ============
    // ============================================================

    // ---------- 1) شبكة المواد + صفحة مستقلة لكل مادة ----------
    // لإضافة صورة بانر حقيقية لمادة: ضع رابط الصورة في الحقل banner (مثلاً رابط من جوجل درايف lh3.googleusercontent.com/d/ID)
    const SUBJECT_CARDS = [
      { tab: "fiqhTab", courses: ["term1", ...PREP_COURSE_IDS],    title: "الفقه الشافعي", icon: "⚖️", short: "الفقه الشافعي", subjects: ["الفقه"],   banner: "", grad: "linear-gradient(135deg,#0d3b12,#2e7d32)", desc: "شرح أحكام الفقه الشافعي خطوة بخطوة مع الواجبات." },
      { tab: "tawheedTab", courses: ["term1", ...PREP_COURSE_IDS], title: "التوحيد",       icon: "🕋", short: "التوحيد",       subjects: ["التوحيد"], banner: "", grad: "linear-gradient(135deg,#0b3d5c,#1a73e8)", desc: "محاضرات العقيدة والتوحيد بأسلوب مبسّط." },
      { tab: "tafseerTab", courses: ["term1", ...PREP_COURSE_IDS], title: "التفسير",       icon: "📜", short: "التفسير",       subjects: ["التفسير"], banner: "", grad: "linear-gradient(135deg,#4a148c,#8e24aa)", desc: "تفسير الآيات وفهم معانيها ومقاصدها." },
      { tab: "osoolTab", courses: ["term1", ...PREP_COURSE_IDS],   title: "الحديث",        icon: "📚", short: "الحديث",        subjects: ["الحديث"],  banner: "", grad: "linear-gradient(135deg,#7a3e00,#ef6c00)", desc: "شرح الأحاديث النبوية وفوائدها." },
      { tab: "reviewTab", courses: ["term1", ...PREP_COURSE_IDS],  title: "قسم المراجعات", icon: "🔁", short: "المراجعات",     subjects: ["مراجعة توحيد", "مراجعة تفسير", "مراجعة حديث", "مراجعة فقه"], banner: "", grad: "linear-gradient(135deg,#004d40,#00897b)", desc: "مراجعة على كل المواد قبل الاختبار." },
      { tab: "reviewTab", courses: ["final"], title: "المراجعة النهائية", icon: "🎯", short: "المراجعة النهائية", subjects: ["مراجعة توحيد", "مراجعة تفسير", "مراجعة حديث", "مراجعة فقه", "مراجعة تاريخ", "مراجعة منطق"], banner: "", grad: "linear-gradient(135deg,#b71c1c,#e65100)", desc: "مراجعة التوحيد والتفسير والحديث والفقه الشافعي والتاريخ والمنطق قبل الامتحان." }
      ,{ tab: "quranQuizTab", courses: ["term1"], title: "اختبار حفظ آل عمران", icon: "🕌", short: "كويز آل عمران", subjects: [], quiz: true, banner: "", grad: "linear-gradient(135deg,#1b5e20,#c9a24b)", desc: "كويز من 10 أسئلة عشوائية من الآيات 92–200 (نهايات الآيات، الآيتان التاليتان، الكلمة المفقودة) بصوت الشيخ المنشاوي." }
      ,{ tab: "reviewTab", courses: ["final1"], title: "كورس المراجعة النهائية", icon: "🎯", short: "المراجعة النهائية", subjects: ["مراجعة توحيد", "مراجعة تفسير", "مراجعة حديث", "مراجعة فقه"], banner: "", grad: "linear-gradient(135deg,#b71c1c,#e65100)", desc: "محاضرات فيديو وملفات PDF وواجبات إلكترونية للمراجعة النهائية." }
    ];
    let currentSubjectTab = null;
    function subjectLectures(card) {
      return (card.subjects || []).flatMap((n) => { const s = SUBJECTS.find((x) => x.name === n); return s ? visibleFor(s) : []; });
    }
    function renderSubjectGrid() {
      const g = document.getElementById("subjectGrid"); if (!g) return;
      g.innerHTML = SUBJECT_CARDS.map((c, i) => {
        const ls = subjectLectures(c), total = ls.length, done = ls.filter((l) => attendanceRecords[l.id]).length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        const bg = c.banner ? `url('${c.banner}') center/cover, ${c.grad}` : c.grad;
        const meta = c.forum ? "نقاش مباشر" : `${total} محاضرة • أتممت ${done}`;
        return `<article class="subject-card" role="button" tabindex="0" style="animation-delay:${i * 60}ms" onclick="openSubject('${c.tab}')" onkeydown="if(event.key==='Enter')openSubject('${c.tab}')">
          <div class="subject-banner" style="background:${bg}"><span class="subject-icon">${c.icon}</span><h3 class="subject-title">${escapeHtml(c.title)}</h3><span class="subject-meta">${meta}</span></div>
          <div class="subject-body"><p>${escapeHtml(c.desc)}</p>${c.forum ? "" : `<div class="sc-bar"><div class="sc-fill" style="width:${pct}%"></div></div>`}
            <button type="button" class="btn-submit subject-enter">الدخول</button></div></article>`;
      }).join("");
    }
    function openSubject(tab) {
      const c = SUBJECT_CARDS.find((x) => x.tab === tab && (!x.courses || x.courses.includes(currentCourse))); if (!c) return;
      currentSubjectTab = tab;
      document.getElementById("subjectGrid").style.display = "none";
      switchTab(tab);
      if (tab === "reviewTab") { revOpen = null; try { renderReviewCards(); } catch (_) {} }
      document.getElementById("courseTitle").innerText = c.title;
      document.getElementById("courseBackBtn").innerText = "← المواد";
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(pinFooter, 50);
    }
    function showSubjectGrid() {
      currentSubjectTab = null; revOpen = null;
      document.querySelectorAll(".tab-content").forEach((el) => el.classList.remove("active"));
      document.getElementById("subjectGrid").style.display = "";
      const c = COURSES.find((x) => x.id === currentCourse);
      document.getElementById("courseTitle").innerText = c ? c.title : "";
      document.getElementById("courseBackBtn").innerText = "← الكورسات";
      renderSubjectGrid();
      setTimeout(pinFooter, 50);
    }
    function courseBack() {
      if (currentSubjectTab) {
        if (history.state && history.state.subject) history.back(); else showSubjectGrid();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else setView("courses");
    }
    // التنقل بزر الرجوع بيتعامل معاه نظام الروابط (Hash Router) في آخر الملف

    // ---------- 2) مركز الإشعارات: تنبيه منبثق + جرس + رسائل تحفيزية + تنبيهات التقدّم ----------
    let toastTimer = null;
    function showNotifToast(text, type) {
      let el = document.getElementById("notifToast");
      if (!el) { el = document.createElement("div"); el.id = "notifToast"; el.className = "notif-toast"; el.setAttribute("role", "status"); el.onclick = () => el.classList.remove("show"); document.body.appendChild(el); }
      el.innerHTML = `<span class="ni-ico">${NOTIF_ICONS[type] || "🔔"}</span><span></span>`;
      el.lastChild.textContent = text; // textContent: لا حقن HTML
      requestAnimationFrame(() => el.classList.add("show"));
      clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), Math.min(14000, Math.max(5500, String(text).length * 70))); // الاقتباسات الطويلة تبقى وقتاً أطول
    }
    const MOTIVATION_MSGS = [
      "استمر يا بطل العلم نور وخطوة جديدة تقربك من هدفك 🚀",
      "كل محاضرة تكملها بتقربك خطوة من التفوق 💪",
      "المذاكرة النهاردة هي فرحتك بكرة، كمّل بنشاط 🌟",
      "الاستمرارية أهم من السرعة، خطوة صغيرة كل يوم تصنع فرقاً كبيراً ✨",
      "ربنا يفتح عليك ويبارك في وقتك، ابدأ بمحاضرة النهاردة 📖",

      // --- القرآن الكريم ---
      "﴿يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ﴾ [المجادلة: 11]",
      "﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾ [طه: 114]",
      "﴿قُلْ هَلْ يَسْتَوِي الَّذِينَ يَعْلَمُونَ وَالَّذِينَ لَا يَعْلَمُونَ﴾ [الزمر: 9]",
      "﴿إِنَّمَا يَخْشَى اللَّهَ مِنْ عِبَادِهِ الْعُلَمَاءُ﴾ [فاطر: 28]",
      "﴿شَهِدَ اللَّهُ أَنَّهُ لَا إِلَٰهَ إِلَّا هُوَ وَالْمَلَائِكَةُ وَأُولُو الْعِلْمِ قَائِمًا بِالْقِسْطِ﴾ [آل عمران: 18]",
      "﴿وَتِلْكَ الْأَمْثَالُ نَضْرِبُهَا لِلنَّاسِ وَمَا يَعْقِلُهَا إِلَّا الْعَالِمُونَ﴾ [العنكبوت: 43]",
      "﴿بَلْ هُوَ آيَاتٌ بَيِّنَاتٌ فِي صُدُورِ الَّذِينَ أُوتُوا الْعِلْمَ﴾ [العنكبوت: 49]",
      "﴿وَيَرَى الَّذِينَ أُوتُوا الْعِلْمَ الَّذِي أُنزِلَ إِلَيْكَ مِن رَّبِّكَ هُوَ الْحَقَّ﴾ [سبأ: 6]",
      "﴿اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ * خَلَقَ الْإِنسَانَ مِنْ عَلَقٍ * اقْرَأْ وَرَبُّكَ الْأَكْرَمُ * الَّذِي عَلَّمَ بِالْقَلَمِ * عَلَّمَ الْإِنسَانَ مَا لَمْ يَعْلَمْ﴾ [العلق: 1-5]",
      "﴿الرَّحْمَنُ * عَلَّمَ الْقُرْآنَ * خَلَقَ الْإِنسَانَ * عَلَّمَهُ الْبَيَانَ﴾ [الرحمن: 1-4]",
      "﴿وَعَلَّمَ آدَمَ الْأَسْمَاءَ كُلَّهَا﴾ [البقرة: 31]",
      "﴿فَوَجَدَا عَبْدًا مِّنْ عِبَادِنَا آتَيْنَاهُ رَحْمَةً مِّنْ عِندِنَا وَعَلَّمْنَاهُ مِن لَّدُنَّا عِلْمًا﴾ [الكهف: 65]",
      "﴿قَالَ لَهُ مُوسَىٰ هَلْ أَتَّبِعُكَ عَلَىٰ أَن تُعَلِّمَنِ مِمَّا عُلِّمْتَ رُشْدًا﴾ [الكهف: 66]",
      "﴿فَلَوْلَا نَفَرَ مِن كُلِّ فِرْقَةٍ مِّنْهُمْ طَائِفَةٌ لِّيَتَفَقَّهُوا فِي الدِّينِ﴾ [التوبة: 122]",
      "﴿فَاسْأَلُوا أَهْلَ الذِّكْرِ إِن كُنتُمْ لَا تَعْلَمُونَ﴾ [النحل: 43]",

      // --- الأحاديث النبوية الشريفة ---
      "قال رسول الله ﷺ: «مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا، سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ» [صحيح مسلم]",
      "قال رسول الله ﷺ: «مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ» [صحيح البخاري]",
      "قال رسول الله ﷺ: «إِنَّ المَلَائِكَةَ لَتَضَعُ أَجْنِحَتَهَا لِطَالِبِ العِلْمِ رِضًا بِمَا يَصْنَعُ» [سنن الترمذي]",
      "قال رسول الله ﷺ: «إِذَا مَاتَ الإِنْسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ إِلاَّ مِنْ ثَلاَثٍ: إِلاَّ مِنْ صَدَقَةٍ جَارِيَةٍ، أَوْ عِلْمٍ يُنْتَفَعُ بِهِ، أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ» [صحيح مسلم]",
      "قال رسول الله ﷺ: «خَيْرُكُمْ مَنْ تَعَلَّمَ القُرْآنَ وَعَلَّمَهُ» [صحيح البخاري]",
      "قال رسول الله ﷺ: «فَضْلُ الْعَالِمِ عَلَى الْعَابِدِ كَفَضْلِي عَلَى أَدْنَاكُمْ» [سنن الترمذي]",
      "قال رسول الله ﷺ: «الدُّنْيَا مَلْعُونَةٌ مَلْعُونٌ مَا فِيهَا إِلَّا ذِكْرُ اللَّهِ وَمَا وَالَاهُ وَعَالِمٌ أَوْ مُتَعَلِّمٌ» [سنن الترمذي]",
      "قال معاذ بن جبل رضي الله عنه: «تَعَلَّمُوا العِلْمَ؛ فَإِنَّ تَعَلُّمَهُ لِلَّهِ خَشْيَةٌ، وَطَلَبَهُ عِبَادَةٌ، وَمُذَاكَرَتَهُ تَسْبِيحٌ» [جامع بيان العلم وفضله]",
      "قال رسول الله ﷺ: «مَنْ خَرَجَ فِي طَلَبِ الْعِلْمِ فَهُوَ فِي سَبِيلِ اللَّهِ حَتَّى يَرْجِعَ» [سنن الترمذي]",
      "قال رسول الله ﷺ: «لا حَسَدَ إِلاّ فِي اثْنَتَيْنِ: رَجُلٌ آتَاهُ اللَّهُ مالاً فَسَلَّطَهُ عَلَى هَلَكَتِهِ فِي الحَقِّ، وَرَجُلٌ آتَاهُ اللَّهُ الحِكْمَةَ فَهُوَ يَقْضِي بِها وَيُعَلِّمُها» [صحيح البخاري]",
      "قال رسول الله ﷺ: «إِنَّ اللَّهَ وَمَلَائِكَتَهُ وَأَهْلَ السَّمَوَاتِ وَالأَرَضِينَ حَتَّى النَّمْلَةَ فِي جُحْرِهَا وَحَتَّى الحُوتَ لَيُصَلُّونَ عَلَى مُعَلِّمِ النَّاسِ الخَيْرَ» [سنن الترمذي]",
      "قال رسول الله ﷺ: «نَضَّرَ اللَّهُ امْرَأً سَمِعَ مَقَالَتِي فَوَعَاهَا وَحَفِظَهَا وَبَلَّغَهَا» [سنن الترمذي]",
      "قال رسول الله ﷺ: «مَنْ دَعا إِلى هُدًى كانَ لَهُ مِنَ الأَجْرِ مِثْلُ أُجُورِ مَنْ تَبِعَهُ» [صحيح مسلم]",
      "قال رسول الله ﷺ: «إنَّ العُلَماءَ ورَثَةُ الأَنْبِياءِ، وإنَّ الأَنْبِياءَ لَمْ يُوَرِّثُوا دِينَارًا ولا دِرْهَمًا، وإنَّما ورَّثُوا العِلْمَ» [سنن أبي داود]",
      "قال رسول الله ﷺ: «طلبُ العلمِ فريضةٌ على كلِّ مسلمٍ» [سنن ابن ماجه]",
      "قال رسول الله ﷺ: «مَنْ جَاءَ مَسْجِدِي هَذَا لَمْ يَأْتِهِ إِلاَّ لِخَيْرٍ يَتَعَلَّمُهُ أَوْ يُعَلِّمُهُ فَهُوَ بِمَنْزِلَةِ الْمُجَاهِدِ فِي سَبِيلِ اللَّهِ» [سنن ابن ماجه]",
      "قال رسول الله ﷺ: «الكَلِمَةُ الحِكْمَةُ ضَالَّةُ المُؤْمِنِ فَحَيْثُ وَجَدَهَا فَهُوَ أَحَقُّ بِهَا» [سنن الترمذي]",
      "قال رسول الله ﷺ: «احْرِصْ عَلَى مَا يَنْفَعُكَ، وَاسْتَعِنْ بِاللَّهِ وَلاَ تَعْجَزْ» [صحيح مسلم]",

      // --- أبيات شعرية ---
      "تَعَلَّمْ فَلَيْسَ المَرْءُ يُولَدُ عَالِمًا ... وَلَيْسَ أَخُو عِلْمٍ كَمَنْ هُوَ جَاهِلُ (الإمام الشافعي)",
      "اصْبِرْ عَلَى مُرِّ الجَفَا مِنْ مُعَلِّمٍ ... فَإِنَّ رُسُوبَ العِلْمِ فِي نَفَرَاتِهِ (الإمام الشافعي)",
      "وَمَنْ لَمْ يَذُقْ مُرَّ التَّعَلُّمِ سَاعَةً ... تَجَرَّعَ ذُلَّ الجَهْلِ طُولَ حَيَاتِهِ (الإمام الشافعي)",
      "وَمَنْ فَاتَهُ التَّعْلِيمُ وَقْتَ شَبَابِهِ ... فَكَبِّرْ عَلَيْهِ أَرْبَعًا لِوَفَاتِهِ (الإمام الشافعي)",
      "مَا الفَخْرُ إِلا لِأَهْلِ العِلْمِ إِنَّهُمُ ... عَلَى الهُدَى لِمَنِ اسْتَهْدَى أَدِلَّاءُ (الإمام علي بن أبي طالب)",
      "وَقَدْرُ كُلِّ امْرِئٍ مَا كَانَ يُحْسِنُهُ ... وَالجَاهِلُونَ لِأَهْلِ العِلْمِ أَعْدَاءُ (الإمام علي بن أبي طالب)",
      "فَفُزْ بِعِلْمٍ ولا تَطْلُبْ بِهِ بَدَلًا ... فَالنَّاسُ مَوْتَى وَأَهْلُ العِلْمِ أَحْيَاءُ (الإمام علي بن أبي طالب)",
      "قُمْ لِلْمُعَلِّمِ وَوفِّهِ التَّبْجِيلا ... كَادَ المُعَلِّمُ أَنْ يَكُونَ رَسُولا (أحمد شوقي)",
      "أَعَلِمْتَ أَشْرَفَ أَوْ أَجَلَّ مِنَ الَّذِي ... يَبْنِي وَيُنْشِئُ أَنْفُسًا وَعُقُولا (أحمد شوقي)",
      "العِلْمُ يَرْفَعُ بَيْتًا لا عِمَادَ لَهُ ... وَالجَهْلُ يَهْدِمُ بَيْتَ العِزِّ وَالْكَرَمِ (حافظ إبراهيم)",
      "أَعَزُّ مَكَانٍ فِي الدُّنَى سَرْجُ سَابِحٍ ... وَخَيْرُ جَلِيسٍ فِي الزَّمَانِ كِتَابُ (المتنبي)",
      "وَلَمْ أَرَ فِي عُيُوبِ النَّاسِ شَيْئًا ... كَنَقْصِ القَادِرِينَ عَلَى التَّمَامِ (المتنبي)",
      "اطْلُبِ العِلْمَ ولا تَكْسَلْ فَمَا ... أَبْعَدَ الخَيْرَ عَلَى أَهْلِ الكَسَلْ (ابن الوردي)",
      "فِي ازْدِيَادِ العِلْمِ إِرْغَامُ العِدَا ... وَجَمَالُ العِلْمِ إِصْلاحُ العَمَلْ (ابن الوردي)",
      "لا يَعْرِفُ العِلْمَ إِلا مَنْ يُقَاسِيهِ ... ولا يَنَالُ الهُدَى إِلا مَنْ يُعَانِيهِ (الخليل بن أحمد الفراهيدي)",
      "أَخِي لَنْ تَنَالَ العِلْمَ إِلا بِسِتَّةٍ ... ذَكَاءٌ وَحِرْصٌ وَاجْتِهَادٌ وَدِرْهَمٌ وَصُحْبَةُ أُسْتَاذٍ وَطُولُ زَمَانِ (الإمام الشافعي)",

      // --- أقوال وحكم العلماء والمفكرين ---
      "تَعَلَّمُوا العِلْمَ وَعَلِّمُوهُ النَّاسَ، وَتَعَلَّمُوا لَهُ الوَقَارَ وَالسَّكِينَةَ. (عمر بن الخطاب)",
      "اغْدُ عَالِمًا أَوْ مُتَعَلِّمًا أَوْ مُسْتَمِعًا، وَلا تَكُنِ الرَّابِعَةَ فَتَهْلِكُ. (عبد الله بن مسعود)",
      "لَوْلا العُلَمَاءُ لَصَارَ النَّاسُ مِثْلَ البَهَائِمِ. (الحسن البصري)",
      "النَّاسُ إِلَى العِلْمِ أَحْوَجُ مِنْهُمْ إِلَى الطَّعَامِ وَالشَّرَابِ؛ لأنَّ الطَّعَامَ وَالشَّرَابَ يُحْتَاجُ إِلَيْهِ فِي اليَوْمِ مَرَّةً أَوْ مَرَّتَيْنِ، وَالعِلْمُ يُحْتَاجُ إِلَيْهِ بِعَدَدِ الأَنْفَاسِ. (الإمام أحمد بن حنبل)",
      "العِلْمُ يَهْتِفُ بِالعَمَلِ، فَإِنْ أَجَابَهُ وَإِلَّا ارْتَحَلَ. (ابن القيم الجوزية)",
      "العِلْمُ بِلا عَمَلٍ جُنُونٌ، وَالعَمَلُ بِغَيْرِ عِلْمٍ لا يَكُونُ. (أبو حامد الغزالي)",
      "أَوَّلُ العِلْمِ النِّيَّةُ، ثُمَّ الاسْتِمَاعُ، ثُمَّ الفَهْمُ، ثُمَّ الحِفْظُ، ثُمَّ العَمَلُ، ثُمَّ النَّشْرُ. (عبد الله بن المبارك)",
      "لا يَزَالُ الرَّجُلُ عَالِمًا مَا تَعَلَّمَ، فَإِذَا تَرَكَ التَّعَلُّمَ وَظَنَّ أَنَّهُ قَدِ اكْتَفَى فَهُوَ أَجْهَلُ مَا يَكُونُ. (سعيد بن جبير)",
      "مَنْ عَرَفَ شَرَفَ العُمْرِ وَقِيمَةَ المَوَاقِيتِ لَمْ يَفْرُطْ فِي لَحْظَةٍ بِغَيْرِ عِلْمٍ أو عَمَلٍ. (ابن الجوزي)",
      "التعليم هو أقوى سلاح يمكنك استخدامه لتغيير العالم. (نيلسون مانديلا)",
      "جذور التربية والتعليم مريرة، ولكن ثمارها حلوة. (أرسطو)",
      "التعليم ليس ملء الإناء، بل هو إيقاد لشعلة. (سقراط)",
      "الاستثمار في المعرفة يمنح أفضل الفوائد والأرباح. (بنيامين فرانكلين)",
      "التعليم ليس تعلم الحقائق، بل هو تدريب العقل على التفكير. (ألبرت أينشتاين)",
      "المعرفة في حد ذاتها هي قوة. (فرنسيس بيكون)",
      "التعلم بدون تفكير جهد ضائع، والتفكير بدون تعلم أمر خطير. (كونفوشيوس)",
      "القراءة تضيف إلى عمر الإنسان أعماراً أخرى. (عباس محمود العقاد)",
      "التعليم كالماء والهواء حق لكل إنسان. (طه حسين)",
      "التعليم هو جواز سفرنا إلى المستقبل، لأن الغد ينتمي لأولئك الذين يستعدون له اليوم. (مالكوم إكس)",
      "أي شخص يتوقف عن التعلم هو عجوز، سواء كان في العشرين أو الثمانين. (هنري فورد)",
      "العبقرية عبارة عن 1% إلهام، و99% جهد وعرق. (توماس إديسون)",
      "العلم الحقيقي ليس حشو الرأس بالمعلومات، بل هو الشغف الذي يدفعك للبحث الدائم. (مصطفى محمود)"
    ];
    function maybeMotivate() {
      if (!currentStudent || !isActivatedValue(currentStudent.code) || document.hidden) return;
      const k = "motiv_ts_" + currentStudent.phone; let last = 0;
      try { last = Number(localStorage.getItem(k)) || 0; } catch (_) {}
      if (Date.now() - last < 3 * 3600 * 1000) return; // رسالة تحفيزية كل 3 ساعات كحد أقصى
      try { localStorage.setItem(k, String(Date.now())); } catch (_) {}
      pushNotif(MOTIVATION_MSGS[Math.floor(Math.random() * MOTIVATION_MSGS.length)], "motivation");
    }
    function checkStreakAlerts() {
      if (!currentStudent || !isActivatedValue(currentStudent.code)) return;
      const k = "streak_sent_" + currentStudent.phone; let sent = [];
      try { sent = JSON.parse(localStorage.getItem(k) || "[]"); } catch (_) {}
      let changed = false;
      SUBJECT_CARDS.filter((c) => !c.forum).forEach((c) => {
        const ls = subjectLectures(c), total = ls.length; if (total < 2) return;
        const left = total - ls.filter((l) => attendanceRecords[l.id]).length;
        const tag = c.tab + ":" + total + ":" + left;
        if (left === 1 && !sent.includes(tag)) { sent.push(tag); changed = true; pushNotif(`فاضلك محاضرة واحدة وتكمل فصل ${c.short}`, "streak"); }
        else if (left === 0 && !sent.includes(tag)) { sent.push(tag); changed = true; pushNotif(`ما شاء الله أتممت كل محاضرات ${c.short} 🎉`, "streak"); }
      });
      if (changed) { try { localStorage.setItem(k, JSON.stringify(sent.slice(-60))); } catch (_) {} }
    }

    // ---------- 3) صفحة الحساب: بطاقات الإحصاء التفاعلية ----------
    function profileStats() {
      const ids = SUBJECTS.flatMap((x) => visibleFor(x)).map((l) => l.id), total = ids.length;
      const done = ids.filter((id) => attendanceRecords[id]).length;
      const extra = Object.keys(attendanceRecords).filter((k) => /^(hw_|pdf_|exam_)/.test(k) && attendanceRecords[k]).length;
      return { done: done, pct: total ? Math.round((done / total) * 100) : 0, extra: extra, courses: COURSES.filter((c) => c.isActive(currentStudent)).length };
    }
    const STAT_DEFS = [["done", "✅", "محاضرات أتممتها", ""], ["pct", "📈", "نسبة التقدم", "%"], ["extra", "📝", "واجبات وملفات وامتحانات", ""], ["courses", "🎓", "كورسات مشترك بها", ""]];
    function accStatsHTML() {
      return `<div class="acc-stats">${STAT_DEFS.map((d, i) => `<div class="stat-card" data-stat="${d[0]}" style="animation-delay:${i * 80}ms"><span class="st-ico">${d[1]}</span><span class="st-val" data-suffix="${d[3]}">0${d[3]}</span><span class="st-lbl">${d[2]}</span></div>`).join("")}</div>`;
    }
    function enrolledCoursesText() {
      const on = COURSES.filter((c) => c.isActive(currentStudent)).map((c) => escapeHtml(c.title));
      return on.length ? on.join("، ") : "لا يوجد اشتراك مفعّل";
    }
    function countUp(el, to, suffix) {
      const from = Number(el.dataset.v || 0), t0 = performance.now(), dur = 700;
      el.dataset.v = to;
      (function step(now) {
        const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(from + (to - from) * e) + suffix;
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }
    function animateStats() { const st = profileStats(); document.querySelectorAll(".stat-card").forEach((c) => countUp(c.querySelector(".st-val"), st[c.dataset.stat], c.querySelector(".st-val").dataset.suffix)); }
    function refreshProfileStats() { // يُحدّث الأرقام لحظياً مع نبضة صغيرة عند تغيّرها (مثلاً بعد فتح محاضرة)
      if (accMode !== "view") return;
      const st = profileStats();
      document.querySelectorAll(".stat-card").forEach((c) => {
        const v = c.querySelector(".st-val");
        if (Number(v.dataset.v) !== st[c.dataset.stat]) { countUp(v, st[c.dataset.stat], v.dataset.suffix); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }
      });
    }

    // ---------- 4) امتحانات: دالة جاهزة تُستدعى عند فتح/إنهاء أي امتحان (الواجب والـ PDF تُسجَّل تلقائياً) ----------
    function markExamDone(examId) { markItemDone("exam_" + examId); }

    // ---------- 5) رفع PDF من لوحة الأدمن (يرسل الملف للسيرفر ويستلم رابطاً) ----------
    // يتطلب إجراء "uploadPdf" في سكريبت المحاضرات — انظر الملف apps-script-uploadPdf.gs المرفق
    const PDF_MAX_BYTES = 8 * 1024 * 1024;
    function fileToBase64(file) {
      return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = () => rej(new Error("read")); r.readAsDataURL(file); });
    }
    async function adminUploadPdf(file) {
      if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== "application/pdf")) return { ok: false, msg: "الملف المختار ليس PDF." };
      if (file.size > PDF_MAX_BYTES) return { ok: false, msg: "حجم الـ PDF أكبر من 8 ميجا. استخدم رابطاً بدلاً من الرفع." };
      let data; try { data = await fileToBase64(file); } catch (_) { return { ok: false, msg: "تعذر قراءة الملف." }; }
      const r = await adminCall({ action: "uploadPdf", fileName: file.name.slice(0, 100), mimeType: "application/pdf", data: data });
      if (!r) return { ok: false, msg: "" }; // انتهت الجلسة: ظهرت شاشة الدخول
      if (r.type === "ok" && r.data && r.data.url) return { ok: true, url: r.data.url };
      return { ok: false, msg: "تعذر رفع الملف. تأكد أن السيرفر يدعم الإجراء uploadPdf أو استخدم رابط PDF." };
    }

    window.addEventListener("load", () => {
      setTimeout(maybeMotivate, 20000);
      setInterval(maybeMotivate, 15 * 60 * 1000);
    });
  