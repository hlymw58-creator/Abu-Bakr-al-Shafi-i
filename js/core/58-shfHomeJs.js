(function(){
var page=document.getElementById("coursesPage"),grid=document.getElementById("coursesGrid"),cubes=document.getElementById("shfCubes");
if(!page||!grid)return;
var find=function(id){return COURSES.find(function(c){return c.id===id})};
var allowed=function(c){return !gradeLocked()||!c.grades||c.grades.includes(viewGrade())};

/* ===== 1) ساقية الكورسات ===== */
var rail=document.createElement("section");rail.id="shfRail";rail.className="shf-sec";
/* زخرفة نجمة إسلامية (خاتم سليمان) تتجمع بهدوء بدل شكل الـ 8 */
var art=function(k){var star="M0-88A88 88 0 1 1 0 88A88 88 0 1 1 0-88Z",sq="M0-62A62 62 0 1 1 0 62A62 62 0 1 1 0-62Z",g=function(x,y,s,o){return '<g class="sa" transform="translate('+x+' '+y+') scale('+s+')" opacity="'+o+'"><circle r="92" stroke="#c6a04a"/><path d="'+star+'" stroke="#159b63"/><path d="'+sq+'" stroke="#c6a04a"/><circle r="22" stroke="#159b63"/></g>'};
return '<svg class="shf-art" viewBox="0 0 500 380" aria-hidden="true"><g fill="none" stroke-width="1.6" stroke-linejoin="round">'+g(250,190,1.8,.55)+g(455,315,.55,.5)+g(48,70,.4,.45)+'</g></svg>'};
rail.innerHTML='<div class="shf-intro">'+art(1)+'<h2>كورساتك <span class="gx">تبدأ من هنا</span></h2><p>محتوى مترتب حسب صفك الدراسي، ذاكره خطوة بخطوة من أول الترم لحد المراجعة.</p><button type="button" class="shf-go">استكشف الكورسات</button></div><div class="vp"><div class="tk"></div></div>';
var photo=document.getElementById("shfPhoto");if(photo)photo.after(rail);else page.prepend(rail);
var tk=rail.querySelector(".tk"),last="";
function card(c){
  if(window.shfNorm)shfNorm(c);
  var img=c.cover?"background-image:url('"+escapeHtml(c.cover).replace(/'/g,"%27")+"')":"";
  return '<div class="kc" data-id="'+c.id+'"><div class="cv" style="'+img+'">'+(c.cover?"":c.icon)+'</div><div class="bd"><h3>'+escapeHtml(c.title)+" - "+escapeHtml(c.sub)+'</h3><p class="ds">'+escapeHtml(c.desc)+'</p><button type="button" class="more">اقرأ أكتر</button></div><div class="ft"><small>سعر الكورس</small><div class="pr">'+(c.free?"مجاناً":escapeHtml(c.price||""))+'</div><button type="button" class="btn-submit go">ادخل الكورس</button></div></div>';
}
function draw(){
  var list=COURSES.filter(allowed);rail.hidden=!list.length;if(!list.length)return;
  var one=list.map(card).join(""),half=one.repeat(Math.max(1,Math.ceil((window.shfMobile?4:8)/list.length)));
  if(half===last)return;last=half;
  tk.innerHTML=half+half;
}
new MutationObserver(draw).observe(grid,{childList:true});draw();

/* ===== صفحة كل الكورسات ===== */
var all=document.createElement("section");all.id="shfAll";
all.innerHTML='<nav class="crumb"><button type="button" data-home>الرئيسية</button><span>/ الكورسات</span></nav><div class="shf-intro wide">'+art(2)+'<h1>كل كورسات المنصة <span class="gx">في مكان واحد</span></h1><p>اختار السنة والتصنيف، وافتح الكورس المناسب لك.</p></div><h3 class="fl">السنة</h3><div class="chips" data-k="g"></div><h3 class="fl">التصنيف</h3><div class="chips" data-k="c"></div><p class="cnt" aria-live="polite"></p><div class="list"></div>';
page.appendChild(all);
var F={g:"",c:""};
var CATS=[["","كل التصنيفات",function(){return true}],["term","كورسات الترم",function(c){return !/^final/.test(c.id)}],["rev","المراجعة النهائية",function(c){return /^final/.test(c.id)}],["free","كورسات مجانية",function(c){return !!c.free}]];
function chips(k,items){all.querySelector('.chips[data-k="'+k+'"]').innerHTML=items.map(function(i){return '<button type="button" data-v="'+i[0]+'" aria-pressed="'+(F[k]===i[0])+'">'+i[1]+'</button>'}).join("")}
function drawAll(){
  if(gradeLocked())F.g=viewGrade();
  var years=GRADES.filter(function(g){return !gradeLocked()||g.id===viewGrade()}).map(function(g){return [g.id,g.label.replace("الصف ","")]});
  chips("g",gradeLocked()?years:[["","كل السنين"]].concat(years));
  chips("c",CATS);
  var f=CATS.find(function(x){return x[0]===F.c})[2];
  var list=COURSES.filter(function(c){return allowed(c)&&(!F.g||!c.grades||c.grades.includes(F.g))&&f(c)});
  all.querySelector(".cnt").textContent="عدد الكورسات: "+list.length;
  all.querySelector(".list").innerHTML=list.length?list.map(card).join(""):'<div class="none"><p>لسه مفيش كورسات بالاختيار ده، وهتنزل قريب إن شاء الله.</p><button type="button" data-reset>اعرض كل الكورسات</button></div>';
}
function show(on){
  document.body.classList.toggle("shf-all",on);
  closeAccountIfAny();if(!on)homeGrade=null;
  setView("courses");if(on)drawAll();
  requestAnimationFrame(function(){dispatchEvent(new Event("resize"))});
}
window.shfAll={open:function(){if(view!=="courses"||!document.body.classList.contains("shf-all"))show(true);else drawAll()}};
rail.querySelector(".shf-go").onclick=function(){show(true)};
new MutationObserver(function(){if(document.body.classList.contains("shf-all"))drawAll()}).observe(grid,{childList:true});
all.addEventListener("click",function(e){
  var t=e.target,b=t.closest(".chips button");
  if(t.closest("[data-home]")){show(false);return}
  if(t.closest("[data-reset]")){F.g="";F.c="";drawAll();return}
  if(b){F[b.parentNode.dataset.k]=b.dataset.v;drawAll();return}
  var el=t.closest("[data-id]");if(!el)return;
  if(t.closest(".more")){var o=el.classList.toggle("open");t.textContent=o?"عرض أقل":"اقرأ أكتر";return}
  pick(el.dataset.id);
});

/* ===== 2) الضغط على الكورس ===== */
function pick(id){
  var c=find(id);if(!c)return;
  if(!currentStudent){openAuth(function(){pick(id)});return}
  if(window.shfNorm)shfNorm(c);
  if(!allowed(c)){alert("هذا الكورس مخصص لصف دراسي آخر");return}
  if(c.isActive(currentStudent)){enterCourse(id);return}
  if(c.free){ /* اشتراك فوري بنفس منطق المنصة */
    openFreeSub(id);
    var m=document.getElementById("freeSubModal"),ok=m&&m.querySelector("#fsOk");
    if(ok){ok.click();m.classList.remove("show");enterCourse(id)}
    return;
  }
  pay(c);
}
function pay(c){
  var m=document.getElementById("shfPay");
  if(!m){m=document.createElement("div");m.id="shfPay";m.className="hl-back";document.body.appendChild(m)}
  m.innerHTML='<div class="hl-box"><h3>'+escapeHtml(c.title)+'</h3><p>'+escapeHtml(c.price||"")+'<br>اختر طريقة الاشتراك</p><button type="button" class="btn-submit" data-a="code" style="background:#159b63">تفعيل الكود</button><button type="button" class="btn-submit" data-a="cart" style="background:#ef6c00">إضافة إلى السلة</button><button type="button" class="btn-submit" data-a="x" style="background:#78909c">إلغاء</button></div>';
  m.classList.add("show");
  m.onclick=function(e){
    var a=e.target.dataset.a;if(!a&&e.target!==m)return;
    m.classList.remove("show");
    if(a==="code"){activatingCourse=c.id;openCodeModal()}
    if(a==="cart")window.shfCart.add(c.id);
  };
}
tk.addEventListener("click",function(e){var el=e.target.closest("[data-id]");if(el&&e.target.closest(".more")){var o=el.classList.toggle("open");e.target.textContent=o?"عرض أقل":"اقرأ أكتر";return}if(el)pick(el.dataset.id)});

/* ===== 3) أنيميشن العلوم الشرعية: الحروف تتجمع لتكوّن اسم العلم ===== */
var ilm=document.createElement("section");ilm.id="shfIlm";ilm.className="shf-sec";
ilm.innerHTML='<h2>العلوم الشرعية حرفاً بحرف</h2><canvas role="img" aria-label="التوحيد، التفسير، الحديث، الفقه، السيرة"></canvas>';
page.appendChild(ilm);
var cv=ilm.querySelector("canvas"),x=cv.getContext("2d"),W=0,H=340,dots=[],n=0,seen=false,raf=0,t0=0;
var words=["التوحيد","التفسير","الحديث","الفقه","السيرة"],abc="ابتثجحخدذرزسشصضطظعغفقكلمنهوي",colors=["#159b63","#35c98a","#c6a04a"];
var still=(window.shfMobile||matchMedia("(prefers-reduced-motion: reduce)").matches);
var MS={x:-999,y:-999,on:false},WV=[],lastW=0;
cv.addEventListener("pointermove",function(e){var r=cv.getBoundingClientRect();MS.x=e.clientX-r.left;MS.y=e.clientY-r.top;MS.on=true;var t=performance.now();if(t-lastW>140){lastW=t;WV.push({x:MS.x,y:MS.y,t:t});if(WV.length>6)WV.shift()}});
cv.addEventListener("pointerleave",function(){MS.on=false});
cv.addEventListener("pointerdown",function(e){var r=cv.getBoundingClientRect();WV.push({x:e.clientX-r.left,y:e.clientY-r.top,t:performance.now(),big:1})});
function shape(word){
  var o=document.createElement("canvas");o.width=W;o.height=H;var g=o.getContext("2d");
  g.font="900 "+Math.min(190,W/4.2)+"px Cairo,Tahoma,sans-serif";g.textAlign="center";g.textBaseline="middle";g.direction="rtl";g.fillText(word,W/2,H/2);
  var d=g.getImageData(0,0,W,H).data,pts=[],s=W<600?5:7;
  for(var yy=0;yy<H;yy+=s)for(var xx=0;xx<W;xx+=s)if(d[(yy*W+xx)*4+3]>128)pts.push([xx,yy]);
  pts.sort(function(){return Math.random()-.5});
  while(dots.length<pts.length)dots.push({x:Math.random()*W,y:Math.random()*H,c:abc[dots.length%abc.length],k:colors[dots.length%3]});
  dots.forEach(function(p,i){var q=pts[i];p.on=!!q;p.tx=q?q[0]:Math.random()*W;p.ty=q?q[1]:Math.random()*H});
}
function size(){
  var w=Math.round(cv.clientWidth);if(!w||w===W)return;W=w;
  var r=Math.min(2,devicePixelRatio||1);cv.width=W*r;cv.height=H*r;x.setTransform(r,0,0,r,0,0);
  dots=[];shape(words[n]);
}
function frame(t){
  raf=0;if(!seen)return;
  if(!t0)t0=t;
  if(!still&&t-t0>(W<600?7500:3800)){t0=t;n=(n+1)%words.length;shape(words[n])}
  x.clearRect(0,0,W,H);x.globalAlpha=.14;x.fillStyle=colors[0];x.textBaseline="middle";x.font="900 "+Math.min(190,W/4.2)+"px Cairo,Tahoma,sans-serif";x.direction="rtl";x.textAlign="center";x.fillText(words[n],W/2,H/2);x.font="700 "+(W<600?10:10)+"px Cairo,Tahoma,sans-serif";x.textAlign="center";
  var now=performance.now();WV=WV.filter(function(w){return now-w.t<1400});
  dots.forEach(function(p){
    var e=still?1:(W<600?.045:.07);p.vx=p.vx||0;p.vy=p.vy||0;
    if(!still){
      if(MS.on){var dx=p.x-MS.x,dy=p.y-MS.y,d=Math.sqrt(dx*dx+dy*dy)||1;if(d<110){var f=(1-d/110);f*=f*2.4;p.vx+=dx/d*f;p.vy+=dy/d*f}}
      for(var w=0;w<WV.length;w++){var W0=WV[w],age=(now-W0.t)/1000,rr=age*(W0.big?520:360),ddx=p.x-W0.x,ddy=p.y-W0.y,dd=Math.sqrt(ddx*ddx+ddy*ddy)||1,band=dd-rr;if(band>-26&&band<26){var amp=(1-age/1.4)*(W0.big?1.6:.7)*Math.cos(band/26*Math.PI/2);p.vx+=ddx/dd*amp;p.vy+=ddy/dd*amp}}
      p.vx*=.82;p.vy*=.82;
    }
    p.x+=(p.tx-p.x)*e+p.vx;p.y+=(p.ty-p.y)*e+p.vy;
    x.globalAlpha=p.on?1:.16;x.fillStyle=p.k;x.fillText(p.c,p.x,p.y);
  });
  if(!still)raf=requestAnimationFrame(frame);
}
new IntersectionObserver(function(a){
  seen=a[0].isIntersecting;
  if(seen){size();if(!raf){t0=0;raf=requestAnimationFrame(frame)}}
},{threshold:.15}).observe(cv);
addEventListener("resize",function(){size();if(still&&seen)requestAnimationFrame(frame)},{passive:true});
})();