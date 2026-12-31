
(function () {
  if (!window.matchMedia || !matchMedia("(hover: none) and (pointer: coarse)").matches) return;
  function splitSel(s) {
    var out = [], d = 0, cur = "";
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c === "(" || c === "[") d++;
      else if (c === ")" || c === "]") d--;
      if (c === "," && d === 0) { out.push(cur); cur = ""; } else cur += c;
    }
    out.push(cur);
    return out;
  }
  function clean(container) {
    var rules;
    try { rules = container.cssRules; } catch (e) { return; }
    if (!rules) return;
    for (var i = rules.length - 1; i >= 0; i--) {
      var r = rules[i];
      try {
        if (r.selectorText === undefined) { if (r.cssRules) clean(r); continue; }
        var t = r.selectorText;
        if (t.indexOf(":hover") === -1 || t.indexOf(":not(:hover") !== -1) continue;
        var keep = splitSel(t).filter(function (s) { return s.indexOf(":hover") === -1; });
        if (keep.length) r.selectorText = keep.join(",");
        else container.deleteRule(i);
      } catch (e) {}
    }
  }
  function run() { for (var i = 0; i < document.styleSheets.length; i++) clean(document.styleSheets[i]); }
  if (document.readyState === "complete") run();
  else window.addEventListener("load", run);
})();
