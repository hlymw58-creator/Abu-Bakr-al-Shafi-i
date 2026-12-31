
// ===== شات الطالب مع الشيخ / الدعم الفني / الدعم العلمي (يوصل تيليجرام والرد يرجع هنا) =====
const CHAT_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxzDIUk3j5UerYnlUuCLqnXe1qW06u38M2O-qfBAUomOSzMbXErjBmURn15Wv3MB7rP/exec"; // ← ضع هنا رابط Chat.gs (ينتهي بـ /exec)
const CHAT_DEPTS = [["sheikh", "استفسار علمي (الشيخ)"], ["tech", "مشكلة تقنية (الدعم الفني)"]];
const chatDeptName = (d) => (CHAT_DEPTS.find((x) => x[0] === d) || [0, "الدعم"])[1];
let chatOpen = false, chatDept = "sheikh", chatMsgs = [], chatAfter = 0, chatPolling = false, chatLoopOn = false, chatSeen = {}, chatAuthErr = "", chatAuthBusy = false;
let chatGuest = null, chatStep = {}, chatFaq = false;
try { chatGuest = JSON.parse(localStorage.getItem("shafeei_chat_guest") || "null"); } catch (_) {}
const chatPh = () => normalizePhone((chatGuest && chatGuest.phone) || "");
const chatWho = () => ({ studentPhone: chatPh(), gid: chatGuest ? chatGuest.gid : "", profile: chatGuest });
const chatTokKey = () => "shafeei_chat_g_tok_" + chatPh();
const chatSeenKey = () => "shafeei_chat_seen_" + chatPh();
function chatTok() { try { return localStorage.getItem(chatTokKey()) || ""; } catch (_) { return ""; } }
function chatSetTok(t) { try { t ? localStorage.setItem(chatTokKey(), t) : localStorage.removeItem(chatTokKey()); } catch (_) {} }
function chatLoadSeen() { try { chatSeen = JSON.parse(localStorage.getItem(chatSeenKey()) || "{}") || {}; } catch (_) { chatSeen = {}; } }
function chatSaveSeen() { try { localStorage.setItem(chatSeenKey(), JSON.stringify(chatSeen)); } catch (_) {} }
const chatUnread = (d) => chatMsgs.filter((m) => m.dir === "out" && (!d || m.dept === d) && m.t > (chatSeen[m.dept] || 0)).length;

function chatEl(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
/* ===== وسائط الشات: فويس / صور / PDF ===== */
const CHAT_MAX_FILE = 7 * 1024 * 1024, CHAT_MAX_REC = 300, CHAT_MAX_IMG = 1600;
let chatAtt = null, chatRec = null, chatLastSig = "";
const chatNodes = {}, chatMediaUrl = {}, chatMediaBusy = {};
const chatFmtSize = (n) => n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
const chatFmtDur = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
function chatToast(t) { try { showNotifToast(t, "system"); } catch (_) { alert(t); } }
function chatB64(blob) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(",")[1] || ""); fr.onerror = () => rej(fr.error); fr.readAsDataURL(blob); }); }
function chatSafeMime(type, mime) {
  mime = String(mime || "").toLowerCase().split(";")[0];
  if (type === "voice") return /^audio\//.test(mime) ? mime : "audio/ogg";
  if (type === "photo") return /^image\/(jpeg|png|webp)$/.test(mime) ? mime : "image/jpeg";
  return "application/pdf";
}
function chatDownload(url, name) { const a = document.createElement("a"); a.href = url; a.download = name || "file"; document.body.appendChild(a); a.click(); a.remove(); }

// ---- اختيار ملف (صورة تتضغط تلقائياً / PDF) ----
async function chatCompressImage(file) {
  let bmp;
  try { bmp = await createImageBitmap(file); }
  catch (_) {
    bmp = await new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("bad")); }; im.src = u; });
  }
  const w0 = bmp.width || bmp.naturalWidth, h0 = bmp.height || bmp.naturalHeight;
  let scale = Math.min(1, CHAT_MAX_IMG / Math.max(w0, h0)), q = 0.82, blob = null;
  for (let i = 0; i < 4; i++) {
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w0 * scale)); c.height = Math.max(1, Math.round(h0 * scale));
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    blob = await new Promise((res) => c.toBlob(res, "image/jpeg", q));
    if (blob && blob.size <= CHAT_MAX_FILE) return blob;
    scale *= 0.75; q = Math.max(0.6, q - 0.08);
  }
  throw new Error("big");
}
function chatPickFile() { const i = document.getElementById("chFile"); if (i) { i.value = ""; i.click(); } }
async function chatOnFile(file) {
  if (!file) return;
  chatClearAtt();
  try {
    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
      if (file.size > CHAT_MAX_FILE) { chatToast("ملف الـ PDF كبير — الحد الأقصى 7MB"); return; }
      chatSetAtt({ type: "document", blob: new Blob([file], { type: "application/pdf" }), name: file.name || "file.pdf", mime: "application/pdf" });
    } else if (/^image\//.test(file.type)) {
      chatSetAtt({ type: "photo", blob: await chatCompressImage(file), name: "photo.jpg", mime: "image/jpeg" });
    } else chatToast("المسموح صور أو PDF بس");
  } catch (_) { chatToast("تعذر قراءة الملف، جرّب ملف تاني"); }
}
function chatSetAtt(a) { a.url = URL.createObjectURL(a.blob); chatAtt = a; chatPrevRender(); }
function chatClearAtt() { if (chatAtt) { try { URL.revokeObjectURL(chatAtt.url); } catch (_) {} chatAtt = null; } chatPrevRender(); }

// ---- تسجيل الصوت ----
async function chatRecStart() {
  if (chatRec || chatAtt) return;
  if (!navigator.mediaDevices || !window.MediaRecorder) { chatToast("المتصفح ده مش بيدعم تسجيل الصوت"); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (_) { chatToast("اسمح للمتصفح باستخدام الميكروفون الأول"); return; }
  const mt = ["audio/ogg;codecs=opus", "audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch (_) { return false; } }) || "";
  let mr;
  try { mr = mt ? new MediaRecorder(stream, { mimeType: mt }) : new MediaRecorder(stream); } catch (_) { stream.getTracks().forEach((t) => t.stop()); chatToast("تعذر بدء التسجيل"); return; }
  const r = { mr: mr, chunks: [], t0: Date.now(), cancel: false, timer: null };
  mr.ondataavailable = (e) => { if (e.data && e.data.size) r.chunks.push(e.data); };
  mr.onstop = () => {
    clearInterval(r.timer); stream.getTracks().forEach((t) => t.stop());
    if (chatRec === r) chatRec = null;
    const dur = (Date.now() - r.t0) / 1000;
    if (!r.cancel) {
      if (dur < 0.7 || !r.chunks.length) chatToast("التسجيل قصير أوي");
      else {
        const base = String(mr.mimeType || mt || "audio/webm").split(";")[0], blob = new Blob(r.chunks, { type: base });
        if (blob.size > CHAT_MAX_FILE) chatToast("التسجيل كبير أوي");
        else chatSetAtt({ type: "voice", blob: blob, name: "voice." + (/ogg/.test(base) ? "ogg" : /mp4/.test(base) ? "m4a" : "webm"), mime: base, dur: Math.round(dur) });
      }
    }
    chatPrevRender();
  };
  chatRec = r; mr.start(250);
  r.timer = setInterval(() => { const s = (Date.now() - r.t0) / 1000, el = document.getElementById("chRecT"); if (el) el.textContent = chatFmtDur(s); if (s >= CHAT_MAX_REC) chatRecStop(); }, 250);
  chatPrevRender();
}
function chatRecStop() { if (chatRec && chatRec.mr.state !== "inactive") chatRec.mr.stop(); }
function chatRecCancel() { const r = chatRec; if (!r) return; r.cancel = true; chatRec = null; try { if (r.mr.state !== "inactive") r.mr.stop(); } catch (_) {} chatPrevRender(); }

// ---- شريط المعاينة قبل الإرسال ----
function chatPrevRender() {
  const box = document.getElementById("chPrev"); if (!box) return;
  box.textContent = "";
  const busy = !!(chatRec || chatAtt);
  ["chMic", "chAttach"].forEach((id) => { const b = document.getElementById(id); if (b) b.disabled = busy; });
  const sb = document.getElementById("chSend"); if (sb) sb.disabled = !!chatRec;
  if (!busy) { box.style.display = "none"; return; }
  box.style.display = "flex";
  const x = chatEl("button", "ch-x2", "✕"); x.type = "button"; x.setAttribute("aria-label", "إلغاء");
  if (chatRec) {
    box.appendChild(chatEl("span", "ch-recdot", "●"));
    const t = chatEl("b", "", chatFmtDur((Date.now() - chatRec.t0) / 1000)); t.id = "chRecT"; box.appendChild(t);
    const l = chatEl("span", "", "بيسجّل…"); l.style.flex = "1"; box.appendChild(l);
    const st = chatEl("button", "ch-stop", "⏹ إيقاف"); st.type = "button"; st.onclick = chatRecStop;
    x.onclick = chatRecCancel; box.appendChild(st); box.appendChild(x);
    return;
  }
  const a = chatAtt;
  if (a.type === "voice") { const au = document.createElement("audio"); au.controls = true; au.src = a.url; au.className = "ch-prev-au"; box.appendChild(au); }
  else {
    if (a.type === "photo") { const im = chatEl("img", "ch-prev-img"); im.src = a.url; im.alt = ""; box.appendChild(im); } else box.appendChild(chatEl("span", "", "📄"));
    const inf = chatEl("div", "ch-pinfo"); inf.appendChild(chatEl("b", "", a.name)); inf.appendChild(chatEl("span", "", chatFmtSize(a.blob.size))); box.appendChild(inf);
  }
  x.onclick = chatClearAtt; box.appendChild(x);
}

// ---- جلب مرفق من السيرفر (بروكسي) ----
async function chatFetchMedia(m) {
  const key = m.cid || m.id;
  if (m.localUrl) return m.localUrl;
  if (chatMediaUrl[key]) return chatMediaUrl[key];
  if (chatMediaBusy[key]) return chatMediaBusy[key];
  chatMediaBusy[key] = (async () => {
    const r = await callScript(CHAT_SCRIPT_URL, { action: "chatMedia", ...chatWho(), token: chatTok(), id: m.id });
    if (r.type !== "ok" || !r.data.data) throw new Error(r.type === "fail" ? (r.message || "تعذر تحميل الملف") : "مفيش اتصال");
    const bin = atob(r.data.data), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return (chatMediaUrl[key] = URL.createObjectURL(new Blob([u8], { type: chatSafeMime(m.type, r.data.mime) })));
  })();
  try { return await chatMediaBusy[key]; } finally { delete chatMediaBusy[key]; }
}

// ---- عناصر عرض الرسائل ----
function chatVoiceNode(m) {
  const w = chatEl("div", "ch-media ch-voice");
  const mk = (url, autoplay) => {
    w.textContent = "";
    const au = document.createElement("audio"); au.controls = true; au.preload = "metadata"; au.src = url;
    au.onerror = () => { w.textContent = ""; const a = chatEl("a", "ch-dl", "⬇ تحميل التسجيل"); a.href = url; a.download = m.name || "voice"; w.appendChild(a); };
    w.appendChild(au);
    if (autoplay) { const p = au.play(); if (p && p.catch) p.catch(() => {}); }
  };
  if (m.localUrl) { mk(m.localUrl, false); return w; }
  const b = chatEl("button", "ch-vplay", "▶  رسالة صوتية" + (m.dur ? " • " + chatFmtDur(m.dur) : "")); b.type = "button";
  b.onclick = async () => {
    b.disabled = true; b.textContent = "⏳ جاري التحميل…";
    try { mk(await chatFetchMedia(m), true); } catch (e) { b.disabled = false; b.textContent = "⚠ " + (e.message || "تعذر التحميل") + " — اضغط للمحاولة"; }
  };
  w.appendChild(b); return w;
}
function chatImgNode(m) {
  const w = chatEl("div", "ch-media ch-photo");
  const im = chatEl("img", "ch-img"); im.alt = "صورة"; im.onclick = () => { if (im.src) chatLightbox(im.src, m.name); };
  if (m.localUrl) { im.src = m.localUrl; w.appendChild(im); return w; }
  const ph = chatEl("div", "ch-ph", "⏳ جاري تحميل الصورة…"); im.style.display = "none"; w.appendChild(ph); w.appendChild(im);
  const load = () => {
    ph.textContent = "⏳ جاري تحميل الصورة…"; ph.onclick = null;
    chatFetchMedia(m).then((u) => { im.onload = () => { ph.remove(); im.style.display = ""; }; im.src = u; })
      .catch((e) => { ph.textContent = "⚠ " + (e.message || "تعذر التحميل") + " — اضغط للمحاولة"; ph.onclick = load; });
  };
  load(); return w;
}
function chatPdfNode(m) {
  const w = chatEl("div", "ch-media ch-pdf");
  w.appendChild(chatEl("div", "ch-pdf-ic", "📄"));
  const inf = chatEl("div", "ch-pdf-info"); inf.appendChild(chatEl("b", "", m.name || "file.pdf")); inf.appendChild(chatEl("span", "", "PDF" + (m.size ? " • " + chatFmtSize(m.size) : "")));
  const acts = chatEl("div", "ch-pdf-acts"), v = chatEl("button", "", "عرض"), d = chatEl("button", "", "تحميل");
  v.type = d.type = "button";
  const run = async (btn, view) => {
    const old = btn.textContent; btn.disabled = true; btn.textContent = "⏳";
    const win = view ? window.open("about:blank", "_blank") : null;
    try {
      const u = await chatFetchMedia(m);
      if (view && win) win.location.href = u; else chatDownload(u, m.name || "file.pdf");
    } catch (e) { if (win) win.close(); chatToast(e.message || "تعذر تحميل الملف"); }
    btn.disabled = false; btn.textContent = old;
  };
  v.onclick = () => run(v, true); d.onclick = () => run(d, false);
  acts.appendChild(v); acts.appendChild(d); w.appendChild(inf); w.appendChild(acts); return w;
}
function chatMediaNode(m) {
  const key = m.type + ":" + (m.cid || m.id);
  if (!chatNodes[key]) chatNodes[key] = m.type === "voice" ? chatVoiceNode(m) : m.type === "photo" ? chatImgNode(m) : chatPdfNode(m);
  return chatNodes[key];
}
function chatLightbox(src, name) {
  let lb = document.getElementById("chLb");
  if (!lb) {
    lb = chatEl("div"); lb.id = "chLb";
    const im = chatEl("img"); im.id = "chLbImg"; const x = chatEl("button", "chlb-x", "✕"); x.type = "button";
    const dl = chatEl("a", "chlb-dl", "⬇ حفظ الصورة"); dl.id = "chLbDl";
    lb.appendChild(im); lb.appendChild(x); lb.appendChild(dl);
    lb.onclick = (e) => { if (e.target !== im && e.target !== dl) lb.classList.remove("on"); };
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") lb.classList.remove("on"); });
    document.body.appendChild(lb);
  }
  document.getElementById("chLbImg").src = src;
  const dl2 = document.getElementById("chLbDl"); dl2.href = src; dl2.download = name || "photo.jpg";
  lb.classList.add("on");
}

function buildChat() {
  if (document.getElementById("chatPanel")) return;
  const p = chatEl("div"); p.id = "chatPanel"; p.hidden = true; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "التواصل مع الشيخ والدعم");
  const head = chatEl("div", "ch-head"); head.appendChild(chatEl("b", "", "✉️ تواصل معنا"));
  const x = chatEl("button", "ch-x", "✕"); x.type = "button"; x.setAttribute("aria-label", "إغلاق"); x.onclick = closeChat; head.appendChild(x);
  const tabs = chatEl("div", "ch-tabs"); tabs.id = "chTabs";
  const msgs = chatEl("div", "ch-msgs"); msgs.id = "chMsgs";
  const prev = chatEl("div", "ch-prev"); prev.id = "chPrev";
  const foot = chatEl("div", "ch-foot"); foot.id = "chFoot";
  const at = chatEl("button", "ch-ic", "📎"); at.type = "button"; at.id = "chAttach"; at.title = "إرفاق صورة أو PDF"; at.setAttribute("aria-label", "إرفاق ملف"); at.onclick = chatPickFile;
  const fi = document.createElement("input"); fi.type = "file"; fi.id = "chFile"; fi.accept = "image/*,application/pdf"; fi.hidden = true; fi.onchange = () => chatOnFile(fi.files && fi.files[0]);
  const ta = chatEl("textarea"); ta.id = "chInput"; ta.rows = 1; ta.maxLength = 1000; ta.placeholder = "اكتب رسالتك…";
  ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 110) + "px"; });
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer:fine)").matches) { e.preventDefault(); chatSend(); } });
  const mic = chatEl("button", "ch-ic", "🎤"); mic.type = "button"; mic.id = "chMic"; mic.title = "تسجيل رسالة صوتية"; mic.setAttribute("aria-label", "تسجيل صوتي"); mic.onclick = chatRecStart;
  const sb = chatEl("button", "ch-send", "إرسال"); sb.type = "button"; sb.id = "chSend"; sb.onclick = () => chatSend();
  foot.appendChild(at); foot.appendChild(ta); foot.appendChild(mic); foot.appendChild(sb); foot.appendChild(fi);
  const auth = chatEl("div", "ch-auth"); auth.id = "chAuth"; auth.style.display = "none";
  p.appendChild(head); p.appendChild(tabs); p.appendChild(msgs); p.appendChild(prev); p.appendChild(foot); p.appendChild(auth);
  document.body.appendChild(p);
  chatPrevRender();
}
function openChat() {
  buildChat(); chatSync(); chatLoadSeen();
  document.getElementById("chatPanel").hidden = false; chatOpen = true; document.body.classList.add("chat-open");
  renderChat();
  if (chatTok()) chatPollNow(); else if (chatGuest) chatDoAuth();
  startChatLoop();
  setTimeout(() => { const i = document.getElementById("chInput"); if (i && window.matchMedia("(pointer:fine)").matches) i.focus(); }, 80);
}
function closeChat() { chatRecCancel(); chatOpen = false; document.body.classList.remove("chat-open"); const p = document.getElementById("chatPanel"); if (p) p.hidden = true; }

function renderChat() {
  const p = document.getElementById("chatPanel"); if (!p) return;
  // التابات
  const tabs = document.getElementById("chTabs"); tabs.textContent = "";
  CHAT_DEPTS.forEach((d) => {
    const b = chatEl("button", "ch-tab" + (d[0] === chatDept ? " on" : ""), d[1]); b.type = "button";
    const u = chatUnread(d[0]); if (u && d[0] !== chatDept) b.appendChild(chatEl("i", "", String(u)));
    b.onclick = () => { chatDept = d[0]; chatFaq = false; renderChat(); }; tabs.appendChild(b);
  });
  const fq = chatEl("button", "ch-tab" + (chatFaq ? " on" : ""), "أسئلة شائعة"); fq.type = "button"; fq.onclick = () => { chatFaq = true; renderChat(); }; tabs.appendChild(fq);
  // الرسائل — بنعيد البناء بس لو فيه تغيير فعلي (عشان مشغّل الصوت ما يتقطعش كل 5 ثواني)
  const box = document.getElementById("chMsgs");
  const list = chatMsgs.filter((m) => m.dept === chatDept).sort((a, b) => a.t - b.t);
  const sig = chatDept + "|" + (CHAT_SCRIPT_URL ? 1 : 0) + "|" + list.map((m) => [m.id, m.t, m.pending ? 1 : 0, m.failed ? 1 : 0, m.err || ""].join(":")).join(",");
  if (sig !== chatLastSig) {
  chatLastSig = sig;
  const nearEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  box.textContent = "";
  if (!CHAT_SCRIPT_URL) box.appendChild(chatEl("div", "ch-empty", "الشات هيتفعّل قريباً إن شاء الله 🌿"));
  else if (!list.length) box.appendChild(chatEl("div", "ch-empty", "اكتب رسالتك وهتوصل لـ" + chatDeptName(chatDept) + " على طول، وردّه هيظهر لك هنا في المحادثة 💬"));
  list.forEach((m) => {
    const b = chatEl("div", "ch-b " + (m.dir === "out" ? "st" : "me"));
    if (m.dir === "out") b.appendChild(chatEl("div", "ch-who", m.staff || chatDeptName(m.dept)));
    if (m.type && m.type !== "text") b.appendChild(chatMediaNode(m));
    if (m.text || !m.type || m.type === "text") b.appendChild(chatEl("span", "", m.text));
    const meta = chatEl("small", "", new Date(m.t).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) + (m.pending ? " • ⏳ جاري الإرسال" : m.dir === "in" && !m.failed ? " • ✓" : ""));
    b.appendChild(meta);
    if (m.failed) { const r = chatEl("button", "ch-retry", "⚠ " + (m.err || "لم تُرسل") + " — إعادة المحاولة"); r.type = "button"; r.onclick = () => chatRetry(m.id); b.appendChild(chatEl("br")); b.appendChild(r); }
    box.appendChild(b);
  });
  if (nearEnd || list.some((m) => m.pending)) box.scrollTop = box.scrollHeight;
  }
  const auth = document.getElementById("chAuth"), foot = document.getElementById("chFoot"), needAuth = !chatTok();
  foot.style.display = needAuth || chatFaq ? "none" : "flex";
  auth.style.display = needAuth && !chatFaq ? "block" : "none";
  if (chatFaq) {
    box.textContent = ""; chatLastSig = "";
    CHAT_FAQ.forEach((f) => { const q = chatEl("details", "ch-b st"); q.appendChild(chatEl("summary", "", f[0])); q.appendChild(chatEl("div", "", f[1])); box.appendChild(q); });
    chatBadge(); return;
  }
  if (needAuth) { chatLastSig = ""; chatIntro(box, auth); return; }
  auth.textContent = "";
  if (chatGuest && !box.querySelector(".ch-me-card")) {
    const card = chatEl("div", "ch-b st ch-me-card", "بياناتك:\n" + chatGuest.name + "\n" + chatGuest.phone + "\n" + (chatGuest.grade || "—") + "\n" + chatGuest.course);
    card.style.whiteSpace = "pre-line";
    const ed = chatEl("button", "ch-retry", "مش أنا / تعديل"); ed.type = "button"; ed.onclick = () => { chatReset(); renderChat(); };
    card.appendChild(chatEl("br")); card.appendChild(ed); box.insertBefore(card, box.firstChild);
  }
  // اعتبر رسائل التاب الحالي مقروءة لو الشات مفتوح
  if (chatOpen && chatUnread(chatDept)) { chatSeen[chatDept] = Date.now() + 1; chatSaveSeen(); }
  chatBadge();
}
function chatBadge() {
  const n = chatUnread();
  document.querySelectorAll('#sideNav .sb-item[data-k="chat"]').forEach((b) => {
    let e = b.querySelector(".chat-badge");
    if (n) { if (!e) { e = chatEl("span", "chat-badge"); b.appendChild(e); } e.textContent = String(n); } else if (e) e.remove();
  });
}

async function chatDoAuth() {
  if (chatAuthBusy || !chatGuest) return;
  chatAuthBusy = true; chatAuthErr = ""; renderChat();
  const r = await callScript(CHAT_SCRIPT_URL, Object.assign({ action: "chatAuth" }, chatWho()));
  chatAuthBusy = false;
  if (r.type === "ok" && r.data.token) { chatSetTok(r.data.token); chatAfter = 0; chatLoadSeen(); renderChat(); chatPollNow(); }
  else { chatAuthErr = r.type === "fail" ? (r.message || "تعذر فتح المحادثة") : "مفيش اتصال، جرّب تاني"; renderChat(); }
}
/* ---------- أسئلة التعريف (من غير كلمة سر) ---------- */
const CHAT_FAQ = [
  ["إزاي أشترك في كورس الترم الأول؟", "محتاج كود تفعيل. ابعتلنا في الدعم الفني وهنساعدك."],
  ["إزاي أشترك في المراجعة النهائية؟", "اشتراكها مجاني من صفحة الكورسات بعد ما تعمل حساب."],
  ["نسيت كلمة سر المنصة", "من صفحة تسجيل الدخول اضغط «نسيت كلمة السر» واسترجعها بالإيميل."]
];
function chatSaveGuest(d) {
  let gid = "";
  crypto.getRandomValues(new Uint8Array(32)).forEach((x) => { gid += (x % 36).toString(36); });
  chatGuest = { name: d.name, phone: d.phone, grade: d.grade, course: d.course, gid: gid };
  try { localStorage.setItem("shafeei_chat_guest", JSON.stringify(chatGuest)); } catch (_) {}
  chatSetTok(""); chatDoAuth();
}
function chatReset() {
  chatSetTok(""); chatGuest = null; chatStep = {}; chatMsgs = []; chatAfter = 0; chatLastSig = ""; chatAuthErr = "";
  try { localStorage.removeItem("shafeei_chat_guest"); } catch (_) {}
}
function chatSync() {   // طالب مسجّل دخول: بياناته من المنصة من غير أسئلة
  const u = currentStudent;
  if (!u || u.isAdmin || !u.phone || !u.name) return;
  if (chatGuest && chatPh() === normalizePhone(u.phone)) return;
  chatReset();
  const mine = COURSES.filter((x) => { try { return x.isActive(u); } catch (_) { return false; } }).map((x) => x.title);
  chatSaveGuest({ name: u.name, phone: normalizePhone(u.phone), grade: u.grade ? gradeLabel(u.grade) : "", course: mine.join("، ") || "غير مشترك" });
}
function chatIntro(box, auth) {
  const d = chatStep, say = (t, me) => box.appendChild(chatEl("div", "ch-b " + (me ? "me" : "st"), t));
  const chips = (list, pick) => list.forEach((x) => {
    const b = chatEl("button", "ch-send", x[1]); b.type = "button"; b.style.cssText = "width:100%;margin-top:6px";
    b.onclick = () => { pick(x); renderChat(); }; auth.appendChild(b);
  });
  box.textContent = ""; auth.textContent = "";
  say("أهلاً بيك في منصة الشافعي الصغير 🌿\nعرّفنا بنفسك علشان نساعدك.");
  if (chatGuest) {   // البيانات اتكتبت ومستنيين الاتصال
    say(chatAuthBusy ? "ثانية واحدة…" : chatAuthErr || "اضغط للمتابعة");
    if (!chatAuthBusy) chips([["go", "إعادة المحاولة"]], () => chatDoAuth());
    return;
  }
  say("اكتب اسمك ثلاثي.");
  if (d.name) { say(d.name, 1); say("اكتب رقم موبايلك."); }
  if (d.phone) { say(d.phone, 1); say("إنت في سنة كام؟"); }
  if (d.gid) { say(d.grade, 1); say("مشترك في إيه؟"); }
  if (d.err) say(d.err);
  if (!d.phone) {
    const inp = chatEl("input"); inp.id = "chPw"; inp.type = "text"; inp.maxLength = 80;
    inp.placeholder = d.name ? "01xxxxxxxxx" : "الاسم ثلاثي"; inp.inputMode = d.name ? "tel" : "text";
    const next = () => {
      const v = inp.value.trim(); d.err = "";
      if (!d.name) { if (v.split(/\s+/).length < 3) d.err = "محتاج الاسم ثلاثي لو سمحت."; else d.name = v; }
      else { const p = normalizePhone(v); if (!/^01[0125]\d{8}$/.test(p)) d.err = "الرقم لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015."; else d.phone = p; }
      renderChat(); const n = document.getElementById("chPw"); if (n) n.focus();
    };
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); next(); } });
    const go = chatEl("button", "ch-send", "التالي"); go.type = "button"; go.style.width = "100%"; go.onclick = next;
    auth.appendChild(inp); auth.appendChild(go);
  } else if (!d.gid) chips(["1", "2", "3"].map((g) => [g, gradeLabel(g)]), (x) => { d.gid = x[0]; d.grade = x[1]; });
  else {
    const ids = gradeCourseIds(d.gid);
    chips(COURSES.filter((x) => ids.indexOf(x.id) >= 0).map((x) => [x.id, x.title]).concat([["", "لسه مش مشترك"]]), (x) => chatSaveGuest({ name: d.name, phone: d.phone, grade: d.grade, course: x[1] }));
  }
  box.scrollTop = box.scrollHeight;
}
async function chatSend(retryCid) {
  const ta = document.getElementById("chInput"); if (!ta || !CHAT_SCRIPT_URL || !chatTok() || chatRec) return;
  let m;
  if (retryCid) { m = chatMsgs.find((x) => x.id === retryCid); if (!m) return; m.failed = false; m.pending = true; }
  else {
    const text = ta.value.trim().slice(0, chatAtt ? 300 : 1000);
    if (!text && !chatAtt) return;
    const cid = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    if (chatAtt) {
      const a = chatAtt; chatAtt = null;   // الـ URL بيفضل شغال لعرض الرسالة محلياً
      m = { id: cid, cid: cid, t: Date.now(), dept: chatDept, dir: "in", text: text, type: a.type, name: a.name, mime: a.mime, size: a.blob.size, dur: a.dur || 0, blob: a.blob, localUrl: a.url, pending: true };
    } else m = { id: cid, cid: cid, t: Date.now(), dept: chatDept, dir: "in", text: text, type: "text", pending: true };
    chatMsgs.push(m); ta.value = ""; ta.style.height = "auto"; chatPrevRender();
  }
  renderChat();
  const payload = { action: "chatSend", ...chatWho(), token: chatTok(), dept: m.dept, text: m.text, cid: m.cid, msgType: m.type || "text" };
  if (payload.msgType !== "text") {
    try {
      if (!m.blob) throw new Error("no blob");
      payload.file = { name: m.name, mime: m.mime, data: await chatB64(m.blob) }; payload.dur = m.dur || 0;
    } catch (_) { m.pending = false; m.failed = true; m.err = "تعذر قراءة الملف"; renderChat(); return; }
  }
  const r = await callScript(CHAT_SCRIPT_URL, payload);
  m.pending = false;
  if (r.type === "ok") { if (r.data.id) m.id = r.data.id; if (r.data.t) m.t = r.data.t; m.failed = false; m.blob = null; }
  else {
    m.failed = true;
    if (r.type === "fail" && r.data && r.data.code === "NOAUTH") { chatSetTok(""); m.err = "فعّل الشات الأول"; }
    else m.err = r.type === "fail" ? (r.message || "لم تُرسل") : "مفيش اتصال";
  }
  renderChat();
}
const chatRetry = (id) => chatSend(id);

async function chatPollNow() {
  if (chatPolling || !CHAT_SCRIPT_URL || !chatPh() || !chatTok()) return;
  chatPolling = true;
  const r = await callScript(CHAT_SCRIPT_URL, { action: "chatPoll", ...chatWho(), token: chatTok(), after: chatAfter });
  chatPolling = false;
  if (r.type === "ok") {
    const had = chatUnread(), incoming = r.data.messages || [];
    incoming.forEach((s) => {
      if (s.t > chatAfter) chatAfter = s.t;
      if (chatMsgs.some((x) => x.id === s.id)) return;
      const ty = s.type || "text";
      if (s.dir === "in") { const loc = chatMsgs.find((x) => x.dir === "in" && x.dept === s.dept && x.text === s.text && (x.type || "text") === ty && (x.pending || String(x.id).charAt(0) === "c")); if (loc) { loc.id = s.id; loc.t = s.t; loc.pending = false; return; } }
      chatMsgs.push({ id: s.id, t: s.t, dept: s.dept, dir: s.dir, text: s.text, staff: s.staff, type: ty, name: s.name, mime: s.mime, size: s.size, dur: s.dur });
    });
    if (!chatOpen && chatUnread() > had) { try { showNotifToast("💬 وصلك ردّ جديد في المحادثة", "system"); } catch (_) {} }
    if (incoming.length || chatOpen) renderChat(); else chatBadge();
  } else if (r.type === "fail" && r.data && r.data.code === "NOAUTH") { chatSetTok(""); if (chatOpen) renderChat(); }
}
function startChatLoop() {
  if (chatLoopOn) return; chatLoopOn = true;
  (function tick() { setTimeout(async () => { if (!document.hidden) { try { await chatPollNow(); } catch (_) {} } tick(); }, chatOpen ? 5000 : 45000); })();
}
setInterval(() => { if (!chatLoopOn && CHAT_SCRIPT_URL && chatPh() && chatTok()) { chatLoadSeen(); startChatLoop(); chatPollNow(); } }, 4000);
