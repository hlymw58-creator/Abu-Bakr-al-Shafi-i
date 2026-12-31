(function(){
var still=matchMedia("(prefers-reduced-motion: reduce)").matches;
var cb=document.querySelector("#shfCubes .cb");
if(cb){
var fit=function(){cb.style.setProperty("--k",Math.min(1,(cb.clientWidth-16)/400).toFixed(3))};fit();addEventListener("resize",fit,{passive:true});
if(still)cb.classList.add("open");
else if(window.IntersectionObserver)new IntersectionObserver(function(a){if(a[0].isIntersecting)cb.classList.add("open")},{threshold:.35}).observe(cb);
else cb.classList.add("open");
cb.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")cb.classList.add("flip")});
cb.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")cb.classList.remove("flip")});
cb.addEventListener("pointerup",function(e){if(e.pointerType!=="mouse")cb.classList.toggle("flip")});}
var sec=document.getElementById("shfShow");if(!sec)return;
var cards=sec.querySelectorAll(".fc"),tabs=sec.querySelectorAll(".tabs span"),raf=0;
if(still){cards.forEach(function(c){c.classList.add("in")});tabs[0].classList.add("on");return}
function up(){raf=0;var r=sec.getBoundingClientRect(),h=innerHeight;if(!r.height||r.bottom<0||r.top>h)return;
var p=Math.max(0,Math.min(1,(h-r.top)/(h+r.height)));
sec.style.setProperty("--p",p.toFixed(3));sec.style.setProperty("--e",Math.min(1,p/.4).toFixed(3));
var t=p<.45?0:p<.6?1:2;tabs.forEach(function(el,n){el.classList.toggle("on",n===t)});
cards.forEach(function(c){var q=c.getBoundingClientRect();if(q.top<h*.9)c.classList.add("in");else if(q.top>h)c.classList.remove("in")})}
function go(){if(!raf)raf=requestAnimationFrame(up)}
addEventListener("scroll",go,{passive:true});addEventListener("resize",go,{passive:true});
if(window.ResizeObserver)new ResizeObserver(go).observe(document.body);go();
})();