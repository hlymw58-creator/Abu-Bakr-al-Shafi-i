
/* حماية الصفحة: منع الكليك يمين واختصارات أدوات المطور وتنظيف الـ Console.
   للمالك فقط: اكتب localStorage.setItem('devmode','1') في الـ Console لتعطيلها على جهازك. */
(function () {
  try { if (localStorage.getItem('devmode') === '1') return; } catch (_) {}

  // 1. منع الكليك يمين
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // 2. منع اختصارات الكيبورد الخاصة بأدوات المطور
  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    if (k === 123) { e.preventDefault(); return false; }                                   // F12
    if (e.ctrlKey && e.shiftKey && (k === 73 || k === 74 || k === 67)) { e.preventDefault(); return false; } // Ctrl+Shift+I/J/C
    if (e.ctrlKey && k === 85) { e.preventDefault(); return false; }                       // Ctrl+U
    if (e.metaKey && e.altKey && (k === 73 || k === 74 || k === 85)) { e.preventDefault(); return false; }   // Cmd+Opt+I/J/U (Mac)
  });

  // 3. تنظيف الـ Console باستمرار
  setInterval(function () {
    if (document.hidden) return;
    console.clear();
    console.log('%cتنبيه: غير مسموح بفتح أدوات المطور', 'color: red; font-size: 20px; font-weight: bold;');
  }, 5000);
})();
