
(function(){var s=document.getElementById('shfPhoto');
(function wait(){var i=document.getElementById('hlIntro'),c=i&&getComputedStyle(i);
 if(c&&c.display!=='none'&&c.visibility!=='hidden'&&+c.opacity>.1)return setTimeout(wait,200);
 s.classList.add('go')})();
// الصورة تبدأ من أول الشاشة وبعرضها كله
function fit(){if(!s.offsetParent)return top();
 s.style.margin='0';s.style.width='auto';var r=s.getBoundingClientRect();
 var W=document.documentElement.clientWidth,nv=document.getElementById('sideNav'),n=nv&&nv.getBoundingClientRect(),R=n&&n.width&&n.height>n.width&&n.left>W/2&&n.left<W?n.left:W;
  s.style.width=R+'px';
  s.style.marginLeft=-r.left+'px';s.style.marginRight=(r.right-R)+'px';top()}
function top(){var d=document.documentElement,home=!!s.offsetParent,atTop=home&&window.scrollY<10;
  if(d.classList.contains('shf-top')!==atTop)d.classList.toggle('shf-top',atTop);if(d.classList.contains('shf-home')!==home)d.classList.toggle('shf-home',home)}
 var topRaf=0;function scheduleTop(){if(!topRaf)topRaf=requestAnimationFrame(function(){topRaf=0;top()})}
 function layoutTop(){var d=document.documentElement,d0=document.querySelector('header');
  d.style.setProperty('--shf-hh',(d0&&/sticky|fixed/.test(getComputedStyle(d0).position)?d0.offsetHeight:0)+'px');
  document.querySelectorAll('header,.verse-banner').forEach(function(e){if(getComputedStyle(e).position==='static')e.style.position='relative'});scheduleTop()}
 addEventListener('scroll',scheduleTop,{passive:true});addEventListener('resize',function(){fit();layoutTop()},{passive:true});addEventListener('load',function(){fit();layoutTop()});
 if(window.ResizeObserver){var t,o=new ResizeObserver(function(){clearTimeout(t);t=setTimeout(function(){fit();layoutTop()},60)});
 ['header','#sideNav','.verse-banner','#annWrap','#lectureAlert','#coursesPage'].forEach(function(q){var e=document.querySelector(q);e&&o.observe(e)})}
fit()})();
