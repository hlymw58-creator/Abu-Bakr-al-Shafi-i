
    var _K=[37, 91, 143, 17, 202, 66, 119, 8, 154, 33, 77, 190];function _x(s){var b=atob(s),o="";for(var i=0;i<b.length;i++)o+=String.fromCharCode(b.charCodeAt(i)^_K[i%_K.length]^((i*7+3)&255));return o;}
    try{["log","info","warn","error","debug"].forEach(function(m){console[m]=function(){};});}catch(_){}
    // --- START WORKER URL MODULE ---
    const GOOGLE_SCRIPT_URL = _x("TiXqeaZedRPSC2WIF2zHHMlR2Oh5zr1tu9EYpmL+ybELuJIivys=");
    // --- END WORKER URL MODULE ---
    const FORUM_SCRIPT_URL = _x("TiXqeaZedRPSAHaHAnHEGtZXkexwmbN148ZbsG7+zadWuJMHkTv7ZrMXO3zdJmm0F2WIGuJYZL53w6Zms7p94m6xx6B0sPcrmg7MWbsxMBzjTnu+OHyfB+0ISf1+4utRy65O+xzF3Lc0iO1ht93vfg==");
    // رابط تطبيق الويب الخاص بإدارة المحاضرات (ألصقه هنا بعد النشر)
    // ضع هنا رابط سكريبت الاشتراكات الجديد (Subscriptions.gs) بعد نشره. اتركه فارغاً لتعطيل نظام الاشتراك.
    const SUBS_SCRIPT_URL = "";
    const NO_TIMER_COURSES = ["final", "final1"]; // المراجعة النهائية (الصف الأول والثاني الثانوي): المحاضرات مفتوحة دائماً بدون مؤقت أو اشتراك أو محاولات
    const TIMERS_ENABLED = false; // ← خليها true لما تحب ترجّع مواعيد الاشتراك (7 أيام + المد)
    const SUBS_ON = () => TIMERS_ENABLED && NO_TIMER_COURSES.indexOf(currentCourse) === -1; // نظام الاشتراك والمؤقت شغال في باقي الكورسات فقط
    const SUBS_REMOTE = () => /^https:\/\/script\.google\.com\//.test(SUBS_SCRIPT_URL); // لو فاضي: يُحفظ الاشتراك في متصفح الطالب
    const SUB_HOURS = 168, EXT_HOURS = 12, MAX_TRIES = 6; // الافتراضي: 168 ساعة = 7 أيام | المد = 12 ساعة | 6 محاولات
    // إعدادات خاصة بكورس معيّن (تتغلّب على الافتراضي): hours = مدة فتح المحاضرة بعد الاشتراك | max = عدد مرات المد (كل مرة EXT_HOURS)
    const COURSE_SUB = {}; // (تم إلغاء مؤقت الـ15 يوم للمراجعة النهائية)
    const subCfg = () => COURSE_SUB[currentCourse] || { hours: SUB_HOURS, max: MAX_TRIES };
    const LECTURES_SCRIPT_URL = _x("TiXqeaZedRPSAHaHAnHEGtZXkexwmbN148ZbsG7+zadWuJMHkTv7ZrMaBnyeQE+jH16pMMlhQMZWg+N5wcB/2lP/8LMxjPl+s2H3M4o/ZRbdcFysRzjmDNV1duQo6p50zblr70bx/+02rslht93vfg==");
    // رابط تطبيق الويب الخاص بالتنبيهات العامة (Code.gs) — ألصقه هنا بعد النشر. اتركه فارغاً لتعطيل الميزة.
    const ANNOUNCEMENTS_SCRIPT_URL = _x("TiXqeaZedRPSAHaHAnHEGtZXkexwmbN148ZbsG7+zadWuJMHkTv7ZrMZK3DiTXuUF0ulSMRVQepgi7hysKdl6EjX9KF1n5cntD3gTbMGJ1PebnunD1u9M/Z+SfEl6alK9aNa6xvw5aU5s5Rht93vfg==");
    let mainAdminToken = null;
    
    // صلاحيات الأدمن والدعم تأتي من السيرفر فقط
 
    // ======================= طبقة الاتصال والتحقق =======================
    const REQUEST_TIMEOUT_MS = 20000; // نت ضعيف: مهلة أطول بدل إعادة الطلب
    const RETRY_DELAYS = [300, 700, 1200];
    const GENERIC_ERROR = "لم نتمكن من إتمام العملية الآن. برجاء المحاولة مرة أخرى بعد لحظات.";
    // أخطاء مؤقتة من السيرفر (ضغط/انتهاء مهلة) - لا تُعرض للعميل وتُعاد محاولتها
    const TRANSIENT_RE = /timeout|timed out|too many|quota|busy|service invoked|lock|exception|internal error|مشغول|انتهت المهلة|تجاوز/i;
    // رسائل تدل أن الكود مستخدم
    const USED_RE = /مستخدم|استخدم|مسبق|used|already/i;
    // أي رسالة قادمة من السيرفر تكشف مكان التخزين لا تُعرض للعميل
    const LEAK_RE = /youtube|يوتيوب|\bapi\b|https?:\/\/|sheet|spreadsheet|google|script|شيت|جوجل|جوجول|سكريبت|exception|typeerror|referenceerror|undefined|cannot read/i;
 
    function getDeviceId() {
      try {
        let d = localStorage.getItem("shafeei_did");
        if (!d || d.length < 16) { d = "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12); localStorage.setItem("shafeei_did", d); }
        return d;
      } catch (_) { return ""; }
    }
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    let sessionCreds = null; // بيانات الدخول في الذاكرة فقط ولا تُحفظ في أي مكان
 
    function safeMsg(msg, fallback) {
      const m = (msg == null ? "" : String(msg)).trim();
      if (!m || LEAK_RE.test(m)) return fallback;
      return m;
    }
 
    function toLatinDigits(str) {
      return String(str == null ? "" : str)
        .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
        .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
    }
 
    function cleanText(str) {
      return toLatinDigits(str).replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF\u00A0]/g, "").trim();
    }
 
    function normalizePhone(v) {
      let p = cleanText(v).replace(/[^\d]/g, "");
      if (p.length === 14 && p.startsWith("0020")) p = p.slice(4);
      else if (p.length === 12 && p.startsWith("20")) p = p.slice(2);
      if (p.length === 10 && p.startsWith("1")) p = "0" + p;
      return p;
    }
 
    // صيغ الرقم المحتمل تخزينها (مع الصفر / بدون الصفر / كما كتبه المستخدم)
    function phoneVariants(input) {
      const n = normalizePhone(input);
      const list = [n];
      if (n.startsWith("0")) list.push(n.slice(1));
      list.push(cleanText(input));
      return [...new Set(list.filter(Boolean))];
    }
 
    function codeVariants(input) {
      const c = cleanText(input);
      const list = [c, c.replace(/\s+/g, ""), c.toUpperCase(), c.toLowerCase()];
      return [...new Set(list.filter(Boolean))];
    }
 
    function sameCode(a, b) {
      const f = (x) => cleanText(x).replace(/[\s\-_]+/g, "").toLowerCase();
      return f(a) !== "" && f(a) === f(b);
    }
 
    function isActivatedValue(code) {
      const c = cleanText(code);
      return c !== "" && c !== "غير مفعل";
    }
 
    // نسخة بيانات الطالب تُحفظ محلياً بدون أي حقل يخص كلمة السر
    function saveStudentLocal() {
      try {
        const safe = Object.assign({}, currentStudent);
        Object.keys(safe).forEach((k) => { if (/pass|pwd|سر/i.test(k)) delete safe[k]; });
        localStorage.setItem("shafeei_student", JSON.stringify(safe));
      } catch (_) {}
    }

    // ======================= الجلسة الدائمة (محلية فقط) =======================
    // بيانات الطالب تبقى محفوظة في المتصفح، ولا يُسجَّل الخروج إلا بضغط زر "تسجيل الخروج".
    function clearSession() {
      try { localStorage.removeItem("shafeei_student"); localStorage.removeItem("shafeei_session"); localStorage.removeItem("shafeei_chat_guest"); } catch (_) {}
      try { Object.keys(localStorage).filter((k) => /^(shafeei_qt_|quiz_state_|shafeei_exams_)/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch (_) {}
    }
    function mergeUser(u) {
      if (!u || !currentStudent) return;
      const safe = Object.assign({}, u);
      Object.keys(safe).forEach((k) => { if (/pass|pwd|سر/i.test(k)) delete safe[k]; });
      if (!safe.phone) delete safe.phone;
      Object.assign(currentStudent, safe);
    }

    // محاولة واحدة: ok (نجاح مؤكد) | fail (رد قاطع من السيرفر) | transient (لا نتيجة موثوقة)
    async function callScript(url, payload) {
      const ctrl = new AbortController();
      const innerAction = payload && payload.action === "adminContentProxy" && payload.payload ? payload.payload.action : payload && payload.action;
      const timer = setTimeout(() => ctrl.abort(), innerAction === "uploadPdf" || (payload && (payload.action === "chatMedia" || (payload.action === "chatSend" && payload.file))) ? 90000 : (innerAction === "save" ? 60000 : REQUEST_TIMEOUT_MS)); // رفع الـ PDF يحتاج وقتاً أطول
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
          signal: ctrl.signal
        });
        if (!res.ok) return { type: "transient" };
        let data;
        try { data = JSON.parse(await res.text()); } catch (_) { return { type: "transient" }; }
        if (!data || typeof data !== "object") return { type: "transient" };
        if (data.code === "LOCKED" && url === GOOGLE_SCRIPT_URL) { try { setDeviceWarn(3); } catch (_) {} }
        else if (data.code && /^(BANNED)$/.test(data.code) && url === GOOGLE_SCRIPT_URL) { try { handleBlocked(data.code, data.message, payload); } catch (_) {} }
        else if (data.code === "MAINTENANCE" && url === GOOGLE_SCRIPT_URL) { try { if (window.shfShowMaintenance) window.shfShowMaintenance(data.message); } catch (_) {} }
        if (url === GOOGLE_SCRIPT_URL && data.status === "success" && (data.devWarn || payload.action === "checkStatus" || payload.action === "login")) { try { setDeviceWarn(data.devWarn ? Number(data.devWarn) : 0); } catch (_) {} }
        if (data.status === "success") return { type: "ok", data };
        const msg = String(data.message || "");
        if (data.code === "DEVICE_LIMIT") return { type: "fail", data, message: msg || DEVICE_LIMIT_MSG };
        if (TRANSIENT_RE.test(msg)) return { type: "transient" };
        return { type: "fail", data, message: msg };
      } catch (_) {
        return { type: "transient" };
      } finally {
        clearTimeout(timer);
      }
    }
 
    // Private study notes and tasks live on this browser, independently of the student's session.
    window.shfFeatureApi = function (payload) {
      payload = payload || {};
      var prefix = "shafeei:study:v1:", ctx = window.shfLectureContext ? (window.shfLectureContext() || {}) : {};
      function storageKey(p) { return prefix + encodeURIComponent(String(p.courseId || ctx.courseId || "course")) + ":" + encodeURIComponent(String(p.lectureId || ctx.lectureId || "")); }
      function read(key) { try { return JSON.parse(localStorage.getItem(key) || "{\"notes\":[],\"tasks\":[]}"); } catch (_) { return { notes: [], tasks: [] }; } }
      function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
      function find(id, listName) { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (!k || k.indexOf(prefix) !== 0) continue; var v = read(k), list = v[listName] || [], at = list.findIndex(function (x) { return x.id === id; }); if (at >= 0) return { key: k, data: v, list: list, index: at }; } return null; }
      try {
        var action = String(payload.action || ""), key = storageKey(payload), data = read(key), now = new Date().toISOString();
        if (action === "studentNotesList") return Promise.resolve({ type: "ok", data: { notes: (data.notes || []).filter(function (x) { return x.lecture_id === String(payload.lectureId || ctx.lectureId || ""); }).sort(function (a,b) { return String(b.updated_at).localeCompare(String(a.updated_at)); }) } });
        if (action === "studentNoteSave") {
          var notes = data.notes || [], old = payload.id ? find(String(payload.id), "notes") : null, item = old ? old.list[old.index] : { id: "n_" + Date.now().toString(36) + Math.random().toString(36).slice(2,8), created_at: now };
          item.course_id = String(payload.courseId || ctx.courseId || ""); item.lecture_id = String(payload.lectureId || ctx.lectureId || ""); item.title = String(payload.title || "").trim().slice(0,180) || "ملاحظة"; item.body = String(payload.body || "").trim().slice(0,10000); item.kind = String(payload.kind || "note"); item.video_second = payload.videoSecond == null ? null : Math.max(0, Math.floor(Number(payload.videoSecond) || 0)); item.updated_at = now;
          if (old) { old.list[old.index] = item; write(old.key, old.data); } else { notes.unshift(item); data.notes = notes; write(key, data); }
          return Promise.resolve({ type: "ok", data: { id: item.id } });
        }
        if (action === "studentNoteDelete") { var no = find(String(payload.id || ""), "notes"); if (no) { no.list.splice(no.index, 1); no.data.notes = no.list; write(no.key, no.data); } return Promise.resolve({ type: "ok", data: {} }); }
        if (action === "studentTasksList") return Promise.resolve({ type: "ok", data: { tasks: (data.tasks || []).filter(function (x) { return x.lecture_id === String(payload.lectureId || ctx.lectureId || ""); }).sort(function (a,b) { return Number(a.done)-Number(b.done) || String(b.updated_at).localeCompare(String(a.updated_at)); }) } });
        if (action === "studentTaskSave") {
          var tasks = data.tasks || [], oldTask = payload.id ? find(String(payload.id), "tasks") : null, task = oldTask ? oldTask.list[oldTask.index] : { id: "t_" + Date.now().toString(36) + Math.random().toString(36).slice(2,8), created_at: now };
          task.course_id = String(payload.courseId || ctx.courseId || ""); task.lecture_id = String(payload.lectureId || ctx.lectureId || ""); task.title = String(payload.title || "").trim().slice(0,180); task.done = !!payload.done; task.updated_at = now;
          if (oldTask) { oldTask.list[oldTask.index] = task; write(oldTask.key, oldTask.data); } else { tasks.unshift(task); data.tasks = tasks; write(key, data); }
          return Promise.resolve({ type: "ok", data: { id: task.id } });
        }
        if (action === "studentTaskDelete") { var ta = find(String(payload.id || ""), "tasks"); if (ta) { ta.list.splice(ta.index, 1); ta.data.tasks = ta.list; write(ta.key, ta.data); } return Promise.resolve({ type: "ok", data: {} }); }
        return Promise.resolve({ type: "fail", message: "الطلب المحلي غير معروف." });
      } catch (_) { return Promise.resolve({ type: "fail", message: "تعذر الحفظ على هذا الجهاز. تحقق من مساحة المتصفح ثم حاول مرة أخرى." }); }
    };

    // للطلبات القرائية فقط (آمنة للإعادة)
    const __inflight = {};
    function callWithRetry(url, payload, tries) {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return Promise.resolve({ type: "transient" });
      // طلبات القراءة المتطابقة (قائمة المحاضرات) تتدمج في طلب واحد بدل ما تتكرر
      const k = payload && payload.action === "list" ? url + "|list" : null;
      if (k && __inflight[k]) return __inflight[k];
      const p = __callWithRetryRaw(url, payload, tries);
      if (k) { __inflight[k] = p; const done = () => { delete __inflight[k]; }; p.then(done, done); }
      return p;
    }
    async function __callWithRetryRaw(url, payload, tries) {
      for (let i = 0; i < tries; i++) {
        const r = await callScript(url, payload);
        if (r.type !== "transient") return r;
        if (i < tries - 1) await sleep(RETRY_DELAYS[Math.min(i, RETRY_DELAYS.length - 1)]);
      }
      return { type: "transient" };
    }
 
    // ======================= الحظر / الحذف / تأمين الحساب =======================
    const BLK_KEY = "shafeei_blocked";
    function handleBlocked(code, msg, payload) {
      const phone = (payload && payload.studentPhone) || (currentStudent && currentStudent.phone) || "";
      try { localStorage.setItem(BLK_KEY, JSON.stringify({ code: code, msg: msg, phone: phone })); } catch (_) {}
      try { clearSession(); sessionCreds = null; } catch (_) {}
      showBlockOverlay(msg);
    }
    function showBlockOverlay(msg) {
      let o = document.getElementById("blkOverlay");
      if (!o) { o = document.createElement("div"); o.id = "blkOverlay"; o.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:#1b1b1b;color:#fff;align-items:center;justify-content:center;padding:24px;text-align:center;direction:rtl"; document.body.appendChild(o); }
      o.innerHTML = '<div style="max-width:420px"><div style="font-size:64px">⛔</div><h2 style="margin:12px 0">تنبيه من الإدارة</h2><p style="line-height:2;font-size:17px">' + escapeHtml(msg || "") + '</p><button class="btn-submit" id="blkRetry" style="margin-top:14px">إعادة المحاولة</button></div>';
      document.getElementById("blkRetry").onclick = recheckBlocked;
      o.style.display = "flex"; document.body.style.overflow = "hidden";
    }
    async function recheckBlocked() {
      let f = null; try { f = JSON.parse(localStorage.getItem(BLK_KEY) || "null"); } catch (_) {}
      if (!f) { location.reload(); return; }
      if (f.phone) {
        const r = await callScript(GOOGLE_SCRIPT_URL, { action: "checkStatus", studentPhone: f.phone, deviceId: getDeviceId() });
        if (r.type === "transient") return;
        if (r.type === "fail" && r.data && /^(BANNED|DELETED|LOCKED)$/.test(r.data.code)) return;
      }
      try { localStorage.removeItem(BLK_KEY); } catch (_) {}
      location.reload();
    }
    setTimeout(function () {
      let f = null; try { f = JSON.parse(localStorage.getItem(BLK_KEY) || "null"); } catch (_) {}
      if (f && f.code === "LOCKED") { try { localStorage.removeItem(BLK_KEY); } catch (_) {} return; }
      if (f && f.msg) { showBlockOverlay(f.msg); recheckBlocked(); }
    }, 0);

    // ======================= تنبيه تجاوز عدد الأجهزة (7 إلى 11 جهاز) =======================
    const DEVICE_LIMIT_MSG = "لديك 7 أجهزة مسجّل الدخول منها حالياً. سجّل الخروج من أحد أجهزتك الأخرى ثم أعد المحاولة.";
    const DEVICE_WARN_MSG = "تم تجاوز الحد الأقصى لعدد الأجهزة المسموح بها. يرجى توحيد الجهاز المستخدم وتسجيل الخروج من الأجهزة الأخرى فوراً. في حال تسجيل الدخول من أجهزة إضافية، سيتم حظر حسابك نهائياً ولن يحق لك المطالبة باسترداد قيمة الاشتراك.";
    function setDeviceWarn(count) {
      let b = document.getElementById("devWarnBar");
      if (!count || count < 7) { if (b) b.style.display = "none"; return; }
      try { if (sessionStorage.getItem("shafeei_devwarn_x") === "1") { if (b) b.style.display = "none"; return; } } catch (_) {}
      if (!b) {
        b = document.createElement("div"); b.id = "devWarnBar"; b.setAttribute("role", "alert");
        b.style.cssText = "position:sticky;top:0;z-index:2147482000;background:#b71c1c;color:#fff;padding:12px 44px 12px 16px;text-align:center;font-weight:800;font-size:15px;line-height:1.9;direction:rtl;box-shadow:0 2px 10px rgba(0,0,0,.35)";
        const t = document.createElement("span"); t.textContent = "⚠️ " + DEVICE_WARN_MSG; b.appendChild(t);
        const x = document.createElement("button"); x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "إغلاق");
        x.style.cssText = "position:absolute;top:8px;right:10px;width:30px;height:30px;border:0;border-radius:50%;background:rgba(255,255,255,.2);color:#fff;font-size:18px;font-weight:900;line-height:1;cursor:pointer";
        x.onclick = function () { try { sessionStorage.setItem("shafeei_devwarn_x", "1"); } catch (_) {} b.style.display = "none"; };
        b.appendChild(x);
        document.body.insertBefore(b, document.body.firstChild);
      }
      b.style.display = "block";
    }

    // ---- تسجيل الدخول: لا يُعلن الفشل إلا بعد تأكيد متكرر ----
    async function robustLogin(phoneInput, password) {
      // نطلق كل صيغ الرقم بالتوازي ونأخذ أول نجاح فوراً (بدون انتظار متسلسل)
      const variants = phoneVariants(phoneInput).slice(0, 1);
      const attempt = (phone) => callWithRetry(GOOGLE_SCRIPT_URL, { action: "login", studentPhone: phone, studentPassword: password, deviceId: getDeviceId() }, 2);
      return new Promise((resolve) => {
        let pending = variants.length, done = false;
        const results = [];
        variants.forEach((v, i) => attempt(v).then((r) => {
          if (done) return;
          if (r.type === "ok") { done = true; return resolve(r); }
          results[i] = r;
          if (--pending === 0) { done = true; resolve(results[0] && results[0].type === "fail" ? results[0] : { type: "uncertain" }); }
        }));
      });
    }
 
    // ---- إنشاء الحساب: تجنّب الازدواج لو ضاع الرد ----
    async function robustRegister(payload, password) {
      let ambiguous = false;
      for (let i = 0; i < 6; i++) {
        const r = await callScript(GOOGLE_SCRIPT_URL, payload);
        if (r.type === "ok") return r;
        if (r.type === "fail") {
          if (ambiguous) {
            const lg = await robustLogin(payload.studentPhone, password);
            if (lg.type === "ok") return lg;
          }
          return r;
        }
        ambiguous = true;
        const lg = await callScript(GOOGLE_SCRIPT_URL, {
          action: "login", studentPhone: payload.studentPhone, studentPassword: password, deviceId: getDeviceId()
        });
        if (lg.type === "ok") return lg;
        await sleep(RETRY_DELAYS[Math.min(i, RETRY_DELAYS.length - 1)]);
      }
      return { type: "uncertain" };
    }
 
    // ---- هل الكود مسجّل فعلاً على حساب هذا الطالب؟ ----
    async function verifyActivation(code) {
      if (!sessionCreds) return { state: "unknown" };
      const lg = await robustLogin(sessionCreds.phone, sessionCreds.password);
      if (lg.type !== "ok" || !lg.data.user) return { state: "unknown" };
      const u = lg.data.user;
      if (isActivatedValue(u.code) && sameCode(u.code, code)) return { state: "yes", user: u };
      return { state: "no" };
    }
 
    // ---- تفعيل الكود: لا يُعلن أنه مستخدم إلا بعد تأكيد ----
    async function robustActivate(codeInput) {
      const variants = codeVariants(codeInput);
      const primary = variants[0];
      const requestId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const mk = (c) => ({ action: "activateCode", studentPhone: currentStudent.phone, code: c, requestId, courseId: (typeof activatingCourse !== "undefined" ? activatingCourse : "") });
      const okResult = (data) => ({ type: "ok", data });
 
      let ambiguous = false;
      let r = { type: "transient" };
      for (let i = 0; i < 3; i++) {
        r = await callScript(GOOGLE_SCRIPT_URL, mk(primary));
        if (r.type !== "transient") break;
        ambiguous = true; // ربما نُفّذ الطلب ولم يصلنا الرد
        await sleep(RETRY_DELAYS[Math.min(i, RETRY_DELAYS.length - 1)]);
      }
 
      if (r.type === "ok") return r;
 
      if (r.type === "transient") {
        const v = await verifyActivation(primary);
        if (v.state === "yes") return okResult({ status: "success", code: primary, user: v.user });
        return { type: "uncertain" };
      }
 
      // رد قاطع بالفشل: نتحقق أولاً هل التفعيل تم فعلاً على نفس الحساب
      const used = USED_RE.test(r.message);
      if (used || ambiguous) {
        const v = await verifyActivation(primary);
        if (v.state === "yes") return okResult({ status: "success", code: primary, user: v.user });
        if (ambiguous && used && v.state === "unknown") return { type: "uncertain" };
      }
 
      // إعادة فحص (صيغ الحروف + إعادة الأساسي) قبل إعلان الفشل
      const recheck = await Promise.all(
        variants.slice(1).concat(primary).map((c) => callWithRetry(GOOGLE_SCRIPT_URL, mk(c), 2))
      );
      const win = recheck.find((x) => x.type === "ok");
      if (win) return win;
      if (recheck[recheck.length - 1].type === "fail") return r; // فشل مؤكد
      return { type: "uncertain" };
    }
 
    // تسخين الخدمات مسبقاً لإلغاء تأخير أول طلب
    function warmUpServices() {
      [GOOGLE_SCRIPT_URL, FORUM_SCRIPT_URL].forEach((u) => {
        try { fetch(u, { method: "GET", mode: "no-cors", cache: "no-store" }).catch(() => {}); } catch (_) {}
      });
    }
 
    try { warmUpServices(); } catch (_) {} // تسخين السيرفر فور فتح الصفحة (قبل ما الطالب يكتب بياناته)
    // ★ إبقاء سكربت الطلاب "ساخن" طول ما الصفحة مفتوحة (يلغي تأخير أول تسجيل دخول/إنشاء حساب بعد فترة خمول)
    try {
      setInterval(function () {
        if (document.visibilityState === "visible" && navigator.onLine !== false && !currentStudent) {
          try { fetch(GOOGLE_SCRIPT_URL, { method: "GET", mode: "no-cors", cache: "no-store" }).catch(function () {}); } catch (_) {}
        }
      }, 240000);
    } catch (_) {}

    // ===== المحاضرات اليدوية =====
    // أضف سطراً جديداً داخل أي مصفوفة. الحقل releaseAt اختياري: لو كتبته (مثال "2026-10-05T20:00:00+03:00")
    // تظهر المحاضرة تلقائياً عند هذا الموعد ويظهر التنبيه قبلها بساعتين، ولو تركته تظهر فوراً كما كانت.
    // مثال: { id: "f12", title: "المحاضرة الثانية عشر: الفقه الشافعي", link: _x("TiXqeaZedRPYDHGaByuIGJZgrthN74hC1rFuiQ=="), homeworkLink: "", releaseAt: "2026-10-05T20:00:00+03:00" },
    const tawheedLectures = [
      { id: "t1", title: "المحاضرة الأولى: التوحيد", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1Ok7reMVqC/zfbIYah7BdnuGS1GiKMxeY95Gyr1s7qwcxGfsw6h49oY6rmTvQIwe"), homeworkLink: _x("TiXqeaZedRPFDGedXGKFEt5Uk6522L016IZEvH6jxvsc5I0AmxTyVJ0zOFTBa3nfATWvSsdGQtV12uNX05cCxnj/7bQqhpJ+mm3gZIwFF2fifT+FGDW1N9dHIf50yq9E6YNTlgD3yuExtsYiu9biMLw8P1TaZQ==") },
      { id: "t2", title: "المحاضرة الثانية: التوحيد", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1OkQpfkKvRTaQI4aDx7BdnuGS1GiKMxeY95Gyr1s7qwcxGfsw6h49YY6rmTvQIwe"), homeworkLink: _x("TiXqeaZedRPFDGedXGKFEt5Uk6522L016IZEvH6jxvtI/cZz6SvRNIhYal+UT0mcQVKMI/1Acr1f4ptK3b1+3HHFlqYGtvIAvWH+QPI5Nk3dJHmFGjC0GtNdfdd1wLVHoJ5LwBG5i+x395B/4ZWyLehhZBCMIETJWDHn") },
      { id: "t3", title: "المحاضرة الثالثة: التوحيد", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1OlBuvYvjW3WPZU4NR7BdnuGS1GiKMxeY95Gyr1s7qwcxGfsw6h49IY6rmTvQIwe"), homeworkLink: _x("TiXqeaZedRPFDGedXGKFEt5Uk6522L016IZEvH6jxvsc5I0AmxTyVJ0zOk/AbnKjFzanNt9bU9VE5L1txYZw+Wvc8r8Lr5UYjxe2eYIsP07QanS6W2HhI8NhIf50yq9E6YNTlgD3yuExtsYiu9biMLw8P1TaZQ==") },
      { id: "t4", title: "المحاضرة الرابعة: التوحيد", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1OkQj/sLqhfjV4Uuah7BdnuGS1GiKMxeY95Gyr1s7qwcxGfsw6h484Y6rmTvQIwe"), homeworkLink: _x("TiXqeaZedRPFDGedXGKFEt5Uk6522L016IZEvH6jxvsc5I0AmxTyVJ0zOFXhKTvAL027KMtHQ/Vm5YtmwKRM40DF8LgBqsQVlRLnOIcTIHzBVHSiUkG+JM9XIf50yq9E6YNTlgD3yuExtsYiu9biMLw8P1TaZQ==") }
    ];
 
    const tafseerLectures = [
      { id: "tf1", title: "المحاضرة الأولى: التفسير", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1Oku/u8Qki2xb7YIKR7BdnuGS1GiMuRHbu1j/+xr55IcxGfsw6h49oY6rmTvQIwe"), homeworkLink: _x("TiXqeaZedRPHDHaDASuNEdwXxbhm++J3991nhTrCzZxOuYs=") },
      { id: "tf2", title: "المحاضرة الثانية: التفسير", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1OlIgso0kmvEXOIWDx7BdnuGS1GiMuRHbu1j/+xr55IcxGfsw6h49YY6rmTvQIwe"), homeworkLink: _x("TiXqeaZedRPFDGedXGKFEt5Uk6522L016IZEvH6jxvtIgoh2tyr7aJMUCkvmeHy3I2mLNt0GSf1/gZp/278L2TzQzaUQiZgMmTLSdvI5Nk3dJHmFGjC0GtNdfdd1wLVHoJ5LwBG5i+x395B/4ZWyLehhZBCMIETJWDHn") },
      { id: "tf3", title: "المحاضرة الثالثة: التفسير", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1OkRu8Qe7CvXV5kMah7BdnuGS1GiMuRHbu1j/+xr55IcxGfsw6h49IY6rmTvQIwe"), homeworkLink: _x("TiXqeaZedRPHDHaDASuNEdwXrvRT0uJxyKF8u0HCxY0A+P0=") },
      { id: "tf4", title: "المحاضرة الرابعة: التفسير", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtIst4QmDvyQqY3NnmYU2q+AmKeDd9Qf9Zmxr1u+rB56GWn0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: _x("TiXqeaZedRPHDHaDASuNEdwXguhC57pfzNBxtGq/xLw98oU=") },
      { id: "tf5", title: "المحاضرة الخامسة: التفسير", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtIhPMPtQr2a/wrb1fkfEHEPzLYE+9nM7xU3IZWs7RblTun0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: _x("TiXqeaZedRPHDHaDASuNEdwXr8FE9JIi2NBwlEDp5+E7n4o=") },
      { id: "tf6", title: "المحاضرة السادسة: التفسير", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtIv/4JjWnAVrwYG3/beFuxFESDGtNjRcolg5FQ0JhC71+n0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: "" },
      { id: "tf7", title: "المحاضرة السابعة: التفسير", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1Ok8vPkWqB7SZp5WEw=="), homeworkLink: "" },
      { id: "tf8", title: "المحاضرة الثامنة: التفسير", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1OktrfJwuyTbcp0GFw=="), homeworkLink: "" }
    ];
 
    const fiqhLectures = [
      { id: "f1", title: "المحاضرة الأولى: الفقه الشافعي", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtIj9IkuCTUYbdNGmj0TW2VN1eeSJFSf7Rf/JV61ZBjxmWn0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: _x("TiXqeaZedRPVTWmLXWbFSYoLw7QngecsusYE") },
      { id: "f2", title: "المحاضرة الثانية: الفقه الشافعي", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtImv8kjALBaKkRb0KUanueJHu4C5wHesUlhZFzzZx57Gyn0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: _x("TiXqeaZedRPVTWmLXWbFSYoLw7QngecsusYE") },
      { id: "f3", title: "المحاضرة الثالثة: الفقه الشافعي", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtIk/k3sxvob7IkaXnAT3CqNGzWH5BffsFX6ptX8LFS+jun0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: _x("TiXqeaZedRPVTWmLXWbFSYoLw7QngecsusYE") },
      { id: "f4", title: "المحاضرة الرابعة: الفقه الشافعي", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtIvfsLqxPdXYMrNQjbMmKZOVCsMcFlXNZHnrZEwcZLyEWn0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: _x("TiXqeaZedRPVTWmLXWbFSYoLw7QngecsusYE") },
      { id: "f5", title: "المحاضرة الخامسة: الفقه الشافعي", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtIuOos62v1T6AMa370cziiQGm9M+h+M+J25INnzb9/7jyn0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: _x("TiXqeaZedRPVTWmLXWbFSYoLw7QngecsusYE") },
      { id: "f6", title: "المحاضرة السادسة: الفقه الشافعي", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtIu48BoBnQYJoPKADdKH/DGVuZO9BjPckn15Jar5kMzFun0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: _x("TiXqeaZedRPVTWmLXWbFSYoLw7QngecsusYE") },
      { id: "f7", title: "المحاضرة السابعة: الفقه الشافعي", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtIkd8Uli2zc4M5J1vIZW2HQjG8FYh6Z+FF8Z5/9bh17m6n0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: _x("TiXqeaZedRPVTWmLXWbFSYoLw7QngecsusYE") },
      { id: "f8", title: "المحاضرة الثامنة: الفقه الشافعي", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtIs/ADqDH1bLohFVLJUGWlPkihPclHbtp5w71r4LpznH6n0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: _x("TiXqeaZedRPVTWmLXWbFSYoLw7QngecsusYE") },
      { id: "f9", title: "المحاضرة التاسعة: الفقه الشافعي", link: _x("TiXqeaZedRPFEW2YFyuNEtZfmuU71L93oY9fvWijxvtIiswBrjHzd7lVc2D/XGLFL3WWA9BHUOB0xoAnu6ZxxFmn0LkgsJ8/rSm7Za81JEH2d2WYAQ=="), homeworkLink: _x("TiXqeaZedRPVTWmLXWbFSYoLw7QngecsusYE") },
      { id: "f10", title: "المحاضرة العاشرة: الفقه الشافعي", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1OkhrdR/oxf2cvxUFw=="), homeworkLink: _x("TiXqeaZedRPJD32DBTDSUNpKk+Fh2KI06YBCuXjujL0W5I5w92SvN+FSaBc=") },
      { id: "f11", title: "المحاضرة الحادي عشر: الفقه الشافعي", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1OkJjdESsR7TVZ9Zag=="), homeworkLink: _x("TiXqeaZedRPJD32DBTDSUNpKk+Fh2KI06YBCuXjujL0W5I5+92SvN+FSaBc=") }
    ];
 
    // مراجعات: أضف محاضرات يدوية هنا بنفس الشكل (id, title, link, homeworkLink, releaseAt اختياري)
    const reviewTawheedLectures = [];
    const reviewTafseerLectures = [];
    const reviewHadithLectures = [];
    const reviewFiqhLectures = [];
    const reviewHistoryLectures = []; // مراجعة التاريخ (المراجعة النهائية - الصف الثاني)
    const reviewLogicLectures = []; // مراجعة المنطق (المراجعة النهائية - الصف الثاني)

    const osoolLectures = [
      { id: "o1", title: "المحاضرة الأولى: الحديث", link: _x("TiXqeaZedRPYDHGaByuIGJZMj/pm8rN/z78Hpg=="), homeworkLink: "" },
      { id: "o2", title: "المحاضرة الثانية: الحديث", link: _x("TiXqeaZedRPWFHPAC2qfCcxak6522L01+YhCsmWz1Oke+Iwh4zvnMKQYCx7BdnuGS1GiG/pzX/kigp9w1M0cxGfsw6h49oY+42q2NOovdFTZJmW3O0/iEsJ6Tdst4pl75YB38A/y"), homeworkLink: "" }
    ];
 
    let currentStudent = null;
    let attendanceRecords = {};
    let isRegisterMode = false;
 

    // ======================= تحية / إشعارات / تقدم / حساب =======================
    const PHONE_RE = /^01[0125]\d{8}$/;
    const firstName = () => cleanText((currentStudent && currentStudent.name) || "").split(/\s+/)[0] || "طالب";
    function greetWord() {
      const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Cairo" }).format(new Date())) % 24;
      return h < 12 ? "صباح الخير" : "مساء الخير";
    }
    function setHeaderName() {
      document.getElementById("studentNameDisplay").innerText = greetWord() + " يا " + firstName();
      applyAvatar();
    }
    function showWelcome(after) {
      const w = document.getElementById("welcomeScreen");
      document.getElementById("welcomeText").innerText = greetWord() + " يا " + firstName();
      w.style.display = "flex";
      setTimeout(() => { w.style.display = "none"; if (after) after(); }, 1000);
    }
    function toggleMenu(id, ev) {
      ev.stopPropagation();
      ["notifMenu", "profileMenu"].forEach((m) => { if (m !== id) document.getElementById(m).classList.remove("open"); });
      const el = document.getElementById(id); el.classList.toggle("open");
      if (id === "notifMenu" && el.classList.contains("open")) markNotifsRead();
    }
    document.addEventListener("click", () => document.querySelectorAll(".dropdown.open").forEach((d) => d.classList.remove("open")));

    // --- الإشعارات (محفوظة لكل طالب على جهازه) ---
    const notifKey = () => "notifs_" + (currentStudent ? currentStudent.phone : "guest");
    const getNotifs = () => { try { return JSON.parse(localStorage.getItem(notifKey()) || "[]"); } catch (_) { return []; } };
    // أنواع الإشعارات: lecture (محاضرة جديدة) | motivation (تحفيز) | streak (تقدّم) | system (عام، بدون صوت)
    const NOTIF_ICONS = { lecture: "🎓", motivation: "🚀", streak: "🔥", system: "🔔" };
    function pushNotif(text, type, opts) {
      type = NOTIF_ICONS[type] ? type : "system"; opts = opts || {};
      const list = getNotifs(); list.unshift({ t: text, at: Date.now(), read: false, type: type });
      try { localStorage.setItem(notifKey(), JSON.stringify(list.slice(0, 40))); } catch (_) {}
      renderNotifs();
      if (type !== "system" && !opts.silent) { try { showNotifToast(text, type); } catch (_) {} }
    }
    function markNotifsRead() {
      const list = getNotifs().map((n) => Object.assign(n, { read: true }));
      try { localStorage.setItem(notifKey(), JSON.stringify(list)); } catch (_) {}
      setTimeout(renderNotifs, 1500);
    }
    function renderNotifs() {
      const list = getNotifs(), unread = list.filter((n) => !n.read).length;
      const dot = document.getElementById("notifDot");
      dot.innerText = unread; dot.style.display = unread ? "flex" : "none";
      document.getElementById("notifMenu").innerHTML = list.length
        ? list.map((n) => `<div class="notif-item ${n.read ? "" : "new"} nt-${n.type || "system"}"><span class="ni-ico">${NOTIF_ICONS[n.type] || NOTIF_ICONS.system}</span><div class="ni-body">${escapeHtml(n.t)}<small>${new Date(n.at).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}</small></div></div>`).join("")
        : `<div class="notif-item">لا توجد إشعارات بعد</div>`;
    }
    // إشعار المحاضرات الجديدة: أول مرة نحفظ الموجود بدون إشعار، وبعدها أي محاضرة جديدة تنبّه الطالب
    function checkNewLectures() {
      if (!currentStudent) return;
      const k = "seen_lec_" + currentStudent.phone;
      let seen = null; try { seen = JSON.parse(localStorage.getItem(k) || "null"); } catch (_) {}
      const ids = Object.keys(lectureIndex);
      if (!Array.isArray(seen)) { try { localStorage.setItem(k, JSON.stringify(ids)); } catch (_) {} return; }
      const fresh = ids.filter((id) => !seen.includes(id));
      if (!fresh.length) return;
      const mine = studentCourseIds();
      // نمرّ على كل المحاضرات الجديدة (Array) ونُنبّه فقط لمن Course ID الخاص بها ضمن كورسات الطالب؛ الباقي يُتجاهل تماماً
      fresh.forEach((id) => {
        const l = lectureIndex[id];
        if (!l || !lectureTargetsStudent(l, mine)) return;
        const cl = lectureCourseLabel(l, mine);
        pushNotif(`تم نزول محاضرة جديدة ${l.title} (${l.subject})${cl ? " — " + cl : ""}`, "lecture");
      });
      try { localStorage.setItem(k, JSON.stringify(seen.concat(fresh))); } catch (_) {}
    }

    // --- مؤشر التقدم ---
    function renderProgress() {
      // اتنقل مؤشر التقدم للصفحة الرئيسية (قسم «مستوى تقدمك»)، فالشريط جوه الكورس اتلغى
      const box = document.getElementById("progressBox");
      if (box) box.style.display = "none";
    }

    // --- أيقونة الطالب الافتراضية حسب الاسم (ولد / بنت) ---
    const AV_BOY = "assets/img/1489ea36.jpeg?v=2.0.1";
    const AV_GIRL = "assets/img/1d979883.jpeg?v=2.0.1";
    const normName = (n) => String(n || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim().toLowerCase();
    const nameSet = (t) => new Set(t.split(/\s+/).map(normName));
    const GIRL_NAMES = nameSet("مريم ملك نور نورا نوران نورهان نورسين نورين ندي هدي مني سلمي ليلي رضوي يمني تقي لبني نجوي سلوي ليالي يارا سارا ساره دينا دنيا رنا رانيا داليا لينا لانا تاليا ميرنا ميار مايا ريتا ريتال رتال ريماس ريم ريهام رهام شهد جني جنا جنات جنه روان رغد رودينا رؤي حلا هنا هاجر زينب بسنت ايتن ايه اية ايات اسيل اسيا سجي سما سدين سيلا لارا لمار لمي تسنيم تسبيح ياسمين نرمين شيرين نسرين نادين نادية هايدي هاله هند هنادي وعد وئام ايمان اماني امال احلام انعام ابتسام انتصار سهر سحر عبير غدير كوثر مروج سندس فردوس بتول فجر وجدان حنان جيهان نيرفانا ماريا مارينا ماريان مارتينا كارين جومانا فرح مرح اروي اوليفيا جوري چوري لوجين ليان كنزي سلسبيل شذي مي ضحي ربي بيان ايلين malak mariam maryam nour sara sarah salma hana habiba shahd jana farida yasmin menna rana rahma");
    const BOY_NAMES = nameSet("حمزه اسامه طلحه عبيده حذيفه معاويه عكرمه خليفه عطيه عطا رفاعه قتاده اميه جمعه شحاته سلامه بركه حماده عرفه طه وجيه نبيه نزيه فقيه عبدالله مصطفي يحيي موسي عيسي مرتضي مجتبي رضا علاء بهاء ضياء زكريا يوشا لوقا ميشا مينا ابانوب اسلام");
    function studentAvatar(fullName) {
      const w = normName(fullName).split(/\s+/);
      const n = w[0] || "";
      if (n.startsWith("عبد") || n === "ابو") return AV_BOY;
      if (GIRL_NAMES.has(n)) return AV_GIRL;
      if (BOY_NAMES.has(n)) return AV_BOY;
      return /(ه|اء)$/.test(n) ? AV_GIRL : AV_BOY; // الأسماء اللي آخرها ة أو اء غالباً بنات
    }
    const myDefaultAvatar = () => studentAvatar((currentStudent && currentStudent.name) || "");

    // --- الصورة الشخصية (محفوظة محلياً بعد ضغطها) ---
    const avatarKey = () => "avatar_" + (currentStudent ? currentStudent.phone : "guest");
    const getAvatar = () => { try { return localStorage.getItem(avatarKey()) || ""; } catch (_) { return ""; } };
    function applyAvatar() {
      const a = document.getElementById("avatarLetter"), img = getAvatar();
      a.style.setProperty("background-image", `url("${img || myDefaultAvatar()}")`, "important");
      a.style.setProperty("background-size", "cover", "important");
      a.style.setProperty("background-position", "center", "important");
      a.innerText = "";
    }
    function compressImage(file) {
      return new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onerror = reject;
        fr.onload = () => {
          const im = new Image();
          im.onerror = reject;
          im.onload = () => {
            const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
            const m = Math.min(im.width, im.height), sx = (im.width - m) / 2, sy = (im.height - m) / 2;
            c.getContext("2d").drawImage(im, sx, sy, m, m, 0, 0, S, S);
            resolve(c.toDataURL("image/jpeg", 0.8));
          };
          im.src = fr.result;
        };
        fr.readAsDataURL(file);
      });
    }

    // --- صفحة الحساب الكاملة ---
    let pendingAvatar = null; // null = بدون تغيير، "" = حذف
    const govOptions = () => document.getElementById("regGovernorate").innerHTML;
    function picStyle(img) { return `style="background-image:url('${img || myDefaultAvatar()}')!important;background-size:cover!important;background-position:center!important"`; }
    function showPage(on) {
      if (on) { prevView = view === "account" ? prevView : view; setView("account"); }
      else setView(prevView || "courses");
    }
    function closeAccount() { showPage(false); }
    let accMode = "view";
    function openAccount() { pendingAvatar = null; renderAccountView(); showPage(true); syncAccount(); }

    // تحديث بيانات الطالب من الشيت عبر أمر الدخول الموجود (متاح طالما كلمة السر في ذاكرة الجلسة الحالية)
    async function fetchProfile() {
      if (!currentStudent || currentStudent.isAdmin || !sessionCreds) return false;
      const lg = await robustLogin(sessionCreds.phone, sessionCreds.password);
      if (lg.type === "ok" && lg.data && lg.data.user) { mergeUser(lg.data.user); saveStudentLocal(); return true; }
      return false;
    }
    async function syncAccount() {
      if (!sessionCreds) return; // بعد إعادة التحميل تُعرض آخر بيانات محفوظة من الشيت
      const el = () => document.getElementById("accSync");
      if (el()) el().innerText = "جاري تحديث بياناتك...";
      let ok = false;
      try { ok = await fetchProfile(); } catch (_) {}
      if (view !== "account" || accMode !== "view") return;
      renderAccountView(); setHeaderName();
      if (!ok && el()) el().innerText = "تعذر تحديث البيانات الآن، يتم عرض آخر بيانات محفوظة.";
    }

    function accHero(img, s) {
      return `<div class="acc-hero"><div class="acc-pic" id="accPic" ${picStyle(img)}></div>
        <h2>${escapeHtml(s.name || "طالب")}</h2><p>${greetWord()} يا ${escapeHtml(firstName())} 👋</p></div>`;
    }
    function renderAccountView() {
      accMode = "view";
      const s = currentStudent || {}, v = (x) => escapeHtml(x || "—");
      document.getElementById("accountPage").innerHTML = `
        <button class="acc-back" onclick="closeAccount()">← رجوع للمنصة</button>
        ${accHero(getAvatar(), s)}
        <div class="acc-card">
          ${accStatsHTML()}
          <div class="acc-row"><b>الاسم الكامل</b><span>${v(s.name)}</span></div>
          <div class="acc-row"><b>رقم الهاتف</b><span dir="ltr">${v(s.phone)}</span></div>
          <div class="acc-row"><b>رقم ولي الأمر</b><span dir="ltr">${v(s.parentPhone)}</span></div>
          <div class="acc-row"><b>المحافظة</b><span>${v(s.governorate)}</span></div>
          <div class="acc-row"><b>هل أنت من مصر؟</b><span>${s.nationality ? (s.nationality === "مصري" ? "نعم" : "لا") : "—"}</span></div>
          <div class="acc-row"><b>السنة الدراسية</b><span>${v(gradeLabel(resolveGrade(s)))}</span></div>
          <div class="acc-row"><b>الكورسات المشترك بها</b><span>${enrolledCoursesText()}</span></div>
          <div class="acc-row"><b>حالة الاشتراك</b><span>${isActivatedValue(s.code) ? "مُفعّل" : "غير مفعّل"}</span></div>
          <div class="acc-row"><b>كلمة المرور</b><span>***</span></div>
          <div class="acc-actions">
            <button class="btn-submit" onclick="renderAccountEdit()">✏️ تعديل البيانات</button>
            <button class="btn-submit" style="background:#ef6c00" onclick="openPass()">🔒 تغيير كلمة المرور</button>
          </div>
          <div class="acc-sync" id="accSync"></div>
        </div>`;
      if (typeof animateStats === "function") animateStats();
    }
    function renderAccountEdit() {
      accMode = "edit";
      const s = currentStudent || {}, parts = cleanText(s.name).split(/\s+/);
      const img = pendingAvatar !== null ? pendingAvatar : getAvatar();
      document.getElementById("accountPage").innerHTML = `
        <button class="acc-back" onclick="renderAccountView()">← رجوع</button>
        ${accHero(img, s)}
        <form class="acc-card" onsubmit="saveProfile(event)">
          <div class="pic-edit">
            <div class="pic-btns">
              <label class="btn-activate-code">📷 اختيار صورة<input type="file" accept="image/*" hidden onchange="pickAvatar(this)"></label>
              <button type="button" class="btn-logout" style="color:#c62828;border-color:#c62828" onclick="pendingAvatar='';renderAccountEdit()">حذف الصورة</button>
            </div>
          </div>
          <div class="form-group"><label>الاسم (ثلاثي):</label>
            <div class="name-row">
              <input id="epF" required placeholder="الأول" value="${escapeHtml(parts[0] || "")}">
              <input id="epS" required placeholder="الثاني" value="${escapeHtml(parts[1] || "")}">
              <input id="epT" required placeholder="الثالث" value="${escapeHtml(parts.slice(2).join(" "))}">
            </div></div>
          <div class="form-row">
            <div class="form-group"><label>رقم هاتف الطالب:</label><input id="epPhone" type="tel" inputmode="numeric" maxlength="11" required dir="ltr" value="${escapeHtml(s.phone || "")}"></div>
            <div class="form-group"><label>رقم ولي الأمر:</label><input id="epParent" type="tel" inputmode="numeric" maxlength="11" required dir="ltr" value="${escapeHtml(s.parentPhone || "")}"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label>المحافظة:</label><select id="epGov" required>${govOptions()}</select></div>
            <div class="form-group"><label>هل أنت من مصر؟</label><select id="epNat"><option value="مصري">نعم</option><option value="غير مصري">لا</option></select></div>
          </div>
          <div class="acc-actions">
            <button class="btn-submit" type="submit" id="epBtn">💾 حفظ التعديلات</button>
            <button class="btn-submit" type="button" style="background:#757575" onclick="pendingAvatar=null;renderAccountView()">إلغاء</button>
          </div>
          <div class="error-msg" id="epErr"></div>
        </form>`;
      document.getElementById("epGov").value = s.governorate || "";
      document.getElementById("epNat").value = s.nationality === "غير مصري" ? "غير مصري" : "مصري";
    }
    async function pickAvatar(inp) {
      const f = inp.files && inp.files[0]; if (!f) return;
      try { pendingAvatar = await compressImage(f); } catch (_) { alert("تعذر قراءة الصورة، جرّب صورة أخرى."); return; }
      const keep = ["epF","epS","epT","epPhone","epParent","epGov","epNat"].map((i) => document.getElementById(i).value);
      renderAccountEdit();
      ["epF","epS","epT","epPhone","epParent","epGov","epNat"].forEach((i, k) => { document.getElementById(i).value = keep[k]; });
    }
    async function saveProfile(e) {
      e.preventDefault();
      const g = (i) => document.getElementById(i).value;
      const err = document.getElementById("epErr"), btn = document.getElementById("epBtn");
      const show = (m) => { err.innerText = m; err.style.display = "block"; };
      err.style.display = "none";
      const parts = [g("epF"), g("epS"), g("epT")].map(cleanText);
      const phone = normalizePhone(g("epPhone")), parent = normalizePhone(g("epParent"));
      if (parts.some((p) => p.length < 2)) return show("يرجى كتابة الاسم الأول والثاني والثالث.");
      if (!PHONE_RE.test(phone)) return show("رقم هاتف الطالب يجب أن يكون 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015.");
      if (!PHONE_RE.test(parent)) return show("رقم ولي الأمر يجب أن يكون 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015.");
      if (parent === phone) return show("رقم ولي الأمر يجب أن يكون مختلفاً عن رقم الطالب.");
      if (!g("epGov")) return show("يرجى اختيار المحافظة.");
      btn.disabled = true; btn.innerText = "جاري الحفظ...";
      const oldPhone = currentStudent.phone, name = parts.join(" ");
      const r = await callWithRetry(GOOGLE_SCRIPT_URL, { action: "updateProfile", updateExisting: true, studentPhone: oldPhone, newPhone: phone, studentName: name, parentPhone: parent, governorate: g("epGov"), nationality: g("epNat") }, 3);
      const serverOk = r.type === "ok";
      const phoneChanged = phone !== normalizePhone(oldPhone);
      // نقل الصورة/الإشعارات للرقم الجديد فقط لو تأكد تغييره
      const finalPhone = (phoneChanged && !serverOk) ? oldPhone : phone;
      const img = pendingAvatar !== null ? pendingAvatar : getAvatar();
      if (finalPhone !== oldPhone) {
        ["attendance_", "notifs_", "seen_lec_"].forEach((p) => { try { const v = localStorage.getItem(p + oldPhone); if (v != null) localStorage.setItem(p + finalPhone, v); } catch (_) {} });
        try { localStorage.removeItem("avatar_" + oldPhone); } catch (_) {}
        if (sessionCreds) sessionCreds.phone = finalPhone;
      }
      Object.assign(currentStudent, { name, phone: finalPhone, parentPhone: parent, governorate: g("epGov"), nationality: g("epNat") });
      try { if (img) localStorage.setItem(avatarKey(), img); else localStorage.removeItem(avatarKey()); } catch (_) {}
      pendingAvatar = null;
      if (finalPhone !== oldPhone) { quizResults = {}; try { qzSync(false); } catch (_) {} }
      saveStudentLocal(); setHeaderName(); renderNotifs(); renderProgress();
      renderAccountView();
      if (phoneChanged && !serverOk) alert("تم حفظ التعديلات، وتعذر تغيير رقم الهاتف الآن. برجاء المحاولة لاحقاً.");
    }

    // --- تغيير كلمة المرور (نافذة مستقلة) ---
    function openPass() {
      ["pcOld", "pcNew", "pcNew2"].forEach((i) => { document.getElementById(i).value = ""; });
      document.getElementById("pcErr").style.display = "none";
      document.getElementById("passModal").style.display = "flex";
    }
    function closePass() { document.getElementById("passModal").style.display = "none"; }
    async function submitPassChange(e) {
      e.preventDefault();
      const o = document.getElementById("pcOld").value.trim(), n = document.getElementById("pcNew").value.trim(), n2 = document.getElementById("pcNew2").value.trim();
      const err = document.getElementById("pcErr"), btn = document.getElementById("pcBtn");
      const show = (m) => { err.innerText = m; err.style.display = "block"; };
      err.style.display = "none";
      if (!o) return show("يرجى إدخال كلمة المرور القديمة.");
      if (n.length < 6) return show("كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف.");
      if (n !== n2) return show("كلمتا السر الجديدتان غير متطابقتين.");
      if (n === o) return show("كلمة المرور الجديدة يجب أن تختلف عن القديمة.");
      btn.disabled = true; btn.innerText = "جاري الحفظ...";
      try {
        // 1) التحقق من صحة كلمة المرور القديمة أولاً (بدون تغيير الجلسة الحالية)
        const chk = await robustLogin(currentStudent.phone, o);
        if (chk.type === "fail") return show("كلمة المرور القديمة غير صحيحة.");
        if (chk.type !== "ok") return show(GENERIC_ERROR);
        // 2) القديمة صحيحة: نحدّث كلمة المرور الجديدة في الشيت
        let r = await callWithRetry(GOOGLE_SCRIPT_URL, { action: "changePassword", updateExisting: true, studentPhone: currentStudent.phone, oldPassword: o, newPassword: n, studentPassword: n }, 3);
        if (r.type !== "ok") { const v = await robustLogin(currentStudent.phone, n); if (v.type === "ok") r = { type: "ok" }; }
        if (r.type === "ok") {
          sessionCreds = { phone: currentStudent.phone, password: n };
          closePass(); pushNotif("تم تغيير كلمة المرور بنجاح"); alert("تم تغيير كلمة المرور بنجاح ✅");
        } else show(r.type === "fail" ? safeMsg(r.message, GENERIC_ERROR) : GENERIC_ERROR);
      } finally { btn.disabled = false; btn.innerText = "تغيير كلمة المرور"; }
    }


    // ======================= الكورسات والعرض والوضع الليلي =======================
    // لإضافة كورس جديد: أضف عنصراً هنا (بطاقة «جدولي الأسبوعي» تظهر تلقائياً داخل أي كورس جديد ولها جدول مستقل لكل كورس). isActive يحدد هل الطالب مشترك (يمكن ربطه بحقل آخر مستقبلاً).
    // ولجعل محاضرة خاصة بكورس معيّن اكتب في المحاضرة اليدوية: courses: ["term1"]  (بدونها تظهر في كل الكورسات)
    // الاشتراك المجاني: يُحفظ على الجهاز ويُسجَّل في شيت المتابعة (شيت «مشتركو المراجعة النهائية»)
    const enrKey = () => "enr_" + (currentStudent ? normalizePhone(currentStudent.phone) : "");
    function getEnr() { try { return JSON.parse(localStorage.getItem(enrKey()) || "{}") || {}; } catch (_) { return {}; } }
    function setEnr(o) { try { localStorage.setItem(enrKey(), JSON.stringify(o || {})); } catch (_) {} }
    const isEnrolled = (id) => {
      if (getEnr()[id]) return true;
      const u = currentStudent || {};
      if (u.enrolled && u.enrolled[id]) return true;
      const c = u.courses, arr = Array.isArray(c) ? c.map(String) : String(c || "").split(/[,،\s]+/);
      return arr.indexOf(id) >= 0;
    };
    // صور أغلفة الكورسات: ضع رابط الصورة بين العلامتين (رابط جوجل درايف العادي يتحوّل تلقائياً — لازم الصورة تكون "أي شخص لديه الرابط يمكنه العرض"). فاضي = تظهر الأيقونة.
    const COURSE_COVERS = {
      term1: "https://drive.google.com/file/d/14QBRj4vGPXEm680xSuNkWY-OI43q8L45/view?usp=sharing",
      final: "https://drive.google.com/file/d/1hK27-xLTzCEqJ5y-kclW58s7SZr1-V15/view?usp=sharing",
      final1: "https://drive.google.com/file/d/1hK27-xLTzCEqJ5y-kclW58s7SZr1-V15/view?usp=sharing", // نفس غلاف المراجعة النهائية لتانية ثانوي
      prep1: "", prep2: "", prep3: "" // أغلفة كورسات الإعدادي (اختياري)
    };
    function coverUrl(u) {
      u = String(u || "").trim(); if (!u) return "";
      if (/drive\.google\.com/.test(u)) { const m = u.match(/\/d\/([\w-]{10,})/) || u.match(/[?&]id=([\w-]{10,})/); if (m) return "https://lh3.googleusercontent.com/d/" + m[1] + "=w720-rw"; }
      if (/^https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]+$/.test(u)) return u + "=w720-rw"; // WebP مصغّر بدل الصورة الأصلية
      return u;
    }
    // الكورسات المجانية المقفولة على محاضراتها فقط: لا يظهر فيها إلا ما تم تحديد كورسه صراحةً من لوحة التحكم
    // ======================= الصفوف الدراسية (Grade routing) =======================
    // ★ للتحكم في الدفعة الحالية عدّل القيم التالية فقط ★
    //   legacyPromoteOn : تاريخ ترقية الطلاب الحاليين (اللي مسجلين قبل إضافة خانة الصف) من legacyBefore إلى legacyAfter تلقائياً.
    //   الطالب الجديد بيتحدد صفه من اختياره وقت التسجيل ولا يتأثر بهذا التاريخ.
    const GRADE_CFG = { guestDefault: "2", legacyBefore: "2", legacyAfter: "3", legacyPromoteOn: "2027-05-07" };
    const GRADES = [
      { id: "11", stage: "prep", label: "الصف الأول الإعدادي" }, { id: "12", stage: "prep", label: "الصف الثاني الإعدادي" }, { id: "13", stage: "prep", label: "الصف الثالث الإعدادي" },
      { id: "1", stage: "sec", label: "الصف الأول الثانوي" }, { id: "2", stage: "sec", label: "الصف الثاني الثانوي" }, { id: "3", stage: "sec", label: "الصف الثالث الثانوي" }
    ];
    const STAGES = [{ id: "prep", label: "المرحلة الإعدادية" }, { id: "sec", label: "المرحلة الثانوية" }];
    const isPrepGrade = (g) => /^1[1-3]$/.test(String(g));
    const gradeLabel = (g) => (GRADES.find((x) => x.id === String(g)) || {}).label || "";
    const gradeKey = (p) => "shafeei_grade_" + normalizePhone(p || "");
    function normGrade(raw) {
      let s = String(raw == null ? "" : raw).trim(); if (!s) return "";
      s = s.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632));
      if (/^(1[1-3]|[1-3])$/.test(s)) return s;
      if (/عداد/.test(s)) return /ثالث/.test(s) ? "13" : /ثاني/.test(s) ? "12" : /أول|اول/.test(s) ? "11" : "";
      if (/ثالث/.test(s)) return "3"; if (/ثاني/.test(s)) return "2"; if (/أول|اول/.test(s)) return "1";
      return "";
    }
    function saveGradeLocal(phone, g) { try { localStorage.setItem(gradeKey(phone), String(g)); } catch (_) {} }
    function resolveGrade(u) {
      if (!u) return GRADE_CFG.guestDefault;
      let g = normGrade(u.grade || u.gradeLevel || u["الصف الدراسي"]);
      if (!g) { try { g = normGrade(localStorage.getItem(gradeKey(u.phone))); } catch (_) {} }
      if (g) return g;
      const t = new Date(GRADE_CFG.legacyPromoteOn + "T00:00:00+02:00").getTime();
      return Date.now() >= t ? GRADE_CFG.legacyAfter : GRADE_CFG.legacyBefore;
    }
    let guestViewGrade = (() => { try { return normGrade(sessionStorage.getItem("shafeei_view_grade")) || GRADE_CFG.guestDefault; } catch (_) { return GRADE_CFG.guestDefault; } })();
    const gradeLocked = () => !!currentStudent && !currentStudent.isAdmin;
    const viewGrade = () => (gradeLocked() ? resolveGrade(currentStudent) : guestViewGrade);
    function setViewGrade(g) {
      guestViewGrade = normGrade(g) || GRADE_CFG.guestDefault;
      try { sessionStorage.setItem("shafeei_view_grade", guestViewGrade); } catch (_) {}
      renderCourses();
    }
    function gradeBarHTML() {
      if (gradeLocked()) return `<div class="grade-bar-fixed" style="grid-column:1/-1">🎓 ${escapeHtml(gradeLabel(viewGrade()))}</div>`;
      return `<div class="grade-stages" style="grid-column:1/-1">` + STAGES.map((st) => `<div class="grade-stage"><b>${st.label}</b><div class="grade-bar" role="tablist">` +
        GRADES.filter((x) => x.stage === st.id).map((x) => `<button type="button" role="tab" aria-selected="${x.id === viewGrade()}" class="grade-tab ${x.id === viewGrade() ? "on" : ""}" onclick="setViewGrade('${x.id}')">${x.label.replace("الصف ", "").replace(/ (الإعدادي|الثانوي)$/, "")}</button>`).join("") + `</div></div>`).join("") + `</div>`;
    }
    // grades في كل كورس: الصفوف اللي يظهر لها الكورس (مثال لكورس الصف الثالث: grades: ["3"] — ولكورس للصفين: grades: ["2","3"])
    const PREP_COURSE_IDS = []; // بتتملي تلقائياً من COURSES
    const STRICT_COURSES = ["final", "final1"];
    // الكورس المدفوع: لازم يكون من صف الطالب + (كود مفعّل أو الكورس مسجّل على حسابه من السيرفر)
    const paidActive = (u, id, g) => !!u && (!!u.isAdmin || (resolveGrade(u) === g && (isActivatedValue(u.code) || (Array.isArray(u.courses) && u.courses.indexOf(id) >= 0))));
    // ★ لإضافة كورس إعدادي لاحقاً: أضف سطراً داخل COURSES، مثال (أولى إعدادي):  , prepCourse("prep1", "11", "أولى إعدادي")  — ولتانية "prep2","12" ولتالتة "prep3","13" ★
    const prepCourse = (id, g, name) => ({ id: id, price: "", grades: [g], icon: "📘", title: "كورس الترم الأول — " + name, sub: "منصة الشافعي الصغير", desc: "التوحيد • التفسير • الفقه • الحديث • المراجعات", isActive: (u) => paidActive(u, id, g) });
    const COURSES = [
      { id: "term1", price: "200 جنيه", grades: ["2"], icon: "📖", title: "كورس الترم الأول", sub: "منصة الشافعي الصغير", desc: "التوحيد • التفسير • الفقه • الحديث • المراجعات",
        isActive: (u) => paidActive(u, "term1", "2") },
      { id: "final", price: "0 جنيه", grades: ["2"], icon: "🎯", title: "المراجعة النهائية", sub: "كورس مجاني للجميع", desc: "مراجعة التوحيد • التفسير • الحديث • الفقه الشافعي • التاريخ — ومعاك جدولك ونظام المتابعة", free: true,
        isActive: (u) => !!u && (isEnrolled("final") || !!u.isAdmin) },
      { id: "final1", price: "0 جنيه", grades: ["1"], icon: "🎯", title: "كورس المراجعة النهائية", sub: "كورس مجاني — الصف الأول الثانوي", desc: "مراجعة نهائية لمنهج الصف الأول الثانوي: محاضرات فيديو • ملفات PDF • واجبات إلكترونية", free: true,
        isActive: (u) => !!u && (isEnrolled("final1") || !!u.isAdmin) },
    ];
    COURSES.forEach((c) => { if (c.grades && c.grades.every(isPrepGrade)) { PREP_COURSE_IDS.push(c.id); STRICT_COURSES.push(c.id); } });
    COURSES.forEach((c) => { Object.defineProperty(c, "cover", { get: () => coverUrl(COURSE_COVERS[c.id]) }); });
    let currentCourse = COURSES[0].id, view = "courses", prevView = "courses", activatingCourse = COURSES[0].id;
    // الكورسات المسموحة لصف معيّن (الأدمن يشوف كل شيء)
    const gradeCourseIds = (g) => COURSES.filter((c) => !c.grades || c.grades.includes(g)).map((c) => c.id);
    const lectureGradeOk = (l) => { if (!gradeLocked()) return true; const ids = gradeCourseIds(viewGrade()); return (l.courses && l.courses.length) ? l.courses.some((c) => ids.includes(c)) : !isPrepGrade(viewGrade()); };
    const inCourse = (l) => lectureGradeOk(l) && (STRICT_COURSES.includes(currentCourse) ? !!(l.courses && l.courses.includes(currentCourse)) : (!l.courses || !l.courses.length || l.courses.includes(currentCourse)));

    function setView(v) {
      view = v;
      if (window.shfCart) shfCart.toggle(false);
      document.getElementById("coursesPage").style.display = v === "courses" ? "" : "none";
      document.getElementById("mainContainer").style.display = v === "course" ? "" : "none";
      document.getElementById("accountPage").style.display = v === "account" ? "block" : "none";
      if (v === "courses") { renderCourses(); refreshStatus(); }
      if (v === "course") { showSubjectGrid(); renderAll(); }
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(pinFooter, 50);
    }
    function toggleCourseDesc(btn) {
      const p = btn.previousElementSibling; if (!p) return;
      const open = p.classList.toggle("clamp") === false;
      btn.textContent = open ? "عرض أقل ▴" : "عرض المزيد ▾";
    }
    function renderCourses() {
      const g = document.getElementById("coursesGrid"); if (!g) return;
      const gr = viewGrade(), list = COURSES.filter((c) => !c.grades || c.grades.includes(gr));
      list.forEach((c) => window.shfNorm && shfNorm(c));
      g.innerHTML = gradeBarHTML() + (list.length ? "" : `<div class="grade-empty" style="grid-column:1/-1">لا توجد كورسات لهذا الصف حالياً، وستُضاف قريباً إن شاء الله 🌿</div>`) + list.map((c) => {
        const on = c.isActive(currentStudent);
        const cov = c.cover ? `style="background:linear-gradient(rgba(0,0,0,.22),rgba(0,0,0,.5)),url('${escapeHtml(c.cover).replace(/'/g, "%27")}') center/cover;min-height:170px"` : "";
        return `<div class="course-card"><div class="course-cover" ${cov}>${c.cover ? "" : c.icon}<span class="badge ${on ? "on" : ""}">${on ? (c.free ? "مجاني • مُشترك" : "مُشترك") : (c.free ? "مجاني — اشترك الآن" : "غير مشترك")}</span></div>
          <div class="course-body">${c.price ? `<div class="course-price" style="display:inline-block;margin:0 0 8px;padding:4px 16px;border-radius:999px;font-weight:800;font-size:16px;${c.free ? "background:#e8f5e9;color:#1b5e20;border:1px solid #81c784" : "background:#fff3e0;color:#e65100;border:1px solid #ffb74d"}">${c.free ? "🎁 مجاناً • " : "💰 "}${escapeHtml(c.price)}</div>` : ""}<h3>${escapeHtml(c.title)}</h3><b style="font-size:14px">${escapeHtml(c.sub)}</b><p class="course-desc${String(c.desc || '').length > 100 ? ' clamp' : ''}">${escapeHtml(c.desc)}</p>${String(c.desc || '').length > 100 ? `<button type="button" class="desc-more" onclick="toggleCourseDesc(this)">عرض المزيد ▾</button>` : ""}
          ${c.free && !on ? "" : `<button class="btn-submit" onclick="enterCourse('${c.id}')">📖 عرض التفاصيل</button>`}
          ${on ? "" : c.free ? `<button class="btn-submit" style="background:#2e7d32" onclick="openFreeSub('${c.id}')">🎁 اشترك مجاناً</button>` : `<button class="btn-submit" style="background:#ef6c00" onclick="shfCart.add('${c.id}')">إضافة إلى السلة</button>`}
          </div></div>`; // --- END FIX: course card ---
      }).join("");
    }
    // ★ صور كروت الصفوف: ضع رابط صورة (جوجل درايف أو مباشر) لكل صف، ولو فاضي يظهر لون ورقم الصف ★
    const GRADE_COVERS = { "11": "grade-prep1.webp", "12": "grade-prep2.webp", "13": "grade-prep3.webp", "1": "grade-sec1.webp", "2": "grade-sec2.webp", "3": "grade-sec3.webp" };
    let homeGrade = null; // null = الواجهة الرئيسية، غير كده = صفحة صف
    function openGrade(g) {
      document.body.classList.remove("shf-all");
      homeGrade = g;
      if (g && !gradeLocked()) setViewGrade(g); else renderCourses();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function gradeCardsHTML() {
      const list = gradeLocked() ? GRADES.filter((x) => x.id === viewGrade()) : GRADES;
      return '<div class="gr-home">' + STAGES.map((st) => {
        const cards = list.filter((x) => x.stage === st.id).map((x) => {
          const img = coverUrl(GRADE_COVERS[x.id]);
          return `<button type="button" class="gr-card" onclick="openGrade('${x.id}')"><span class="gr-img${img ? " has-img" : ""}">${x.id.slice(-1)}${img ? `<img src="${escapeHtml(img)}" alt="${x.label}" width="640" height="640" loading="lazy" decoding="async" onerror="this.parentNode.classList.remove('has-img');this.remove()">` : ""}</span><span class="gr-box"><b>${x.label}</b><span>جميع كورسات ${x.label}</span></span></button>`;
        }).join("");
        return cards ? `<h3 class="gr-stage">${st.label}</h3><div class="gr-row">${cards}</div>` : "";
      }).join("") + '</div>';
    }
    function goHome() {
      document.body.classList.remove("shf-all");
      homeGrade = null;
      document.querySelectorAll(".dropdown.open").forEach((d) => d.classList.remove("open"));
      closeAccountIfAny(); setView("courses");
    }
    function closeAccountIfAny() { const p = document.getElementById("accountPage"); if (p) p.style.display = "none"; }
    function enterCourse(id) {
      const c = COURSES.find((x) => x.id === id); if (window.shfNorm) shfNorm(c);
      if (c && gradeLocked() && c.grades && !c.grades.includes(viewGrade())) return; // كورس صف آخر
      if (c && c.free && !c.isActive(currentStudent)) { openFreeSub(id); return; }
      if (c && c.grades && !c.grades.includes(viewGrade())) { guestViewGrade = c.grades[0]; }
      if (c && c.grades) homeGrade = viewGrade();
      currentCourse = id; try { localStorage.setItem("shf_last_course", id); } catch (_) {} setView("course");
    }
    // نافذة تأكيد الاشتراك المجاني
    function openFreeSub(id) {
      const c = COURSES.find((x) => x.id === id); if (!c) return;
      if (gradeLocked() && c.grades && !c.grades.includes(viewGrade())) return;
      if (!currentStudent) { openAuth(() => openFreeSub(id)); return; }
      let m = document.getElementById("freeSubModal");
      if (!m) { m = document.createElement("div"); m.id = "freeSubModal"; m.className = "hl-back"; document.body.appendChild(m); }
      m.innerHTML = `<div class="hl-box"><div class="hl-fb" style="font-size:54px">${c.icon}</div><h3>الاشتراك في ${escapeHtml(c.title)}</h3><p>الاشتراك <b>مجاني بالكامل</b> ولا يحتاج كود تفعيل. هل تؤكد اشتراكك في الكورس؟</p>
        <div style="display:flex;gap:8px"><button type="button" class="btn-submit" id="fsOk" style="flex:1;background:#2e7d32">✅ تأكيد الاشتراك</button><button type="button" class="btn-submit" id="fsNo" style="flex:1;background:#78909c">إلغاء</button></div></div>`;
      m.classList.add("show");
      m.querySelector("#fsNo").onclick = () => m.classList.remove("show");
      m.querySelector("#fsOk").onclick = () => {
        const e = getEnr(); e[id] = e[id] || Date.now(); setEnr(e);
        try { currentStudent.enrolled = Object.assign({}, currentStudent.enrolled || {}, e); saveStudentLocal(); } catch (_) {}
        try { localStorage.setItem("enrq_" + normalizePhone(currentStudent.phone), "1"); } catch (_) {}
        try { renderCourses(); } catch (_) {}
        try { pushNotif("تم الاشتراك في " + c.title + " بنجاح 🎉"); } catch (_) {}
        try { callScript(GOOGLE_SCRIPT_URL, { action: "enrollCourse", studentPhone: currentStudent.phone, course: id }); } catch (_) {}
        if (window.trkEnroll) window.trkEnroll(id);
        m.innerHTML = `<div class="hl-box"><div class="hl-fb" style="font-size:54px">🎉</div><h3>تم الاشتراك بنجاح</h3><p>أنت الآن مشترك في <b>${escapeHtml(c.title)}</b> مجاناً، وتم تسجيل اشتراكك عند الأستاذ.</p>
          <button type="button" class="btn-submit" id="fsGo">📖 عرض التفاصيل</button></div>`;
        m.querySelector("#fsGo").onclick = () => { m.classList.remove("show"); enterCourse(id); };
      };
    }
    // مزامنة حالة التفعيل من قاعدة البيانات بهدوء (إن كانت بيانات الدخول متاحة في الجلسة)
    let statusBusy = false, statusAt = 0;
    async function refreshStatus() {
      if (statusBusy || !sessionCreds || Date.now() - statusAt < 15000) return;
      statusBusy = true; statusAt = Date.now();
      try {
        const lg = await robustLogin(sessionCreds.phone, sessionCreds.password);
        if (lg.type === "ok" && lg.data.user && cleanText(lg.data.user.code) !== cleanText(currentStudent.code)) {
          currentStudent.code = lg.data.user.code; saveStudentLocal(); renderAll();
        }
      } finally { statusBusy = false; }
    }
    // ===== التحقق من الحساب عند كل فتح للموقع =====
    // يسأل السيرفر: هل الحساب ما زال موجوداً؟ هل هو مفعّل فعلاً؟ (قراءة مباشرة من الشيت)
    // - حساب محذوف  => تسجيل خروج فوري ومسح الجلسة المحلية
    // - غير مفعّل في الشيت => إلغاء التفعيل محلياً (حتى لو عدّل الطالب بيانات المتصفح)
    // أخطاء الشبكة/السيرفر المؤقتة لا تُخرج الطالب أبداً.
    // يؤكد أن الحساب محذوف فعلاً: 4 فحوصات متباعدة × صيغ الرقم، وأي رد "موجود" يلغي الحذف فوراً
    async function confirmAccountGone() {
      const phones = (function () { try { return phoneVariants(currentStudent.phone).slice(0, 2); } catch (_) { return [currentStudent.phone]; } })();
      let gone = 0;
      for (let round = 0; round < 4; round++) {
        if (round) await sleep(2500);
        let alive = false, sawGone = false;
        for (const ph of phones) {
          const r = await callScript(GOOGLE_SCRIPT_URL, { action: "checkStatus", studentPhone: ph, deviceId: getDeviceId() });
          if (r.type === "ok") { alive = true; break; }
          if (r.type === "fail" && r.data && (r.data.code === "GONE" || r.data.code === "DELETED")) sawGone = true;
        }
        if (alive) return false;
        if (!sawGone) return false; // رد غير حاسم (شبكة/ضغط) = لا حذف
        gone++;
      }
      // حماية إضافية: لو عندنا كلمة السر في الجلسة نجرّب الدخول الفعلي قبل الحكم
      if (sessionCreds) {
        const lg = await robustLogin(sessionCreds.phone, sessionCreds.password);
        if (lg.type === "ok") return false;
        if (lg.type !== "fail") return false;
      }
      return gone >= 4;
    }
    let aliveBusy = false, aliveAt = 0;
    async function verifyAccountAlive(force) {
      if (aliveBusy || !currentStudent || currentStudent.isAdmin || !currentStudent.phone) return;
      if (!force && Date.now() - aliveAt < 90000) return;
      aliveBusy = true; aliveAt = Date.now();
      try {
        const r = await callWithRetry(GOOGLE_SCRIPT_URL, { action: "checkStatus", studentPhone: currentStudent.phone, deviceId: getDeviceId() }, 3);
        if (r.type === "ok" && r.data) {
          if (r.data.ct) { currentStudent.ct = r.data.ct; currentStudent.courses = r.data.courses; currentStudent.isSupport = r.data.isSupport; saveStudentLocal(); }
          if (!r.data.active && isActivatedValue(currentStudent.code)) {
            currentStudent.code = "غير مفعل"; saveStudentLocal(); renderAll();
          } else if (r.data.active && !isActivatedValue(currentStudent.code)) {
            currentStudent.code = r.data.code; saveStudentLocal(); renderAll();
          }
        } else if (r.type === "fail" && r.data && r.data.code === "DEVICE_LIMIT") {
          clearSession(); sessionCreds = null;
          alert(r.data.message || DEVICE_LIMIT_MSG);
          location.reload();
        } else if (r.type === "fail" && r.data && (r.data.code === "GONE" || r.data.code === "DELETED")) {
          // لا نُخرج الطالب إلا بعد تأكيد الحذف عدة مرات وبصيغ الرقم المختلفة
          // تم إيقاف الإخراج التلقائي: كل الحسابات مقبولة ولا يُحذف/يُخرج أي طالب بسبب رد GONE/DELETED
          // (السبب غالباً تأخر كتابة الصف في الشيت أو اختلاف صيغة الرقم، وليس حذفاً حقيقياً)
        }
      } catch (_) {
      } finally { aliveBusy = false; }
    }
    document.addEventListener("visibilitychange", () => { if (!document.hidden) verifyAccountAlive(); });
    setInterval(() => { if (!document.hidden) verifyAccountAlive(); }, 300000);
    // ---- بطاقات المراجعات الكبيرة ----
    const REV_CARDS = [
      { id: "revTawheed", subj: "مراجعة توحيد", title: "مراجعة التوحيد",        grad: "linear-gradient(135deg,#0b3d5c,#1a73e8)" },
      { id: "revTafseer", subj: "مراجعة تفسير", title: "مراجعة التفسير",        grad: "linear-gradient(135deg,#4a148c,#8e24aa)" },
      { id: "revHadith",  subj: "مراجعة حديث",  title: "مراجعة الحديث",         grad: "linear-gradient(135deg,#7a3e00,#ef6c00)" },
      { id: "revFiqh",    subj: "مراجعة فقه",   title: "مراجعة الفقه الشافعي", grad: "linear-gradient(135deg,#0d3b12,#2e7d32)" },
      { id: "revHistory", subj: "مراجعة تاريخ", title: "مراجعة التاريخ",        grad: "linear-gradient(135deg,#4e342e,#8d6e63)", courses: ["final"] },
      { id: "revLogic",   subj: "مراجعة منطق",  title: "مراجعة المنطق",         grad: "linear-gradient(135deg,#1a237e,#5c6bc0)", courses: ["final"] }
    ];
    const revCardsFor = () => REV_CARDS.filter((c) => !c.courses || c.courses.includes(currentCourse));
    let revOpen = null; // null = شبكة بطاقات المراجعات | id المادة المفتوحة (صفحة مستقلة للمحاضرات)
    function renderReviewCards() {
      const g = document.getElementById("revGrid"); if (!g) return;
      g.style.display = revOpen ? "none" : "";
      const h = document.querySelector("#reviewTab > .section-title"); if (h) h.style.display = revOpen ? "none" : "";
      g.innerHTML = revCardsFor().map((c, i) => {
        const s = SUBJECTS.find((x) => x.name === c.subj), ls = s ? visibleFor(s) : [];
        const total = ls.length, done = ls.filter((l) => attendanceRecords[l.id]).length, pct = total ? Math.round((done / total) * 100) : 0;
        return `<article class="subject-card rev-card" role="button" tabindex="0" style="animation-delay:${i * 60}ms" onclick="pickReview('${c.id}')" onkeydown="if(event.key==='Enter')pickReview('${c.id}')">
          <div class="subject-banner" style="background:${c.grad}"><h3 class="subject-title rev-title">${escapeHtml(c.title)}</h3><span class="subject-meta">${total} محاضرة • أتممت ${done}</span></div>
          <div class="subject-body"><div class="sc-bar"><div class="sc-fill" style="width:${pct}%"></div></div><div class="rev-pct"><span>التقدّم</span><b>${pct}%</b></div><button type="button" class="btn-submit subject-enter">الدخول</button></div></article>`;
      }).join("");
      document.querySelectorAll("#reviewTab .sub-content").forEach((e) => e.classList.toggle("active", e.id === revOpen));
    }
    // فتح مادة المراجعة كصفحة مستقلة (المحاضرات داخلها فقط) — زر الرجوع يعيدك لبطاقات المراجعات
    function pickReview(id) {
      
      const c = REV_CARDS.find((x) => x.id === id); if (!c) return;
      revOpen = id; renderReviewCards();
      document.getElementById("courseTitle").innerText = c.title;
      document.getElementById("courseBackBtn").innerText = "← المراجعات";
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(pinFooter, 50);
    }
    function closeReviewSubject() {
      revOpen = null; renderReviewCards();
      const sc = (typeof SUBJECT_CARDS !== "undefined") ? SUBJECT_CARDS.find((x) => x.tab === "reviewTab" && (!x.courses || x.courses.includes(currentCourse))) : null;
      if (sc) document.getElementById("courseTitle").innerText = sc.title;
      document.getElementById("courseBackBtn").innerText = "← المواد";
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(pinFooter, 50);
    }
    function switchSub(id, btn) {
      
      document.querySelectorAll(".sub-content").forEach((e) => e.classList.remove("active"));
      document.querySelectorAll(".sub-btn").forEach((e) => e.classList.remove("active"));
      document.getElementById(id).classList.add("active"); btn.classList.add("active");
    }
    function updateThemeBtn() {
      const b = document.getElementById("themeBtn"); if (!b) return;
      const dark = document.documentElement.dataset.theme === "dark";
      b.setAttribute("aria-pressed", String(dark));
      b.title = dark ? (document.documentElement.lang === "en" ? "Switch to light mode" : "التبديل إلى الوضع الفاتح") : (document.documentElement.lang === "en" ? "Switch to dark mode" : "التبديل إلى الوضع الداكن");
    }
    function toggleTheme() {
      const d = document.documentElement, next = d.dataset.theme === "dark" ? "light" : "dark";
      d.dataset.theme = next; try { localStorage.setItem("shafeei_theme", next); } catch (_) {}
      updateThemeBtn();
    }
    // يُبقي الشريط السفلي في قاع الصفحة حتى لو المحتوى قصير
    function pinFooter() {
      const f = document.getElementById("siteFooter"); if (!f) return;
      f.style.marginTop = "40px";
      const gap = window.innerHeight - document.documentElement.scrollHeight;
      if (gap > 0) f.style.marginTop = (40 + gap) + "px";
    }
    function initFooter() {
      const y = document.getElementById("ftYear");
      if (y) y.innerText = new Date().getFullYear();
      updateThemeBtn();
      pinFooter();
      window.addEventListener("resize", pinFooter);
      if (window.ResizeObserver) new ResizeObserver(pinFooter).observe(document.body);
    }

    /* فتح كورس الطالب مباشرة من البيانات المحفوظة على الجهاز، والتأكد من السيرفر يحصل بعدها في الخلفية */
let shfAutoDone = false, shfTouched = false;
["pointerdown", "keydown"].forEach((ev) => addEventListener(ev, () => { shfTouched = true; }, { once: true, passive: true }));
function shfOpenMyCourse(force) {
  if (shfAutoDone || (!force && shfTouched) || !currentStudent || currentStudent.isAdmin || view !== "courses" || location.hash || location.search) return;
  const mine = COURSES.filter((c) => { try { if (window.shfNorm) shfNorm(c); return c.isActive(currentStudent) && !(gradeLocked() && c.grades && !c.grades.includes(viewGrade())); } catch (_) { return false; } });
  if (!mine.length) return;
  let last = null; try { last = localStorage.getItem("shf_last_course"); } catch (_) {}
  const c = mine.find((x) => x.id === last) || mine.find((x) => !x.free) || mine[0];
  shfAutoDone = true;
  enterCourse(c.id);
  [4000, 12000].forEach((ms) => setTimeout(() => { try { if (view === "course" && currentCourse === c.id && currentStudent && !c.isActive(currentStudent)) goHome(); } catch (_) {} }, ms));
}

function checkAuth() {
      let savedStudent = null;
      try { savedStudent = JSON.parse(localStorage.getItem("shafeei_student") || "null"); } catch (_) { savedStudent = null; }
      if (savedStudent && typeof savedStudent === "object") {
        currentStudent = savedStudent;
        setHeaderName();
        document.getElementById("authModal").style.display = "none";
        loadAttendance();
        // توزيع الطلبات بدل ما كلها تضرب السيرفر مع بعض لحظة الدخول (Apps Script بيتزحم)
        quizBootstrap();
        setTimeout(() => { try { Exams.init(); } catch (_) {} }, 2500); // مزامنة امتحاناتي: بعد ما الصفحة تفتح
[0, 2000, 5000].forEach((ms) => setTimeout(() => { try { shfOpenMyCourse(); } catch (_) {} }, ms));
        setTimeout(() => verifyAccountAlive(true), 400 + Math.random() * 600);
        const __idle = (fn, ms) => setTimeout(() => { try { (window.requestIdleCallback || ((f) => f()))(fn); } catch (_) { fn(); } }, ms);
      } else {
        document.getElementById("authModal").style.display = "none"; // وضع الزائر: لا نجبر على الدخول
      }
      renderAll();
    }
 
    function toggleAuthMode() { setAuthMode(!isRegisterMode); }
    function setAuthMode(reg) {
      isRegisterMode = !!reg;
      const modalTitle = document.getElementById("modalTitle");
      const registerFields = document.getElementById("registerFields");
      const confirmPassGroup = document.getElementById("confirmPassGroup");
      const submitBtn = document.getElementById("authSubmitBtn");
      const toggleText = document.getElementById("toggleText");
      const errorDiv = document.getElementById("authError");
 
      errorDiv.style.display = "none";
      try { document.getElementById("forgotWrap").style.display = "none"; } catch (_) {}
      ["regFirst","regSecond","regThird","regParentPhone","regGovernorate","regGrade","confirmPassword"].forEach((i) => { document.getElementById(i).required = isRegisterMode; });
 
      if (isRegisterMode) {
        modalTitle.innerText = "حساب جديد";
        registerFields.style.display = "block";
        confirmPassGroup.style.display = "block";
        submitBtn.innerText = "إنشاء الحساب";
        toggleText.innerText = "لديك حساب بالفعل؟ تسجيل دخول عادي";
      } else {
        modalTitle.innerText = "تسجيل دخول عادي";
        registerFields.style.display = "none";
        confirmPassGroup.style.display = "none";
        submitBtn.innerText = "دخول المنصة";
        toggleText.innerText = "ليس لديك حساب؟ حساب جديد";
      }
      if (isRegisterMode) authTourMaybeStart(); else authTourStop();
    }
 
    let authInFlight = false;
 
    async function handleAuthSubmit(e) {
      e.preventDefault();
      if (authInFlight) return;
 
      const rawPhone = document.getElementById("studentPhone").value;
      const phone = normalizePhone(rawPhone);
      const password = document.getElementById("studentPassword").value.trim();
      const errorDiv = document.getElementById("authError");
      const submitBtn = document.getElementById("authSubmitBtn");
 
      const showError = (msg) => { errorDiv.innerText = msg; errorDiv.style.display = "block"; };
      errorDiv.style.display = "none";
 
      if (!phone) { showError("يرجى إدخال رقم الهاتف."); return; }
 
      let registerPayload = null;
      if (isRegisterMode) {
        const parts = ["regFirst","regSecond","regThird"].map((i) => cleanText(document.getElementById(i).value));
        const name = parts.join(" ");
        const parentPhoneRaw = document.getElementById("regParentPhone").value;
        const governorate = document.getElementById("regGovernorate").value;
        const grade = document.getElementById("regGrade").value;
        const nationality = document.getElementById("regNationality").value;
        const confirmPass = document.getElementById("confirmPassword").value.trim();
 
        if (parts.some((p) => p.length < 2)) { showError("يرجى كتابة الاسم الأول والثاني والثالث (كل خانة إجبارية)."); return; }
        const pp = normalizePhone(parentPhoneRaw);
        if (!PHONE_RE.test(phone)) { showError("رقم هاتف الطالب يجب أن يكون 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015."); return; }
        if (!PHONE_RE.test(pp)) { showError("رقم ولي الأمر يجب أن يكون 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015."); return; }
        if (pp === phone) { showError("رقم ولي الأمر يجب أن يكون مختلفاً عن رقم الطالب."); return; }
        if (!governorate) { showError("يرجى اختيار المحافظة."); return; }
        if (!grade) { showError("يرجى اختيار الصف الدراسي."); return; }
        if (password.length < 6) { showError("كلمة السر يجب ألا تقل عن 6 أحرف."); return; }
        if (password !== confirmPass) { showError("كلمتا السر غير متطابقتين"); return; }
        if (!document.getElementById("regTerms").checked) { showError("يجب الموافقة على الشروط والأحكام لإنشاء الحساب."); return; }
 
        registerPayload = {
          action: "register",
          deviceId: getDeviceId(),
          studentName: name,
          studentPhone: phone,
          parentPhone: normalizePhone(parentPhoneRaw) || parentPhoneRaw.trim(),
          governorate: governorate,
          grade: grade,
          gradeLabel: gradeLabel(grade),
          nationality: nationality,
          studentPassword: password
        };
      }
 
      authInFlight = true;
      submitBtn.disabled = true;
      submitBtn.innerText = isRegisterMode ? "جاري إنشاء الحساب..." : "جاري التحقق...";
 
      try {
        let result;
        if (isRegisterMode) {
          // ★ فتح فوري: ندخل الطالب المنصة فوراً، والتسجيل الحقيقي يكمل في الخلفية (ولو فشل يُخرَج برسالة)
          const regPromise = robustRegister(registerPayload, password);
          result = { type: "ok", data: { user: { name: registerPayload.studentName, phone: phone, parentPhone: registerPayload.parentPhone, governorate: registerPayload.governorate, nationality: registerPayload.nationality, code: "غير مفعل", grade: registerPayload.grade, courses: [], ct: "" } } };
          regPromise.then((r) => {
            if (r.type === "ok" && r.data && r.data.user) {
              try { mergeUser(r.data.user); saveStudentLocal(); renderAll(); } catch (_) {}
            } else {
              const m = r.type === "fail" ? safeMsg(r.message, "تعذر إنشاء الحساب.") : "تعذر تأكيد إنشاء الحساب بسبب ضعف الاتصال. سجّل الدخول للتأكد، ولو لم يعمل أنشئ الحساب مرة أخرى.";
              try { clearSession(); sessionCreds = null; } catch (_) {}
              alert(m); location.reload();
            }
          });
        } else {
          result = await robustLogin(rawPhone, password);
        }
 
        if (result.type === "ok" && result.data && result.data.user) {
          currentStudent = result.data.user;
          if (!currentStudent.phone) currentStudent.phone = phone;
          if (isRegisterMode) { currentStudent.grade = registerPayload.grade; saveGradeLocal(currentStudent.phone, registerPayload.grade); }
          if (result.data.adminToken) mainAdminToken = result.data.adminToken;
          if (currentStudent.isAdmin) adminPostLogin(password);
          sessionCreds = { phone: currentStudent.phone, password: password };
          saveStudentLocal();
          setHeaderName();
          authTourStop();
          document.getElementById("authModal").style.display = "none";
          loadAttendance();
          renderAll();
          quizBootstrap();
          try { Exams.onLogin(); } catch (_) {} // مزامنة امتحاناتي: بعد تسجيل الدخول
          if (isRegisterMode) pushNotif(`تم إنشاء حسابك بنجاح، ${greetWord()} يا ${firstName()}، مرحباً بك في منصة الشافعي الصغير`);
          if (!isRegisterMode) pushNotif(`${greetWord()} يا ${firstName()}، سعدنا بعودتك إلى منصة الشافعي الصغير`);
          showWelcome(runPendingAfterAuth);
shfAutoDone = false; setTimeout(() => { try { if (!document.querySelector("#codeModal.show, #freeSubModal.show")) shfOpenMyCourse(true); } catch (_) {} }, 600);
        } else if (result.type === "fail") {
          showError(safeMsg(result.message, "بيانات الدخول غير صحيحة.")); if (!isRegisterMode && !(result.data && /^(DEVICE_LIMIT|BANNED|DELETED|LOCKED)$/.test(result.data.code))) { const fw = document.getElementById("forgotWrap"); if (fw) fw.style.display = "block"; }
        } else {
          showError(GENERIC_ERROR);
        }
      } catch (err) {
        console.error(err);
        showError(GENERIC_ERROR);
      } finally {
        authInFlight = false;
        submitBtn.disabled = false;
        submitBtn.innerText = isRegisterMode ? "إنشاء الحساب" : "دخول المنصة";
      }
    }
 
    function openCodeModal() {
      if (!currentStudent) { openAuth(() => openCodeModal()); return; }
      // الكود يتفعّل دايماً على كورس من صف الطالب نفسه
      const mineIds = gradeCourseIds(viewGrade());
      if (!mineIds.includes(activatingCourse) || (COURSES.find((c) => c.id === activatingCourse) || {}).free) {
        const paid = COURSES.find((c) => mineIds.includes(c.id) && !c.free);
        if (paid) activatingCourse = paid.id;
      }
      document.getElementById("codeModal").style.display = "flex";
    }
 
    function closeCodeModal() {
      document.getElementById("codeModal").style.display = "none";
    }
 
    let activationInFlight = false;
 
    async function handleCodeSubmit(e) {
      e.preventDefault();
      if (activationInFlight) return;
 
      const codeInput = document.getElementById("activationCode").value;
      const errorDiv = document.getElementById("codeError");
      const submitBtn = document.getElementById("codeSubmitBtn");
      const showError = (msg) => { errorDiv.innerText = msg; errorDiv.style.display = "block"; };
 
      errorDiv.style.display = "none";
 
      if (!cleanText(codeInput)) { showError("يرجى إدخال كود التفعيل."); return; }
      if (!currentStudent || !currentStudent.phone) { showError("يرجى تسجيل الدخول أولاً."); return; }
 
      activationInFlight = true;
      submitBtn.disabled = true;
      submitBtn.innerText = "جاري حفظ البيانات...";
 
      try {
        const result = await robustActivate(codeInput);
 
        if (result.type === "ok") {
          const d = result.data || {};
          currentStudent.code = d.code || (d.user && d.user.code) || cleanText(codeInput);
          saveStudentLocal();
          document.getElementById("activationCode").value = "";
          closeCodeModal();
          renderAll();
          pushNotif("تم تفعيل " + (COURSES.find((c) => c.id === activatingCourse) || COURSES[0]).title + " بنجاح");
          alert("تم تفعيل الكورس بنجاح");
        } else if (result.type === "fail") {
          showError(safeMsg(result.message, "الكود غير صحيح أو تم استخدامه مسبقاً."));
        } else {
          showError(GENERIC_ERROR);
        }
      } catch (err) {
        console.error(err);
        showError(GENERIC_ERROR);
      } finally {
        activationInFlight = false;
        submitBtn.disabled = false;
        submitBtn.innerText = "تفعيل الكورس الآن";
      }
    }
 
    function logout() {
      if (confirm("هل تريد تسجيل الخروج؟")) {
        const ph = currentStudent && currentStudent.phone, did = getDeviceId();
        const done = () => { const finish=()=>{ if(adminHeartbeatTimer)clearInterval(adminHeartbeatTimer); clearSession(); sessionCreds = null; location.reload(); }; if(mainAdminToken) Promise.race([mAdmin({action:"adminSessionEnd"}),sleep(2000)]).then(finish,finish); else finish(); };
        if (ph && !currentStudent.isAdmin) {
          // نبلغ السيرفر ليحرّر هذا الجهاز من العدّاد (ننتظر 3 ثوانٍ كحد أقصى)
          Promise.race([callScript(GOOGLE_SCRIPT_URL, { action: "logout", studentPhone: ph, deviceId: did }), sleep(3000)]).then(done, done);
        } else done();
      }
    }
 
    function switchTab(tabId, btnElement) {
      
      document.querySelectorAll(".tab-content").forEach(el => el.classList.remove("active"));
      
      document.getElementById(tabId).classList.add("active");
      if (btnElement && btnElement.classList) btnElement.classList.add("active");
 
    }
 
    // ===== مدة المحاضرة على الكارت =====
    // المصدر الأول: حقل duration جاي من الشيت (ثواني، أو نص بصيغة 1:08:04). والاحتياطي: مدة الفيديو اللي اتسجلت على الجهاز لما اتفتح قبل كده
    function pvParseDur(v) {
      if (v == null || v === "") return 0;
      if (typeof v === "number") return isFinite(v) && v > 0 ? Math.round(v) : 0;
      const t = String(v).trim();
      if (/^\d+(\.\d+)?$/.test(t)) return Math.round(Number(t));
      const m = t.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
      return m ? (Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3])) : 0;
    }
    function pvFmtDur(sec) {
      sec = Math.round(sec); if (!(sec > 0)) return "";
      const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60, pad = (n) => String(n).padStart(2, "0");
      return h ? h + ":" + pad(m) + ":" + pad(x) : m + ":" + pad(x);
    }
    function pvDurCache() { try { return JSON.parse(localStorage.getItem("pv_dur") || "{}") || {}; } catch (_) { return {}; } }
    function pvLectureDurHTML(lecture) {
      let sec = pvParseDur(lecture.duration);
      if (!sec) {
        try {
          let items = typeof lpParseItems === "function" ? lpParseItems(lecture.link) : [];
          if (!items.length && lecture.link) items = [{ url: String(lecture.link).trim() }];
          const cache = pvDurCache(), ids = items.map((i) => extractYouTubeId(i.url)).filter(Boolean);
          if (ids.length && ids.every((id) => cache[id] > 0)) sec = ids.reduce((a, id) => a + cache[id], 0);
        } catch (_) {}
      }
      const txt = pvFmtDur(sec);
      return txt ? `<span class="lec-dur" title="مدة المحاضرة">⏱ ${txt}</span>` : "";
    }

    // ===== جلب مدة المحاضرة من يوتيوب نفسه (من غير ما حد يشغّل الفيديو) =====
    // الطريقة 1 (الأفضل والأسرع): مفتاح YouTube Data API مجاني → طلب واحد يجيب مدة كل المحاضرات.
    //   احصل على مفتاح من Google Cloud Console (فعّل YouTube Data API v3) وقيّده بدومين المنصة، وحطه هنا.
    // الطريقة 2 (تلقائية لو المفتاح فاضي): مشغّل يوتيوب مخفي بيقرأ المدة لكل فيديو واحد ورا التاني وهو مكتوم، وبتتحفظ في الجهاز مرة واحدة.
    const PV_YT_API_KEY = "";
    let pvDurQueue = [], pvDurBusy = false, pvDurPlayer = null, pvDurTried = {}, pvDurLecs = {}, pvDurTimer = null;
    function pvLecVideoIds(l) {
      let items = typeof lpParseItems === "function" ? lpParseItems(l.link) : [];
      if (!items.length && l.link) items = [{ url: String(l.link).trim() }];
      return items.map((i) => extractYouTubeId(i.url)).filter(Boolean);
    }
    function pvDurSave(id, sec) {
      sec = Math.round(Number(sec)); if (!(sec > 0)) return;
      try { const m = pvDurCache(); if (m[id] !== sec) { m[id] = sec; localStorage.setItem("pv_dur", JSON.stringify(m)); } } catch (_) {}
    }
    function pvDurRefreshChips() {
      Object.keys(pvDurLecs).forEach((lid) => {
        const card = document.getElementById("card-" + lid); if (!card) return;
        const head = card.querySelector(".lecture-header"); if (!head) return;
        const html = pvLectureDurHTML(pvDurLecs[lid]); if (!html) return;
        const old = head.querySelector(".lec-dur"); if (old) old.remove();
        head.insertAdjacentHTML("beforeend", html);
      });
    }
    function pvIsoToSec(iso) {
      const m = String(iso || "").match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
      return m ? (Number(m[1] || 0) * 86400 + Number(m[2] || 0) * 3600 + Number(m[3] || 0) * 60 + Number(m[4] || 0)) : 0;
    }
    function pvDurEnsure(list) {
      try {
        const cache = pvDurCache(), ids = [];
        (list || []).forEach((l) => { pvDurLecs[l.id] = l; pvLecVideoIds(l).forEach((id) => { if (!(cache[id] > 0) && !pvDurTried[id] && !ids.includes(id)) ids.push(id); }); });
        pvDurRefreshChips();
        if (!ids.length) return;
        ids.forEach((id) => { pvDurTried[id] = 1; });
        pvDurQueue.push(...ids);
        clearTimeout(pvDurTimer); pvDurTimer = setTimeout(pvDurRun, 300);
      } catch (_) {}
    }
    async function pvDurRun() {
      if (!pvDurQueue.length) return;
      const c = navigator.connection || {};
      if (c.saveData || document.hidden || (typeof pvIsOpen === "function" && pvIsOpen())) { pvDurTimer = setTimeout(pvDurRun, 6000); return; } // نستنى لما المحاضرة تتقفل / الصفحة تظهر
      if (PV_YT_API_KEY) {
        while (pvDurQueue.length) {
          const batch = pvDurQueue.splice(0, 50);
          try {
            const r = await fetch("https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=" + batch.join(",") + "&key=" + encodeURIComponent(PV_YT_API_KEY));
            const j = await r.json();
            (j.items || []).forEach((it) => pvDurSave(it.id, pvIsoToSec(it.contentDetails && it.contentDetails.duration)));
          } catch (_) {}
        }
        pvDurRefreshChips(); return;
      }
      pvDurQueue.length = 0; return; // اتلغى المشغل المخفي: تحميل فيديوهات كتير في الخلفية ممكن يخلي يوتيوب يشك إنه بوت
      if (typeof pvSlowNet === "function" && pvSlowNet()) { pvDurQueue.length = 0; return; } // النت ضعيف: ما نحمّلش مشغّل مخفي
      pvDurProbeNext();
    }
    // لو الفيديو ما اشتغلش (غالباً يوتيوب طالب تسجيل دخول) نعرض للطالب الحل
    function pvWatchBlocked(pl, host) {
      let ticks = 0, box = null;
      const inApp = /FBAN|FBAV|Instagram|; wv\)/i.test(navigator.userAgent);
      const done = () => { clearInterval(iv); if (box) box.remove(); };
      const iv = setInterval(() => {
        if (pvPlayerInstance !== pl || !pvIsOpen()) return done();
        let st = -1; try { st = pl.embed.getPlayerState(); } catch (_) {}
        if (st === 1 || st === 2) return done(); // اشتغل
        if (++ticks < 14 || box) return;
        box = document.createElement("div");
        box.style.cssText = "position:absolute;top:8px;left:8px;right:8px;z-index:80;background:#fff;color:#1d2b24;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.7;text-align:center;direction:rtl";
        if (location.protocol === "file:") { box.textContent = "افتح المنصة من رابطها على الإنترنت، يوتيوب ما بيشتغلش من ملف على الجهاز."; host.appendChild(box); return; }
        box.innerHTML = `<div>الفيديو ما اشتغلش؟ ${inApp ? "افتح المنصة في متصفح Chrome، وبعدها" : ""} سجّل دخول يوتيوب في نفس المتصفح وافتح المحاضرة تاني.</div>
          <a href="https://accounts.google.com/ServiceLogin?service=youtube" target="_blank" rel="noopener" style="display:inline-block;margin:6px 4px 0;padding:6px 14px;border-radius:8px;background:#1f6f54;color:#fff;text-decoration:none">تسجيل الدخول</a>
          <button type="button" style="padding:6px 14px;border-radius:8px;border:1px solid #ccc;background:#fff;color:#1d2b24">إخفاء</button>`;
        box.querySelector("button").onclick = () => { box.style.display = "none"; };
        host.appendChild(box);
      }, 1000);
    }
    function pvLoadYtApi() {
      return new Promise((res) => {
        if (window.YT && window.YT.Player) return res(true);
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => { try { if (typeof prev === "function") prev(); } catch (_) {} res(true); };
        if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
          const sc = document.createElement("script"); sc.src = "https://www.youtube.com/iframe_api"; sc.async = true; sc.onerror = () => res(false); document.head.appendChild(sc);
        }
        setTimeout(() => res(!!(window.YT && window.YT.Player)), 15000);
      });
    }
    async function pvDurProbeNext() {
      if (pvDurBusy) return;
      const id = pvDurQueue.shift(); if (!id) { pvDurRefreshChips(); return; }
      if (pvDurCache()[id] > 0) { pvDurProbeNext(); return; }
      pvDurBusy = true;
      const next = () => { pvDurBusy = false; pvDurRefreshChips(); if (pvDurQueue.length) setTimeout(pvDurRun, 500); };
      const ok = await pvLoadYtApi();
      if (!ok) { pvDurQueue.length = 0; pvDurBusy = false; return; }
      let finished = false;
      const finish = (sec) => { if (finished) return; finished = true; clearInterval(iv); if (sec > 0) pvDurSave(id, sec); try { pvDurPlayer && pvDurPlayer.stopVideo && pvDurPlayer.stopVideo(); } catch (_) {} next(); };
      let tries = 0, iv = null;
      const startPoll = () => {
        iv = setInterval(() => {
          tries++;
          let d = 0; try { d = pvDurPlayer.getDuration(); } catch (_) {}
          if (d > 0) return finish(d);
          if (tries === 16) { try { pvDurPlayer.mute(); pvDurPlayer.playVideo(); } catch (_) {} } // بعض الفيديوهات ما بتعرضش المدة إلا بعد بداية التشغيل (مكتوم)
          if (tries > 40) finish(0);
        }, 250);
      };
      try {
        if (!pvDurPlayer) {
          let host = document.getElementById("pvDurHost");
          if (!host) { host = document.createElement("div"); host.style.cssText = "position:fixed;left:-9999px;top:0;width:200px;height:200px;opacity:0;pointer-events:none"; host.setAttribute("aria-hidden", "true"); host.innerHTML = '<div id="pvDurHost"></div>'; document.body.appendChild(host); }
          pvDurPlayer = new YT.Player("pvDurHost", {
            width: "200", height: "200", videoId: id, host: "https://www.youtube.com",
            playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, modestbranding: 1, mute: 1 },
            events: { onReady: () => { try { pvDurPlayer.mute(); } catch (_) {} startPoll(); }, onError: () => finish(0) }
          });
        } else {
          pvDurPlayer.cueVideoById(id); startPoll();
        }
      } catch (_) { finish(0); }
    }
    function lockedContentsHTML(lecture) {
      const rows = [];
      const add = (ico, items, one, many) => items.forEach((it, i) =>
        rows.push([ico, it.title || (items.length > 1 ? many + " " + (i + 1) : one)]));
      add("🎬", lpParseItems(lecture.link), "فيديو المحاضرة", "الفيديو");
      add("📄", lpParseItems(lecture.pdfLink), "ملف المحاضرة", "ملف");
      add("📝", lpParseItems(lecture.homeworkLink), "الواجب", "الواجب");
      if (qzHasQuiz(lecture) || lecture.quizId) rows.push(["✅", "اختبار المحاضرة"]);
      if (!rows.length) return "";
      return '<div class="lk-list"><b>محتويات المحاضرة</b>' + rows.map((r) =>
        '<button type="button" class="lk-row" onclick="event.stopPropagation();requireSubscription()"><span>' + r[0] + '</span><span class="lk-t">' +
        escapeHtml(r[1]) + '</span><span>🔒</span></button>').join("") + '<small>تتفتح المحتويات بعد تفعيل حسابك</small></div>';
    }

    function renderLectures(lecturesList, containerId) {
      const container = document.getElementById(containerId);
      if (!container) return;
 
      let html = "";
      // الكود مطلوب في كورس الترم الأول فقط. باقي الكورسات (المراجعة النهائية بصفوفها) مجانية بدون كود.
      const isCourseActivated = !!isSubscribed();
 
      const lockMap = qzLockedMap(lecturesList);
      lecturesList.forEach(lecture => {
        // الروابط تُكتب مباشرة في الكود (في مصفوفات المحاضرات بالأعلى)
        const effectiveLink = lecture.link;
        const homeworkLink = lecture.homeworkLink || "";
 
        const hasLink = effectiveLink && effectiveLink.trim() !== "";
        const isAttended = attendanceRecords[lecture.id] || false;
 
        let actionButtonHTML = "";
        if (!isCourseActivated) {
          actionButtonHTML = `
            <button type="button" class="btn-open-lecture" style="background-color: #757575;" onclick="requireSubscription()">
              🔒 الاشتراك مطلوب لمشاهدة المحاضرة — اضغط هنا للاشتراك
            </button>
          `;
        } else {
          const lockedBy = lockMap[lecture.id];
          actionButtonHTML = lockedBy
            ? `<div class="qz-note bad">🔒 هذه المحاضرة مغلقة — اجتز اختبار «${escapeHtml(lockedBy.title)}» بنسبة ${quizPass}% أو أكثر لفتحها</div>
               <button type="button" class="btn-open-lecture" style="background-color:#757575;" onclick="qzLockedAlert('${escapeHtml(lockedBy.id)}')">🔒 مغلقة حتى اجتياز الاختبار السابق</button>`
            : subButtonsHTML(lecture, homeworkLink, isAttended) + (lpSubActive(lecture.id) ? "" : qzButtonHTML(lecture)) + ((lecture.quizId && window.Exams) ? Exams.lectureButton(lecture) : "");
        }

        if (!isCourseActivated) actionButtonHTML += lockedContentsHTML(lecture);

        html += `
          <div class="lecture-card ${(!isCourseActivated || lockMap[lecture.id]) ? 'locked' : ''}" id="card-${lecture.id}" onclick="lpCardTap(event, '${lecture.id}')">
            <div class="lecture-header">
              <h3 class="lecture-title">${escapeHtml(lecture.title)}${isAttended ? ' <span style="color:#2e7d32">✓</span>' : ''}</h3>
              <span class="attendance-badge ${isAttended ? 'attended' : ''}" id="badge-${lecture.id}">
                ${isAttended ? 'تم تسجيل الحضور' : 'لم يتم الحضور'}
              </span>
              ${pvLectureDurHTML(lecture)}
            </div>
 
            <div class="actions-group">
              ${actionButtonHTML}
            </div>
          </div>
        `;
      });
      container.innerHTML = html;
      if (isCourseActivated && lecturesList.length) pvPreloadPlayer();
      try { setTimeout(() => pvDurEnsure(lecturesList), 800); } catch (_) {} // نجيب مدة المحاضرات من يوتيوب ونعرضها على الكروت
    }
 
    function markAttendance(lectureId, lectureTitle, silent) {
      lectureTitle = lectureTitle || (lectureIndex[lectureId] && lectureIndex[lectureId].title) || "";
      attendanceRecords[lectureId] = true;
      localStorage.setItem("attendance_" + (currentStudent ? currentStudent.phone : "guest"), JSON.stringify(attendanceRecords));
      
      const badge = document.getElementById(`badge-${lectureId}`);
      if (badge) {
        badge.innerText = "تم تسجيل الحضور";
        badge.classList.add("attended");
      }
      const btn = document.getElementById(`btn-att-${lectureId}`);
      if (btn) {
        btn.innerText = "تم الحضور بنجاح";
        btn.disabled = true;
      }
      renderProgress();
      if (!silent) alert(`تم تسجيل حضورك في محاضرة: ${lectureTitle} بنجاح`);
      else renderAll();
    }
 
    function loadAttendance() {
      if (!currentStudent) return;
      const saved = localStorage.getItem("attendance_" + currentStudent.phone);
      if (saved) {
        attendanceRecords = JSON.parse(saved);
      }
    }
 
    // ============================================================
    // ============  مشغل الفيديو المحمي (داخل المنصة)  ============
    // ============================================================
 
    // يتعرف هل الرابط رابط يوتيوب أم لا (المحاضرات اللي رابطها يوتيوب هتفتح
    // بالمشغل المحمي جوه المنصة، وأي رابط تاني زي الدرايف هيفتح بتاب جديد كالمعتاد)
    function extractDriveId(url) {
      const m = String(url || "").match(/drive\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]{10,})/i);
      return m ? m[1] : "";
    }
    let pvPendingDriveId = null;
    window.shfLectureContext = function () { return { lectureId: pvPendingVideoId || pvPendingDriveId || "", title: pvPendingTitle || (document.getElementById("pvLectureTitle") || {}).textContent || "المحاضرة", second: pvPlayerInstance ? Math.floor(pvPlayerInstance.currentTime || 0) : 0, player: pvPlayerInstance }; };
    // موبايل/تابلت؟
    function pvIsMobile() { return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)); }
    // فتح الفيديو في تطبيق Google Drive الموجود على الجهاز (وإلا يفتح في المتصفح)
    function pvOpenInDriveApp(id) {
      const web = "https://drive.google.com/file/d/" + id + "/view";
      if (/Android/i.test(navigator.userAgent)) {
        location.href = "intent://drive.google.com/file/d/" + id + "/view#Intent;scheme=https;package=com.google.android.apps.docs;S.browser_fallback_url=" + encodeURIComponent(web) + ";end";
      } else {
        window.open(web, "_blank"); // iOS: الرابط العالمي يفتح تطبيق Drive لو متثبّت
      }
    }
    function isYouTubeUrl(url) {
      return /(?:youtube\.com|youtu\.be)/i.test(url || "");
    }
 
    // يستخرج ID فيديو اليوتيوب من أي شكل رابط (watch, youtu.be, embed, shorts)
    function extractYouTubeId(url) {
      if (!url) return "";
      const patterns = [
        /(?:youtube\.com\/watch\?v=)([^&\s]+)/,
        /(?:youtu\.be\/)([^?&\s]+)/,
        /(?:youtube\.com\/embed\/)([^?&\s]+)/,
        /(?:youtube\.com\/shorts\/)([^?&\s]+)/
      ];
      for (const p of patterns) {
        const m = url.match(p);
        if (m && m[1]) return m[1];
      }
      return "";
    }
 
    const PV_ZOOMS = [1]; // التكبير اتلغى نهائياً: الفيديو بحجمه الأصلي
    let pvZoomIdx = 0;
    function pvApplyZoom() {
      const box = document.getElementById("pvVideoBox"); if (box) box.style.setProperty("--pvz", PV_ZOOMS[pvZoomIdx]);
      const b = document.getElementById("pvZoomBtn"); if (b) { b.title = pvZoomIdx ? "تكبير " + Math.round((PV_ZOOMS[pvZoomIdx] - 1) * 100) + "% (اضغط للتغيير)" : "الحجم الأصلي (اضغط للتكبير)"; b.style.opacity = pvZoomIdx ? "1" : ".7"; }
    }
    function pvCycleZoom() { pvZoomIdx = (pvZoomIdx + 1) % PV_ZOOMS.length; try { localStorage.setItem("pv_zoom", String(pvZoomIdx)); } catch (_) {} pvApplyZoom(); }
    document.addEventListener("DOMContentLoaded", pvApplyZoom); pvApplyZoom();
    let pvPlayerInstance = null;
    let pvCheckPoints = [];
    let pvCheckedPoints = new Set();
    let pvCorrectAnswer = 0;
    let pvWatermarkInterval = null;
    let pvPendingVideoId = null;
    let pvPendingTitle = "";
    let pvResizeScheduled = false;
 
    // بيحسب المساحة المتاحة فعلياً حوالين الفيديو (بعد العنوان والأزرار) ويظبط مقاس صندوق
    // الفيديو بالبكسل بحيث يفضل بنسبة 16:9 ومتلائم تماماً مع أي شاشة من غير ما يزيد عنها أو يعمل سكرول
    function pvFitLayout() {
      const wrap = document.getElementById("pvVideoWrap");
      const box = document.getElementById("pvVideoBox");
      if (!wrap || !box) return;
      const availW = wrap.clientWidth;
      if (availW <= 0) return;
      const maxH = Math.max(220, Math.round(window.innerHeight * 0.62));
      let w = availW, h = (w * 9) / 16;
      if (h > maxH) { h = maxH; w = (h * 16) / 9; }
      const nw = Math.floor(w) + "px", nh = Math.floor(h) + "px";
      if (box.style.width !== nw) box.style.width = nw;
      if (box.style.height !== nh) box.style.height = nh;
    } 
    // نأجّل إعادة الحساب لأول فريم متاح فقط، حتى لو الشاشة بتطلق أحداث resize كتير ورا بعض
    // (زي إخفاء/إظهار شريط عنوان الموبايل)، بدل ما نعيد الحساب في كل مرة وتحصل إعادة رسم مستمرة
    function pvScheduleFit() {
      if (pvResizeScheduled) return;
      pvResizeScheduled = true;
      requestAnimationFrame(() => {
        pvResizeScheduled = false;
        pvFitLayout();
      });
    }
 
    // ===== ملء الشاشة + الاتجاه الأفقي (موبايل / تابلت / كمبيوتر) =====
    let pvFull = false, pvUsedNative = false;
    const pvFsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
    const pvIsOpen = () => document.getElementById("pvOverlay").classList.contains("active");

    // لو الشاشة رأسية وفي وضع ملء الشاشة: نلف الكارت 90° فيظهر الفيديو أفقياً بالمقاس الكامل
    function pvApplyOrientation() {
      const ov = document.getElementById("pvOverlay");
      const card = ov.querySelector(".pv-card");
      // Safari on iPad reports the layout viewport separately from the visible viewport.
      // Use the visible dimensions when available so fullscreen fitting follows browser chrome changes.
      const vv = window.visualViewport;
      const w = vv && vv.width ? vv.width : window.innerWidth;
      const h = vv && vv.height ? vv.height : window.innerHeight;
      const rot = pvFull && h > w;
      ov.classList.toggle("pv-rot", rot);
      if (rot) {
        card.style.width = h + "px";
        card.style.height = w + "px";
        card.style.transform = "translateX(" + w + "px) rotate(90deg)";
      } else {
        card.style.width = ""; card.style.height = ""; card.style.transform = "";
      }
      requestAnimationFrame(pvFitLayout);
    }
    function pvLockLandscape() {
      try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {}); } catch (_) {}
    }
    function pvSetFull(on) {
      pvFull = !!on;
      const ov = document.getElementById("pvOverlay");
      ov.classList.toggle("pv-full", pvFull);
      pvSyncWatchFullscreen(pvFull);
      const btn = document.getElementById("pvFullBtn");
      if (btn) { btn.textContent = pvFull ? "🗗" : "⛶"; btn.title = pvFull ? "تصغير" : "ملء الشاشة"; }
      if (pvFull) {
        const el = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req && !pvFsEl()) {
          try {
            const pr = req.call(el);
            if (pr && pr.then) pr.then(() => { pvUsedNative = true; pvLockLandscape(); }).catch(() => {});
            else { pvUsedNative = true; pvLockLandscape(); }
          } catch (_) {}
        }
      } else {
        try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {}
        if (pvFsEl()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (_) {} }
        pvUsedNative = false;
      }
      pvApplyOrientation();
      setTimeout(pvApplyOrientation, 300);
    }
    // Keep the lecture header in sync with app, Plyr, and iOS native fullscreen states.
    // iOS Safari does not consistently expose the same fullscreen element/events as Chromium.
    function pvSyncWatchFullscreen(on) {
      const ov = document.getElementById("pvOverlay");
      if (!ov) return;
      ov.classList.toggle("pv-watch-full", !!on);
      if (on) requestAnimationFrame(pvFitLayout);
    }
    function pvFullscreenIsActive() {
      const ov = document.getElementById("pvOverlay");
      return !!(pvFull || pvFsEl() || (ov && ov.querySelector(".plyr--fullscreen-active,.plyr--fullscreen-fallback")));
    }
    function pvOnViewportChange() { if (pvIsOpen()) pvApplyOrientation(); }
    window.addEventListener("resize", pvOnViewportChange, { passive: true });
    window.addEventListener("orientationchange", () => { setTimeout(pvOnViewportChange, 120); setTimeout(pvOnViewportChange, 450); });
    if (window.visualViewport) window.visualViewport.addEventListener("resize", pvOnViewportChange);
    if (window.ResizeObserver) { try { new ResizeObserver(() => { if (pvIsOpen()) pvScheduleFit(); }).observe(document.getElementById("pvVideoWrap")); } catch (_) {} }
    ["fullscreenchange", "webkitfullscreenchange"].forEach((ev) => document.addEventListener(ev, () => {
      if (pvFull && pvUsedNative && !pvFsEl()) pvSetFull(false); // الطالب خرج من ملء الشاشة بزرار الرجوع/Esc
      else pvOnViewportChange();
      pvSyncWatchFullscreen(pvFullscreenIsActive());
    }));
 
    // بيوقف أي تشغيل حالي وينظّف الفيديو الثقيل من الصفحة (iframe + مؤقتات العلامة المائية)
    // بدون ما يقفل نافذة المشغل نفسها
    function pvResetPlayer() {
      { const _o = document.getElementById("pvTouchOverlay"), _b = document.getElementById("pvVideoBox"); if (_o && _b && _o.parentElement !== _b) { const _f = document.getElementById("pvFacade"); if (_f && _f.parentElement === _b && _f.nextSibling) _b.insertBefore(_o, _f.nextSibling); else _b.appendChild(_o); } } // نرجّع طبقة اللمس مكانها قبل ما Plyr يتدمّر
      clearTimeout(pvYtPauseTimer); clearTimeout(pvNetTimer); pvStarting = false;
      { const _f = document.getElementById("pvFacade"); if (_f) _f.classList.remove("pv-loading", "pv-yt-ext"); }
      document.querySelectorAll(".pv-drive-frame,.pv-drive-shield,.pv-yt-cover,.pv-yt-mask,#pv-watermark").forEach((n) => n.remove());
      if (pvPlayerInstance) {
        try { pvPlayerInstance.pause(); } catch (_) {}
        try { pvPlayerInstance.destroy(); } catch (_) {}
        pvPlayerInstance = null;
      }
      if (pvWatermarkInterval) {
        clearInterval(pvWatermarkInterval);
        pvWatermarkInterval = null;
      }
      pvUnbindChromeCrop();
      pvCheckPoints = [];
      pvCheckedPoints = new Set();
      const oldPlayerDiv = document.getElementById("pvPlayer");
      if (oldPlayerDiv) {
        const freshDiv = document.createElement("div");
        freshDiv.id = "pvPlayer";
        oldPlayerDiv.replaceWith(freshDiv);
      }
    }
 
    // فتح نافذة المحاضرة: بيعرض بس واجهة خفيفة (صورة مصغّرة + زرار تشغيل)،
    // من غير ما يحمّل الفيديو المحمي (Plyr/iframe) الثقيل إلا لما الطالب يدوس "تشغيل" فعلياً
    function openProtectedPlayer(youtubeUrl, lectureTitle) {
      const videoId = extractYouTubeId(youtubeUrl);
      const driveId = videoId ? "" : extractDriveId(youtubeUrl);
      if (driveId) {
        pvResetPlayer(); pvPendingVideoId = null; pvPendingDriveId = driveId;
        document.getElementById("pvLectureTitle").innerText = lectureTitle || "المحاضرة";
        document.getElementById("pvOverlay").classList.add("active");
        const f = document.getElementById("pvFacade"); f.style.backgroundImage = "none"; f.style.display = "flex"; try { pvWarm(); } catch (_) {}
        try { let h = document.getElementById("pvDriveHint"); if (!h) { h = document.createElement("div"); h.id = "pvDriveHint"; h.style.cssText = "position:absolute;bottom:14px;left:0;right:0;text-align:center;color:#fff;font-size:14px;font-weight:700;text-shadow:0 1px 4px #000;padding:0 12px;pointer-events:none"; f.appendChild(h); } h.textContent = pvIsMobile() ? "اضغط لفتح الفيديو في تطبيق Google Drive" : ""; } catch (_) {}
        document.getElementById("pvTouchOverlay").style.display = "none";
        requestAnimationFrame(pvFitLayout);
        f.classList.toggle("pv-manual", pvIsMobile()); // الموبايل بيفتح تطبيق درايف (لازم ضغطة صريحة)
        if (!pvIsMobile()) setTimeout(() => { try { pvStartPlayback(); } catch (_) {} }, 0);
        return;
      }
      pvPendingDriveId = null;
      try { const h = document.getElementById("pvDriveHint"); if (h) h.textContent = ""; } catch (_) {}
      if (!videoId) {
        alert("تعذر تشغيل المحاضرة الآن، حاول مرة أخرى لاحقاً.");
        return;
      }
 
      pvResetPlayer();
      pvPendingVideoId = videoId;
      pvPendingTitle = lectureTitle || "المحاضرة";
 
      document.getElementById("pvLectureTitle").innerText = pvPendingTitle;
      document.getElementById("pvOverlay").classList.add("active");
 
      const facade = document.getElementById("pvFacade");
      facade.style.backgroundImage = "none"; // بدون صورة مصغّرة: الفيديو يبدأ فوراً
      facade.classList.remove("pv-manual");
      try { pvWarm(); } catch (_) {}
      facade.style.display = "flex";
      document.getElementById("pvTouchOverlay").style.display = "none";
 
      requestAnimationFrame(pvFitLayout);
      setTimeout(() => { try { pvStartPlayback(); } catch (_) {} }, 0);
    }
 
    // ===== نظام المشغّل (Mag-style): قص واجهة يوتيوب + علامة مائية متحركة + بوستر HD =====
    const PV_SEEK = 15;            // التقديم/الرجوع بالثواني
    const PV_WM_OPACITY = 0.35;    // شفافية العلامة المائية
    const PV_WM_SPEED = 45;        // سرعة حركة العلامة المائية (بكسل/ثانية)
    let pvCropCleanup = null;

    // بيتأكد إن الـ iframe جوه حاوية القص (لو يوتيوب حطّه من غيرها) ويمنع أي تفاعل مباشر معاه
    function pvEnsureChromeCrop(host) {
      const root = host && host.querySelector(".plyr"); if (!root) return;
      const embed = root.querySelector(".plyr__video-embed, .plyr__video-wrapper"); if (!embed) return;
      embed.style.overflow = "hidden";
      let crop = embed.querySelector(".plyr__video-embed__container");
      const iframe = embed.querySelector("iframe");
      if (!crop && iframe && iframe.parentElement === embed) {
        crop = document.createElement("div"); crop.className = "plyr__video-embed__container";
        embed.insertBefore(crop, iframe); crop.appendChild(iframe);
      }
      if (crop) { crop.style.position = "relative"; crop.style.height = "auto"; crop.style.width = "100%"; crop.style.removeProperty("padding-bottom"); crop.style.removeProperty("transform"); }
      if (iframe) { iframe.style.pointerEvents = "none"; iframe.setAttribute("tabindex", "-1"); iframe.title = pvPendingTitle || "المحاضرة"; }
    }
    function pvBindChromeCrop(player, host) {
      pvUnbindChromeCrop();
      let alive = true;
      const fix = () => { if (alive) pvEnsureChromeCrop(host); };
      player.on("ready", () => { fix(); setTimeout(fix, 100); setTimeout(fix, 400); setTimeout(fix, 1200); });
      ["loadedmetadata", "play", "enterfullscreen", "exitfullscreen"].forEach((ev) => player.on(ev, fix));
      window.addEventListener("resize", fix, { passive: true });
      window.addEventListener("orientationchange", fix);
      pvCropCleanup = () => { alive = false; window.removeEventListener("resize", fix); window.removeEventListener("orientationchange", fix); };
    }
    function pvUnbindChromeCrop() { if (pvCropCleanup) { try { pvCropCleanup(); } catch (_) {} pvCropCleanup = null; } }

    // علامة مائية حمراء: تظهر 6 ثوانٍ كل دقيقة تقريباً في الحواف والزوايا، وتغيّر مكانها عند الإيقاف أو زر المسافة
    function pvWmLabel() {
      const st = currentStudent || {};
      const p = String(st.name || "طالب").trim().split(/\s+/);
      const two = /^(عبد|أبو|ابو|أبي|ابي|أم|ام|سيف|نور|صلاح|محي|محيي|زين|تقي|ضياء|عماد|بهاء|علاء)$/.test(p[0]);
      return p.slice(0, two ? 2 : 1).join(" ") + "  \u2066" + (st.phone || "") + "\u2069";
    }
    function pvStartWmDrift(wm) {
      // [أفقي، رأسي] كنسبة من المساحة المتاحة: زوايا وحواف، يمين ثم يسار بالتبادل
      const RIGHT = [[1, 0], [1, .78], [1, .35], [.72, 0]], LEFT = [[0, 0], [0, .78], [0, .55], [.25, 0]];
      let right = Math.random() < .5, pos = [0, 0], hideT = 0, nextT = 0;
      const css = (k, v) => wm.style.setProperty(k, v, "important");
      [["position", "absolute"], ["right", "auto"], ["bottom", "auto"], ["background", "none"], ["border", "0"], ["box-shadow", "none"], ["padding", "0"],
       ["color", "#ff1f1f"], ["font-size", "clamp(11px,1.9vw,17px)"], ["font-weight", "700"], ["white-space", "nowrap"], ["pointer-events", "none"],
       ["text-shadow", "0 0 2px rgba(0,0,0,.55)"], ["z-index", "2147483000"], ["transition", "opacity .5s"], ["opacity", "0"]].forEach((a) => css(a[0], a[1]));
      const place = () => {
        const par = wm.parentElement; if (!par) return;
        const mx = Math.max(0, par.clientWidth - wm.offsetWidth - 20), my = Math.max(0, par.clientHeight - wm.offsetHeight - 20);
        css("left", Math.round(10 + pos[0] * mx) + "px"); css("top", Math.round(10 + pos[1] * my) + "px");
      };
      const show = () => {
        clearTimeout(hideT); clearTimeout(nextT);
        right = !right; const set = right ? RIGHT : LEFT; pos = set[Math.floor(Math.random() * set.length)];
        wm.textContent = pvWmLabel(); place(); css("opacity", ".85");
        hideT = setTimeout(() => css("opacity", "0"), 6000);
        nextT = setTimeout(show, 55000 + Math.random() * 10000);
      };
      window.__pvWmJump = show;
      nextT = setTimeout(show, 2000);
      // المعرّف ده بيتلغي من pvResetPlayer زي الأول؛ لما العنصر يتشال بنوقف المؤقتات
      let seen = false;
      const id = setInterval(() => {
        if (wm.isConnected) { seen = true; place(); }
        else if (seen) { clearTimeout(hideT); clearTimeout(nextT); clearInterval(id); }
      }, 1000);
      return id;
    }
    window.__pvWmStart = pvStartWmDrift;

    // صورة الغلاف بأعلى جودة متاحة (maxres لو موجودة، وإلا تفضل hqdefault)
    function pvHdPoster(videoId, el) {
      const img = new Image();
      img.onload = () => { if (img.naturalWidth > 120 && pvPendingVideoId === videoId) el.style.backgroundImage = `url('${img.src}')`; };
      img.src = `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
    }

    // اللحظة الوحيدة اللي فعلاً بيتحمّل فيها المشغل الثقيل (Plyr + iframe يوتيوب)
    let pvPlyrPromise = null, pvWarmedUp = false;
    // تجهيز المشغل في الخلفية والطالب بيتصفح المحاضرات، عشان الفتح يبقى أسرع على الموبايل
    function pvPreloadPlayer() {
      if (pvWarmedUp || pvSlowNet()) return; // النت ضعيف أو توفير البيانات: منحمّلش حاجة مقدماً
      pvWarmedUp = true;
      const run = () => { loadPlyr(); pvLoadYtApi(); };
      window.requestIdleCallback ? requestIdleCallback(run, { timeout: 4000 }) : setTimeout(run, 2000);
    }
    function loadPlyr() {
      if (window.Plyr) return Promise.resolve();
      if (!pvPlyrPromise) pvPlyrPromise = loadPlyrNow().then(() => { if (!window.Plyr) pvPlyrPromise = null; });
      return pvPlyrPromise;
    }
    function loadPlyrNow() {
      const SRC = ["https://cdn.plyr.io/3.7.8/plyr.js", "https://cdn.jsdelivr.net/npm/plyr@3.7.8/dist/plyr.min.js", "https://cdnjs.cloudflare.com/ajax/libs/plyr/3.7.8/plyr.min.js"];
      return new Promise((res) => {
        if (window.Plyr) return res();
        let i = 0;
        const next = () => {
          if (window.Plyr || i >= SRC.length) return res();
          const s = document.createElement("script"); s.src = SRC[i++]; s.onload = () => (window.Plyr ? res() : next()); s.onerror = next;
          document.head.appendChild(s);
        };
        next();
      });
    }
    // الاحتياطي: لو الفيديو ما اشتغلش بالمشغل المخصص (ملف كبير/صلاحيات) نرجع لمعاينة الدرايف العادية
    function pvStartDriveIframe() {
      pvResetPlayer();
      const box = document.getElementById("pvVideoBox");
      const fr = document.createElement("iframe");
      fr.className = "pv-drive-frame";
      fr.src = "https://drive.google.com/file/d/" + pvPendingDriveId + "/preview";
      fr.allow = "autoplay; fullscreen"; fr.allowFullscreen = true;
      fr.referrerPolicy = "no-referrer";
      fr.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation"); // بدون allow-popups: يمنع زر فتح الرابط الأصلي
      const shield = document.createElement("div"); shield.className = "pv-drive-shield";
      shield.oncontextmenu = (e) => e.preventDefault();
      const wm = document.createElement("div"); wm.id = "pv-watermark";
      wm.innerText = (currentStudent ? (currentStudent.name || "طالب") : "طالب") + " | " + (currentStudent ? currentStudent.phone : "");
      box.appendChild(fr); box.appendChild(shield); box.appendChild(wm);
      document.getElementById("pvFacade").style.display = "none";
      document.getElementById("pvTouchOverlay").style.display = "none";
      pvWatermarkInterval = pvStartWmDrift(wm);
    }
    // تنبيه صغير (2.5 ثانية) لو النت ضعيف
    function pvNetToast(msg) {
      let t = document.getElementById("pvNetToast");
      if (!t) { t = document.createElement("div"); t.id = "pvNetToast"; document.body.appendChild(t); }
      t.textContent = msg; t.classList.add("show");
      clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2800);
    }
    function pvSlowNet() {
      const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (!c) return false;
      return !!(c.saveData || /(^|-)2g$|^3g$/.test(c.effectiveType || "") || (c.downlink && c.downlink < 1.2));
    }
    let pvStarting = false, pvNetTimer = null;
    // سرعة الفيديو: بتتحفظ وتتطبّق تلقائياً على أي فيديو بتشغّله
    const PV_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
    function pvSavedSpeed() { try { const v = Number(localStorage.getItem("pv_speed")); return PV_SPEEDS.includes(v) ? v : 1; } catch (_) { return 1; } }
    function pvBindSpeed(pl) {
      if (!pl) return;
      const apply = () => { try { const want = pvSavedSpeed(); if (pl.speed !== want) pl.speed = want; } catch (_) {} };
      pl.on("ready", apply);
      pl.on("playing", apply);
      pl.on("ratechange", () => { try { const v = Number(pl.speed); if (PV_SPEEDS.includes(v)) localStorage.setItem("pv_speed", String(v)); } catch (_) {} });
    }
    // قائمة السرعة (الترس): مستقلة عن قائمة Plyr عشان تفضل شغالة حتى لو يوتيوب لسه بيحمّل أو رجّع خطأ
    function pvInjectSpeedMenu(pl, host) {
      if (!pl || !host) return;
      const GEAR = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';
      const build = () => {
        const bar = host.querySelector(".plyr__controls"); if (!bar) return false;
        if (bar.querySelector(".pv-spd")) return true;
        const wrap = document.createElement("div"); wrap.className = "pv-spd";
        wrap.innerHTML = '<button type="button" class="plyr__control pv-spd-btn" aria-haspopup="true" aria-expanded="false" aria-label="المزيد" title="المزيد"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="2.3"/><circle cx="12" cy="12" r="2.3"/><circle cx="19" cy="12" r="2.3"/></svg></button>' +
          '<div class="pv-spd-menu" role="menu" hidden dir="ltr"><button type="button" class="pv-m-row" data-go="list"><span>Playback rate</span><b></b><i>&#8250;</i></button><div class="pv-m-list" hidden><button type="button" class="pv-m-head" data-go="main">&#8249; Playback rate</button>' +
          PV_SPEEDS.map((v) => '<button type="button" role="menuitemradio" data-spd="' + v + '">' + v + 'x</button>').join("") + '</div></div>';
        const btn = wrap.querySelector(".pv-spd-btn"), menu = wrap.querySelector(".pv-spd-menu");
        const page = (l) => { menu.querySelector(".pv-m-list").hidden = !l; menu.querySelector(".pv-m-row").hidden = l; };
        const mark = () => { const cur = pvSavedSpeed(); menu.querySelector(".pv-m-row b").textContent = cur + "x"; menu.querySelectorAll("button[data-spd]").forEach((b) => { const on = Number(b.dataset.spd) === cur; b.classList.toggle("on", on); b.setAttribute("aria-checked", on ? "true" : "false"); }); };
        const close = () => { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); };
        const open = () => { page(false); mark(); menu.hidden = false; btn.setAttribute("aria-expanded", "true"); try { pl.toggleControls(true); } catch (_) {} };
        btn.addEventListener("click", (e) => { e.stopPropagation(); menu.hidden ? open() : close(); });
        menu.addEventListener("click", (e) => {
          e.stopPropagation();
          const g = e.target.closest("button[data-go]"); if (g) { page(g.dataset.go === "list"); return; }
          const b = e.target.closest("button[data-spd]"); if (!b) return;
          const v = Number(b.dataset.spd); if (!PV_SPEEDS.includes(v)) return;
          try { localStorage.setItem("pv_speed", String(v)); } catch (_) {}
          try { pl.speed = v; } catch (_) {}
          mark(); close();
        });
        const outside = (e) => { if (!wrap.isConnected) { document.removeEventListener("click", outside, true); return; } if (!wrap.contains(e.target)) close(); };
        document.addEventListener("click", outside, true);
        document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) close(); });
        try { pl.on("controlshidden", close); } catch (_) {}
        const fsBtn = bar.querySelector('[data-plyr="fullscreen"]');
        fsBtn ? bar.insertBefore(wrap, fsBtn) : bar.appendChild(wrap);
        return true;
      };
      build();
      try { pl.on("ready", build); } catch (_) {}
      [150, 500, 1500, 4000].forEach((ms) => setTimeout(build, ms));
    }
    async function pvStartPlayback() {
      if (pvStarting) return;
      const isDrive = !!pvPendingDriveId;
      if (!isDrive && !pvPendingVideoId) return;
      if (isDrive && pvIsMobile()) { pvOpenInDriveApp(pvPendingDriveId); return; }
      pvStarting = true;
      const NET_MSG = "📶 النت ضعيف عندك.. المحاضرة هتفتح خلال لحظات، استحمل شوية 🙏";
      clearTimeout(pvNetTimer);
      if (navigator.onLine === false) pvNetToast("⚠️ مفيش اتصال بالإنترنت.. المحاضرة هتفتح أول ما النت يرجع");
      else if (pvSlowNet()) pvNetToast(NET_MSG);
      else pvNetTimer = setTimeout(() => pvNetToast(NET_MSG), 2500); // لو اتأخرت أكتر من 2.5 ثانية يبقى النت بطيء
      const fc = document.getElementById("pvFacade"); if (fc) fc.classList.add("pv-loading");
      if (!window.Plyr) { await loadPlyr(); if (!window.Plyr) { pvStarting = false; clearTimeout(pvNetTimer); if (fc) fc.classList.remove("pv-loading"); if (isDrive) pvStartDriveIframe(); return; } }
      if (!pvIsOpen() || (isDrive ? pvPendingDriveId : pvPendingVideoId) == null) { pvStarting = false; clearTimeout(pvNetTimer); return; } // الطالب قفل المحاضرة أثناء التحميل
      const videoId = pvPendingVideoId;
      const driveId = pvPendingDriveId;
      const playerHost = document.getElementById("pvVideoBox");
      let playerDiv = document.getElementById("pvPlayer");

      const plyrOptions = {
        controls: [
          "play-large", "play",
          "progress", "current-time", "mute", "volume",
          "fullscreen"
        ],
        seekTime: PV_SEEK,
        title: pvPendingTitle || "المحاضرة",
        settings: ["speed"],
        speed: { selected: pvSavedSpeed(), options: PV_SPEEDS },
        i18n: { quality: "Video Quality", speed: "السرعة", normal: "عادي", rewind: "رجوع {seektime} ثانية", fastForward: "تقديم {seektime} ثانية", play: "تشغيل", pause: "إيقاف", mute: "كتم", unmute: "إلغاء الكتم", enterFullscreen: "ملء الشاشة", exitFullscreen: "خروج من ملء الشاشة", settings: "الإعدادات" },
        hideControls: true,
        clickToPlay: true,
        keyboard: { focused: false, global: false }, // التحكم بالكيبورد بنعمله بنفسنا (pvBindKeyboard)
        tooltips: { controls: true, seek: true },
        fullscreen: { enabled: true, fallback: true, iosNative: false },
        storage: { enabled: false },
        ratio: "16:9"
      };
      if (!isDrive) plyrOptions.quality = { default: pvQuality, options: PV_QUALITIES, forced: true, onChange: () => {} };

      if (isDrive) {
        // فيديو الدرايف: نشغّله في عنصر <video> عادي عشان يظهر بنفس تحكمات Plyr بتاعة يوتيوب
        const v = document.createElement("video");
        v.id = "pvPlayer";
        v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
        v.preload = "auto";
        v.setAttribute("controlsList", "nodownload noremoteplayback");
        v.setAttribute("disablePictureInPicture", "");
        v.oncontextmenu = (e) => e.preventDefault();
        v.src = "https://drive.usercontent.google.com/download?id=" + driveId + "&export=download&confirm=t";
        playerDiv.replaceWith(v);
        playerDiv = v;
      } else {
        playerDiv.setAttribute("data-plyr-provider", "youtube");
        playerDiv.setAttribute("data-plyr-embed-id", videoId);
        plyrOptions.youtube = {
          noCookie: false, // youtube.com العادي: بيستخدم حساب الطالب المسجل في المتصفح فتقل رسالة التحقق
          rel: 0,
          showinfo: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          hl: "ar",
          cc_load_policy: 0,
          controls: 0,
          disablekb: 1,
          autoplay: 1,
          playsinline: 1,
          fs: 0,
          enablejsapi: 1,
          customControls: true
        };
      }

      pvPlayerInstance = new Plyr(playerDiv, plyrOptions); if (!isDrive) pvWatchBlocked(pvPlayerInstance, playerHost); pvBindSpeed(pvPlayerInstance); pvInjectSpeedMenu(pvPlayerInstance, playerHost);
      // Plyr's fullscreen callbacks cover Chromium and the fallback path. The WebKit
      // video events cover iPhone/iPad native fullscreen when Safari takes over playback.
      try {
        pvPlayerInstance.on("enterfullscreen", () => pvSyncWatchFullscreen(true));
        pvPlayerInstance.on("exitfullscreen", () => pvSyncWatchFullscreen(pvFull || !!pvFsEl()));
      } catch (_) {}
      if (playerDiv && playerDiv.tagName === "VIDEO") {
        playerDiv.addEventListener("webkitbeginfullscreen", () => pvSyncWatchFullscreen(true));
        playerDiv.addEventListener("webkitendfullscreen", () => pvSyncWatchFullscreen(pvFull || !!pvFsEl()));
      }
      try { const _ov = document.getElementById("pvTouchOverlay"), _root = playerHost.querySelector(".plyr"); if (_ov && _root && _ov.parentElement !== _root) _root.appendChild(_ov); } catch (_) {} // جوه .plyr عشان يفضل شغال في ملء الشاشة
      if (!isDrive) pvBindChromeCrop(pvPlayerInstance, playerHost);
      // اختيار الطالب من قائمة الجودة (حدث "qualityrequested" يصدر فقط عند اختياره هو، لا عند تغيّر يوتيوب التلقائي)
      if (!isDrive) pvPlayerInstance.on("qualityrequested", (e) => { const q = e && e.detail && e.detail.quality; if (q != null) pvApplyQuality(q); });

      document.getElementById("pvTouchOverlay").style.display = "flex";
      { // نخلّي الصورة المصغّرة + دوّارة التحميل لحد ما الفيديو يشتغل فعلاً
        const _fc = document.getElementById("pvFacade"), _pl = pvPlayerInstance;
        let _done = false;
        const _hide = () => { if (_done) return; _done = true; clearTimeout(pvNetTimer); pvStarting = false; if (_fc) { _fc.style.display = "none"; _fc.classList.remove("pv-loading"); } const t = document.getElementById("pvNetToast"); if (t) t.classList.remove("show"); };
        _pl.on("playing", _hide); _pl.on("error", _hide);
        _pl.on("ready", () => setTimeout(_hide, 1200)); // لو الأوتوبلاي اتمنع نظهر المشغل بزرار التشغيل
        setTimeout(_hide, 12000);
        // مزامنة: لو يوتيوب شغّال فعلاً بس Plyr لسه شايفه واقف (وده اللي كان بيسيب الصورة المصغّرة لحد ما تضغط)
        // بنخفي الغطاء ونبلّغ Plyr إنه شغّال، من غير أي ضغطة من الطالب
        if (!isDrive) {
          let _tries = 0;
          const _iv = setInterval(() => {
            if (pvPlayerInstance !== _pl || ++_tries > 60) { clearInterval(_iv); return; }
            let st = -1; try { st = _pl.embed && _pl.embed.getPlayerState ? _pl.embed.getPlayerState() : -1; } catch (_) {}
            if (st !== 1) return;
            clearInterval(_iv); _hide();
            if (_pl.paused) { try { const r = _pl.play(); if (r && r.catch) r.catch(() => {}); } catch (_) {} }
          }, 250);
        }
      }

      // العلامة المائية باسم ورقم الطالب الحالي
      const watermarkDiv = document.createElement("div");
      watermarkDiv.id = "pv-watermark";
      const studentName = currentStudent ? (currentStudent.name || "طالب") : "طالب";
      const studentPhone = currentStudent ? (currentStudent.phone || "") : "";
      watermarkDiv.innerText = `${studentName} | ${studentPhone}`;

      let wmAttached = false;
      const attachWatermark = () => {
        if (wmAttached) return;
        const plyrContainer = playerHost.querySelector(".plyr");
        if (plyrContainer) { plyrContainer.appendChild(watermarkDiv); wmAttached = true; }
      };
      attachWatermark();
      pvPlayerInstance.on("ready", () => {
        attachWatermark();
        pvFitLayout();
        if (!isDrive) { pvApplyQuality(pvQuality, true); pvEnforceSavedQuality(); }
        if (isDrive) { try { const pr = pvPlayerInstance.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (_) {} }
      });

      if (isDrive) {
        // لو الفيديو ما اتحمّلش (ملف كبير أو صلاحيات) نرجع تلقائياً لمعاينة الدرايف
        let loaded = false;
        const fallback = () => { if (!loaded && pvPendingDriveId === driveId) pvStartDriveIframe(); };
        const failTimer = setTimeout(fallback, 15000);
        playerDiv.addEventListener("loadedmetadata", () => { loaded = true; clearTimeout(failTimer); });
        playerDiv.addEventListener("error", () => { clearTimeout(failTimer); fallback(); });
      }

      pvWatermarkInterval = pvStartWmDrift(watermarkDiv);
      pvPlayerInstance.on("pause", () => { if (window.__pvWmJump) window.__pvWmJump(); });

      pvPlayerInstance.on("loadedmetadata", () => {
        const duration = pvPlayerInstance.duration;
        try { if (videoId && duration > 0 && isFinite(duration)) { const m = pvDurCache(); if (m[videoId] !== Math.round(duration)) { m[videoId] = Math.round(duration); localStorage.setItem("pv_dur", JSON.stringify(m)); } } } catch (_) {} // نحفظ مدة الفيديو لعرضها على الكارت
        if (duration && duration > 60) {
          pvCheckPoints = [
            Math.floor(duration * 0.4),
            Math.floor(duration * 0.7)
          ];
        }
      });

      pvPlayerInstance.on("timeupdate", () => {
        const currentTime = Math.floor(pvPlayerInstance.currentTime);
        pvCheckPoints.forEach(point => {
          if (currentTime === point && !pvCheckedPoints.has(point)) {
            pvCheckedPoints.add(point);
            pvTriggerAttentionCheck();
          }
        });
      });

      pvSetupTouchZones();
      if (!isDrive) pvBindProgressSync(pvPlayerInstance, playerHost);
      if (!isDrive) pvSetupYtShield(videoId, playerHost); // يوتيوب فقط: إخفاء فيديوهات يوتيوب المقترحة
    }

    // ===== مزامنة شريط التقدم والوقت مع الفيديو الفعلي (يوتيوب) =====
    // Plyr بيعتمد على أحداث يوتيوب، ولو حدث منها ضاع الشريط والوقت بيقفوا والفيديو شغال. هنا بنقرأ الوقت بنفسنا.
    function pvBindProgressSync(p, host) {
      let info = {}, infoAt = 0, last = null, seekAt = 0, dragging = false;
      const frame = () => host.querySelector(".plyr iframe");
      const onMsg = (e) => {
        const f = frame(); if (!f || e.source !== f.contentWindow) return;
        let d; try { d = JSON.parse(e.data); } catch (_) { return; }
        if (!d || !d.info || typeof d.info !== "object") return;
        if (d.info.currentTime != null) infoAt = Date.now();
        Object.assign(info, d.info);
      };
      const dragOn = (e) => { if (e.target.matches && e.target.matches('[data-plyr="seek"]')) dragging = true; };
      const dragOff = () => { dragging = false; };
      window.addEventListener("message", onMsg);
      host.addEventListener("pointerdown", dragOn);
      window.addEventListener("pointerup", dragOff);
      window.addEventListener("pointercancel", dragOff);
      p.on("seeking", () => { seekAt = Date.now(); });
      const two = (n) => String(n).padStart(2, "0");
      const fmt = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ":" + two(m) : two(m)) + ":" + two(s % 60); };
      const iv = setInterval(() => {
        if (pvPlayerInstance !== p) {
          clearInterval(iv);
          window.removeEventListener("message", onMsg);
          host.removeEventListener("pointerdown", dragOn);
          window.removeEventListener("pointerup", dragOff);
          window.removeEventListener("pointercancel", dragOff);
          return;
        }
        const emb = p.embed, media = p.media, f = frame();
        if (!emb || !media || typeof emb.getCurrentTime !== "function") return;
        const fresh = Date.now() - infoAt < 1500;
        // لو رسائل يوتيوب وقفت (الإطار اتحمّل من جديد مثلاً) نطلبها تاني
        if (!fresh && f && f.contentWindow) { try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: emb.id || f.id, channel: "widget" }), "*"); } catch (_) {} }
        let t = 0, st = -1, dur = 0;
        try { t = fresh ? info.currentTime : emb.getCurrentTime(); st = fresh && info.playerState != null ? info.playerState : emb.getPlayerState(); dur = (fresh && info.duration) || emb.getDuration(); } catch (_) { return; }
        if (!(dur > 0) || !isFinite(t)) return;
        const moving = last !== null && t > last + 0.05 && st !== 2;
        last = t;
        if (media.seeking && Date.now() - seekAt > 1200) media.seeking = false;
        const fire = (name) => media.dispatchEvent(new CustomEvent(name, { bubbles: true }));
        if (moving && media.paused) { emb.hasPlayed = true; media.paused = false; fire("play"); fire("playing"); }
        else if (st === 2 && !media.paused) { media.paused = true; fire("pause"); }
        if (dragging || media.seeking) return;
        if (media.duration !== dur) { media.duration = dur; fire("durationchange"); }
        fire("timeupdate");
        // رسم مباشر للشريط والوقت المتبقي (احتياطي لو قيمة Plyr الداخلية متجمدة)
        const pct = Math.min(100, (t / dur) * 100).toFixed(2);
        const seek = host.querySelector('[data-plyr="seek"]');
        if (seek) { seek.value = pct; seek.style.setProperty("--value", pct + "%"); }
        const time = host.querySelector(".plyr__time--current");
        if (time) time.textContent = "-" + fmt(dur - t);
      }, 250);
    }

    // ===== درع يوتيوب =====
    // يوتيوب نفسه بيرسم شاشة "فيديوهات مقترحة/المزيد" فوق الفيديو في حالتين: عند نهاية الفيديو وعند الإيقاف المؤقت،
    // حتى لو الفيديو علني وبإعداد rel=0. الحل إننا نغطي الإطار بغطاء خاص (فيه صورة الفيديو مظلّلة + رسالة) في الحالتين.
    // لو عايز الفيديو يفضل ظاهر وقت الإيقاف (عشان الطالب يقرا السبورة) خلّيها false: هيتغطى عند النهاية بس.
    const PV_HIDE_FRAME_ON_PAUSE = false; // الفيديو يقف على اللقطة الحالية بدون بلور/صورة غلاف
    let pvYtPauseTimer = null;
    function pvSetupYtShield(videoId, host) {
      const p = pvPlayerInstance; if (!p) return;
      const cover = document.createElement("div");
      cover.className = "pv-yt-cover";
      cover.style.setProperty("--pv-thumb", `url('https://i.ytimg.com/vi/${videoId}/hqdefault.jpg')`);
      const msg = document.createElement("div"); cover.appendChild(msg);
      // داخل .plyr نفسه (زي العلامة المائية) عشان يفضل شغال في وضع ملء الشاشة بتاع Plyr
      (host.querySelector(".plyr") || host).appendChild(cover);
      // أغطية إخفاء علامات يوتيوب (اسم القناة/العنوان فوق، وكلمة YouTube تحت)
      const plyrEl = host.querySelector(".plyr") || host;
      const mTop = document.createElement("div"); mTop.className = "pv-yt-mask top";
      const mBot = document.createElement("div"); mBot.className = "pv-yt-mask bot";
      const PV_YT_MASKS = false; // false = ما فيش أي أغطية فوق الفيديو (صورة كاملة بدون قص). true = أشرطة سودا تخفي علامات يوتيوب وقت الإيقاف
      if (PV_YT_MASKS) { plyrEl.appendChild(mTop); plyrEl.appendChild(mBot); }
      const PV_MASK_HOLD_MS = 4000; // يفضل الغطاء كام ملّي ثانية بعد ما الفيديو يشتغل (وقت ما يوتيوب بيخفي الشريط بنفسه)
      let maskTimer = null;
      const maskOn = () => { clearTimeout(maskTimer); mTop.classList.add("show"); mBot.classList.add("show"); };
      const maskOffSoon = () => { clearTimeout(maskTimer); maskTimer = setTimeout(() => { mTop.classList.remove("show"); mBot.classList.remove("show"); }, PV_MASK_HOLD_MS); };
      maskOn();
      p.on("playing", maskOffSoon);
      p.on("pause", maskOn);
      p.on("ended", maskOn);
      const END_TXT = "✅ انتهت المحاضرة — اضغط في المنتصف لإعادة المشاهدة";
      const PAUSE_TXT = "⏸ الفيديو متوقف مؤقتاً — اضغط في المنتصف للمتابعة";
      const show = (t) => { msg.textContent = t; cover.classList.add("show"); };
      const hide = () => { clearTimeout(pvYtPauseTimer); cover.classList.remove("show"); };
      const nearEnd = () => p.duration > 5 && p.duration - p.currentTime < 0.8; // نغطي قبل آخر ثانية عشان ما تظهرش لقطة النهاية
      p.on("playing", () => { if (!nearEnd()) hide(); });
      p.on("pause", () => {
        if (!PV_HIDE_FRAME_ON_PAUSE) return;
        clearTimeout(pvYtPauseTimer);
        pvYtPauseTimer = setTimeout(() => { if (p.paused && !p.ended) show(PAUSE_TXT); }, 300); // تأخير بسيط يتجاهل التوقف اللحظي أثناء التقديم
      });
      p.on("ended", () => { clearTimeout(pvYtPauseTimer); show(END_TXT); });
      p.on("timeupdate", () => {
        if (!p.playing) return;
        if (nearEnd()) show(END_TXT);
        else if (cover.classList.contains("show")) hide(); // رجّع الطالب للخلف أو كمّل تشغيل
      });
    }

    function closeProtectedPlayer() {
      { const h = document.getElementById("lecHelp"); if (h) h.remove(); }
      try { cmClose(); } catch (_) {}
      pvSetFull(false);
      pvResetPlayer();
      pvPendingVideoId = null; pvPendingDriveId = null;
      pvSyncWatchFullscreen(false);
      document.getElementById("pvOverlay").classList.remove("active");
      document.getElementById("pvAttentionModal").classList.remove("active");
    }
 
    function pvTriggerAttentionCheck() {
      if (pvPlayerInstance) pvPlayerInstance.pause();
      if (document.getElementById("pvOverlay").classList.contains("pv-rot")) pvSetFull(false); // نافذة السؤال رأسية
      pvGenerateQuestion();
      document.getElementById("pvAttentionModal").classList.add("active");
    }
 
    function pvGenerateQuestion() {
      const num1 = Math.floor(Math.random() * 8) + 2;
      const num2 = Math.floor(Math.random() * 8) + 1;
      pvCorrectAnswer = num1 + num2;
      document.getElementById("pvCaptchaQuestion").innerText = `كم يساوي: ${num1} + ${num2} ؟`;
      document.getElementById("pvCaptchaAnswer").value = "";
      document.getElementById("pvErrorMsg").style.display = "none";
    }
 
    function pvVerifyAttention(event) {
      event.preventDefault();
      const userAnswer = parseInt(document.getElementById("pvCaptchaAnswer").value);
      if (userAnswer === pvCorrectAnswer) {
        document.getElementById("pvAttentionModal").classList.remove("active");
        if (pvPlayerInstance) pvPlayerInstance.play();
      } else {
        document.getElementById("pvErrorMsg").style.display = "block";
        pvGenerateQuestion();
      }
    }
 
    function pvTriggerFeedback(elem) {
      elem.classList.add("show");
      setTimeout(() => { elem.classList.remove("show"); }, 400);
    }
 
    function pvSetupTouchZones() {
      const zoneRight = document.getElementById("pvZoneRight");
      const zoneLeft = document.getElementById("pvZoneLeft");
      const zoneCenter = document.getElementById("pvZoneCenter");
      const feedbackRight = document.getElementById("pvFeedbackRight");
      const feedbackLeft = document.getElementById("pvFeedbackLeft");
 
      // نستبدل العناصر بنسخة جديدة لتفادي تكرار ربط الأحداث عند فتح المشغل أكثر من مرة
      const newRight = zoneRight.cloneNode(true);
      zoneRight.replaceWith(newRight);
      const newLeft = zoneLeft.cloneNode(true);
      zoneLeft.replaceWith(newLeft);
      const newCenter = zoneCenter.cloneNode(true);
      zoneCenter.replaceWith(newCenter);
 
      // ضغطتين متتاليتين (خلال 350ms) على اليمين = تقديم، وعلى الشمال = تأخير. ولو كمّل ضغط تاني يكمّل نفس الاتجاه. الضغطة الواحدة في النص = تشغيل/إيقاف
      const DOUBLE_MS = 350;
      const bindSeekZone = (zone) => {
        let last = 0;
        zone.addEventListener("click", () => {
          const now = Date.now();
          if (now - last > DOUBLE_MS) { last = now; try { if (pvPlayerInstance) pvPlayerInstance.toggleControls(true); } catch (_) {} return; } // أول ضغطة: بس نظهر الشريط
          last = now;
          const ov = zone.parentElement.getBoundingClientRect(), zr = zone.getBoundingClientRect();
          const isRight = (zr.left + zr.width / 2) > (ov.left + ov.width / 2); // يمين الشاشة فعلياً
          if (pvPlayerInstance) { if (isRight) pvPlayerInstance.forward(PV_SEEK); else pvPlayerInstance.rewind(PV_SEEK); }
          const fb = zone.querySelector(".pv-seek-feedback"); if (fb) pvTriggerFeedback(fb);
        });
      };
      bindSeekZone(newRight);
      bindSeekZone(newLeft);
      newCenter.addEventListener("click", () => {
        if (pvPlayerInstance) pvPlayerInstance.togglePlay();
      });
    }
 
 

    // ===== التحكم بالكيبورد في الكمبيوتر =====
    // → تقديم | ← تأخير | ↑ رفع الصوت | ↓ خفض الصوت | المسطرة (Space) تشغيل/إيقاف
    const PV_KEY_SEEK = 5;      // ثواني التقديم/التأخير بالأسهم
    const PV_KEY_VOL = 0.1;     // مقدار تغيير الصوت بالسهم (10%)
    function pvBindKeyboard() {
      if (window.__pvKeysBound) return; window.__pvKeysBound = true;
      document.addEventListener("keydown", (e) => {
        const pl = pvPlayerInstance;
        if (!pl || !pvIsOpen()) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return; // الطالب بيكتب
        const modal = document.getElementById("pvAttentionModal");
        if (modal && modal.classList.contains("active")) return; // سؤال الانتباه ظاهر
        const k = e.code;
        if (k !== "Space" && k !== "ArrowRight" && k !== "ArrowLeft" && k !== "ArrowUp" && k !== "ArrowDown") return;
        e.preventDefault(); e.stopPropagation();
        const ae = document.activeElement; if (ae && ae !== document.body && ae.closest && ae.closest("#pvVideoBox")) { try { ae.blur(); } catch (_) {} } // يمنع زرار مركّز يتفعّل بالمسطرة
        if (e.repeat && k === "Space") return;
        try {
          if (k === "Space") pl.togglePlay();
          else if (k === "ArrowRight") { pl.forward(PV_KEY_SEEK); pvNetToast("⏩ +" + PV_KEY_SEEK + " ثواني"); }
          else if (k === "ArrowLeft") { pl.rewind(PV_KEY_SEEK); pvNetToast("⏪ −" + PV_KEY_SEEK + " ثواني"); }
          else {
            const cur = pl.muted ? 0 : (Number(pl.volume) || 0);
            const nv = Math.max(0, Math.min(1, Math.round((cur + (k === "ArrowUp" ? PV_KEY_VOL : -PV_KEY_VOL)) * 100) / 100));
            if (nv > 0) pl.muted = false;
            pl.volume = nv;
            pvNetToast((nv === 0 ? "🔇 " : "🔊 ") + Math.round(nv * 100) + "%");
          }
        } catch (_) {}
      }, true);
    }
    pvBindKeyboard();

    // ============================================================
    // ======  نظام المحاضرات (يدوي + لوحة تحكم) والمؤقت والتنبيه  ======
    // ============================================================
    const SUBJECTS = [
      { name: "التوحيد", container: "tawheedContainer", manual: () => tawheedLectures },
      { name: "التفسير", container: "tafseerContainer", manual: () => tafseerLectures },
      { name: "الفقه", container: "fiqhContainer", manual: () => fiqhLectures },
      { name: "الحديث", container: "osoolContainer", manual: () => osoolLectures },
      { name: "مراجعة توحيد", container: "revTawheedContainer", manual: () => reviewTawheedLectures },
      { name: "مراجعة تفسير", container: "revTafseerContainer", manual: () => reviewTafseerLectures },
      { name: "مراجعة حديث", container: "revHadithContainer", manual: () => reviewHadithLectures },
      { name: "مراجعة فقه", container: "revFiqhContainer", manual: () => reviewFiqhLectures },
      { name: "مراجعة تاريخ", container: "revHistoryContainer", manual: () => reviewHistoryLectures },
      { name: "مراجعة منطق", container: "revLogicContainer", manual: () => reviewLogicLectures }
    ];
    const ALERT_BEFORE_MS = 2 * 60 * 60 * 1000;
    const LECTURES_CACHE_KEY = "shafeei_lectures_v1";
    let sheetLectures = [], timeOffset = 0, lectureIndex = {}, visibleBySubject = {}, upcomingList = [];
    let adminToken = null, adminHeartbeatTimer = 0, adminLectures = [], lecturesFetching = false, lastFetchAt = 0, lastTryAt = 0, retryTimer = null, alertKey = "";
 
    const nowMs = () => Date.now() + timeOffset; // وقت السيرفر التقريبي (لا يتأثر بضبط ساعة جهاز الطالب)
    const lecturesConfigured = () => /^https:\/\/script\.google\.com\//.test(SUBS_REMOTE() ? SUBS_SCRIPT_URL : LECTURES_SCRIPT_URL);
    const timeOf = (l) => { const t = Date.parse(l.releaseAt); return isNaN(t) ? 0 : t; };
    const isAdminUser = () => !!currentStudent && currentStudent.isAdmin === true;
    const fmtTime = (t) => new Date(t).toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Cairo" });
    const fmtDateTime = (t) => new Date(t).toLocaleString("ar-EG", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Cairo" });
    const fmtCd = (ms) => {
      const s = Math.max(0, Math.floor(ms / 1000)), p = (n) => String(n).padStart(2, "0");
      return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
    };
 
    function escapeHtml(s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }
    function safeUrl(u) {
      const s = String(u || "").trim();
      return (s === "#" || /^https?:\/\//i.test(s)) ? s : "#";
    }
 
    // دمج المحاضرات اليدوية (المكتوبة في الكود) مع محاضرات الجدول. أي محاضرة لها releaseAt مستقبلي تُخفى حتى موعدها.
    function rebuildLectures() {
      lectureIndex = {}; visibleBySubject = {}; upcomingList = [];
      const now = nowMs();
      SUBJECTS.forEach((s) => {
        const manual = s.manual().map((l) => Object.assign({}, l, { subject: s.name }));
        const remote = sheetLectures.filter((l) => l.subject === s.name).sort((a, b) => timeOf(a) - timeOf(b));
        const vis = [];
        manual.concat(remote).forEach((l) => {
          if (lectureIndex[l.id]) return;
          if (timeOf(l) > now || (l.remote && !l.link && !SUBS_REMOTE())) { upcomingList.push(l); return; }
          lectureIndex[l.id] = l; vis.push(l);
        });
        visibleBySubject[s.name] = vis;
      });
    }
    const normCourses = (c) => Array.isArray(c) ? c.map(String) : String(c || "").split(",").map((x) => x.trim()).filter(Boolean);
    const visibleFor = (s) => (visibleBySubject[s.name] || []).filter(inCourse);
    
    // ============ نظام الاشتراك والتايمر الفردي ============
    let subsMap = {}, subsFor = "", subsLoading = false, expRenderGuard = false;
    const subsKey = () => "subs_" + (currentStudent ? currentStudent.phone : "guest");
    function subState(id) {
      const s = subsMap[id];
      if (!s) return { st: "none" };
      const left = s.until - nowMs();
      return left > 0 ? { st: "active", left: left, until: s.until } : { st: "expired", triesLeft: Math.max(0, subCfg().max - (s.tries || 0)) };
    }
    const fmtDhms = (ms) => {
      const s = Math.max(0, Math.floor(ms / 1000)), p = (n) => String(n).padStart(2, "0");
      const d = Math.floor(s / 86400);
      return (d ? d + " يوم " : "") + p(Math.floor((s % 86400) / 3600)) + ":" + p(Math.floor((s % 3600) / 60)) + ":" + p(s % 60);
    };
    function subButtonsHTML(lecture, homeworkLink, isAttended) {
      const id = lecture.id, S = subState(id);
      if (!SUBS_ON()) return `<button type="button" class="btn-open-lecture" onclick="openLectureById('${id}')">▶ دخول المحاضرة${attendanceRecords[id] ? " ✓" : ""}</button>`; // بدون مؤقت
      if (S.st === "none") return `<button type="button" class="btn-subscribe" id="sub-btn-${id}" onclick="doSubscribe('${id}')">✅ اشترك في المحاضرة (صالحة ${Math.round(subCfg().hours / 24)} أيام)</button>`;
      if (S.st === "expired") {
        const btn = S.triesLeft > 0
          ? `<button type="button" class="btn-subscribe" id="ext-btn-${id}" onclick="doExtend('${id}')">🔄 إعادة فتح / تمديد المحاضرة (${EXT_HOURS} ساعة) — المحاولات المتبقية: ${S.triesLeft}</button>`
          : `<button type="button" class="btn-subscribe" disabled>انتهت محاولات المد لهذه المحاضرة</button>`;
        return `<div class="sub-expired">انتهت مدة صلاحية مشاهدة المحاضرة</div>${btn}`;
      }
      const done = (k) => !!attendanceRecords[k];
      const hw = homeworkLink && homeworkLink.trim() ? `<a href="${escapeHtml(safeUrl(homeworkLink))}" target="_blank" rel="noopener noreferrer" class="btn-homework" onclick="markHomeworkDone('${id}')">📝 الواجب${done("hw_" + id) ? " ✓" : ""}</a>` : "";
      const pdf = lecture.pdfLink ? `<a href="${escapeHtml(safeUrl(lecture.pdfLink))}" target="_blank" rel="noopener noreferrer" data-pdf data-title="${escapeHtml(lecture.title || "ملف PDF")}" class="btn-open-lecture" style="background:#6a1b9a" onclick="markHomeworkDone('pdf_${id}')">📄 ملف PDF${done("pdf_" + id) ? " ✓" : ""}</a>` : "";
      return `<div class="sub-timer" data-exp="${S.until}">⏳ ${fmtDhms(S.left)}</div>
        <button type="button" class="btn-open-lecture" onclick="openLectureById('${id}')">▶ دخول المحاضرة${done(id) ? " ✓" : ""}</button>`;
    }
    function updateSubTimers() {
      const now = nowMs(); let crossed = false;
      document.querySelectorAll(".sub-timer[data-exp]").forEach((el) => {
        const left = Number(el.dataset.exp) - now;
        if (left <= 0) crossed = true; else el.textContent = "⏳ " + fmtDhms(left);
      });
      if (crossed && !expRenderGuard) { expRenderGuard = true; renderAll(); setTimeout(() => { expRenderGuard = false; }, 1500); }
    }
    function saveSubs() { try { localStorage.setItem(subsKey(), JSON.stringify(subsMap)); } catch (_) {} }
    async function loadSubs() {
      if (!SUBS_ON() || !currentStudent || subsLoading || subsFor === currentStudent.phone) return;
      try { subsMap = JSON.parse(localStorage.getItem(subsKey()) || "{}"); } catch (_) { subsMap = {}; }
      subsFor = currentStudent.phone; // العرض فوري من الكاش المحلي ثم يُصحَّح من الخادم
      if (!SUBS_REMOTE()) return;
      subsLoading = true;
      try {
        const r = await callWithRetry(SUBS_SCRIPT_URL, { action: "subs", phone: currentStudent.phone }, 3);
        if (r.type === "ok" && r.data.subs) { subsMap = r.data.subs; saveSubs(); renderAll(); }
      } finally { subsLoading = false; }
    }
    function localSub(p) {
      const now = nowMs(), s = subsMap[p.lectureId];
      if (p.action === "subscribe") { if (!s) subsMap[p.lectureId] = { at: now, until: now + subCfg().hours * 3600000, tries: 0 }; }
      else if (p.action === "extend" && s && now >= s.until && (s.tries || 0) < subCfg().max)
        subsMap[p.lectureId] = { at: s.at, until: now + EXT_HOURS * 3600000, tries: (s.tries || 0) + 1 };
      saveSubs();
    }
    async function subCall(btn, label, payload, onDone) {
      if (!SUBS_REMOTE()) { localSub(payload); renderAll(); if (onDone) onDone(); return; }
      if (btn) { btn.disabled = true; btn.textContent = label; }
      const r = await callWithRetry(SUBS_SCRIPT_URL, Object.assign({ phone: currentStudent.phone, requestId: Date.now() + "-" + Math.random().toString(36).slice(2) }, payload), 3);
      if (r.type === "ok" && r.data.sub) { subsMap[payload.lectureId] = r.data.sub; saveSubs(); renderAll(); if (onDone) onDone(); return; }
      alert(r.type === "fail" ? safeMsg(r.message, GENERIC_ERROR) : GENERIC_ERROR);
      renderAll();
    }
    function doSubscribe(id) { subCall(document.getElementById("sub-btn-" + id), "جاري الاشتراك...", { action: "subscribe", lectureId: id }, () => openLectureById(id)); }
    function doExtend(id) { subCall(document.getElementById("ext-btn-" + id), "جاري المد...", { action: "extend", lectureId: id }, () => openLectureById(id)); }

    // ===== فيديوهات يوتيوب العلنية: تتفتح على يوتيوب بزرار، وغير المدرجة تفضل جوه المنصة =====
    // الصق هنا رابط سكريبت YtStatus.gs بعد نشره (لو فاضي: كل الفيديوهات بتشتغل جوه المنصة زي ما هي)
    const YT_STATUS_URL = "https://script.google.com/macros/s/AKfycbwCLTSqZPXg_blhh_0oPvBGRbxX38GjrVKenk51zONgKxAO4aAy4x7ZgFOgabtjI-71Yw/exec";
    const ytStatusCache = {}; // id -> { pub: bool, t: وقت }
    async function ytFetchStatuses(ids) {
      if (!ids.length || !/^https:\/\/script\.google\.com\//.test(YT_STATUS_URL)) return;
      for (let i = 0; i < ids.length; i += 40) {
        const part = ids.slice(i, i + 40);
        const r = await callScript(YT_STATUS_URL, { action: "status", ids: part });
        if (r.type === "ok" && r.data && r.data.map) {
          part.forEach(function (id) { if (id in r.data.map) ytStatusCache[id] = { pub: r.data.map[id] === "public", t: Date.now() }; });
        }
      }
    }
    // تحميل مسبق في الخلفية لحالة كل الفيديوهات، عشان فتح المحاضرة يبقى فوري
    let ytPrefetching = false;
    async function ytPrefetch() {
      if (ytPrefetching) return; ytPrefetching = true;
      try {
        const need = [], now = Date.now();
        Object.keys(lectureIndex || {}).forEach(function (k) {
          lpParseItems((lectureIndex[k] || {}).link).forEach(function (v) {
            const y = extractYouTubeId(v.url), c = y && ytStatusCache[y];
            if (y && (!c || now - c.t > 240000) && need.indexOf(y) < 0) need.push(y);
          });
        });
        await ytFetchStatuses(need);
      } catch (_) {} finally { ytPrefetching = false; }
    }
    setTimeout(ytPrefetch, 3000); setInterval(function () { if (!document.hidden) ytPrefetch(); }, 240000);
    async function ytMarkPublic(vids) {
      if (!/^https:\/\/script\.google\.com\//.test(YT_STATUS_URL)) return;
      const now = Date.now(), need = [];
      const apply = function () {
        vids.forEach(function (v) { const c = v.yid && ytStatusCache[v.yid]; if (c) v.pub = c.pub; });
      };
      vids.forEach(function (v) {
        v.yid = extractYouTubeId(v.url) || "";
        const c = ytStatusCache[v.yid];
        if (v.yid && (!c || now - c.t > 300000) && need.indexOf(v.yid) < 0) need.push(v.yid);
      });
      if (need.length) { try { await Promise.race([ytFetchStatuses(need), sleep(1200)]); } catch (_) {} }
      apply();
    }
    function ytOpenModal(v, title) {
      let m = document.getElementById("ytPubModal");
      if (!m) {
        m = document.createElement("div"); m.id = "ytPubModal";
        m.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px;";
        m.innerHTML = '<div style="background:#fff;color:#1b2a20;border-radius:16px;padding:22px 18px;max-width:380px;width:100%;text-align:center;direction:rtl;font-family:inherit;box-shadow:0 10px 30px rgba(0,0,0,.3)">' +
          '<div id="ytPubT" style="font-weight:800;font-size:17px;margin-bottom:6px"></div>' +
          '<div style="font-size:14px;opacity:.8;margin-bottom:16px">الفيديو ده متاح على يوتيوب</div>' +
          '<a id="ytPubA" target="_blank" rel="noopener noreferrer" style="display:block;background:#d32f2f;color:#fff;text-decoration:none;border-radius:12px;padding:13px;font-weight:800;font-size:16px;margin-bottom:10px">▶ افتح الفيديو على يوتيوب</a>' +
          '<button type="button" id="ytPubX" style="background:none;border:0;color:#555;font-size:14px;cursor:pointer;padding:6px">إغلاق</button></div>';
        document.body.appendChild(m);
        m.addEventListener("click", function (e) { if (e.target === m || e.target.id === "ytPubX") m.style.display = "none"; });
      }
      m.querySelector("#ytPubT").textContent = (v && v.title) || title || "";
      const a = m.querySelector("#ytPubA"); a.href = "https://www.youtube.com/watch?v=" + encodeURIComponent(v.yid);
      a.onclick = function () { setTimeout(function () { m.style.display = "none"; }, 300); };
      m.style.display = "flex";
    }

    // بيحوّل واجهة الفيديو لزرار "شاهد على يوتيوب" بدل تشغيله جوه المنصة
    function pvShowYtLink(v) {
      pvPendingVideoId = null; // يمنع تشغيل المشغّل لو الطالب داس على الصورة
      const f = document.getElementById("pvFacade"); if (!f) return;
      f.classList.add("pv-yt-ext"); f.style.display = "flex";
      let a = f.querySelector(".pv-yt-link");
      if (!a) { a = document.createElement("a"); a.className = "pv-yt-link"; a.target = "_blank"; a.rel = "noopener noreferrer"; a.onclick = (e) => e.stopPropagation(); f.appendChild(a); }
      a.href = "https://www.youtube.com/watch?v=" + encodeURIComponent(v.yid);
      a.innerHTML = '<b>▶ شاهد المحاضرة على يوتيوب</b><small>الملفات والامتحانات موجودة تحت 👇</small>';
    }
    async function openLectureById(id, vidIdx) {
      const l = lectureIndex[id]; if (!l) return;
      if (!requireActivated()) return; // غير مشترك: عرض العناوين فقط ومنع التشغيل
      const lockedBy = qzLockedFor(l); if (lockedBy) { qzLockedAlert(lockedBy.id); renderAll(); return; }
      if (SUBS_ON() && subState(id).st !== "active") { renderAll(); return; }
      
      // تسجيل الحضور بيعيد رسم القوايم كلها، فبنأجله لحد ما المشغل يفتح
      const needMark = vidIdx == null || !attendanceRecords[id];
      let link = l.link || lpLinkCache[id] || "";
      if (!link && SUBS_REMOTE()) pvNetToast("جاري فتح المحاضرة...");
      if (!link && SUBS_REMOTE()) { // الرابط لا يُرسل للمتصفح إلا عند فتح المحاضرة وبعد تحقق الخادم من الاشتراك
        const r = await callWithRetry(SUBS_SCRIPT_URL, { action: "getLink", phone: currentStudent.phone, lectureId: id }, 3);
        if (r.type === "ok" && r.data.link) { link = r.data.link; lpLinkCache[id] = link; }
        else { alert(r.type === "fail" ? safeMsg(r.message, GENERIC_ERROR) : GENERIC_ERROR); return; }
      }
      if (!link) { alert("لم يتم إدراج رابط المحاضرة حتى الآن"); return; }
      lpLinkCache[id] = link;
      if (needMark) setTimeout(() => markAttendance(id, l.title, true), 1500);
      const vids = lpParseItems(link);
      if (!vids.length) { alert("لم يتم إدراج رابط المحاضرة حتى الآن"); return; }
      let vi = Math.min(Math.max(0, vidIdx | 0), vids.length - 1);
      await ytMarkPublic(vids);
      if (vidIdx == null && vids[vi].pub) { const k = vids.findIndex(function (v) { return !v.pub; }); if (k >= 0) vi = k; }
      if (window.ctlBlocked && ctlBlocked(id)) { alert("هذا الفيديو غير متاح لحسابك حالياً."); return; }
      cmPlayerLec = id;
      if (vids[vi].pub) { // علني على يوتيوب: صفحة المحاضرة كاملة (PDF/امتحانات) + زرار يفتح الفيديو على يوتيوب بدل التشغيل
        lpOpen(id, vids, vi); openProtectedPlayer(vids[vi].url, l.title); pvShowYtLink(vids[vi]); return;
      }
      lpOpen(id, vids, vi);
      openProtectedPlayer(vids[vi].url, l.title);
      { // تشغيل فوري زي يوتيوب (إلا درايف على الموبايل لأنه بيفتح تطبيق الدرايف)
        const _u = vids[vi].url, _drvMob = !extractYouTubeId(_u) && extractDriveId(_u) && pvIsMobile();
        if (vidIdx != null || !_drvMob) setTimeout(() => { try { pvStartPlayback(); } catch (_) {} }, 0);
      }
    }
 
    // ======================= تعليقات المحاضرات + الإعجابات =======================
    const COMMENTS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbysBD4LY3Di70A98VPaSemKAmB43vYuZFGbjsKqvfYHo708f0tjKfjUNv95KLVLDX1arg/exec"; // سكريبت التعليقات (Comments.gs)
    let cmPlayerLec = null, cmLecId = null, cmTimer = null, cmItems = [], cmCanAdmin = false, cmBusy = false;
    const cmLinkOf = (id) => location.origin + location.pathname + "#lec=" + encodeURIComponent(id);
    function cmCopyLink(id) {
      const url = cmLinkOf(id);
      const done = () => { try { alert("تم نسخ رابط المحاضرة ✅\n" + url); } catch (_) {} };
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(done, () => prompt("انسخ الرابط:", url)); return; } } catch (_) {}
      prompt("انسخ الرابط:", url);
    }
    // هوية الطالب للتعليقات: رقمه + معرّف جهازه (الخادم يتحقق منهما تلقائياً بدون كلمة سر)
    function cmAuth() {
      if (!currentStudent || isAdminUser()) return {};
      let dev = ""; try { dev = getDeviceId(); } catch (_) {}
      return { phone: currentStudent.phone, deviceId: dev, name: currentStudent.name || "" };
    }
    function cmEl() {
      let b = document.getElementById("cmBack");
      if (!b) {
        b = document.createElement("div"); b.id = "cmBack"; b.className = "cm-back";
        b.innerHTML = `<div class="cm-sheet" id="cmSheet">
          <div class="cm-head"><div class="cm-head-title" id="cmTitle"></div>
            <button type="button" class="cm-ico" id="cmCopy" title="نسخ رابط المحاضرة">🔗</button>
            <button type="button" class="cm-ico" id="cmX" title="إغلاق">✕</button></div>
          <div class="cm-list" id="cmListBox"></div>
          <div class="cm-composer" id="cmComposer"></div></div>`;
        document.body.appendChild(b);
        b.addEventListener("click", (e) => { if (e.target === b && !b.classList.contains("player")) cmClose(); });
        b.querySelector("#cmX").onclick = cmClose;
        b.querySelector("#cmCopy").onclick = () => cmCopyLink(cmLecId);
      }
      return b;
    }
    function cmClose() {
      const b = document.getElementById("cmBack"); if (b) b.classList.remove("show", "player");
      clearInterval(cmTimer); cmTimer = null; cmLecId = null;
    }
    function cmAgo(iso) {
      const t = Date.parse(iso); if (!t) return "";
      const d = Math.max(0, Date.now() - t), m = Math.floor(d / 60000);
      if (m < 1) return "الآن"; if (m < 60) return "منذ " + m + " دقيقة"; if (m < 1440) return "منذ " + Math.floor(m / 60) + " ساعة";
      try { return new Date(t).toLocaleDateString("ar-EG", { day: "numeric", month: "short" }); } catch (_) { return ""; }
    }
    function cmRender() {
      const box = document.getElementById("cmListBox"); if (!box) return;
      const t = document.getElementById("cmTitle");
      const lec = lectureIndex[cmLecId];
      t.innerHTML = `💬 التعليقات (${cmItems.length})<small>${escapeHtml((lec && lec.title) || "")}</small>`;
      if (!cmItems.length) { box.innerHTML = `<div class="cm-empty">لا توجد تعليقات بعد — كن أول من يعلّق 👇</div>`; return; }
      box.innerHTML = cmItems.map((c) => `<div class="cm-item" data-id="${escapeHtml(c.id)}">
        <div class="cm-meta"><span class="cm-name">${escapeHtml(c.name)}</span><span>${escapeHtml(cmAgo(c.at))}</span></div>
        <div class="cm-text">${escapeHtml(c.text)}</div>
        <div class="cm-acts"><button type="button" class="cm-like ${c.liked ? "on" : ""}" onclick="cmLike('${escapeHtml(c.id)}')">👍 ${Number(c.likes) || 0}</button>
        ${(c.mine || (cmCanAdmin && isAdminUser())) ? `<button type="button" class="cm-del" onclick="cmDelete('${escapeHtml(c.id)}')">🗑 حذف</button>` : ""}</div></div>`).join("");
    }
    function cmComposer() {
      const c = document.getElementById("cmComposer"); if (!c) return;
      if (isAdminUser()) { c.innerHTML = `<div class="cm-note" style="padding:6px">وضع المشرف: يمكنك حذف أي تعليق (يتطلب تسجيل دخول لوحة التحكم).</div>`; return; }
      if (!currentStudent) { c.innerHTML = `<button type="button" class="cm-send" style="width:100%" onclick="openAuth(() => cmOpen(cmLecId, document.getElementById('cmBack').classList.contains('player')))">سجّل الدخول لتعلّق وتضع إعجاباً</button>`; return; }
      c.innerHTML = `<textarea id="cmText" maxlength="500" placeholder="اكتب تعليقك أو سؤالك عن المحاضرة..."></textarea>
        <div class="cm-send-row"><span class="cm-count" id="cmCnt">0 / 500</span><button type="button" class="cm-send" id="cmSend" onclick="cmSend()">إرسال</button></div>
        <div class="cm-err" id="cmErr"></div>`;
      const ta = document.getElementById("cmText");
      ta.addEventListener("input", () => { document.getElementById("cmCnt").innerText = ta.value.length + " / 500"; });
    }
    async function cmLoad(silent) {
      if (!cmLecId) return;
      const id = cmLecId;
      const adm = isAdminUser() ? (adminToken || "") : "";
      const r = await callWithRetry(COMMENTS_SCRIPT_URL, Object.assign({ action: "commentsList", lectureId: id, adminToken: adm }, cmAuth()), 2);
      if (cmLecId !== id) return;
      if (r.type === "ok" && Array.isArray(r.data.comments)) { cmItems = r.data.comments; cmCanAdmin = !!r.data.canAdmin; cmRender(); }
      else if (!silent) {
        const box = document.getElementById("cmListBox");
        if (box) box.innerHTML = `<div class="cm-note">${r.type === "fail" && /غير معروف/.test(String(r.message || "")) ? "التعليقات لم يتم تفعيلها على السيرفر بعد." : "تعذر تحميل التعليقات الآن، حاول لاحقاً."}</div>`;
      }
    }
    async function cmOpen(id, fromPlayer) {
      if (!id) return;
      const b = cmEl(); cmLecId = id; cmItems = []; cmCanAdmin = false;
      b.classList.toggle("player", !!fromPlayer); b.classList.add("show");
      document.getElementById("cmListBox").innerHTML = window.skelRows ? skelRows(3) : `<div class="cm-note">جاري التحميل...</div>`;
      cmRender(); cmComposer();
      clearInterval(cmTimer);
      cmTimer = setInterval(() => { if (!document.hidden) cmLoad(true); }, 45000);
      await cmLoad(false);
    }
    async function cmSend() {
      if (cmBusy) return;
      const ta = document.getElementById("cmText"), err = document.getElementById("cmErr"), btn = document.getElementById("cmSend");
      const text = (ta.value || "").trim(); err.innerText = "";
      if (!text) { err.innerText = "اكتب تعليقك أولاً."; return; }
      cmBusy = true; btn.disabled = true; btn.innerText = "جاري الإرسال...";
      try {
        const r = await callScript(COMMENTS_SCRIPT_URL, Object.assign({ action: "commentAdd", lectureId: cmLecId, text: text }, cmAuth()));
        if (r.type === "ok" && r.data.comment) {
          cmItems.unshift(r.data.comment); ta.value = ""; document.getElementById("cmCnt").innerText = "0 / 500"; cmRender();
          const box = document.getElementById("cmListBox"); if (box) box.scrollTop = 0;
        } else {
          err.innerText = (r.type === "fail" ? safeMsg(r.message, "تعذر إرسال التعليق.") : GENERIC_ERROR) + ((r.data && r.data.debug) ? " [" + r.data.debug + "]" : "");
        }
      } finally { cmBusy = false; btn.disabled = false; btn.innerText = "إرسال"; }
    }
    async function cmLike(cid) {
      const c = cmItems.find((x) => x.id === cid); if (!c) return;
      if (!currentStudent || isAdminUser()) return;
      const was = c.liked; c.liked = !was; c.likes = Math.max(0, (Number(c.likes) || 0) + (was ? -1 : 1)); cmRender();
      const r = await callScript(COMMENTS_SCRIPT_URL, Object.assign({ action: "commentLike", commentId: cid }, cmAuth()));
      if (r.type === "ok") { c.liked = !!r.data.liked; c.likes = Number(r.data.likes) || 0; }
      else { c.liked = was; c.likes = Math.max(0, (Number(c.likes) || 0) + (was ? 1 : -1)); }
      cmRender();
    }
    async function cmDelete(cid) {
      if (!confirm("حذف هذا التعليق؟")) return;
      const adm = isAdminUser();
      if (adm && !adminToken) { alert("سجّل دخول لوحة التحكم أولاً لتتمكن من حذف التعليقات."); return; }
      const r = await callScript(COMMENTS_SCRIPT_URL, Object.assign({ action: "commentDelete", commentId: cid, adminToken: adm ? adminToken : "" }, cmAuth()));
      if (r.type === "ok") { cmItems = cmItems.filter((x) => x.id !== cid); cmRender(); }
      else alert(r.type === "fail" ? safeMsg(r.message, "تعذر حذف التعليق.") : GENERIC_ERROR);
    }
    // رابط المحاضرة: ‎#lec=ID‎ يفتح المحاضرة نفسها (الكورس ← المادة ← تشغيل المحاضرة)
    async function goToLecture(id) {
      const l = lectureIndex[id]; if (!l) return;
      if (!currentStudent) { openAuth(() => goToLecture(id)); return; }
      const cs = (l.courses || []).filter(Boolean);
      const pool = COURSES.filter((c) => (!gradeLocked() || !c.grades || c.grades.includes(viewGrade())) && (cs.length ? (cs.includes("all") || cs.includes(c.id)) : c.id === "term1"));
      const c = pool.find((x) => x.isActive(currentStudent)) || pool[0];
      if (!c) return;
      enterCourse(c.id);
      if (currentCourse !== c.id || view !== "course") return; // الكورس المجاني يطلب تأكيد الاشتراك أولاً
      const card = SUBJECT_CARDS.find((x) => (!x.courses || x.courses.includes(c.id)) && x.subjects && x.subjects.includes(l.subject));
      if (card) openSubject(card.tab);
      setTimeout(() => {
        const el = document.getElementById("card-" + id);
        if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.style.outline = "3px solid #d4af37"; setTimeout(() => { el.style.outline = ""; }, 3500); }
        openLectureById(id);
      }, 350);
    }
    (function lectureDeepLink() {
      const m = /[#&]lec=([^&]+)/.exec(location.hash || ""); if (!m) return;
      let id = ""; try { id = decodeURIComponent(m[1]); } catch (_) { return; }
      let tries = 0;
      const iv = setInterval(() => {
        if (lectureIndex[id]) { clearInterval(iv); goToLecture(id); }
        else if (++tries > 50) clearInterval(iv);
      }, 600);
    })();

    function initLectures() {
      try {
        const c = JSON.parse(localStorage.getItem(LECTURES_CACHE_KEY) || "null");
        if (c && Array.isArray(c.lectures)) { sheetLectures = c.lectures; timeOffset = Number(c.offset) || 0; }
      } catch (_) {}
      fetchLectures();
      setInterval(tick, 1000);
      setInterval(() => { if (!document.hidden) fetchLectures(); }, 240000);
      document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - lastFetchAt > 150000) fetchLectures(); });
    }
 
    // القراءة صامتة: عند أي تعذر نكمل بآخر بيانات محفوظة دون إظهار خطأ
    async function fetchLectures() {
      if (!lecturesConfigured() || lecturesFetching) return;
      lecturesFetching = true; lastTryAt = Date.now();
      try {
        const t0 = Date.now();
        const r = SUBS_REMOTE() ? await callWithRetry(SUBS_SCRIPT_URL, { action: "lectures" }, 3) : await callWithRetry(LECTURES_SCRIPT_URL, { action: "list" }, 3);
        if (r.type !== "ok" || !Array.isArray(r.data.lectures)) return;
        const off = Number(r.data.serverNow) - (t0 + Date.now()) / 2;
        timeOffset = isFinite(off) ? off : 0;
        sheetLectures = r.data.lectures.map((l) => ({
          id: String(l.id), title: String(l.title || ""), subject: l.subject, link: l.link || "",
          homeworkLink: l.homeworkLink || "", pdfLink: l.pdfLink || "", duration: (l.duration != null ? l.duration : (l.durationSec != null ? l.durationSec : "")), releaseAt: l.releaseAt, remote: true, courses: normCourses(l.courses != null && l.courses !== "" ? l.courses : (l.course_id != null ? l.course_id : l.courseId)), quiz: l.quiz || null, quizId: String(l.quizId || "").trim()
        }));
        lastFetchAt = Date.now();
        try { window.__skelOff && window.__skelOff(); } catch (_) {}
        try { localStorage.setItem(LECTURES_CACHE_KEY, JSON.stringify({ lectures: sheetLectures, offset: timeOffset })); } catch (_) {}
        renderAll();
      } finally { lecturesFetching = false; }
    }
 
    function tick() {
      const now = nowMs();
      let dueManual = false, dueRemote = false;
      upcomingList.forEach((l) => { if (timeOf(l) <= now) { if (l.remote) dueRemote = true; else dueManual = true; } });
      if (dueManual || (dueRemote && SUBS_REMOTE())) renderAll();
      updateSubTimers();
      if (dueRemote && !retryTimer && Date.now() - lastTryAt > 15000) {
        retryTimer = setTimeout(() => { retryTimer = null; fetchLectures(); }, Math.random() * 6000); // تأخير عشوائي لتخفيف الضغط
      }
      updateAlert();
    }
 
    // ANNOUNCEMENTS:START ======================= التنبيهات العامة =======================
    const ANN_DISMISS_KEY = "shafeei_ann_dismissed";
    const ANN_POLL_MS = 90000;
    const annConfigured = () => /^https:\/\/script\.google\.com\//.test(ANNOUNCEMENTS_SCRIPT_URL);
    let annItems = [], annOffset = 0, annLastFetch = 0, annFetching = false, annKey = "", annPass = "", annNeedPass = false;
    const annNow = () => Date.now() + annOffset;
    const annDismissed = () => { try { return JSON.parse(sessionStorage.getItem(ANN_DISMISS_KEY) || "{}"); } catch (_) { return {}; } };

    // ---------- واجهة الطلاب ----------
    async function annFetch() {
      if (annFetching || !annConfigured()) return;
      annFetching = true; annLastFetch = Date.now();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      try {
        const t0 = Date.now();
        const res = await fetch(ANNOUNCEMENTS_SCRIPT_URL + "?action=active&_=" + t0 + "&ct=" + encodeURIComponent((currentStudent && currentStudent.ct) || ""), { cache: "no-store", signal: ctrl.signal });
        if (!res.ok) return;
        const data = JSON.parse(await res.text());
        if (!data || data.status !== "success" || !Array.isArray(data.announcements)) return;
        const off = Number(data.serverNow) - (t0 + Date.now()) / 2;
        annOffset = isFinite(off) ? off : 0;
        annItems = data.announcements
          .map((a) => ({ id: String(a.id), message: String(a.message || ""), link: String(a.link || ""), startMs: Date.parse(a.startAt), endMs: Date.parse(a.endAt) }))
          .filter((a) => a.message && !isNaN(a.endMs));
        annRender(true);
      } catch (_) { /* صامت: نكمل بآخر بيانات */ }
      finally { clearTimeout(timer); annFetching = false; }
    }

    function annRender(force) {
      const wrap = document.getElementById("annWrap");
      if (!wrap) return;
      const now = annNow(), dis = annDismissed();
      const list = annItems.filter((a) => (isNaN(a.startMs) || a.startMs <= now) && now < a.endMs && !dis[a.id]);
      const key = list.map((a) => a.id).join(",");
      if (key === annKey && !force) return;
      annKey = key;
      if (!list.length) { wrap.classList.remove("show"); wrap.innerHTML = ""; return; }
      wrap.innerHTML = list.map((a) => {
        const cta = /^https?:\/\//i.test(a.link)
          ? `<a class="ann-cta" href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer">للدخول اضغط هنا ←</a>` : "";
        return `<div class="ann-item" role="status">
          <span class="ann-ico" aria-hidden="true">📢</span>
          <div class="ann-text">${escapeHtml(a.message)}</div>
          ${cta}
          <button type="button" class="ann-x" title="إخفاء" aria-label="إخفاء التنبيه" onclick="annDismiss('${escapeHtml(a.id)}')">✕</button>
        </div>`;
      }).join("");
      wrap.classList.add("show");
    }

    function annDismiss(id) {
      const dis = annDismissed(); dis[id] = 1;
      try { sessionStorage.setItem(ANN_DISMISS_KEY, JSON.stringify(dis)); } catch (_) {}
      annRender(true);
    }

    function annTick() {
      try {
        if (!annConfigured()) return;
        const logged = typeof currentStudent !== "undefined" && !!currentStudent;
        if (!logged) { if (annItems.length || annKey) { annItems = []; annLastFetch = 0; annRender(true); } return; }
        if (!document.hidden && Date.now() - annLastFetch > ANN_POLL_MS + Math.random() * 15000) annFetch();
        annRender(false); // يخفي المنتهي تلقائياً حسب وقت السيرفر
      } catch (_) {}
    }
    setInterval(annTick, window.shfMobile ? 10000 : 3000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - annLastFetch > 30000) annTick(); });

    // ---------- لوحة الإدارة ----------
    const annAdminPassword = () => annPass || (!annNeedPass && sessionCreds && sessionCreds.password) || "";
    const annErr = (m) => { const el = document.getElementById("annErr"); if (el) { el.textContent = m || ""; el.style.display = m ? "block" : "none"; } };

    function annQuickEnd(h) {
      const el = document.getElementById("annEnd");
      if (el) el.value = toLocalInput(Date.now() + h * 3600000);
    }

    function renderAnnouncementsAdmin() {
      if (!annConfigured()) {
        adminBody().innerHTML = `<h3 class="modal-title">📣 التنبيهات العامة</h3>
          <p style="line-height:1.9">لم يتم ربط الميزة بعد. ضع رابط الـ Web App في المتغير <b dir="ltr">ANNOUNCEMENTS_SCRIPT_URL</b> داخل index.html.</p>
          <button class="btn-submit" style="background:#757575" onclick="renderAdminList()">رجوع</button>`;
        return;
      }
      const needPass = annNeedPass || !annAdminPassword();
      adminBody().innerHTML = `
        <h3 class="modal-title">📣 التنبيهات العامة</h3>
        <form onsubmit="annAdd(event)">
          <div class="form-group"><label>نص الرسالة:</label><textarea id="annMsg" maxlength="300" required placeholder="مثال: يوجد بث مباشر الليلة مراجعة عامة"></textarea></div>
          <div class="form-group"><label>موجّه إلى:</label><div>${COURSES.map((c) => `<label style="display:block;margin:4px 0"><input type="checkbox" class="annCourse" value="${c.id}" onchange="annCourseChg(this)"> ${escapeHtml(c.title)}</label>`).join("")}<label style="display:block;margin:4px 0"><input type="checkbox" class="annCourse" value="all" checked onchange="annCourseChg(this)"> كل الطلاب</label></div></div>
          <div class="form-group"><label>رابط إضافي (اختياري):</label><input id="annLink" type="url" dir="ltr" placeholder="https://..."></div>
          <div class="form-group"><label>وقت البداية (اتركه فارغاً ليبدأ فوراً):</label><input id="annStart" type="datetime-local"></div>
          <div class="form-group"><label>تاريخ ووقت الانتهاء:</label><input id="annEnd" type="datetime-local" required>
            <div class="ann-quick"><button type="button" onclick="annQuickEnd(1)">بعد ساعة</button><button type="button" onclick="annQuickEnd(3)">بعد 3 ساعات</button><button type="button" onclick="annQuickEnd(24)">بعد 24 ساعة</button><button type="button" onclick="annQuickEnd(72)">بعد 3 أيام</button></div></div>
          ${needPass ? `<div class="form-group"><label>الرقم السري للإدارة:</label><input id="annPassField" type="password" required autocomplete="current-password"></div>` : ""}
          <button class="btn-submit" type="submit" id="annAddBtn">➕ إضافة التنبيه</button>
          <div class="error-msg" id="annErr" style="display:none"></div>
        </form>
        <h4 style="margin:18px 0 8px">التنبيهات المسجلة</h4>
        <div id="annAdminList"><p style="text-align:center;color:#666">جاري التحميل...</p></div>
        <button class="btn-submit" style="background:#757575" onclick="renderAdminList()">رجوع</button>`;
      annLoadAdminList();
    }

    function annCourseChg(el) {
      const all = document.querySelector('.annCourse[value="all"]');
      if (el.value === "all" && el.checked) document.querySelectorAll(".annCourse").forEach((x) => { if (x !== el) x.checked = false; });
      else if (el.checked && all) all.checked = false;
    }
    function annTarget(cs) {
      if (!cs || !cs.length || cs.includes("all")) return "كل الطلاب";
      return cs.map((id) => { const c = COURSES.find((x) => x.id === id); return c ? c.title : id; }).join("، ");
    }
    async function annCall(payload) {
      const fld = document.getElementById("annPassField");
      if (fld && fld.value) annPass = fld.value;
      const r = await mAdmin({ action:"adminContentProxy", service:"announcements", contentPassword:annAdminPassword(), payload:payload });
      return r || { type:"fail", message:"انتهت جلسة الإدارة؛ سجّل الدخول مرة أخرى." };
    }

    async function annLoadAdminList() {
      const box = document.getElementById("annAdminList");
      if (!box) return;
      if (!annAdminPassword()) { box.innerHTML = `<p style="text-align:center;color:#666">أدخل الرقم السري في النموذج أعلاه عند أول إضافة لعرض القائمة.</p>`; return; }
      const r = await annCall({ action: "list" });
      if (!document.getElementById("annAdminList")) return;
      if (r.type === "fail" && r.data && r.data.code === "AUTH") { annPass = ""; annNeedPass = true; box.innerHTML = `<p style="color:#c62828;text-align:center">${escapeHtml(safeMsg(r.message, "الرقم السري غير صحيح."))} أدخل الرقم السري ثم أعد المحاولة.</p>`; return; }
      if (r.type !== "ok") { box.innerHTML = `<p style="color:#c62828;text-align:center">${GENERIC_ERROR}</p>`; return; }
      const label = { active: "نشط", scheduled: "مجدول", expired: "منتهي" };
      const rows = (r.data.announcements || []).map((a) => `
        <div class="adm-row">
          <div><b>${escapeHtml(a.message)}</b><span class="ann-badge ${escapeHtml(a.state)}">${label[a.state] || ""}</span>
            <small>من ${fmtDateTime(Date.parse(a.startAt))}<br>إلى ${fmtDateTime(Date.parse(a.endAt))}${a.link ? "<br>🔗 " + escapeHtml(a.link) : ""}<br>🎯 ${escapeHtml(annTarget(a.courses))}</small></div>
          <div><button class="adm-btn adm-del" onclick="annDelete('${escapeHtml(a.id)}')">حذف</button></div>
        </div>`).join("");
      box.innerHTML = rows || `<p style="text-align:center;color:#666;padding:10px">لا توجد تنبيهات مسجلة.</p>`;
    }

    async function annAdd(e) {
      e.preventDefault(); annErr("");
      const g = (id) => (document.getElementById(id) || {}).value || "";
      const message = g("annMsg").trim(), link = g("annLink").trim(), startV = g("annStart"), endV = g("annEnd");
      if (!message) return annErr("اكتب نص التنبيه.");
      if (link && !/^https?:\/\//i.test(link)) return annErr("الرابط يجب أن يبدأ بـ http:// أو https://");
      const endMs = new Date(endV).getTime(), startMs = startV ? new Date(startV).getTime() : Date.now();
      if (isNaN(endMs)) return annErr("حدد تاريخ ووقت الانتهاء.");
      if (endMs <= startMs) return annErr("وقت الانتهاء يجب أن يكون بعد وقت البداية.");
      if (endMs <= Date.now()) return annErr("وقت الانتهاء مضى بالفعل.");
      const btn = document.getElementById("annAddBtn");
      btn.disabled = true; btn.innerText = "جاري الحفظ...";
      // id ثابت لهذه العملية: لو أُعيد الإرسال بعد انقطاع لن يُحفظ التنبيه مرتين
      const id = "a_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const cs = [...document.querySelectorAll(".annCourse:checked")].map((x) => x.value);
      const r = await annCall({ action: "add", id, message, link, courses: (!cs.length || cs.includes("all")) ? ["all"] : cs, startAt: startV ? new Date(startMs).toISOString() : "", endAt: new Date(endMs).toISOString() });
      if (r.type === "ok") { annNeedPass = false; renderAnnouncementsAdmin(); annFetch(); return; }
      btn.disabled = false; btn.innerText = "➕ إضافة التنبيه";
      if (r.type === "fail" && r.data && r.data.code === "AUTH") { annPass = ""; annNeedPass = true; renderAnnouncementsAdmin(); setTimeout(() => annErr(safeMsg(r.message, "الرقم السري غير صحيح.")), 0); return; }
      annErr(r.type === "fail" ? safeMsg(r.message, GENERIC_ERROR) : GENERIC_ERROR);
    }

    async function annDelete(id) {
      if (!confirm("حذف هذا التنبيه نهائياً؟")) return;
      const r = await annCall({ action: "delete", id });
      if (r.type === "ok") { annLoadAdminList(); annFetch(); } else alert(GENERIC_ERROR);
    }
    // ANNOUNCEMENTS:END

    // ======================= إدارة الطلاب (للأدمن فقط — التحقق في السيرفر) =======================
    let admStudents = [], admFilter = "all", admQuery = "";
    async function mAdmin(payload) {
      if (!mainAdminToken) { renderAdminLogin("أدخل الرقم السري للمتابعة."); return null; }
      const r = await callScript(GOOGLE_SCRIPT_URL, Object.assign({ adminToken: mainAdminToken }, payload));
      if (r.type === "fail" && r.data && r.data.code === "AUTH") { mainAdminToken = null; adminToken = null; if(adminHeartbeatTimer)clearInterval(adminHeartbeatTimer); adminHeartbeatTimer=0; renderAdminLogin("انتهت الجلسة، أدخل الرقم السري مرة أخرى."); return null; }
      return r;
    }
    window.shfAdminApi = function (payload) { return mAdmin(payload); };
    const admErrMsg = (r) => r.type === "fail" ? safeMsg(r.message, GENERIC_ERROR) : GENERIC_ERROR;
    const STATE_LBL = { ok: "", banned: "🚫 محظور", locked: "🔒 مؤمَّن (أجهزة)", deleted: "🗑️ محذوف" };

    async function renderStudentsAdmin() {
      adminBody().innerHTML = '<p style="text-align:center;padding:20px">جاري التحميل...</p>';
      const [st, ls] = await Promise.all([mAdmin({ action: "adminStats", grade: admGrade || "" }), mAdmin({ action: "adminStudents", course: admFilter, q: admQuery, grade: admGrade || "" })]);
      if (!st || !ls) return;
      if (st.type !== "ok" || ls.type !== "ok") { adminBody().innerHTML = '<p style="text-align:center;color:red;padding:20px">' + GENERIC_ERROR + '</p><button class="btn-submit" onclick="renderStudentsAdmin()">إعادة المحاولة</button><button class="btn-submit" style="background:#757575" onclick="renderAdminList()">رجوع</button>'; return; }
      const s = st.data; admStudents = admGradeFilter(ls.data.students || []);
      const card = (t, v) => '<div style="flex:1 1 130px;background:var(--card-bg,#f5f5f5);border:1px solid #ddd;border-radius:10px;padding:10px;text-align:center"><div style="font-size:22px;font-weight:700">' + v + '</div><small>' + escapeHtml(t) + '</small></div>';
      const opts = [["all", "كل الطلاب"]].concat(COURSES.filter((c) => !admGrade || !c.grades || c.grades.includes(admGrade)).map((c) => [c.id, "مشتركو " + c.title]), [["inactive", "غير مشتركين"], ["blocked", "محظورون / مؤمَّنون"]]);
      const rows = admStudents.map((u, i) => {
        const chips = (u.courses || []).map((id) => { const c = COURSES.find((x) => x.id === id); return '<span class="ann-badge active">' + escapeHtml(c ? c.title : id) + '</span> <button class="adm-btn adm-del" onclick="shfUnenroll(' + i + ',\'' + escapeHtml(id) + '\')">إلغاء تفعيل الكورس</button>'; }).join(" ") || '<small>غير مشترك</small>';
        const blocked = u.state && u.state !== "ok";
        return '<div class="adm-row"><div><b>' + escapeHtml(u.name) + '</b> ' + (blocked ? '<span class="ann-badge expired">' + STATE_LBL[u.state] + '</span>' : '') +
          '<small dir="ltr" style="display:block;text-align:right">' + escapeHtml(u.phone) + ' | ولي الأمر: ' + escapeHtml(u.parentPhone) + '</small><small>' + escapeHtml(u.governorate) + ' — ' + escapeHtml(u.nationality) + '</small><div style="margin-top:4px">' + chips + '</div></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end"><button class="adm-btn adm-edit" onclick="admStu(\'edit\',' + i + ')">تعديل</button>' +
          '<select class="adm-btn" aria-label="تغيير الصف" onchange="shfSetGrade(' + i + ',this.value)"><option value="">تغيير الصف…</option>' + [["11","أولى إعدادي"],["12","تانية إعدادي"],["13","تالتة إعدادي"],["1","أولى ثانوي"],["2","تانية ثانوي"],["3","تالتة ثانوي"]].map((g) => '<option value="' + g[0] + '">' + g[1] + '</option>').join("") + '</select>' +
          '<button class="adm-btn adm-edit" onclick="ctlOpen(admStudents[' + i + '])">🎛️ تحكم</button>' +
          '<button class="adm-btn adm-edit" onclick="admStu(\'pass\',' + i + ')">كلمة سر</button>' +
          (isActivatedValue(u.code) ? '<button class="adm-btn adm-del" onclick="admStu(\'deact\',' + i + ')">إلغاء التفعيل</button>' : '') +
          '<button class="adm-btn adm-edit" onclick="admStu(\'devreset\',' + i + ')">ريسيت الجهاز</button>' +
          (blocked ? '<button class="adm-btn adm-edit" onclick="admStu(\'unban\',' + i + ')">فك الحظر</button>' : '<button class="adm-btn adm-del" onclick="admStu(\'ban\',' + i + ')">حظر</button>') +
          '<button class="adm-btn adm-del" onclick="admStu(\'del\',' + i + ')">حذف</button></div></div>';
      }).join("") || '<p style="text-align:center;color:#666;padding:14px">لا توجد نتائج.</p>';
      adminBody().innerHTML = '<h3 class="modal-title">👥 الطلاب والإحصائيات' + (admGrade ? ' — ' + escapeHtml(gradeLabel(admGrade)) : '') + '</h3>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">' + card("إجمالي الطلاب", s.total) + (s.courses || []).map((c) => card(c.title, c.count)).join("") + card("غير مشتركين", s.inactive) + card("محظور / محذوف / مؤمَّن", s.banned + " / " + s.deleted + " / " + s.locked) + '</div>' +
        '<select aria-label="الصف الدراسي" onchange="admGrade=this.value||null;admFilter=\'all\';renderStudentsAdmin()" style="width:100%;padding:10px;margin-bottom:8px">' + admGradeOptions(admGrade) + '</select>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><select id="admFilter" onchange="admFilter=this.value;renderStudentsAdmin()" style="flex:1 1 150px;padding:8px">' + opts.map((o) => '<option value="' + o[0] + '"' + (o[0] === admFilter ? " selected" : "") + '>' + escapeHtml(o[1]) + '</option>').join("") + '</select>' +
        '<input id="admQ" placeholder="بحث بالاسم أو الرقم" value="' + escapeHtml(admQuery) + '" style="flex:2 1 160px;padding:8px" onkeydown="if(event.key===\'Enter\'){admQuery=this.value.trim();renderStudentsAdmin();}"><button class="adm-btn adm-edit" onclick="admQuery=document.getElementById(\'admQ\').value.trim();renderStudentsAdmin()">بحث</button></div>' +
        '<button class="btn-submit" style="background:#37474f" onclick="admSyncEnroll()">🔄 مزامنة اشتراكات المراجعة النهائية من المتابعة</button>' +
        (ls.data.capped ? '<small style="color:#c62828">القائمة لا تعرض كل النتائج، استخدم البحث أو الفلتر.</small>' : '') +
        '<div style="margin-top:10px">' + rows + '</div><button class="btn-submit" style="background:#757575" onclick="renderAdminList()">رجوع</button>';
    }
    async function admSyncEnroll() {
      const r = await mAdmin({ action: "adminSyncEnroll" }); if (!r) return;
      alert(r.type === "ok" ? "تمت المزامنة. اشتراكات جديدة: " + r.data.added : admErrMsg(r));
      renderStudentsAdmin();
    }
    async function admDo(payload, okMsg) {
      const r = await mAdmin(payload); if (!r) return false;
      if (r.type === "ok") { if (okMsg) alert(okMsg); return true; }
      alert(admErrMsg(r)); return false;
    }
    async function admStu(op, i) {
      const u = admStudents[i]; if (!u) return;
      if (op === "edit") { renderStudentEdit(i); return; }
      if (op === "pass") {
        const np = prompt("كلمة السر الجديدة لـ " + u.name + " (6 أحرف على الأقل):"); if (np === null) return;
        if (await admDo({ action: "adminSetPassword", phone: u.phone, newPassword: np }, "تم تغيير كلمة السر.")) renderStudentsAdmin(); return;
      }
      if (op === "deact") {
        if (!confirm("إلغاء تفعيل " + u.name + "؟")) return;
        const rel = confirm("هل تريد إتاحة الكود للاستخدام مرة أخرى؟ (موافق = نعم، إلغاء = يبقى مستهلكاً)");
        if (await admDo({ action: "adminDeactivate", phone: u.phone, releaseCode: rel })) renderStudentsAdmin(); return;
      }
      if (op === "devreset") {
        if (!confirm("مسح الأجهزة المسجلة لـ " + u.name + "؟ سيتمكن من الدخول من جهاز جديد.")) return;
        if (await admDo({ action: "adminResetDevice", phone: u.phone }, "تم مسح الأجهزة المسجلة.")) renderStudentsAdmin(); return;
      }
      if (op === "ban") {
        const why = prompt("سبب الحظر (اختياري):"); if (why === null) return;
        if (await admDo({ action: "adminBan", phone: u.phone, reason: why })) renderStudentsAdmin(); return;
      }
      if (op === "unban") { if (await admDo({ action: "adminUnban", phone: u.phone })) renderStudentsAdmin(); return; }
      if (op === "del") {
        if (!confirm("حذف " + u.name + " نهائياً؟ ستُمسح بياناته ويمكنه التسجيل من جديد. (للمنع استخدم «حظر»)")) return;
        if (await admDo({ action: "adminDelete", phone: u.phone, reason: "حذف بواسطة الأدمن" })) renderStudentsAdmin();
      }
    }
    function renderStudentEdit(i) {
      const u = admStudents[i], v = (x) => escapeHtml(x || "");
      adminBody().innerHTML = '<h3 class="modal-title">تعديل بيانات الطالب</h3><form onsubmit="admSaveStudent(event,' + i + ')">' +
        '<div class="form-group"><label>الاسم:</label><input id="aeName" required value="' + v(u.name) + '"></div>' +
        '<div class="form-group"><label>رقم الطالب:</label><input id="aePhone" required dir="ltr" value="' + v(u.phone) + '"></div>' +
        '<div class="form-group"><label>رقم ولي الأمر:</label><input id="aeParent" dir="ltr" value="' + v(u.parentPhone) + '"></div>' +
        '<div class="form-group"><label>المحافظة:</label><input id="aeGov" value="' + v(u.governorate) + '"></div>' +
        '<div class="form-group"><label>الجنسية:</label><input id="aeNat" value="' + v(u.nationality) + '"></div>' +
        '<button class="btn-submit" type="submit">حفظ</button><button class="btn-submit" type="button" style="background:#757575" onclick="renderStudentsAdmin()">رجوع</button></form>';
    }
    async function admSaveStudent(e, i) {
      e.preventDefault(); const u = admStudents[i], g = (id) => document.getElementById(id).value.trim();
      const ok = await admDo({ action: "adminUpdateStudent", phone: u.phone, name: g("aeName"), newPhone: normalizePhone(g("aePhone")) || g("aePhone"), parentPhone: g("aeParent"), governorate: g("aeGov"), nationality: g("aeNat") }, "تم الحفظ وتحديث الشيت.");
      if (ok) renderStudentsAdmin();
    }

    async function renderBlockedAdmin() {
      adminBody().innerHTML = '<p style="text-align:center;padding:20px">جاري التحميل...</p>';
      const [al, bl] = await Promise.all([mAdmin({ action: "adminAlerts", markSeen: true }), mAdmin({ action: "adminBlocked" })]);
      if (!al || !bl) return;
      if (al.type !== "ok" || bl.type !== "ok") { adminBody().innerHTML = '<p style="text-align:center;color:red;padding:20px">' + GENERIC_ERROR + '</p><button class="btn-submit" style="background:#757575" onclick="renderAdminList()">رجوع</button>'; return; }
      const KIND = { reregister: "محاولة تسجيل جديد", device: "تجاوز حد الأجهزة" };
      const alerts = (al.data.alerts || []).map((a) => '<div class="adm-row"><div><b>' + escapeHtml(KIND[a.kind] || a.kind) + '</b>' + (a.seen ? '' : ' <span class="ann-badge expired">جديد</span>') +
        '<small dir="ltr" style="display:block;text-align:right">' + escapeHtml(a.phone) + (a.name ? ' — ' + escapeHtml(a.name) : '') + '</small><small>' + escapeHtml(a.detail) + '<br>' + escapeHtml(a.time) + '</small></div>' +
        '<div><button class="adm-btn adm-del" onclick="admBlockedAct(\'ban\',\'' + escapeHtml(a.phone) + '\')">حظر</button></div></div>').join("") || '<p style="text-align:center;color:#666">لا توجد تنبيهات.</p>';
      const list = (bl.data.list || []).map((b) => '<div class="adm-row"><div><b dir="ltr">' + escapeHtml(b.phone) + '</b> <span class="ann-badge expired">' + escapeHtml(STATE_LBL[b.type] || b.type) + '</span>' +
        '<small style="display:block">' + escapeHtml(b.name) + ' ' + escapeHtml(b.reason) + '<br>' + escapeHtml(b.at) + '</small></div>' +
        '<div><button class="adm-btn adm-edit" onclick="admBlockedAct(\'unban\',\'' + escapeHtml(b.phone) + '\')">إزالة</button></div></div>').join("") || '<p style="text-align:center;color:#666">القائمة فارغة.</p>';
      adminBody().innerHTML = '<h3 class="modal-title">🚨 الحظر وتنبيهات الحسابات</h3><h4 style="margin:6px 0">التنبيهات</h4>' + alerts +
        '<h4 style="margin:14px 0 6px">قائمة الحظر</h4>' + list +
        '<h4 style="margin:14px 0 6px">إضافة رقم للحظر</h4><div style="display:flex;gap:6px;flex-wrap:wrap"><input id="blkPhone" dir="ltr" placeholder="رقم الهاتف" style="flex:1 1 140px;padding:8px"><input id="blkWhy" placeholder="السبب (اختياري)" style="flex:2 1 160px;padding:8px"><button class="adm-btn adm-del" onclick="admBlockNew()">حظر</button></div>' +
        '<button class="btn-submit" style="background:#757575;margin-top:12px" onclick="renderAdminList()">رجوع</button>';
    }
    async function admBlockedAct(op, phone) {
      if (op === "unban" && !confirm("إزالة هذا الرقم من القائمة؟ سيتمكن من الدخول أو التسجيل.")) return;
      if (await admDo({ action: op === "ban" ? "adminBlockNumber" : "adminUnban", phone: phone })) renderBlockedAdmin();
    }
    async function admBlockNew() {
      const p = normalizePhone(document.getElementById("blkPhone").value); if (!p) return alert("اكتب رقماً صحيحاً.");
      if (await admDo({ action: "adminBlockNumber", phone: p, reason: document.getElementById("blkWhy").value })) renderBlockedAdmin();
    }

    // ---------- شريط التنبيه (قبل الموعد بساعتين) ----------
    const dismissedAlerts = () => { try { return JSON.parse(sessionStorage.getItem("shafeei_dismissed") || "{}"); } catch (_) { return {}; } };
    const setAlertH = (h) => document.documentElement.style.setProperty("--alert-h", h + "px");
 
    // ===== فلتر الكورسات: الشريط يظهر فقط للطلاب المشتركين في كورس المحاضرة =====
    // مصدر بيانات كورسات الطالب (لا تحتاج تمرير شيء يدوياً — الدالة تقرأ من هنا):
    //   1) COURSES[i].isActive(currentStudent)  ← أهم مصدر، وهو نفسه المستخدم في بطاقات الكورسات
    //        - كورس term1: يعتمد على currentStudent.code (كود التفعيل)
    //        - كورسي final / final1: يعتمد على isEnrolled(id) أي:
    //            a) localStorage["enr_<phone>"]        (الاشتراك المجاني المحفوظ على الجهاز)
    //            b) currentStudent.enrolled = { final1: true }   (قادم من الـ Backend)
    //            c) currentStudent.courses  = ["final1", ...]    (قادم من الـ Backend)
    //   2) رقم/معرّف كورس المحاضرة يأتي من l.courses (مصفوفة IDs من شيت المحاضرات، أو courses:[...] في المحاضرة اليدوية)
    // لو حبيت تغيّر مصدر كورسات الطالب، عدّل فقط الدالة studentCourseIds() بالأسفل.
    function studentCourseIds() {
      return COURSES.filter((c) => { try { return !!c.isActive(currentStudent); } catch (_) { return false; } }).map((c) => c.id);
    }
    // لو true: المحاضرة التي ليس لها أي Course ID (محاضرات قديمة) تظهر لمشتركي الكورسات العادية (غير STRICT) فقط.
    // لو false: أي محاضرة بلا Course ID تُتجاهل تماماً (مطابقة صارمة 100%).
    var ALERT_LEGACY_NO_COURSE = true;
    // مطابقة صارمة: هل هذه المحاضرة/الإشعار موجّهة لهذا الطالب؟ (تُستخدم في شريط العدّاد وفي إشعار «محاضرة جديدة»)
    function lectureTargetsStudent(l, userCourses) {
      if (!currentStudent || !l) return false;
      if (isAdminUser()) return true;                              // الأدمن يرى الكل
      const mine = userCourses || studentCourseIds();               // userCourses: كورسات الطالب
      const lecCourses = normCourses(l.courses);                    // Course IDs المرفقة بالإشعار (Array)
      if (!lecCourses.length) return ALERT_LEGACY_NO_COURSE && mine.some((id) => !STRICT_COURSES.includes(id));
      return lecCourses.some((id) => mine.includes(String(id)));    // الـ ID لازم يكون موجود فعلاً ضمن كورسات الطالب
    }
    // اسم الكورس الخاص بهذه المحاضرة (من كورسات الطالب فقط) — يُعرض فقط لو الطالب مشترك في أكثر من كورس
    function lectureCourseLabel(l, mine) {
      if (mine.length < 2) return "";
      const ids = normCourses(l.courses).filter((id) => mine.includes(id));
      return ids.map((id) => { const c = COURSES.find((x) => x.id === id); return c ? c.title : id; }).join(" + ");
    }

    // مفتاح فريد لكل إشعار: يشمل الكورسات حتى لا يتداخل إشعاران لهما نفس id في كورسين مختلفين
    function alertKeyOf(l) { return l.id + "|" + l.releaseAt + "|" + normCourses(l.courses).join("+"); }
    function updateAlert() {
      const box = document.getElementById("lectureAlert");
      if (!box) return;
      const now = nowMs(), dis = dismissedAlerts();
      const mine = currentStudent ? studentCourseIds() : [];       // كورسات الطالب تُحسب مرة واحدة
      const items = !currentStudent ? [] : (Array.isArray(upcomingList) ? upcomingList : [])
        .filter((l) => lectureTargetsStudent(l, mine))              // فلترة صارمة: Course ID للمحاضرة ∈ كورسات الطالب
        .filter((l) => { const d = timeOf(l) - now; return d > 0 && d <= ALERT_BEFORE_MS && !dis[alertKeyOf(l)]; })
        .sort((a, b) => timeOf(a) - timeOf(b));
      if (!items.length) {
        if (alertKey) { alertKey = ""; box.classList.remove("show"); setAlertH(0); }
        return;
      }
      const key = items.map(alertKeyOf).join(",");
      if (key !== alertKey) {
        alertKey = key;
        // كل محاضرة تُرسم ببياناتها هي فقط (عنوانها/قسمها/موعدها) — لا متغيّر مشترك بين الإشعارات
        document.getElementById("laTrack").innerHTML = items.map((l) => {
          const cl = lectureCourseLabel(l, mine);
          return `📢 محاضرة «${escapeHtml(l.title)}»${cl ? " [" + escapeHtml(cl) + "]" : ""} في مادة ${escapeHtml(l.subject)} ستبدأ قريباً — الموعد الساعة ${fmtTime(timeOf(l))} — باقي <span class="la-cd" dir="ltr" data-t="${timeOf(l)}"></span>`;
        }).join(" &nbsp;•&nbsp; ");
        box.style.setProperty("--la-dur", Math.max(22, items.length * 24) + "s");
        box.classList.add("show");
        setAlertH(box.offsetHeight);
      }
      box.querySelectorAll(".la-cd").forEach((el) => { el.textContent = fmtCd(Number(el.dataset.t) - now); });
    }
 
    function dismissAlert() {
      const dis = dismissedAlerts();
      alertKey.split(",").forEach((k) => { if (k) dis[k] = 1; });
      try { sessionStorage.setItem("shafeei_dismissed", JSON.stringify(dis)); } catch (_) {}
      updateAlert();
    }
 
    // ---------- دخول الأدمن (يتحقق منه السيرفر فقط) ----------
    async function adminPostLogin(password) {
      annPass = password;
      let r = await callScript(LECTURES_SCRIPT_URL, { action: "adminLogin", phone: currentStudent.phone, password: password });
      if (r.type === "transient") r = await callScript(LECTURES_SCRIPT_URL, { action: "adminLogin", phone: currentStudent.phone, password: password });
      if (r.type === "ok") adminToken = r.data.token;
    }
 
    function refreshAdminUI() {
      const b = document.getElementById("adminBtn");
      if (b) b.style.display = isAdminUser() ? "" : "none";
    }
 
    // ---------- لوحة التحكم ----------
    const adminBody = () => document.getElementById("adminBody");
 
    function startAdminHeartbeat() {
      if (adminHeartbeatTimer) clearInterval(adminHeartbeatTimer);
      adminHeartbeatTimer = setInterval(function () { if (mainAdminToken && adminToken) mAdmin({ action:"adminHeartbeat" }); }, 45000);
    }
    function openAdminPanel() {
      if (!isAdminUser() || !lecturesConfigured()) return;
      document.getElementById("admin-dashboard-view").style.display = "flex"; admGrade = null; admCourseId = null; admSection = null;
      if (adminToken) { mAdmin({ action:"adminPanelOpen" }); startAdminHeartbeat(); if (window.shfAdmOverview) window.shfAdmOverview(); else loadAdminList(); } else renderAdminLogin();
    }
    function closeAdminPanel() { document.getElementById("admin-dashboard-view").style.display = "none"; if (mainAdminToken && adminToken) mAdmin({ action:"adminPanelClose" }); }
 
    function renderAdminLogin(msg) {
      adminBody().innerHTML = `
        <h3 class="modal-title">لوحة التحكم</h3>
        <form onsubmit="adminUnlock(event)">
          <div class="form-group"><label>الرقم السري:</label><input type="password" id="admPass" required autocomplete="current-password"></div>
          <button class="btn-submit" type="submit" id="admUnlockBtn">دخول</button>
          <button class="btn-submit" type="button" style="background:#757575" onclick="closeAdminPanel()">إغلاق</button>
          <div class="error-msg" style="display:${msg ? "block" : "none"}">${escapeHtml(msg || "")}</div>
        </form>`;
    }
 
    async function adminUnlock(e) {
      e.preventDefault();
      const btn = document.getElementById("admUnlockBtn");
      btn.disabled = true; btn.innerText = "جاري التحقق...";
      const pw = document.getElementById("admPass").value;
      const m = mainAdminToken ? { type:"ok", data:{adminToken:mainAdminToken} } : await callScript(GOOGLE_SCRIPT_URL, { action: "adminLogin", phone: currentStudent.phone, password: pw });
      if (m.type !== "ok") { renderAdminLogin(m.type === "fail" ? safeMsg(m.message, "بيانات الدخول غير صحيحة.") : GENERIC_ERROR); return; }
      mainAdminToken = m.data.adminToken;
      const r = await callScript(LECTURES_SCRIPT_URL, { action: "adminLogin", phone: currentStudent.phone, password: pw });
      if (r.type === "ok") { adminToken = r.data.token; annPass = pw; annNeedPass = false; mAdmin({ action:"adminPanelOpen" }); startAdminHeartbeat(); if (window.shfAdmOverview) window.shfAdmOverview(); else loadAdminList(); }
      else { await mAdmin({action:"adminSessionEnd"}); mainAdminToken = null; renderAdminLogin(r.type === "fail" ? safeMsg(r.message, "بيانات الدخول غير صحيحة.") : GENERIC_ERROR); }
    }
 
    async function adminCall(payload) {
      const r = await mAdmin({ action:"adminContentProxy", service:"lectures", contentToken:adminToken, payload:payload });
      if (!r) return null;
      if (r.type === "fail" && r.data && r.data.code === "AUTH") { adminToken = null; renderAdminLogin("انتهت الجلسة، أدخل الرقم السري مرة أخرى."); return null; }
      return r;
    }
 
    async function loadAdminList() {
      adminBody().innerHTML = `<p style="text-align:center;padding:20px">جاري التحميل...</p>`;
      const r = await adminCall({ action: "adminList" });
      if (!r) return;
      if (r.type !== "ok") {
        adminBody().innerHTML = `<p style="text-align:center;color:red;padding:20px">${GENERIC_ERROR}</p><button class="btn-submit" onclick="loadAdminList()">إعادة المحاولة</button>`;
        return;
      }
      adminLectures = (r.data.lectures || []).map((l) => Object.assign(l, { courses: normCourses(l.courses) })).sort((a, b) => timeOf(b) - timeOf(a));
      renderAdminList();
    }
 
    function renderAdminList() {
      admPreset = null;
      if (admGrade && admCourseId && admSection) renderSectionPanel(admCourseId, admSection);
      else if (admGrade && admCourseId) renderCoursePanel(admCourseId);
      else if (admGrade) renderGradePanel(admGrade);
      else renderAdminHome();
    }

    // ======================= اللوحة المركزية: 3 صفوف دراسية =======================
    let admGrade = null, admPreset = null, admCourseId = null, admSection = null;
    const admGr = (u) => normGrade(u.grade || u.gradeLevel || u["الصف الدراسي"]);
    const admYtReq = () => (admPreset && admPreset.kind && admPreset.kind !== "video") ? "" : "required";
    function admGradeFilter(list) { if (!admGrade) return list; return list.some((u) => admGr(u)) ? list.filter((u) => admGr(u) === admGrade) : list; }
    const lecInGrade = (l, g) => { const ids = gradeCourseIds(g); return (l.courses && l.courses.length) ? l.courses.some((c) => ids.includes(c)) : ids.some((id) => !STRICT_COURSES.includes(id)); };
    // الأقسام الموجودة داخل كل كورس (نفس الأقسام اللي بتظهر للطالب)
    const REVIEW_SECTIONS = ["مراجعة توحيد", "مراجعة تفسير", "مراجعة حديث", "مراجعة فقه"];
    const COURSE_SECTIONS = { term1: ["التوحيد", "التفسير", "الفقه", "الحديث"].concat(REVIEW_SECTIONS), final: REVIEW_SECTIONS.concat(["مراجعة تاريخ", "مراجعة منطق"]), final1: REVIEW_SECTIONS };
    PREP_COURSE_IDS.forEach((id) => { COURSE_SECTIONS[id] = COURSE_SECTIONS.term1; });
    const courseSections = (cid) => COURSE_SECTIONS[cid] || SUBJECTS.map((x) => x.name);
    const lecInCourse = (l, cid) => (l.courses && l.courses.length) ? l.courses.includes(cid) : !STRICT_COURSES.includes(cid);
    const admCard = (tt, v) => '<div style="flex:1 1 120px;background:var(--card-bg,#f5f5f5);border:1px solid #ddd;border-radius:10px;padding:10px;text-align:center"><div style="font-size:22px;font-weight:700">' + v + '</div><small>' + escapeHtml(tt) + '</small></div>';
    const lecIcons = (l) => (l.youtubeUrl ? "🎬 " : "") + (l.pdfLink ? "📄 " : "") + (l.homeworkLink ? "🔗 " : "") + (l.quiz && l.quiz.questions ? "📝 " : "");
    const lecRows = (list) => list.map((l) => `
        <div class="adm-row">
          <div><b>${escapeHtml(l.title)}</b><small>${lecIcons(l)}${escapeHtml(l.subject)} — ${fmtDateTime(timeOf(l))}${l.quiz && l.quiz.questions ? " — " + l.quiz.questions.length + " سؤال" : ""}</small></div>
          <div><button class="adm-btn adm-edit" onclick="renderAdminForm('${escapeHtml(l.id)}')">تعديل</button>
               <button class="adm-btn adm-del" onclick="adminDelete('${escapeHtml(l.id)}')">حذف</button></div>
        </div>`).join("") || `<p style="text-align:center;color:#666;padding:12px">لا يوجد محتوى بعد.</p>`;

    const admGradeOptions = (sel) => '<option value="">كل الصفوف</option>' + STAGES.map((st) => '<optgroup label="' + st.label + '">' + GRADES.filter((x) => x.stage === st.id).map((x) => '<option value="' + x.id + '"' + (x.id === sel ? " selected" : "") + '>' + x.label + '</option>').join("") + '</optgroup>').join("");
    const admVideoCount = (g) => adminLectures.filter((l) => l.youtubeUrl && lecInGrade(l, g)).length;
    // أرقام اللوحة من السيرفر: لا نعرض رقماً ناقصاً على أنه صحيح
    async function admLoadHomeNumbers() {
      const ask = (action, grade) => mAdmin(action === "adminStats" ? { action: action, grade: grade } : { action: action, course: "all", q: "", grade: grade });
      const [all, st] = await Promise.all([ask("adminStudents", ""), ask("adminStats", "")]);
      const list = all && all.type === "ok" ? (all.data.students || []) : null;
      const capped = !!(list && all.data.capped);
      const serverTotal = st && st.type === "ok" ? Number(st.data.total) : NaN;
      const complete = !!list && !capped;
      const total = complete ? list.length : (serverTotal >= (list ? list.length : 0) ? serverTotal : null);
      const grades = {};
      if (complete && (!list.length || list.some((u) => admGr(u)))) {
        GRADES.forEach((x) => { const m = list.filter((u) => admGr(u) === x.id); grades[x.id] = { n: m.length, codes: m.filter((u) => isActivatedValue(u.code)).length }; });
      } else if (capped) {
        // القائمة الكاملة مقطوعة: نطلب كل صف لوحده
        const res = await Promise.all(GRADES.map((x) => Promise.all([ask("adminStudents", x.id), ask("adminStats", x.id)])));
        const counts = res.map((r) => r[1] && r[1].type === "ok" ? Number(r[1].data.total) : NaN);
        // لو السيرفر بيتجاهل الصف هيرجّع الإجمالي لكل صف، فالمجموع هيعدّي الإجمالي
        const statsByGrade = counts.every((n) => n >= 0) && counts.reduce((p, n) => p + n, 0) <= serverTotal;
        GRADES.forEach((x, i) => {
          const r = res[i][0], rows = r && r.type === "ok" ? (r.data.students || []) : null;
          const full = !!rows && !r.data.capped && rows.every((u) => admGr(u));
          const mine = full ? rows.filter((u) => admGr(u) === x.id) : null;
          grades[x.id] = { n: mine ? mine.length : (statsByGrade ? counts[i] : null), codes: mine ? mine.filter((u) => isActivatedValue(u.code)).length : null };
        });
      }
      return { total: total, grades: grades };
    }
    async function renderHomeStats() {
      const box = document.getElementById("admHomeStats"); if (!box) return;
      const data = mainAdminToken ? await admLoadHomeNumbers() : { total: null, grades: {} };
      if (!box.isConnected) return;
      const show = (v) => v === null || v === undefined ? "—" : v;
      let missing = data.total === null;
      const rows = GRADES.map((x) => {
        const g = data.grades[x.id] || { n: null, codes: null };
        if (g.n === null || g.codes === null) missing = true;
        return '<tr><th scope="row">' + escapeHtml(x.label) + '</th><td>' + show(g.n) + '</td><td>' + gradeCourseIds(x.id).length + '</td><td>' + admVideoCount(x.id) + '</td><td>' + show(g.codes) + '</td></tr>';
      }).join("");
      box.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">' + admCard("إجمالي الطلاب", show(data.total)) + '</div>' +
        '<div class="adm-stats-wrap"><table class="adm-stats"><thead><tr><th>الصف</th><th>الطلاب</th><th>الكورسات</th><th>الفيديوهات</th><th>أكواد مفعّلة</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        (missing ? '<small class="adm-warn">العلامة — تعني أن السيرفر لم يرجّع رقماً كاملاً.</small>' : "");
    }
    function renderAdminHome() {
      admGrade = null; admCourseId = null; admSection = null;
      const cards = STAGES.map((st) => `<h4 class="adm-stage">${st.label}</h4><div class="adm-grades">` + GRADES.filter((x) => x.stage === st.id).map((x) => {
        const n = adminLectures.filter((l) => lecInGrade(l, x.id)).length;
        return `<button class="btn-submit" type="button" onclick="openGradePanel('${x.id}')">${escapeHtml(x.label)}<small>${n} محاضرة</small></button>`;
      }).join("") + `</div>`).join("");
      adminBody().innerHTML = `
        <h3 class="modal-title">⚙️ لوحة التحكم المركزية</h3>
        <div id="admHomeStats"><p style="text-align:center;padding:12px">جاري تحميل الإحصائيات...</p></div>
        ${cards}
        <hr style="margin:14px 0;border:none;border-top:1px solid #ddd">
        <button class="btn-submit" style="background:#4a148c" onclick="renderAnnouncementsAdmin()">📣 التنبيهات العامة</button>
        <button class="btn-submit" style="background:#0d47a1" onclick="fxOpenAdmin()">🛡️ الحماية والمؤثرات</button>
        <button class="btn-submit" style="background:#00695c" onclick="admGrade=null;renderStudentsAdmin()">👥 كل الطلاب (كل الصفوف)</button>
        <button class="btn-submit" style="background:#b71c1c" onclick="renderBlockedAdmin()">🚨 الحظر والتنبيهات</button>
        <button class="btn-submit" style="background:#757575" onclick="closeAdminPanel()">إغلاق</button>`;
      renderHomeStats();
    }
    function openGradePanel(g) { admGrade = g; admCourseId = null; admSection = null; renderGradePanel(g); }

    async function renderGradePanel(g) {
      admGrade = g;
      const label = gradeLabel(g), ids = gradeCourseIds(g);
      adminBody().innerHTML = `<h3 class="modal-title">🎓 ${escapeHtml(label)}</h3><p style="text-align:center;padding:20px">جاري تحميل الإحصائيات...</p>`;
      const ls = await mAdmin({ action: "adminStudents", course: "all", q: "", grade: g });
      if (!ls) return;
      let stats = "";
      if (ls.type === "ok") {
        const all = ls.data.students || [], hasGrade = all.some((u) => admGr(u)), list = admGradeFilter(all);
        const subs = ids.map((id) => { const c = COURSES.find((x) => x.id === id); return admCard("مشتركو " + c.title, list.filter((u) => (u.courses || []).includes(id)).length); }).join("");
        const none = list.filter((u) => !(u.courses || []).some((id) => ids.includes(id))).length;
        const blocked = list.filter((u) => u.state && u.state !== "ok").length;
        stats = '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">' + admCard("إجمالي طلاب الصف", list.length) + admCard("الكورسات", ids.length) + admCard("الفيديوهات", admVideoCount(g)) + admCard("أكواد مفعّلة", list.filter((u) => isActivatedValue(u.code)).length) + subs + admCard("غير مشتركين", none) + admCard("محظور / مؤمَّن / محذوف", blocked) + '</div>'
          + (hasGrade ? "" : '<small style="color:#c62828;display:block;margin-bottom:8px">⚠️ السكريبت الرئيسي لا يرجّع حقل «الصف» للطلاب، فالأرقام أعلاه تشمل كل الطلاب. أضف حقل grade في adminStudents (راجع التعليمات).</small>')
          + (ls.data.capped ? '<small style="color:#c62828;display:block">قائمة السيرفر غير كاملة، فالأرقام أعلاه جزئية.</small>' : "");
      } else stats = '<p style="color:#c62828;text-align:center">' + GENERIC_ERROR + '</p>';
      const courseCards = ids.map((id) => {
        const c = COURSES.find((x) => x.id === id), n = adminLectures.filter((l) => lecInCourse(l, id)).length;
        return `<button class="btn-submit" style="background:linear-gradient(135deg,#0d3b12,#2e7d32);display:block;width:100%;text-align:right;padding:14px" onclick="openCoursePanel('${id}')">${c.icon} ${escapeHtml(c.title)}<small style="display:block;opacity:.85;font-weight:normal">${n} محتوى • ${courseSections(id).length} قسم • اضغط لإدارة الكورس</small></button>`;
      }).join("") || `<p style="text-align:center;color:#666;padding:12px">لا توجد كورسات لهذا الصف بعد.</p>`;
      adminBody().innerHTML = `
        <h3 class="modal-title">🎓 ${escapeHtml(label)}</h3>
        <select aria-label="التنقل بين الصفوف" onchange="this.value?openGradePanel(this.value):renderAdminHome()" style="width:100%;padding:10px;margin-bottom:10px">${admGradeOptions(g)}</select>
        ${stats}
        <button class="btn-submit" style="background:#00695c" onclick="renderStudentsAdmin()">👥 طلاب ${escapeHtml(label)}</button>
        <h4 style="margin:12px 0 6px">📚 كورسات ${escapeHtml(label)}</h4>
        ${courseCards}
        <button class="btn-submit" style="background:#757575" onclick="renderAdminHome()">← اللوحة المركزية</button>`;
    }
    function openCoursePanel(cid) { admCourseId = cid; admSection = null; renderCoursePanel(cid); }
    function renderCoursePanel(cid) {
      admCourseId = cid; admSection = null;
      const c = COURSES.find((x) => x.id === cid) || { title: cid, icon: "📚" };
      const rows = courseSections(cid).map((name) => {
        const n = adminLectures.filter((l) => lecInCourse(l, cid) && l.subject === name).length;
        return `<button class="btn-submit" style="background:linear-gradient(135deg,#0b3d5c,#1a73e8);display:block;width:100%;text-align:right;padding:12px" onclick="openSectionPanel('${cid}','${escapeHtml(name)}')">📂 ${escapeHtml(name)}<small style="display:block;opacity:.85;font-weight:normal">${n} محتوى</small></button>`;
      }).join("");
      adminBody().innerHTML = `
        <h3 class="modal-title">${c.icon} ${escapeHtml(c.title)}</h3>
        <small style="display:block;text-align:center;color:#555;margin-bottom:8px">${escapeHtml(gradeLabel(admGrade))} — اختر القسم اللي عايز تضيف فيه أو تعدّل</small>
        ${rows}
        <button class="btn-submit" style="background:#757575" onclick="admCourseId=null;renderGradePanel(admGrade)">← كورسات ${escapeHtml(gradeLabel(admGrade))}</button>`;
    }
    function openSectionPanel(cid, name) { admCourseId = cid; admSection = name; renderSectionPanel(cid, name); }
    function renderSectionPanel(cid, name) {
      admCourseId = cid; admSection = name;
      const c = COURSES.find((x) => x.id === cid) || { title: cid };
      const items = adminLectures.filter((l) => lecInCourse(l, cid) && l.subject === name).sort((a, b) => timeOf(a) - timeOf(b));
      const q = (k) => `admNew('${cid}','${k}','${escapeHtml(name)}')`;
      adminBody().innerHTML = `
        <h3 class="modal-title">📂 ${escapeHtml(name)}</h3>
        <small style="display:block;text-align:center;color:#555;margin-bottom:8px">${escapeHtml(c.title)} — ${escapeHtml(gradeLabel(admGrade))}</small>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
          <button type="button" class="adm-btn" style="background:#00838f" onclick="${q("video")}">➕ محاضرة فيديو</button>
          <button type="button" class="adm-btn" style="background:#6a1b9a" onclick="${q("pdf")}">➕ ملف PDF</button>
          <button type="button" class="adm-btn" style="background:#ef6c00" onclick="${q("hw")}">➕ واجب / اختبار</button>
        </div>
        ${lecRows(items)}
        <button class="btn-submit" style="background:#757575" onclick="admSection=null;renderCoursePanel('${cid}')">← أقسام ${escapeHtml(c.title)}</button>`;
    }
    function admNew(course, kind, subject) {
      admPreset = { courses: [course], kind: kind, subject: subject || admSection || "" };
      renderAdminForm();
      setTimeout(() => { const f = document.querySelector("#admBox_" + (kind === "pdf" ? "pdf" : kind === "hw" ? "hw" : "yt") + " .ai-url"); if (f) f.focus(); }, 60);
    }
 
    function toLocalInput(t) {
      const d = new Date(t), p = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
    }
 
    function renderAdminForm(id) {
      renderAdminFormBase(id);
      admQInit(adminLectures.find((x) => x.id === id) || {}); admQRender();
    }
    function renderAdminFormBase(id) {
      const l = adminLectures.find((x) => x.id === id) || {};
      const wantSub = l.subject || (admPreset && admPreset.subject) || "";
      const mk = (list) => list.map((x) => `<option value="${x}" ${wantSub === x ? "selected" : ""}>${x}</option>`).join("");
      const formCourse = (l.courses && l.courses.length === 1) ? l.courses[0] : (admCourseId || (admPreset && admPreset.courses && admPreset.courses[0]) || "");
      const opts = formCourse ? mk(courseSections(formCourse)) : `<optgroup label="الأقسام الرئيسية">${mk(["الفقه", "التوحيد", "التفسير", "الحديث"])}</optgroup><optgroup label="المراجعات (قسم فرعي)">${mk(REVIEW_SECTIONS.concat(["مراجعة تاريخ", "مراجعة منطق"]))}</optgroup>`;
      const sel = (l.courses && l.courses.length) ? l.courses : (admCourseId ? [admCourseId] : (id ? COURSES.filter((c) => !PREP_COURSE_IDS.includes(c.id)).map((c) => c.id) : ((admPreset && admPreset.courses) || (admGrade ? [gradeCourseIds(admGrade)[0]] : [COURSES[0].id]))));
      const courseBoxes = (admGrade ? COURSES.filter((c) => !c.grades || c.grades.includes(admGrade)) : COURSES).map((c) => `<label><input type="checkbox" class="admCourse" value="${c.id}" ${sel.includes(c.id) ? "checked" : ""}>${escapeHtml(c.title)}</label>`).join("");
      adminBody().innerHTML = `
        <p class="adm-editor-breadcrumb">لوحة التحكم <span>›</span> المحاضرات <span>›</span> ${id ? "تعديل المحاضرة" : "إضافة محاضرة"}</p>
        <h3 class="modal-title">${id ? "تعديل محاضرة" : "إضافة محاضرة"}</h3>
        <form onsubmit="adminSave(event, '${id || ""}')">
          <section class="adm-editor-card"><h4><span>01</span> بيانات المحاضرة</h4><div class="adm-editor-fields">
            <div class="form-group"><label>اسم المحاضرة:</label><input id="admTitle" maxlength="150" required value="${escapeHtml(l.title || "")}"></div>
            <div class="form-group"><label>القسم / المادة:</label><select id="admSubject" required><option value="">اختر القسم</option>${opts}</select></div>
            <div class="form-group adm-editor-wide"><label>الكورس المستهدف (تقدر تضيف المحتوى لأكثر من كورس من الصف نفسه):</label><div class="chk-row">${courseBoxes}</div></div>
          </div></section>
          <section class="adm-editor-card"><h4><span>02</span> محتوى المحاضرة والفيديوهات</h4>${admItemsBox("yt", l.youtubeUrl)}</section>
          <section class="adm-editor-card"><h4><span>03</span> موعد النشر</h4><div class="form-group"><label>موعد نزول المحاضرة (اليوم والتاريخ والساعة):</label><input id="admAt" type="datetime-local" required value="${l.releaseAt ? toLocalInput(timeOf(l)) : ""}"></div></section>
          <section class="adm-editor-card"><h4><span>04</span> الواجبات والملفات</h4>${admItemsBox("hw", l.homeworkLink)}${admItemsBox("pdf", l.pdfLink)}<div class="form-group"><label>رفع ملفات PDF مباشرة (يمكن اختيار عدة ملفات، حتى 8 ميجا للملف):</label><input id="admPdfFile" type="file" accept="application/pdf,.pdf" multiple><small id="admPdfStatus"></small></div></section>
          <section class="adm-editor-card"><h4><span>05</span> إعدادات الاختبار</h4><div class="form-group"><label>معرّف الامتحان الخارجي Quiz ID (اختياري):</label><input id="admQuizId" dir="ltr" maxlength="40" placeholder="EXAM-8921" value="${escapeHtml(l.quizId || "")}"></div>
          <fieldset class="adm-quiz"><legend>إضافة اختبار يدوي (اختياري)</legend>
            <small style="display:block;color:#555;margin-bottom:6px">الاختبار يظهر للطلاب تلقائياً في نفس تاريخ وساعة نزول المحاضرة تماماً. الإجابات الصحيحة لا تصل للطلاب أبداً.</small>
            <div id="admQuizList"></div>
            <button type="button" class="adm-btn" onclick="admQAdd('mcq')">＋ سؤال اختيار من متعدد</button>
            <button type="button" class="adm-btn" onclick="admQAdd('tf')">＋ سؤال صح / خطأ</button>
          </fieldset></section>
          <div class="adm-editor-actions"><button class="btn-submit" type="submit" id="admSaveBtn">حفظ المحاضرة</button><button class="adm-cancel" type="button" onclick="renderAdminList()">إلغاء والعودة</button></div>
          <div class="error-msg" id="admErr"></div>
        </form>`;
    }
 
    async function adminSave(e, id) {
      e.preventDefault();
      const btn = document.getElementById("admSaveBtn"), err = document.getElementById("admErr");
      const showErr = (m) => { err.innerText = m; err.style.display = "block"; };
      const courses = Array.from(document.querySelectorAll(".admCourse:checked")).map((x) => x.value);
      if (!courses.length) { showErr("اختر كورساً واحداً على الأقل."); return; }
      const quizPayload = admQCollect(showErr); if (quizPayload === false) return;
      const examId = ((document.getElementById("admQuizId") || {}).value || "").trim().toUpperCase();
      if (examId && !/^[A-Z0-9_-]{3,40}$/.test(examId)) { showErr("معرّف الامتحان غير صحيح (حروف إنجليزية وأرقام وشرطة فقط)."); return; }
      const at = new Date(document.getElementById("admAt").value);
      if (isNaN(at)) { showErr("موعد النزول غير صحيح."); return; }
      btn.disabled = true; btn.innerText = "جاري الحفظ...";
      const ytItems = admItemsCollect("yt"), hwItems = admItemsCollect("hw"), pdfItems = admItemsCollect("pdf");
      const stop = (msg) => { if (msg) showErr(msg); btn.disabled = false; btn.innerText = "حفظ"; };
      if (admYtReq() && !ytItems.length) { stop("أضف رابط فيديو واحد على الأقل."); return; }
      const pdfFiles = Array.from((document.getElementById("admPdfFile") || {}).files || []);
      for (const pf of pdfFiles) {
        btn.innerText = "جاري رفع الـ PDF...";
        const up = await adminUploadPdf(pf);
        if (!up.ok) { stop(up.msg); return; }
        pdfItems.push({ title: pf.name.replace(/\.pdf$/i, ""), url: up.url });
      }
      const pdfLink = lpSerialize(pdfItems);
      const r = await adminCall({ action: "save", lecture: {
        id: id, title: document.getElementById("admTitle").value, subject: document.getElementById("admSubject").value,
        youtubeUrl: lpSerialize(ytItems.length === 1 ? [{ url: ytItems[0].url }] : ytItems), releaseAt: at.toISOString(), homeworkLink: lpSerialize(hwItems), pdfLink: pdfLink, courses: courses, course: courses.join(","), quiz: quizPayload, quizId: examId
      } });
      if (!r) return;
      if (r.type === "ok") {
        admQDraftClear(id); await loadAdminList(); fetchLectures();
        try { // ★ تحقق: هل ما حُفظ في الشيت يطابق ما أدخلته؟
          const gid = (r.data && r.data.id) || id, got = adminLectures.find((x) => x.id === gid);
          const hwGot = String((got && got.homeworkLink) || "").split(/\r?\n/).filter((t) => t.trim()).length;
          if (!got || String(got.quizId || "") !== examId || hwGot !== hwItems.length) alert("⚠️ الخادم ردّ بنجاح لكن البيانات المحفوظة لا تطابق ما أدخلته (معرّف الامتحان أو الواجب).\nغالباً سكريبت المحاضرات لم يُنشر منه إصدار جديد، أو الرابط في المنصة يشير لسكريبت آخر.");
        } catch (_) {}
        return;
      }
      if (r.type === "fail") { showErr(String(r.message || "").trim() || "تعذر الحفظ، راجع البيانات."); btn.disabled = false; btn.innerText = "حفظ"; return; }
      // لم يصل الرد: قد يكون الحفظ تم فعلاً. نتحقق بصمت من القائمة، ولا نمسح النموذج ولا الاختبار أبداً
      btn.innerText = "جاري التأكد من الحفظ...";
      const chk = await adminCall({ action: "adminList" });
      if (chk && chk.type === "ok") {
        const want = at.toISOString(), title = document.getElementById("admTitle").value.trim();
        const hit = (chk.data.lectures || []).find((x) => (id ? x.id === id : true) && String(x.title).trim() === title && String(x.releaseAt) === want
          && (((x.quiz && x.quiz.questions && x.quiz.questions.length) || 0) === ((quizPayload && quizPayload.questions.length) || 0))
          && String(x.quizId || "") === examId
          && String(x.homeworkLink || "").split(/\r?\n/).filter((t) => t.trim()).length === hwItems.length);
        if (hit) { admQDraftClear(id); await loadAdminList(); fetchLectures(); alert("تم الحفظ بنجاح ✅"); return; }
      }
      showErr("لم يصلنا تأكيد الحفظ، ولم يُحفظ شيء بعد. ما كتبته (بما فيه الاختبار) ما زال محفوظاً هنا — اضغط «حفظ» مرة أخرى. وحتى لو أغلقت الصفحة سيُسترجع الاختبار تلقائياً.");
      btn.disabled = false; btn.innerText = "حفظ";
    }
 
    async function adminDelete(id) {
      const l = adminLectures.find((x) => x.id === id);
      if (!l || !confirm(`حذف «${l.title}» نهائياً؟`)) return;
      const r = await adminCall({ action: "delete", id: id });
      if (!r) return;
      if (r.type !== "ok") alert(r.type === "fail" ? safeMsg(r.message, GENERIC_ERROR) : "لم يصلنا تأكيد الحذف. راجع القائمة.");
      await loadAdminList(); fetchLectures();
    }
 
    function renderAll() {
      try { updateGuestUI(); } catch (_) {}
      loadSubs();
      rebuildLectures();
      SUBJECTS.forEach((s) => renderLectures(visibleFor(s), s.container));
      try { renderReviewCards(); } catch (e) { console.error("rev", e); }
      refreshAdminUI();
      updateAlert();
      checkNewLectures();
      renderProgress();
      renderNotifs();
      renderCourses();
      renderSubBanner();
      if (typeof renderSubjectGrid === "function") { renderSubjectGrid(); checkStreakAlerts(); refreshProfileStats(); }
    }
 
    function toggleSupportMenu() {
      const widget = document.getElementById("supportWidget");
      widget.classList.toggle("active");
    }
 
    function showActivationSubMenu() {
      document.getElementById("mainSupportView").style.display = "none";
      document.getElementById("activationSupportView").style.display = "flex";
    }
 
    function showMainSupportMenu() {
      document.getElementById("activationSupportView").style.display = "none";
      document.getElementById("mainSupportView").style.display = "flex";
    }
 

    // ============================================================
    // =====  الاشتراك / الاختبارات / قفل المحاضرات / جودة الفيديو  =====
    // ============================================================
    // ---------- (1) معاينة الكورس لغير المشتركين ----------
    const isSubscribed = () => { if (isAdminUser()) return true; const c = COURSES.find((x) => x.id === currentCourse); return !!c && c.isActive(currentStudent); };
    function showSubRequired() {
      try { showNotifToast("🔒 هذا المحتوى للمشتركين فقط — اشترك في الكورس لمشاهدة المحاضرات والواجبات والملفات", "system"); } catch (_) { alert("هذا المحتوى للمشتركين فقط. اشترك في الكورس أولاً."); }
    }
    function requireSubscription() {
      if ((COURSES.find((x) => x.id === currentCourse) || {}).free) { openFreeSub(currentCourse); return; } // الكورس المجاني: اشتراك بدون كود
      window.shfCart.add(currentCourse); // يضيف الكورس للسلة وينقل الطالب لها
    }
    function requireActivated() { if (isSubscribed()) return true; requireSubscription(); return false; }
    function renderSubBanner() {
      const b = document.getElementById("subBanner"); if (!b) return;
      const c = COURSES.find((x) => x.id === currentCourse), on = !!c && c.isActive(currentStudent);
      b.innerHTML = on ? "" : `<div class="sub-banner"><span>👀 تستطيع تصفّح محتوى الكورس وعناوين المحاضرات، لكن مشاهدة الفيديوهات والواجبات والملفات تتطلب الاشتراك.</span><button type="button" class="btn-submit" onclick="requireSubscription()">🔑 اشترك الآن</button></div>`;
    }

    // ---------- (4) حالة الاختبارات (الخادم هو المرجع، والمتصفح نسخة مؤقتة فقط) ----------
    let quizResults = {}, quizPass = 30, quizSyncing = false, quizLastSync = 0, quizOpenId = null, quizBusy = false, quizReq = "";
    const qzKey = () => normalizePhone((currentStudent && currentStudent.phone) || "guest");
    const qzTokKey = () => "shafeei_qt_" + qzKey(), qzStateKey = () => "quiz_state_" + qzKey();
    const quizBody = () => document.getElementById("quizBody");
    const qzHasQuiz = (l) => !!(l && l.quiz && Array.isArray(l.quiz.questions) && l.quiz.questions.length);
    const qzPassed = (id) => { const r = quizResults[id]; return !!(r && (r.passed || Number(r.bestPercent) >= quizPass)); };
    function qzLoadCache() { try { quizResults = JSON.parse(localStorage.getItem(qzStateKey()) || "{}") || {}; } catch (_) { quizResults = {}; } }
    function qzSaveCache() { try { localStorage.setItem(qzStateKey(), JSON.stringify(quizResults)); } catch (_) {} }
    function qzGetToken() { try { const t = JSON.parse(localStorage.getItem(qzTokKey()) || "null"); if (t && t.token && t.exp - Date.now() > 3600000) return t.token; } catch (_) {} return ""; }
    function qzSaveToken(d) { try { localStorage.setItem(qzTokKey(), JSON.stringify({ token: d.token, exp: d.exp })); } catch (_) {} }
    function qzDropToken() { try { localStorage.removeItem(qzTokKey()); } catch (_) {} }

    // قفل التسلسل داخل المادة: المحاضرة التالية تبقى مغلقة حتى يجتاز الطالب اختبار كل محاضرة سابقة (30% أو أكثر)
    function qzLockedMap(list) {
      const m = {}, admin = isAdminUser(); let blocker = null;
      list.forEach((l) => { m[l.id] = (!admin && blocker) ? blocker : null; if (!blocker && qzHasQuiz(l) && !qzPassed(l.id)) blocker = l; });
      return m;
    }
    function qzLockedFor(l) {
      const s = SUBJECTS.find((x) => x.name === l.subject); if (!s) return null;
      return qzLockedMap(visibleFor(s))[l.id] || null;
    }
    function qzLockedAlert(blockerId) {
      const b = lectureIndex[blockerId];
      try { showNotifToast(`🔒 اجتز اختبار «${b ? b.title : "المحاضرة السابقة"}» بنسبة ${quizPass}% أو أكثر لفتح هذه المحاضرة`, "system"); } catch (_) {}
    }
    function qzButtonHTML(l) {
      if (!qzHasQuiz(l) || isAdminUser()) return "";
      const r = quizResults[l.id], n = l.quiz.questions.length;
      let note, label = `📝 ابدأ اختبار المحاضرة (${n} سؤال)`;
      if (r) {
        label = "📝 إعادة الاختبار";
        note = `<div class="qz-note ${qzPassed(l.id) ? "ok" : "bad"}">نتيجتك الأولى المسجّلة: ${Number(r.firstScore)}/${Number(r.total)} (${Number(r.firstPercent)}%)${qzPassed(l.id) ? " — تم فتح المحاضرة التالية ✅" : ` — أعد الاختبار وحقّق ${quizPass}% أو أكثر لفتح المحاضرة التالية`}</div>`;
      } else note = `<div class="qz-note">اجتز الاختبار (${quizPass}% أو أكثر) لفتح المحاضرة التالية</div>`;
      return `${note}<button type="button" class="btn-open-lecture" style="background:#00838f" onclick="openQuiz('${escapeHtml(l.id)}')">${label}</button>`;
    }

    // جلسة الاختبار: توكن موقّع من الخادم بعد التحقق من الطالب (الاسم/الرقم/رقم ولي الأمر تؤخذ من سجله هو، لا من المتصفح)
    async function qzEnsureToken(interactive) {
      if (!currentStudent || currentStudent.isAdmin || isAdminUser()) return "";
      const t = qzGetToken(); if (t) return t;
      if (sessionCreds) {
        const r = await callScript(LECTURES_SCRIPT_URL, { action: "studentAuth", phone: sessionCreds.phone, password: sessionCreds.password });
        if (r.type === "ok" && r.data.token) { qzSaveToken(r.data); return r.data.token; }
      }
      return interactive ? qzAskPassword() : "";
    }
    function qzAskPassword(msg) {
      return new Promise((resolve) => {
        showQuizOverlay();
        quizBody().innerHTML = `<h3 class="modal-title">تأكيد الهوية</h3>
          <p class="qz-msg" style="font-weight:600;font-size:14px">لحفظ نتيجتك على حسابك أدخل كلمة السر مرة واحدة (لن تُطلب منك على هذا الجهاز لمدة أسبوع تقريباً).</p>
          <form id="qzPassForm"><div class="form-group"><label>كلمة السر:</label><input type="password" id="qzPass" required autocomplete="current-password"></div>
          <div class="error-msg" id="qzPassErr" style="display:${msg ? "block" : "none"}">${escapeHtml(msg || "")}</div>
          <button class="btn-submit" type="submit" id="qzPassBtn">تأكيد</button>
          <button class="btn-submit" type="button" id="qzPassCancel" style="background:#757575">إلغاء</button></form>`;
        document.getElementById("qzPassCancel").onclick = () => resolve("");
        document.getElementById("qzPassForm").onsubmit = async (e) => {
          e.preventDefault();
          const btn = document.getElementById("qzPassBtn"), err = document.getElementById("qzPassErr"), pw = document.getElementById("qzPass").value;
          btn.disabled = true; btn.innerText = "جاري التحقق...";
          const r = await callScript(LECTURES_SCRIPT_URL, { action: "studentAuth", phone: currentStudent.phone, password: pw });
          if (r.type === "ok" && r.data.token) { qzSaveToken(r.data); sessionCreds = { phone: currentStudent.phone, password: pw }; resolve(r.data.token); return; }
          err.innerText = r.type === "fail" ? safeMsg(r.message, "كلمة السر غير صحيحة.") : GENERIC_ERROR; err.style.display = "block";
          btn.disabled = false; btn.innerText = "تأكيد";
        };
      });
    }
    async function qzSync(interactive) {
      if (quizSyncing || !currentStudent || currentStudent.isAdmin || isAdminUser()) return;
      quizSyncing = true; quizLastSync = Date.now();
      try {
        const tok = await qzEnsureToken(!!interactive); if (!tok) return;
        const r = await callWithRetry(LECTURES_SCRIPT_URL, { action: "quizState", studentToken: tok }, 3);
        if (r.type === "ok") { quizResults = r.data.results || {}; quizPass = Number(r.data.passPercent) || 30; qzSaveCache(); renderAll(); }
        else if (r.type === "fail" && r.data && r.data.code === "QAUTH") qzDropToken();
      } finally { quizSyncing = false; }
    }
    function quizBootstrap() { qzLoadCache(); renderAll(); qzSync(false); }
    document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - quizLastSync > 60000) qzSync(false); });

    // ---------- واجهة الاختبار ----------
    function showQuizOverlay() { document.getElementById("quizOverlay").style.display = "flex"; }
    function closeQuiz() { document.getElementById("quizOverlay").style.display = "none"; quizOpenId = null; quizBusy = false; }
    async function openQuiz(id) {
      const l = lectureIndex[id]; if (!qzHasQuiz(l)) return;
      if (!requireActivated()) return;
      const lockedBy = qzLockedFor(l); if (lockedBy) { qzLockedAlert(lockedBy.id); return; }
      quizOpenId = id; showQuizOverlay();
      quizBody().innerHTML = window.skelRows ? skelRows(2) : `<p style="text-align:center;padding:20px">جاري التحميل...</p>`;
      const tok = await qzEnsureToken(true);
      if (!tok) { closeQuiz(); return; }
      renderQuizIntro(l);
    }
    function renderQuizIntro(l) {
      const s = currentStudent || {}, n = l.quiz.questions.length;
      quizBody().innerHTML = `<h3 class="modal-title">📝 اختبار: ${escapeHtml(l.title)}</h3>
        <div class="qz-info"><div>عدد الأسئلة: <b>${n}</b></div><div>الطالب: <b>${escapeHtml(s.name || "")}</b></div>
          <div>رقم الطالب: <b dir="ltr">${escapeHtml(s.phone || "")}</b></div><div>رقم ولي الأمر: <b dir="ltr">${escapeHtml(s.parentPhone || "—")}</b></div></div>
        <ul class="qz-rules"><li>بياناتك تُسجَّل تلقائياً من حسابك، لا تحتاج لكتابة أي شيء.</li>
          <li>تُحفظ <b>درجتك في أول محاولة</b> فقط بشكل نهائي ولا تتغير.</li>
          <li>إذا حصلت على أقل من ${quizPass}% تبقى المحاضرة التالية مغلقة حتى تعيد الاختبار وتحقق ${quizPass}% أو أكثر.</li></ul>
        <button class="btn-submit" type="button" onclick="startQuiz()">ابدأ الاختبار</button>
        <button class="btn-submit" type="button" style="background:#757575" onclick="closeQuiz()">إغلاق</button>`;
    }
    function startQuiz() {
      const l = lectureIndex[quizOpenId]; if (!qzHasQuiz(l)) return closeQuiz();
      quizReq = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); // يمنع احتساب نفس الإرسال مرتين لو أُعيد الطلب
      const qs = l.quiz.questions.map((q, i) => `<div class="qz-q" id="qzq${i}"><div class="qz-qt">${i + 1}. ${escapeHtml(q.q)}</div>
        ${q.o.map((o, j) => `<label class="qz-opt"><input type="radio" name="qz${i}" value="${j}"><span>${escapeHtml(o)}</span></label>`).join("")}</div>`).join("");
      quizBody().innerHTML = `<h3 class="modal-title">📝 ${escapeHtml(l.title)}</h3>${qs}
        <div class="error-msg" id="qzErr"></div>
        <button class="btn-submit" type="button" id="qzSubmit" onclick="submitQuizNow()">تسليم الاختبار</button>
        <button class="btn-submit" type="button" style="background:#757575" onclick="if(confirm('إغلاق الاختبار بدون تسليم؟'))closeQuiz()">إغلاق</button>`;
      quizBody().scrollTop = 0;
    }
    async function submitQuizNow() {
      if (quizBusy) return;
      const l = lectureIndex[quizOpenId]; if (!qzHasQuiz(l)) return;
      const err = document.getElementById("qzErr"), btn = document.getElementById("qzSubmit");
      const showErr = (m) => { err.innerText = m; err.style.display = "block"; };
      err.style.display = "none";
      let firstMissing = -1;
      const ans = l.quiz.questions.map((_, i) => {
        const el = document.querySelector(`input[name="qz${i}"]:checked`), card = document.getElementById("qzq" + i);
        card.classList.toggle("missing", !el); if (!el && firstMissing < 0) firstMissing = i;
        return el ? Number(el.value) : -1;
      });
      if (firstMissing >= 0) { showErr("يرجى الإجابة على جميع الأسئلة قبل التسليم."); document.getElementById("qzq" + firstMissing).scrollIntoView({ block: "center", behavior: "smooth" }); return; }
      if (!confirm("تأكيد تسليم الاختبار؟ لا يمكن تعديل الإجابات بعد التسليم.")) return;
      quizBusy = true; btn.disabled = true; btn.innerText = "جاري التسليم...";
      try {
        let tok = await qzEnsureToken(false);
        if (!tok) { tok = await qzEnsureToken(true); if (!tok) { closeQuiz(); return; } startQuizKeep(l, ans); }
        let r = await callWithRetry(LECTURES_SCRIPT_URL, { action: "submitQuiz", studentToken: tok, lectureId: l.id, answers: ans, requestId: quizReq }, 3);
        if (r.type === "fail" && r.data && r.data.code === "QAUTH") { // انتهت الجلسة: نطلب كلمة السر ثم نكمل بنفس الإجابات
          qzDropToken(); tok = await qzEnsureToken(true); if (!tok) { closeQuiz(); return; }
          r = await callWithRetry(LECTURES_SCRIPT_URL, { action: "submitQuiz", studentToken: tok, lectureId: l.id, answers: ans, requestId: quizReq }, 3);
        }
        if (r.type === "ok") {
          const d = r.data;
          quizResults[l.id] = { firstScore: d.firstScore, total: d.total, firstPercent: d.firstPercent, attempts: d.attempts, bestPercent: d.bestPercent, passed: !!d.unlocked };
          qzSaveCache(); renderAll(); renderQuizResult(l, d); return;
        }
        // لم يظهر الاختبار بعد التسليم (خطأ أو انقطاع): نعيد عرض الأسئلة مع الإجابات المختارة
        startQuizKeep(l, ans);
        const e2 = document.getElementById("qzErr");
        e2.innerText = r.type === "fail" ? safeMsg(r.message, GENERIC_ERROR) : "تعذر الاتصال بالخادم. تأكد من الإنترنت ثم اضغط تسليم مرة أخرى (لن تُحتسب مرتين).";
        e2.style.display = "block";
      } finally { quizBusy = false; }
    }
    // يعيد رسم الأسئلة مع الإجابات التي اختارها الطالب (بدون إنشاء requestId جديد)
    function startQuizKeep(l, ans) {
      const keep = quizReq; startQuiz(); quizReq = keep;
      ans.forEach((a, i) => { if (a >= 0) { const el = document.querySelector(`input[name="qz${i}"][value="${a}"]`); if (el) el.checked = true; } });
    }
    function renderQuizResult(l, d) {
      const ok = d.percent >= quizPass;
      const first = d.isFirst
        ? `✅ تم تسجيل هذه النتيجة كنتيجتك الأولى على حسابك (نهائية ولا تتغير).`
        : `هذه محاولة إضافية — نتيجتك المسجّلة تبقى ${d.firstScore}/${d.total} (${d.firstPercent}%).`;
      const unlock = d.unlocked
        ? `🎉 المحاضرة التالية مفتوحة لك.`
        : `🔒 لم تصل إلى ${quizPass}% — المحاضرة التالية ما زالت مغلقة. أعد الاختبار وحقّق ${quizPass}% أو أكثر.`;
      quizBody().innerHTML = `<h3 class="modal-title">نتيجة الاختبار</h3>
        <div class="qz-score ${ok ? "ok" : "bad"}">${d.score}/${d.total} — ${d.percent}%</div>
        <p class="qz-msg">${first}</p><p class="qz-msg">${unlock}</p>
        <button class="btn-submit" type="button" onclick="startQuiz()" style="background:${d.unlocked ? "#00838f" : "#ef6c00"}">🔄 إعادة الاختبار</button>
        <button class="btn-submit" type="button" style="background:#757575" onclick="closeQuiz()">إغلاق</button>`;
    }

    // ---------- (3) بناء الاختبار اليدوي في لوحة التحكم ----------
    let admQuiz = [];
    const admQDraftKey = (id) => "adm_quiz_draft_" + (id || "new");
    let admQId = "";
    function admQDraftSave() { try { localStorage.setItem(admQDraftKey(admQId), JSON.stringify(admQuiz)); } catch (_) {} }
    function admQDraftClear(id) { try { localStorage.removeItem(admQDraftKey(id)); localStorage.removeItem(admQDraftKey("")); } catch (_) {} }
    function admQInit(l) {
      admQId = (l && l.id) || "";
      admQInitServer(l);
      try { const d = JSON.parse(localStorage.getItem(admQDraftKey(admQId)) || "null"); if (Array.isArray(d) && d.length) admQuiz = d; } catch (_) {} // استرجاع مسودة لم تُحفظ
    }
    function admQInitServer(l) {
      admQuiz = (l && l.quiz && Array.isArray(l.quiz.questions)) ? l.quiz.questions.map((q) => ({ type: q.type, text: q.text, options: q.type === "tf" ? ["صح", "خطأ"] : q.options.slice(), answer: q.answer })) : [];
    }
    function admQAdd(type) { admQDraftSave(); admQuiz.push(type === "tf" ? { type: "tf", text: "", options: ["صح", "خطأ"], answer: -1 } : { type: "mcq", text: "", options: ["", "", "", ""], answer: -1 }); admQDraftSave(); admQRender(); }
    function admQDel(i) { admQuiz.splice(i, 1); admQDraftSave(); admQRender(); }
    function admQText(i, v) { admQuiz[i].text = v; admQDraftSave(); }
    function admQOpt(i, j, v) { admQuiz[i].options[j] = v; admQDraftSave(); }
    function admQAns(i, j) { admQuiz[i].answer = j; admQDraftSave(); }
    function admQAddOpt(i) { if (admQuiz[i].options.length < 6) { admQuiz[i].options.push(""); admQDraftSave(); admQRender(); } }
    function admQDelOpt(i, j) {
      const q = admQuiz[i]; if (q.options.length <= 2) return;
      q.options.splice(j, 1); if (q.answer === j) q.answer = -1; else if (q.answer > j) q.answer--; admQDraftSave(); admQRender();
    }
    function admQRender() {
      const box = document.getElementById("admQuizList"); if (!box) return;
      box.innerHTML = admQuiz.map((q, i) => `<div class="aq">
        <div class="aq-head"><b>سؤال ${i + 1} — ${q.type === "tf" ? "صح / خطأ" : "اختيار من متعدد"}</b><button type="button" class="adm-btn adm-del" onclick="admQDel(${i})">حذف</button></div>
        <textarea class="aq-text" rows="2" maxlength="400" placeholder="نص السؤال" oninput="admQText(${i}, this.value)">${escapeHtml(q.text)}</textarea>
        ${q.options.map((o, j) => q.type === "tf"
          ? `<label class="aq-opt"><input type="radio" name="aqa${i}" ${q.answer === j ? "checked" : ""} onchange="admQAns(${i},${j})"> ${escapeHtml(o)}</label>`
          : `<div class="aq-opt"><input type="radio" name="aqa${i}" title="الإجابة الصحيحة" ${q.answer === j ? "checked" : ""} onchange="admQAns(${i},${j})"><input type="text" maxlength="200" placeholder="الاختيار ${j + 1}" value="${escapeHtml(o)}" oninput="admQOpt(${i},${j}, this.value)">${q.options.length > 2 ? `<button type="button" class="adm-btn adm-del" onclick="admQDelOpt(${i},${j})">✕</button>` : ""}</div>`).join("")}
        ${q.type === "mcq" && q.options.length < 6 ? `<button type="button" class="adm-btn" style="background:#546e7a" onclick="admQAddOpt(${i})">➕ اختيار</button>` : ""}
        <small style="display:block;color:#666;margin-top:4px">حدّد الدائرة بجوار الإجابة الصحيحة.</small></div>`).join("")
        || `<p style="text-align:center;color:#666;margin:6px 0">لا توجد أسئلة — الاختبار اختياري.</p>`;
    }
    function admQCollect(showErr) {
      if (!admQuiz.length) return null;
      for (let i = 0; i < admQuiz.length; i++) {
        const q = admQuiz[i], n = i + 1;
        if (!String(q.text).trim()) { showErr(`اكتب نص السؤال ${n}.`); return false; }
        if (q.type === "mcq" && q.options.some((o) => !String(o).trim())) { showErr(`أكمل كل اختيارات السؤال ${n} أو احذف الاختيار الفارغ.`); return false; }
        if (!(q.answer >= 0 && q.answer < q.options.length)) { showErr(`حدّد الإجابة الصحيحة للسؤال ${n}.`); return false; }
      }
      return { questions: admQuiz.map((q) => ({ type: q.type, text: q.text.trim(), options: q.type === "tf" ? ["صح", "خطأ"] : q.options.map((o) => o.trim()), answer: q.answer })) };
    }

    // ---------- (2) جودة الفيديو داخل قائمة إعدادات المشغل ----------
    // ملاحظة مهمة: يوتيوب أوقف رسمياً دعم setPlaybackQuality في الـ IFrame API (صارت لا تؤثر)، لذلك الاختيار
    // لذلك نطبّق الجودة بإعادة تحميل الفيديو من نفس الثانية مع suggestedQuality (الطريقة اللي يوتيوب لسه بيحترمها)، وتُحفظ كتفضيل للطالب.
    const PV_QUALITIES = [0, 1080, 720, 480, 360]; // 0 = Auto
    const PV_YT_Q = { 0: "default", 1080: "hd1080", 720: "hd720", 480: "large", 360: "medium" };
    // الافتراضي: أعلى جودة (1080) لأول مرة، وبعدها يتذكر اختيار الطالب
    let pvQuality = (() => { try { const raw = localStorage.getItem("pv_quality"); if (raw === null) return 1080; const v = Number(raw); return PV_QUALITIES.includes(v) ? v : 1080; } catch (_) { return 1080; } })();
    const PV_YT_ORDER = ["highres", "hd2880", "hd2160", "hd1440", "hd1080", "hd720", "large", "medium", "small", "tiny"];
    // يختار أقرب جودة متاحة فعلاً للفيديو (لو 1080 مش موجودة ياخد اللي بعدها)
    function pvPickLevel(emb, name) {
      if (name === "default") return name;
      let avail = []; try { avail = emb.getAvailableQualityLevels() || []; } catch (_) {}
      if (!avail.length || avail.includes(name)) return name;
      for (let i = PV_YT_ORDER.indexOf(name); i >= 0 && i < PV_YT_ORDER.length; i++) if (avail.includes(PV_YT_ORDER[i])) return PV_YT_ORDER[i];
      return name;
    }
    // الطريقة الوحيدة اللي يوتيوب لسه بيحترمها: إعادة تحميل نفس الفيديو من نفس الثانية مع suggestedQuality
    function pvReloadWithQuality(emb, name) {
      if (typeof emb.loadVideoById !== "function") {
        try { emb.setPlaybackQualityRange(name, name); } catch (_) {}
        try { emb.setPlaybackQuality(name); } catch (_) {}
        return;
      }
      let t = 0, st = 1, vid = "";
      try { t = emb.getCurrentTime() || 0; } catch (_) {}
      try { st = emb.getPlayerState(); } catch (_) {}
      try { vid = (emb.getVideoData() || {}).video_id || ""; } catch (_) {}
      vid = vid || pvPendingVideoId; if (!vid) return;
      const wasPlaying = st === 1 || st === 3;
      const opts = { videoId: vid, startSeconds: t, suggestedQuality: name };
      try { if (wasPlaying) emb.loadVideoById(opts); else if (typeof emb.cueVideoById === "function") emb.cueVideoById(opts); else emb.loadVideoById(opts); } catch (_) { return; }
      if (name !== "default") { try { emb.setPlaybackQualityRange(name, name); } catch (_) {} }
    }
    let pvQLast = 0;
    function pvApplyQuality(q, silent) {
      q = Number(q); if (!PV_QUALITIES.includes(q)) q = 0;
      pvQuality = q;
      if (!silent) { try { localStorage.setItem("pv_quality", String(q)); } catch (_) {} }
      document.querySelectorAll("#pvVideoBox .pv-q-menu button").forEach((b) => b.classList.toggle("on", Number(b.dataset.q) === q));
      const emb = pvPlayerInstance && pvPlayerInstance.embed;
      if (!emb) return;
      let name = pvPickLevel(emb, PV_YT_Q[q]);
      if (silent) {
        // لو الطالب ما اختارش جودة قبل كده: نطلب أعلى جودة متاحة للفيديو، ويوتيوب نفسه بيهبّط حسب سرعة النت لو ضعيفة
        let chosen = null; try { chosen = localStorage.getItem("pv_quality"); } catch (_) {}
        if (chosen === null && !pvSlowNet()) { try { const av = emb.getAvailableQualityLevels() || []; const top = PV_YT_ORDER.find((n) => av.includes(n)); name = top || "highres"; } catch (_) { name = "highres"; } } // عند فتح المحاضرة: محاولة هادئة بدون إعادة تحميل
        try { if (name !== "default" && typeof emb.setPlaybackQualityRange === "function") emb.setPlaybackQualityRange(name, name); } catch (_) {}
        try { if (typeof emb.setPlaybackQuality === "function") emb.setPlaybackQuality(name); } catch (_) {}
        return;
      }
      const now = Date.now(); if (now - pvQLast < 1500) return; pvQLast = now; // يمنع التنفيذ المزدوج
      pvReloadWithQuality(emb, name);
    }
    // لو الطالب كان مختار جودة قبل كده: بعد ما الفيديو يشتغل نتأكد إنها اتطبّقت، ولو لأ نطبّقها مرة واحدة
    function pvEnforceSavedQuality() {
      return; // تم الإلغاء: إعادة التحميل التلقائية كانت بتوقف الفيديو بعد ثانيتين. الجودة بتتطبق بهدوء عند الفتح، وبإعادة تحميل فقط لما الطالب يختارها بنفسه
      let saved = null; try { saved = localStorage.getItem("pv_quality"); } catch (_) {}
      if (saved === null || pvQuality === 0) return;
      const emb = pvPlayerInstance && pvPlayerInstance.embed; if (!emb) return;
      let tries = 0;
      const iv = setInterval(() => {
        if (++tries > 30 || !pvPlayerInstance || pvPlayerInstance.embed !== emb) { clearInterval(iv); return; }
        let st = -1; try { st = emb.getPlayerState(); } catch (_) { clearInterval(iv); return; }
        if (st !== 1) return;
        clearInterval(iv);
        setTimeout(() => {
          try {
            if (!pvPlayerInstance || pvPlayerInstance.embed !== emb) return;
            const want = pvPickLevel(emb, PV_YT_Q[pvQuality]);
            if (want !== "default" && emb.getPlaybackQuality() !== want) pvReloadWithQuality(emb, want);
          } catch (_) {}
        }, 2500);
      }, 500);
    }
    // لو Plyr لم يرسم عنصر "الجودة" داخل قائمة الإعدادات (يختلف حسب النسخة/المزوّد) نضيف زر جودة بجوار الترس كاحتياطي
    function pvEnsureQualityMenu() { return; /* زرار HD اتشال */
      const box = document.getElementById("pvVideoBox"); if (!box || !pvPlayerInstance) return;
      if (box.querySelector('[data-plyr-settings-type="quality"]') || box.querySelector(".pv-q")) return;
      const bar = box.querySelector(".plyr__controls"); if (!bar) return;
      const wrap = document.createElement("div"); wrap.className = "pv-q";
      wrap.innerHTML = `<button type="button" class="plyr__control" title="Video Quality" aria-label="Video Quality">HD</button><div class="pv-q-menu" hidden>${PV_QUALITIES.map((q) => `<button type="button" data-q="${q}" class="${q === pvQuality ? "on" : ""}">${q ? q + "p" : "Auto"}</button>`).join("")}</div>`;
      const menu = wrap.querySelector(".pv-q-menu");
      wrap.querySelector(".plyr__control").onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; };
      menu.onclick = (e) => { const b = e.target.closest("button[data-q]"); if (b) { pvApplyQuality(b.dataset.q); menu.hidden = true; } };
      document.addEventListener("click", () => { menu.hidden = true; });
      const settings = bar.querySelector(".plyr__menu"); settings ? bar.insertBefore(wrap, settings) : bar.appendChild(wrap);
    }

    // التشغيل بعد قراءة الصفحة (DOMContentLoaded) وليس بعد تحميل كل الصور والملفات الخارجية (window.onload)
    // عشان أي صورة/ملف بطيء ما يعلّق المنصة على الطالب.
    let __booted = false;
    function __bootPlatform() {
      if (__booted) return; __booted = true;
      [warmUpServices, initFooter, initLectures, checkAuth, initVerseBanner, initSalatReminder, initPrayerSystem].forEach((fn) => {
        try { fn(); } catch (e) { console.error(fn.name, e); }
      });
      try { if (localStorage.getItem(LECTURES_CACHE_KEY)) window.__skelOff && window.__skelOff(); } catch (_) {}
      // تسخين السيرفر بفاصل عشوائي بسيط عشان الطلبات ما تيجي كلها في نفس اللحظة
      setInterval(() => { if (!document.hidden) setTimeout(warmUpServices, Math.random() * 20000); }, 300000);
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", __bootPlatform); else __bootPlatform();
    window.addEventListener("load", __bootPlatform); // احتياطي فقط
  