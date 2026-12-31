
(function(){
var root=document.documentElement,tick=false,maxScroll=0;
function progress(){root.style.setProperty('--scroll',(maxScroll>0?Math.min(100,window.scrollY/maxScroll*100):0)+'%');tick=false}
function measure(){if(window.shfMobile)return;maxScroll=Math.max(0,root.scrollHeight-window.innerHeight);if(!tick){tick=true;requestAnimationFrame(progress)}}
if(!window.shfMobile)window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(progress)}},{passive:true});window.addEventListener('resize',measure,{passive:true});
if(window.ResizeObserver&&document.body){var sizeObserver=new ResizeObserver(measure);sizeObserver.observe(document.body)}
var io=null,started=false,n=0;
function colorTitle(t){if(!t||t.hasAttribute('data-hl'))return;t.setAttribute('data-hl','1');if(t.children.length===0&&t.textContent.trim().split(/\s+/).length>1){var words=t.textContent.trim().split(/\s+/),last=words.pop();t.textContent='';t.appendChild(document.createTextNode(words.join(' ')+' '));var span=document.createElement('span');span.className='hl';span.textContent=last;t.appendChild(span)}}
function addReveal(el){if(!el||!el.classList||el.classList.contains('rv'))return;el.style.transitionDelay=((n++%4)*80)+'ms';el.classList.add('rv');if(io)io.observe(el);if(window.__shfArmReveals)window.__shfArmReveals([el])}
function inspect(node){if(!node||node.nodeType!==1)return;if(node.matches&&node.matches('.section-title'))colorTitle(node);if(node.querySelectorAll){node.querySelectorAll('.section-title:not([data-hl])').forEach(colorTitle);if(started){if(node.matches&&node.matches('.course-card,.lecture-card,.section-title'))addReveal(node);node.querySelectorAll('.course-card,.lecture-card,.section-title').forEach(addReveal)}}}
document.querySelectorAll('.section-title').forEach(colorTitle);
new MutationObserver(function(records){records.forEach(function(record){record.addedNodes.forEach(inspect)})}).observe(document.body,{childList:true,subtree:true});
function startReveals(){started=true;var hasGsap=!!(window.gsap&&window.ScrollTrigger);if(!hasGsap&&'IntersectionObserver'in window)io=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1,rootMargin:"150px 0px 150px 0px"});document.querySelectorAll('.course-card,.lecture-card,.section-title').forEach(addReveal);measure()}
if(document.readyState==='complete')startReveals();else window.addEventListener('load',startReveals,{once:true});measure();
})();
