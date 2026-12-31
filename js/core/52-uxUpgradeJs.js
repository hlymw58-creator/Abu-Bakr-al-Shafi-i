
(function () {
  "use strict";
  // زر المسافة يغيّر مكان العلامة المائية
  document.addEventListener("keydown", function (e) {
    if (e.code === "Space" && !e.repeat && document.getElementById("pv-watermark") && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && window.__pvWmJump) window.__pvWmJump();
  }, true);
  // مربع الشروط يظهر في وضع إنشاء الحساب فقط
  var reg = document.getElementById("registerFields"), terms = document.getElementById("termsBox");
  if (reg && terms) {
    var sync = function () { terms.hidden = reg.style.display === "none"; };
    new MutationObserver(sync).observe(reg, { attributes: true, attributeFilter: ["style"] }); sync();
  }
  // Reveal non-GSAP cards as they enter, with a single observer and only newly inserted nodes scanned.
  if (!window.shfMobile && "IntersectionObserver" in window && Element.prototype.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var SEL='[class*="-card"],#coursesGrid>*,#mainContainer>section,.lp-box,.site-footer .ft-inner';
    var revealIO=new IntersectionObserver(function(entries){var i=0;entries.forEach(function(entry){if(!entry.isIntersecting)return;revealIO.unobserve(entry.target);entry.target.classList.remove("sr-wait");entry.target.animate([{opacity:0,translate:"0 28px"},{opacity:1,translate:"0 0"}],{duration:600,delay:Math.min(i++*80,320),easing:"cubic-bezier(.2,.8,.2,1)",fill:"backwards"})} )},{threshold:.05,rootMargin:"180px 0px 180px 0px"});
    var seen=new WeakSet();
    function armReveal(el){if(!el||el.nodeType!==1||seen.has(el)||!el.offsetParent||el.matches('.course-card,.lecture-card,.section-title')||el.closest('header,.modal,[id$="Modal"],#pvOverlay,#halimAssistant,.reveal,.rv,.shf-rv'))return;seen.add(el);if(el.getBoundingClientRect().top<innerHeight)return;el.classList.add("sr-wait");revealIO.observe(el)}
    function scanReveal(node){if(!node||node.nodeType!==1)return;if(node.matches&&node.matches(SEL))armReveal(node);if(node.querySelectorAll)node.querySelectorAll(SEL).forEach(armReveal)}
    document.querySelectorAll(SEL).forEach(armReveal);
    new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(scanReveal)})}).observe(document.body,{childList:true,subtree:true});
  }
})();
