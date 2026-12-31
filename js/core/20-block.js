
/* ===== ربط عارض الـ PDF بالمنصة =====
   - أي رابط عليه data-pdf (أو ينتهي بـ .pdf) يفتح داخل المنصة بدل تاب جديد.
   - من الكود: openPdfViewer(url, "عنوان الملف")
   - زر الرجوع في الموبايل/المتصفح بيقفل العارض ويرجّعك لنفس المكان. */
(function () {
  var ov, box, inst = null, pushed = false;
  function build() {
    if (ov) return;
    ov = document.createElement("div");
    ov.className = "ozpdf-ov";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.innerHTML = '<div class="pvr"><button type="button" class="pvr-back"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg><span>رجوع</span></button><div class="pvr-box"></div></div>';
    document.body.appendChild(ov);
    box = ov.querySelector(".pvr-box");
    ov.querySelector(".pvr-back").addEventListener("click", closePdf);
  }
  function isOpen() { return !!(ov && ov.classList.contains("on")); }
  function openPdf(url, title) {
    if (!window.OzPdf) { window.open(url, "_blank", "noopener"); return false; }
    build();
    if (inst) { try { inst.destroy(); } catch (_) {} inst = null; }
    box.textContent = "";
    ov.classList.add("on");
    ov.scrollTop = 0;
    document.documentElement.classList.add("ozpdf-lock");
    if (!pushed) { try { history.pushState({ ozpdf: 1 }, "", location.href); pushed = true; } catch (_) {} }
    try { inst = window.OzPdf.mount(box, { url: url, title: title || "" }); }
    catch (e) { closeUi(); window.open(url, "_blank", "noopener"); return false; }
    return true;
  }
  function closeUi() {
    if (inst) { try { inst.destroy(); } catch (_) {} inst = null; }
    if (ov) { ov.classList.remove("on"); if (box) box.textContent = ""; }
    document.documentElement.classList.remove("ozpdf-lock");
  }
  function closePdf() {
    if (!isOpen()) return;
    if (pushed && history.state && history.state.ozpdf) { history.back(); } // popstate → guard → closeUi
    else { pushed = false; closeUi(); }
  }
  window.openPdfViewer = openPdf;
  window.closePdfViewer = closePdf;

  // زر الرجوع: نقفل العارض أولاً قبل ما الراوتر يتحرك (بنسلسل مع حارس مشغّل المحاضرات)
  var prevGuard = window.lpPopGuard;
  window.lpPopGuard = function () {
    if (isOpen()) { pushed = false; closeUi(); return true; }
    if (history.state && history.state.ozpdf) { try { history.back(); } catch (_) {} return true; } // دخلنا مدخل قديم بالـ forward
    return prevGuard ? prevGuard.apply(this, arguments) : false;
  };

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.closest(".pvw") || a.hasAttribute("data-no-pdf") || a.hasAttribute("download")) return;
    var forced = a.hasAttribute("data-pdf"), isPdf = forced;
    if (!isPdf) {
      if (a.target === "_blank") return;
      try { isPdf = /\.pdf$/i.test(new URL(a.href, location.href).pathname); } catch (_) {}
    }
    if (!isPdf) return;
    var url = (forced && a.getAttribute("data-pdf")) || a.href;
    var title = a.dataset.title || (a.getAttribute("aria-label") || a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 120);
    if (openPdf(url, title)) e.preventDefault();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen() && !e.target.closest(".pv")) closePdf();
  });
})();
