
(function () {
  function findTarget() {
    var ids = ['shfStageTitle', 'coursesGrid'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && el.getClientRects().length) return el;
    }
    return null;
  }
  function scrollToCourses() {
    var el = findTarget();
    if (!el) return;
    var header = document.querySelector('body > header'), offset = 12;
    if (header && /fixed|sticky/.test(getComputedStyle(header).position)) offset += header.offsetHeight;
    var y = el.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }
  /* على window بمرحلة capture: بيشتغل قبل أي كود قديم مربوط بالكروت */
  window.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest('.hero-cards .gc');
    if (!card) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var userMoved = false;
    var stop = function () { userMoved = true; };
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, stop, { once: true, passive: true });
    });
    scrollToCourses();
    /* تصحيح المكان لو طول الصفحة اتغيّر أثناء النزول */
    [800, 1500].forEach(function (ms) {
      setTimeout(function () { if (!userMoved) scrollToCourses(); }, ms);
    });
  }, true);
})();
