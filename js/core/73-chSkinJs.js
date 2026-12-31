
(function () {
  var NAME = "منصة الشافعي الصغير", view = "home";
  var x = document.createElement("button"); x.id = "zbClose"; x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "إغلاق الشات"); x.onclick = closeChat; document.body.appendChild(x);
  function btn(cls, text, fn) { var b = chatEl("button", cls, text); b.type = "button"; b.onclick = fn; return b; }
  function card(title) { var c = chatEl("div", "zb-card"); if (title) c.appendChild(chatEl("h4", "", title)); return c; }
  function row(text, fn) { return btn("zb-row", text, fn); }
  function faqCard(title, list) {
    var c = card(title);
    list.forEach(function (f) { var d = chatEl("details", "zb-row"); d.appendChild(chatEl("summary", "", f[0])); d.appendChild(chatEl("div", "", f[1])); c.appendChild(d); });
    return c;
  }
  function go(v, dept) { view = v; if (dept) chatDept = dept; chatFaq = false; chatLastSig = ""; renderChat(); }
  function skin() {
    var p = document.getElementById("chatPanel"); if (!p) return;
    var page = p.querySelector(".zb-page"), nav = p.querySelector(".zb-nav");
    if (!page) {
      page = chatEl("div", "zb-page"); p.appendChild(page);
      nav = chatEl("div", "zb-nav"); p.appendChild(nav);
    }
    p.dataset.v = view;
    var tabs = document.getElementById("chTabs");
    if (tabs.lastChild) tabs.lastChild.remove(); // تاب الأسئلة اتنقل لقاعدة المعرفة
    tabs.style.setProperty("display", chatTok() ? "flex" : "none", "important");
    var head = p.querySelector(".ch-head"); head.textContent = "";
    if (view === "chat") {
      head.appendChild(btn("zb-back", "›", function () { go("home"); }));
      head.appendChild(chatEl("span", "zb-av", "🤖"));
      var t = chatEl("div"); t.appendChild(chatEl("b", "", "مساعد الشافعي")); t.appendChild(chatEl("small", "", NAME)); head.appendChild(t);
    } else head.appendChild(chatEl("b", "", view === "list" ? "محادثة" : "قاعدة المعرفة"));
    var open = page.querySelectorAll("details[open]").length;
    if (page.dataset.v !== view || !open) {
      page.dataset.v = view; page.textContent = "";
      if (view === "home") {
        var h = chatEl("div", "zb-hero"); h.appendChild(chatEl("b", "", NAME)); h.appendChild(chatEl("div", "", "نرد عليك في أقرب وقت")); page.appendChild(h);
        var c = card(); c.appendChild(row("💬  دردش معنا الآن", function () { go("chat"); })); page.appendChild(c);
        page.appendChild(faqCard("مقالات", CHAT_FAQ.slice(0, 1)));
      } else if (view === "list") {
        CHAT_DEPTS.forEach(function (d) {
          var m = chatMsgs.filter(function (i) { return i.dept === d[0]; }).pop();
          if (m) page.appendChild(row("🤖  " + d[1] + " — " + String(m.text || "مرفق").slice(0, 40), function () { go("chat", d[0]); }));
        });
        page.appendChild(btn("zb-new", "💬 محادثة جديدة", function () { go("chat"); }));
      } else if (view === "kb") page.appendChild(faqCard("أسئلة متكررة", CHAT_FAQ));
    }
    nav.textContent = "";
    [["home", "🏠", "الصفحة الرئيسية"], ["list", "💬", "محادثة"], ["kb", "📄", "قاعدة المعرفة"]].forEach(function (n) {
      var b = btn(view === n[0] ? "on" : "", "", function () { go(n[0]); });
      b.appendChild(chatEl("span", "", n[1])); b.appendChild(document.createTextNode(n[2])); nav.appendChild(b);
    });
  }
  var baseRender = window.renderChat, baseOpen = window.openChat;
  window.renderChat = function () {
    var seen = chatOpen; if (view !== "chat") chatOpen = false; // الرسائل ما تتعلّمش مقروءة وهي مش ظاهرة
    try { baseRender(); } finally { chatOpen = seen; }
    skin();
  };
  window.openChat = function () { view = "home"; baseOpen(); };
})();
