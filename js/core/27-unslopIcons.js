
/* يحوّل الإيموجي (في الصفحة والمحتوى اللي بيتولّد بعد كده) لأيقونات خطية بلون النص.
   الإيموجي الزخرفي (✨🎉🚀👋...) بيتشال. لا يلمس السكريبتات ولا الحقول ولا ✓ ★ ← → */
(function () {
  "use strict";
  var M = {"✅": "check", "✔": "check", "❌": "x-circle", "✕": "x", "✖": "x", "🚫": "ban", "⛔": "ban", "🔒": "lock", "🔐": "lock", "🔑": "key", "🎧": "headset", "🛠": "settings", "🧰": "settings", "⚙": "settings", "💬": "message", "📞": "phone", "📱": "phone", "📲": "phone", "✉": "mail", "📭": "mail", "👤": "user", "👨‍💻": "user", "👥": "users", "👨‍👦": "users", "🏠": "home", "📖": "book", "📚": "book", "📜": "book", "📂": "file", "🗂": "file", "📝": "file", "📄": "file", "✏": "pen", "✍": "pen", "🎓": "cap", "🏆": "trophy", "🎯": "target", "🔥": "flame", "⭐": "star", "🌟": "star", "🔔": "bell", "🌙": "moon", "☀": "sun", "🔊": "volume", "🔇": "volume-x", "🛡": "shield", "⚠": "alert", "🚨": "alert-circle", "➕": "plus", "🗑": "trash", "🔄": "refresh", "🔁": "repeat", "🔗": "link", "📎": "paperclip", "🎤": "mic", "🎙": "mic", "🖼": "image", "📷": "image", "🗓": "calendar", "📅": "calendar", "🕒": "clock", "⏳": "clock", "⏱": "clock", "📌": "pin", "📍": "pin", "🌍": "globe", "📈": "trend", "🚦": "activity", "💧": "droplet", "🕌": "landmark", "🕋": "landmark", "⚖": "scale", "🖨": "printer", "🏁": "flag", "🛒": "cart", "🏫": "building", "🆓": "tag", "⬇": "download", "💾": "save", "👀": "eye", "📶": "wifi", "🔌": "plug", "📢": "megaphone", "📣": "megaphone", "🎬": "film", "💰": "money", "👍": "thumb", "☰": "menu", "❓": "help", "🚪": "logout", "🌱": "sprout", "🧹": "plus", "🆕": "", "✨": "", "🎉": "", "🚀": "", "👋": "", "💪": "", "🤍": "", "💚": "", "💖": "", "🙏": "", "👏": "", "👇": "", "👆": "", "🌿": "", "🎁": "", "🧠": ""};
  var SKIP = { SCRIPT:1, STYLE:1, TEXTAREA:1, INPUT:1, OPTION:1, SELECT:1, TITLE:1, NOSCRIPT:1, TEXT:1, TSPAN:1, SVG:1, CODE:1, PRE:1 };
  var keys = Object.keys(M).sort(function (a, b) { return b.length - a.length; })
    .map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });
  var RE = new RegExp("(" + keys.join("|") + ")\\uFE0F?", "g");
  var TEST = new RegExp("(" + keys.join("|") + ")");

  function fix(node) {
    var t = node.nodeValue;
    if (!t || !TEST.test(t)) return;
    var p = node.parentNode;
    if (!p || SKIP[String(p.nodeName).toUpperCase()]) return;
    if (p.closest && p.closest("[data-keep-emoji],[contenteditable='true'],.plyr,svg")) return;
    var frag = document.createDocumentFragment(), last = 0, out = "", m;
    var alone = t.replace(/\uFE0F/g, "").trim();
    RE.lastIndex = 0;
    while ((m = RE.exec(t))) {
      var key = m[1], name = M[key], before = t.slice(last, m.index), end = m.index + m[0].length;
      if (name === "" && alone === key) name = "star";      // الإيموجي الوحيد في العنصر يبقى أيقونة
      if (name === "") {
        if (t.charAt(end) === " ") end++; else if (before.slice(-1) === " ") before = before.slice(0, -1);
        out += before;
      } else {
        frag.appendChild(document.createTextNode(out + before)); out = "";
        var i = document.createElement("i");
        i.className = "ui ui-" + name; i.setAttribute("aria-hidden", "true");
        frag.appendChild(i);
      }
      last = end; RE.lastIndex = end;
    }
    out += t.slice(last);
    if (out) frag.appendChild(document.createTextNode(out));
    p.replaceChild(frag, node);
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { fix(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11 && root.nodeType !== 9) return;
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = tw.nextNode())) list.push(n);
    for (var i = 0; i < list.length; i++) fix(list[i]);
  }

  var q = [], pending = false;
  function flush() {
    pending = false; var a = q; q = [];
    for (var i = 0; i < a.length; i++) { var n = a[i]; if (n && (n.isConnected !== false)) walk(n); }
  }
  function run() { walk(document.body); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();

  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.type === "characterData") q.push(m.target);
      else for (var j = 0; j < m.addedNodes.length; j++) q.push(m.addedNodes[j]);
    }
    if (!pending && q.length) { pending = true; (window.requestAnimationFrame || setTimeout)(flush); }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();
