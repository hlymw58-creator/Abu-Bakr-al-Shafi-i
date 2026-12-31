
(function () {
  "use strict";

  /* ===== إعدادات قابلة للتعديل ===== */
  var CFG = {
    techWa: "201099442329",      // الدعم الفني
    sciWa:  "201101662590",      // الدعم العلمي
    voice: false,                // الصوت متوقف: الإجابات مكتوبة. true لتشغيل الصوت
    audioDir: "audio/",          // فولدر ملفات الصوت بجانب index.html
    autoOpenMs: 0,               // الصوت لا يشتغل قبل أول لمسة من الطالب، فالفتح بيتم بالضغط على القطرة
    reminderMs: 30 * 60 * 1000   // تذكير الصلاة على النبي
  };

  /* ===== بيانات الطالب ===== */
  function lsGet(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var me = { name: lsGet("halim_student_name"), phone: lsGet("halim_student_phone") };

  function syncFromPlatform() {            // لو الطالب مسجّل دخول في المنصة نستخدم بياناته
    try {
      if (typeof currentStudent !== "undefined" && currentStudent && currentStudent.name) {
        me.name = String(currentStudent.name).trim().split(/\s+/)[0];
        me.phone = currentStudent.phone || me.phone;
      }
    } catch (e) {}
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }

  /* ===== شجرة القرار ===== */
  var actions = {
    support: function () { if (typeof toggleSupportMenu === "function") toggleSupportMenu(); },
    home:    function () { if (typeof goHome === "function") goHome(); },
    auth:    function () { if (typeof openAuth === "function") openAuth(); },
    account: function () { if (typeof openAccount === "function") openAccount(); },
    code:    function () { if (typeof openCodeModal === "function") openCodeModal(); },
    supportActivation: function () {
      var w = document.getElementById("supportWidget"); if (w) w.classList.add("active");
      if (typeof showActivationSubMenu === "function") showActivationSubMenu();
    }
  };
  var TREE = {
    main: {
      html: function (n) { return "منور المنصة يا <b>" + esc(n) + "</b> 💧<br>اختر اللي محتاجه وأنا معاك خطوة بخطوة:"; },
      options: [
        { t: "🏫 عن المنصة والمدرس", next: "about" },
        { t: "📚 المراحل والمواد", next: "subjects" },
        { t: "🛒 الاشتراك والأسعار والتفعيل", next: "subs" },
        { t: "👤 الحساب وكلمة السر", next: "account" },
        { t: "🎧 الدعم وأرقام التواصل", next: "contacts" },
        { t: "⏱️ مميزات المنصة والأدوات", next: "features" },
        { t: "📝 الواجبات والدرجات والحضور", next: "study" },
        { t: "⚠️ مشكلة تقنية", next: "tech" }
      ]
    },

    /* ===== 1) التعريف ===== */
    about: {
      html: function () { return "🏫 <b>منصة «الشافعي الصغير»</b><br>منصة تعليمية إلكترونية متخصصة للأزهر الشريف، بيقدم فيها <b>مستر أبو بكر الشافعي</b> شرح المواد الشرعية بأسلوب مبسط.<br><br>👨‍💻 <b>مين عمل المنصة؟</b><br>اتطورت واتبنت بالكامل بواسطة <b>عبد الحليم الفخراني</b> (Abdelhalim Elfakhraney)."; },
      leaf: true,
      options: [{ t: "🏠 الصفحة الرئيسية للمنصة", act: "home" }]
    },

    /* ===== 2) المراحل والمواد ===== */
    subjects: {
      html: function () { return "📚 <b>المراحل الدراسية:</b> المرحلتين الإعدادية والثانوية الأزهرية (الصفوف الثلاثة في كل مرحلة).<br><br><b>المواد اللي بنشرحها:</b><br>• <b>الفقه الشافعي:</b> شرح الأحكام خطوة بخطوة مع الواجبات والتمارين<br>• <b>التوحيد:</b> محاضرات العقيدة بأسلوب مبسط<br>• <b>التفسير:</b> فهم معاني الآيات ومقاصدها<br>• <b>الحديث:</b> شرح الأحاديث النبوية وفوائدها<br>• <b>المراجعات النهائية والامتحانات</b>"; },
      leaf: true,
      options: [{ t: "🏠 شوف الكورسات في الصفحة الرئيسية", act: "home" }]
    },

    /* ===== 3) الاشتراك والأسعار والتفعيل ===== */
    subs: {
      html: function () { return "🛒 <b>الاشتراك والتفعيل:</b><br>اختار اللي عايز تعرفه:"; },
      options: [
        { t: "🔑 أشترك وأفعّل الكورس إزاي؟", next: "subHow" },
        { t: "💰 الأسعار", next: "pricing" },
        { t: "🆓 في محتوى مجاني؟", next: "free" },
        { t: "📞 أجيب كود التفعيل منين؟", next: "activation" },
        { t: "🚫 دخلت الكود وظهرت مشكلة", next: "codeProblem" }
      ]
    },
    subHow: {
      html: function () { return "🔑 <b>طريقة الاشتراك:</b><br>تصفّح عناوين المحاضرات <b>مجاناً</b>، لكن فتح الفيديوهات والملفات والواجبات بيحتاج <b>كود تفعيل</b>.<br><br>1️⃣ اضغط <b>«🔑 اشترك الآن»</b> من صفحة الكورس عشان يتضاف للسلة<br>2️⃣ اكتب كود التفعيل<br>3️⃣ اضغط <b>«تفعيل الكورس الآن»</b>"; },
      leaf: true,
      options: [
        { t: "🔑 افتح لي نافذة تفعيل الكود", act: "code" },
        { t: "📞 مش معايا كود؟ اعرف تجيبه منين", next: "activation" }
      ]
    },
    pricing: {
      html: function () { return "💰 <b>الأسعار:</b><br>• 📖 <b>كورس الترم الأول:</b> 200 جنيه<br>• 🎯 <b>المراجعة النهائية</b> (الصف الأول والثاني الثانوي): <b>مجاناً • 0 جنيه</b><br><br>وأي استفسار عن عروض أو تفاصيل تانية كلّم الدعم الفني."; },
      options: [
        { t: "🏠 الكورسات في الصفحة الرئيسية", act: "home" },
        { t: "🎧 الدعم الفني: 0" + CFG.techWa.slice(2), href: function () { return "https://wa.me/" + CFG.techWa; } }
      ]
    },
    free: {
      html: function () { return "🆓 <b>المحتوى المجاني:</b><br>• <b>كورس المراجعة النهائية</b> مجاني لكل الطلاب (الصف الأول والثاني الثانوي)<br>• أقسام الخدمة الإيمانية (الأذكار والمصحف)<br>• أدوات الدراسة المجانية"; },
      leaf: true,
      options: [{ t: "🏠 الصفحة الرئيسية", act: "home" }]
    },
    activation: {
      html: function () { return "📞 <b>كود التفعيل:</b><br>كلّم الدعم الفني أو واحدة من مساعدات الفريق على الواتساب، وبعد ما تاخد الكود اضغط <b>تفعيل كود</b> واكتبه:"; },
      options: function () {
        var out = [{ t: "🎧 الدعم الفني وتفعيل الأكواد: 0" + CFG.techWa.slice(2), href: function () { return "https://wa.me/" + CFG.techWa; } }];
        document.querySelectorAll("#activationSupportView a.support-item").forEach(function (a) {
          var spans = a.querySelectorAll(".info span");
          var name = spans[0] ? spans[0].textContent.trim() : "المساعدة";
          var ph = spans[1] ? spans[1].textContent.trim() : "";
          out.push({ t: "📱 " + name + (ph ? ": " + ph : ""), href: (function (h) { return function () { return h; }; })(a.getAttribute("href")) });
        });
        out.push({ t: "🔑 تفعيل كود الآن", act: "code" });
        return out;
      }
    },
    codeProblem: {
      html: function () { return "🚫 <b>الكود ظهرت معاه مشكلة؟</b><br>كلّم الدعم الفني على الرقم <b>01099442329</b> وهيساعدوك فوراً تفعّل الكورس على حسابك."; },
      options: [{ t: "🎧 كلّم الدعم الفني: 0" + CFG.techWa.slice(2), href: function () { return "https://wa.me/" + CFG.techWa; } }]
    },

    /* ===== 4) الحساب ===== */
    account: {
      html: function () { return "👤 <b>الحساب وتسجيل الدخول:</b>"; },
      options: [
        { t: "🆕 أعمل حساب جديد إزاي؟", next: "newAccount" },
        { t: "🔐 نسيت كلمة السر", next: "forgot" },
        { t: "👀 أستخدم المنصة من غير حساب؟", next: "guest" },
        { t: "📱 أدخل من أكتر من جهاز؟", next: "device" }
      ]
    },
    newAccount: {
      html: function () { return "🆕 <b>إنشاء حساب جديد:</b><br>اضغط <b>«دخول / حساب جديد»</b> ثم اختار <b>«حساب جديد»</b> واكتب:<br>• الاسم (ثلاثي)<br>• رقم تليفون الطالب + كلمة السر وتأكيدها<br>• رقم ولي الأمر<br>• المحافظة، وهل إنت جوه مصر ولا برّه<br>• الصف الدراسي (إعدادي أو ثانوي)"; },
      leaf: true,
      options: [{ t: "🔐 افتح لي صفحة الدخول / حساب جديد", act: "auth" }]
    },
    forgot: {
      html: function () { return "🔐 <b>نسيت كلمة السر؟</b><br>من صفحة الدخول اضغط <b>«نسيت كلمة السر؟»</b> وادخل بيانات حسابك زي ما سجلتها:<br>• رقم الطالب<br>• رقم ولي الأمر<br>• المحافظة<br>• الصف الدراسي<br><br>وبعد التحقق هتقدر تعيّن كلمة سر جديدة فوراً."; },
      leaf: true,
      options: [{ t: "🔐 افتح لي صفحة الدخول", act: "auth" }]
    },
    guest: {
      html: function () { return "👀 <b>التصفح كزائر:</b><br>تقدر تتصفح عناوين الكورسات والمحاضرات من غير حساب، لكن عشان تستفيد من الفيديوهات والأذكار والاختبارات ومتابعة تقدمك لازم <b>تسجّل دخول</b> بحسابك."; },
      leaf: true,
      options: [{ t: "🔐 تسجيل الدخول / حساب جديد", act: "auth" }]
    },
    device: {
      html: function () { return "📱 <b>أكتر من جهاز:</b><br>الأفضل تستخدم جهازك الشخصي الثابت (موبايل أو لاب توب) عشان ما يحصلش تعارض في تفعيل الكود أو مزامنة تقدمك الدراسي."; },
      leaf: true
    },

    /* ===== 5) الدعم وأرقام التواصل ===== */
    contacts: {
      html: function () { return "🎧 <b>الدعم وأرقام التواصل:</b><br>• 🎧 <b>الدعم الفني وتفعيل الأكواد:</b> 01099442329<br>• 💬 <b>واتساب المستر / الدعم العلمي:</b> 01101662590<br>• 💬 <b>مساعدة الفريق (مس ملاك):</b> 01157948016<br>• 💧 <b>المساعد الشافعي الصغير:</b> للرد المباشر والاستفسارات السريعة<br><br>تقدر كمان تستخدم قائمة <b>الدعم العائم</b>. اضغط على الرقم اللي عايزه يفتح لك الواتساب:"; },
      options: [
        { t: "🎧 الدعم الفني: 01099442329", href: function () { return "https://wa.me/201099442329"; } },
        { t: "💬 الدعم العلمي / المستر: 01101662590", href: function () { return "https://wa.me/201101662590"; } },
        { t: "💬 مساعدة الفريق: 01157948016", href: function () { return "https://wa.me/201157948016"; } },
        { t: "🎧 افتح قائمة الدعم العائم", act: "support" }
      ]
    },

    /* ===== 6) مميزات المنصة ===== */
    features: {
      html: function () { return "⏱️ <b>مميزات المنصة والأدوات:</b>"; },
      options: [
        { t: "🎬 إيه اللي بيحصل وأنا بشاهد المحاضرة؟", next: "videoFeatures" },
        { t: "🧰 الأدوات والخدمات الإضافية", next: "tools" },
        { t: "⏳ شرح العداد", next: "counter" }
      ]
    },
    videoFeatures: {
      html: function () { return "🎬 <b>أثناء مشاهدة الفيديو:</b><br>• <b>اختبارات التركيز المفاجئة:</b> بيظهر سؤال مفاجئ وما تقدرش تكمل إلا لما تجاوب صح<br>• <b>تنبيهات الصلاة:</b> لما يحين وقت الصلاة بيطلب منك تقوم تصلي وترجع تذاكر<br>• <b>متابعة الانقطاع:</b> تقدمك بيتحفظ تلقائياً وبيتزامن أول ما النت يرجع"; },
      leaf: true
    },
    tools: {
      html: function () { return "🧰 <b>الأدوات الإضافية:</b><br>• <b>جدولي الأسبوعي:</b> لتنظيم المذاكرة والمواعيد<br>• <b>اختبارات حفظ القرآن:</b> اختبار تفاعلي بصوت الشيخ المنشاوي (زي اختبار سورة آل عمران)<br>• <b>الأذكار والمصحف الشريف:</b> مصحف إلكتروني تفاعلي وأذكار بعدّاد تحفيزي<br>• <b>منتدى الطلاب والأستاذ:</b> للتفاعل وطرح الأسئلة، ولوحة التقييم والشهادات"; },
      leaf: true
    },
    counter: {
      html: function () { return "⏳ <b>العداد:</b><br>العداد فوق الفيديو بينظم مشاهدتك، وأول ما يخلص بيفتحلك <b>المرفقات واختبار الدرس</b> على طول."; },
      leaf: true
    },

    /* ===== 7) الواجبات والدرجات والحضور ===== */
    study: {
      html: function () { return "📝 <b>الواجبات والدرجات والحضور:</b>"; },
      options: [
        { t: "✏️ أحل الواجبات والاختبارات إزاي؟", next: "homework" },
        { t: "🏆 أعرف درجتي وتقييمي منين؟", next: "grades" },
        { t: "✅ إزاي بتتابعوا حضوري ومستواي؟", next: "attendance" }
      ]
    },
    homework: {
      html: function () { return "✏️ <b>الواجبات والاختبارات:</b><br>بعد ما تشاهد المحاضرة الأساسية (وبتفتح بكود التفعيل) بتظهر لك أسئلة الواجب والتمارين التفاعلية الخاصة بالمادة، عشان تطبّق اللي اتشرح."; },
      leaf: true,
      options: [{ t: "🔑 تفعيل كود", act: "code" }]
    },
    grades: {
      html: function () { return "🏆 <b>درجاتك وتقييمك:</b><br>المنصة فيها قسم <b>«🏆 شهاداتي»</b> وقسم <b>«🚦 حالة الطالب»</b> عشان تعرف نسبة تقدمك ودرجاتك في الاختبارات والمراجعات."; },
      leaf: true,
      options: [{ t: "👤 افتح حسابي", act: "account" }]
    },
    attendance: {
      html: function () { return "✅ <b>متابعة الحضور:</b><br>حضور المحاضرات بيتسجل تلقائياً جوه النظام (<b>تم الحضور / لم يتم الحضور</b>)، والمنصة بتطلب رقم ولي الأمر وقت التسجيل عشان تبعتله إشعارات وتنبيهات تراكم الدروس أو الغياب."; },
      leaf: true
    },


    /* ===== 9) مشاكل تقنية ===== */
    tech: {
      html: function () { return "⚠️ <b>مشكلة تقنية؟</b> اختار:"; },
      options: [
        { t: "📶 ظهرت رسالة «انقطع الاتصال بالإنترنت»", next: "offline" },
        { t: "🚫 دخلت كود التفعيل وظهرت مشكلة", next: "codeProblem" },
        { t: "🔐 نسيت كلمة السر", next: "forgot" },
        { t: "📱 مش عارف أدخل من جهاز تاني", next: "device" }
      ]
    },
    offline: {
      html: function () { return "📶 <b>انقطع الاتصال؟</b><br>ولا تقلق، تقدمك ومكانك في الفيديو محفوظين تلقائياً جوه المنصة، وأول ما النت يرجع المزامنة بتكتمل لوحدها."; },
      leaf: true
    }
  };

  /* ===== عناصر الواجهة ===== */
  var $ = function (id) { return document.getElementById(id); };
  var bubble, text, form, opts, back, current = "main";

  /* ===== الصوت: اختيار صوت عربي صريح (مصري لو موجود) + بديل أونلاين ===== */
  var voice = null, talkTimer = null, fallbackAudio = null, speakSeq = 0;

  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    var vs = window.speechSynthesis.getVoices() || [];
    var male = /shakir|naayf|hamed|maged|tarik|male|رجل/i, female = /hoda|salma|zariyah|laila|female/i;
    var ar = vs.filter(function (v) { return /^ar/i.test(v.lang); });
    voice = ar.filter(function (v) { return /^ar[-_]EG/i.test(v.lang) && male.test(v.name); })[0]
         || ar.filter(function (v) { return male.test(v.name); })[0]
         || ar.filter(function (v) { return /^ar[-_]EG/i.test(v.lang) && !female.test(v.name); })[0]
         || ar.filter(function (v) { return !female.test(v.name); })[0]
         || vs.filter(function (v) { return /^ar[-_]EG/i.test(v.lang); })[0]
         || ar[0]
         || vs.filter(function (v) { return /arab|عرب|hoda|naayf|salma|shakir/i.test(v.name); })[0]
         || null;
  }
  if ("speechSynthesis" in window) {
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;   // الأصوات بتتحمّل متأخر في كروم
  }

  function setTalking(on) {
    var d = $("hlmDrop"); if (d) d.classList.toggle("talking", !!on);
    var w = $("hlmWave"); if (w) w.classList.toggle("on", !!on);
  }
  function stopSpeech() {
    speakSeq++;
    clearTimeout(talkTimer); setTalking(false);
    if (fallbackAudio) { try { fallbackAudio.pause(); } catch (e) {} fallbackAudio = null; }
    if ("speechSynthesis" in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
  }

  /* بديل لو الجهاز مفيهوش صوت عربي: صوت جوجل العربي (غير رسمي، فصحى مبسّطة) */
  function speakOnline(s, seq) {
    var parts = s.match(/[^.!؟؟،,]+[.!؟؟،,]?/g) || [s], chunks = [], cur = "";
    parts.forEach(function (p) {
      if ((cur + p).length > 170) { if (cur) chunks.push(cur); cur = p; } else cur += p;
    });
    if (cur) chunks.push(cur);
    var i = 0;
    (function next() {
      if (seq !== speakSeq || i >= chunks.length) { if (seq === speakSeq) setTalking(false); return; }
      var a = new Audio("https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=ar&q=" + encodeURIComponent(chunks[i++].trim()));
      fallbackAudio = a;
      a.onplay = function () { if (seq === speakSeq) setTalking(true); };
      a.onended = next; a.onerror = function () { if (seq === speakSeq) setTalking(false); };
      a.play().catch(function () { if (seq === speakSeq) setTalking(false); });
    })();
  }

  var lastSpeech = "", lastKey = "";
  function speak(s, key) {
    if (!CFG.voice) return;
    lastSpeech = s; lastKey = key || "";
    stopSpeech();
    var seq = speakSeq;
    if (key) {                                   /* ملف صوت مسجّل: audio/<key>.mp3 */
      var a = new Audio(CFG.audioDir + key + ".mp3");
      fallbackAudio = a;
      a.onplay = function () { if (seq === speakSeq) setTalking(true); };
      a.onended = function () { if (seq === speakSeq) setTalking(false); };
      a.onerror = function () { if (seq === speakSeq) speakTTS(s, seq); };
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () { if (seq === speakSeq) speakTTS(s, seq); });
      return;
    }
    speakTTS(s, seq);
  }
  function speakTTS(s, seq) {
    if ("speechSynthesis" in window && voice) {
      talkTimer = setTimeout(function () {          // مهلة صغيرة بعد cancel علشان كروم ميبلعش الكلام
        if (seq !== speakSeq) return;
        try {
          var u = new SpeechSynthesisUtterance(s);
          u.voice = voice; u.lang = voice.lang || "ar-EG"; u.rate = 0.9; u.pitch = 0.8;   /* نبرة أعمق */
          u.onstart = function () { if (seq === speakSeq) setTalking(true); };
          u.onend = u.onerror = function () { if (seq === speakSeq) setTalking(false); };
          window.speechSynthesis.speak(u);
        } catch (e) { setTalking(false); }
      }, 120);
    } else {
      speakOnline(s, seq);
    }
  }

  function render(key) {
    var st = TREE[key]; if (!st) return;
    current = key;
    text.innerHTML = st.html(me.name);
    if (st.speech) speak(st.speech(me.name), key);
    opts.innerHTML = "";
    var list = typeof st.options === "function" ? st.options() : (st.options || []);
    list.forEach(function (o) {
      var el;
      if (o.href) { el = document.createElement("a"); el.href = o.href(); el.target = "_blank"; el.rel = "noopener"; }
      else {
        el = document.createElement("button"); el.type = "button";
        el.addEventListener("click", function () {
          if (o.next) render(o.next);
          else if (o.act && actions[o.act]) { closeBubble(); actions[o.act](); }
        });
      }
      el.textContent = o.t; opts.appendChild(el);
    });
    form.style.display = "none";
    opts.style.display = list.length ? "flex" : "none";
    back.style.display = key === "main" ? "none" : "block";
  }

  function showForm() {
    form.style.display = "flex"; opts.style.display = "none"; back.style.display = "none";
    text.innerHTML = "👋 أهلاً بك في المنصة<br>أنا المساعد <b>الشافعي الصغير</b> 💧<br>من فضلك اكتب اسمك ورقم تليفونك لنبدأ:";
    speak("أهلاً بك في المنصة أنا المساعد الشافعي الصغير. اكتب اسمك ورقم تليفونك علشان أبدأ أساعدك", "form");
  }

  function openBubble() {
    syncFromPlatform();
    bubble.style.display = "flex";
    if (me.name) render("main"); else showForm();
  }
  function closeBubble() {
    bubble.style.display = "none";
    stopSpeech();
  }
  function toggle() { bubble.style.display === "flex" ? closeBubble() : openBubble(); }

  function save() {
    var n = $("hlmName").value.trim(), p = $("hlmPhone").value.trim();
    if (!n || !/^[0-9+]{10,14}$/.test(p.replace(/\s/g, ""))) {
      text.innerHTML = "⚠️ اكتب اسمك ورقم تليفون صحيح علشان نبدأ.";
      return;
    }
    me.name = n; me.phone = p;
    lsSet("halim_student_name", n); lsSet("halim_student_phone", p);
    render("main");
  }

  function init() {
    bubble = $("hlmBubble"); text = $("hlmText"); form = $("hlmForm"); opts = $("hlmOptions"); back = $("hlmBack");
    var root = $("halimAssistant");
    $("hlmDrop").addEventListener("click", function (e) { e.stopPropagation(); toggle(); });
    $("hlmDrop").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    $("hlmClose").addEventListener("click", function (e) { e.stopPropagation(); closeBubble(); });
    $("hlmSave").addEventListener("click", save);
    back.addEventListener("click", function () { render("main"); });
    bubble.addEventListener("click", function (e) { e.stopPropagation(); });
    document.addEventListener("click", function (e) { if (!root.contains(e.target)) closeBubble(); });

    if (CFG.autoOpenMs > 0) setTimeout(function () { if (bubble.style.display !== "flex") openBubble(); }, CFG.autoOpenMs);

    /* تذكير دوري: لا يقاطع المحادثة لو الطالب فاتح الفقاعة */
    setInterval(function () {
      syncFromPlatform();
      if (!me.name || bubble.style.display === "flex") return;
      bubble.style.display = "flex"; form.style.display = "none"; opts.style.display = "none"; back.style.display = "none";
      text.innerHTML = "👋 طمني عليك؟<br>✨ <b>ما تنساش تصلي على النبي 💖</b> واستعين بالله وكمل مذاكرتك";
            speak("طمني عليك؟ ما تنساش بقى تصلي على النبي وتكمل مذاكرتك بعزيمة", "reminder");
    }, CFG.reminderMs);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
