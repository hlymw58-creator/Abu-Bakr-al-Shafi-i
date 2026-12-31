(function(){
var still=(window.shfMobile||matchMedia("(prefers-reduced-motion: reduce)").matches);
var sec=document.getElementById("shfCubes"),box=sec&&sec.querySelector(".cb3");
if(!sec||!box)return;
var cr=box.querySelector(".cr"),cs=box.querySelector(".cs"),abc="علمفقهتوحيدنحوسيرةحديث",n=0,html="";
for(var x=-1;x<=1;x++)for(var y=-1;y<=1;y++)for(var z=-1;z<=1;z++){
  if(!x&&!y&&!z)continue;
  var dist=Math.abs(x)+Math.abs(y)+Math.abs(z),ra=Math.round(Math.random()*240-120),rb=Math.round(Math.random()*240-120);
  var faces=[z===1,z===-1,x===1,x===-1,y===-1,y===1].map(function(out){return "<i>"+(out?abc[(n++)%abc.length]:"")+"</i>"}).join("");
  html+='<div class="cu'+((x+y+z)%3===0&&dist===3?' gold':'')+'" style="--x:'+x+';--y:'+y+';--z:'+z+';--ra:'+ra+'deg;--rb:'+rb+'deg;--dl:'+((3-dist)*60+Math.random()*80|0)+'ms">'+faces+"</div>";
}
cr.innerHTML=html;
var fit=function(){cs.style.setProperty("--k",Math.min(1,(box.clientWidth-8)/420).toFixed(3))};fit();addEventListener("resize",fit,{passive:true});
var set=function(on){box.classList.toggle("burst",on);box.setAttribute("aria-pressed",on?"true":"false")};
box.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")set(true)});
box.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")set(false)});
box.addEventListener("pointerup",function(e){if(e.pointerType!=="mouse")set(!box.classList.contains("burst"))});
box.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();set(!box.classList.contains("burst"))}});
var bg=sec.querySelector(".ibg svg"),tx=0,ty=0;
sec.addEventListener("pointermove",function(e){if(e.pointerType!=="mouse")return;var r=sec.getBoundingClientRect();tx=((e.clientX-r.left)/r.width-.5);ty=((e.clientY-r.top)/r.height-.5);if(!still&&bg){bg.style.setProperty("--mx",(-tx*40).toFixed(1)+"px");bg.style.setProperty("--my",(-ty*30).toFixed(1)+"px")}});
sec.addEventListener("pointerleave",function(){tx=ty=0;if(bg){bg.style.setProperty("--mx","0px");bg.style.setProperty("--my","0px")}});
var sRaf=0;
var onScroll=function(){if(sRaf||!bg)return;sRaf=requestAnimationFrame(function(){sRaf=0;var r=sec.getBoundingClientRect(),q=(innerHeight-r.top)/(innerHeight+r.height);if(q<-.2||q>1.2)return;bg.style.setProperty("--rot",((q-.5)*18).toFixed(2)+"deg")})};
if(!still){addEventListener("scroll",onScroll,{passive:true});onScroll()}
if(still)return;
var ry=38,rx=-24,raf=0,last=0,vis=false;
function spin(t){raf=0;if(!vis||document.hidden){last=0;return}
  var dt=last?Math.min(.05,(t-last)/1000):0;last=t;ry+=dt*(box.classList.contains("burst")?9:18);
  var tRx=-24+ty*-22,tRy=ry+tx*40;rx+=(tRx-rx)*Math.min(1,dt*4);
  cr.style.setProperty("--rx",rx.toFixed(2)+"deg");cr.style.setProperty("--ry",tRy.toFixed(2)+"deg");
  raf=requestAnimationFrame(spin)}
var kick=function(){if(!raf&&vis&&!document.hidden)raf=requestAnimationFrame(spin)};
new IntersectionObserver(function(a){vis=a[0].isIntersecting;kick()}).observe(box);
document.addEventListener("visibilitychange",kick);
})();