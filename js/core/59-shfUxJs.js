(function(){
var root=document.documentElement,still=matchMedia("(prefers-reduced-motion: reduce)").matches;
var $=function(id){return document.getElementById(id)};

/* ===== 1) رحلة الطالب ===== */
var STEPS=[
 ["اختار صفك","المحتوى بيترتب تلقائياً حسب صفك في المرحلة الإعدادية أو الثانوية الأزهرية.",'<b>الصف الدراسي</b><div class="gr"><span>الأول الإعدادي</span><span>الثاني الإعدادي</span><span>الثالث الإعدادي</span><span>الأول الثانوي</span><span class="pk">الثاني الثانوي</span><span>الثالث الثانوي</span></div>'],
 ["شاهد الشرح","فيديوهات واضحة لكل درس في الفقه والتفسير والحديث والتوحيد، تشوفها في الوقت المناسب لك.",'<div class="scr"><span class="pl"></span><span class="bar"><i></i></span></div><span class="vt">التفسير — شرح آية بآية</span>'],
 ["اختبر نفسك","بعد كل درس اختبار قصير يثبّت المعلومة ويعرّفك مستواك أول بأول.",'<b>كم عدد أركان الإسلام؟</b><div class="op"><span>أربعة</span><span class="ok">خمسة</span><span>ستة</span></div>'],
 ["تابع تقدمك","شوف نسبة إنجازك في كل مادة، واعرف إيه اللي محتاج مراجعة قبل الامتحان.",'<div class="rg"><b class="pct">0%</b></div><div class="sbj"><span>الفقه</span><span>التفسير</span><span>الحديث</span><span>التوحيد</span></div>']
];
var story=document.createElement("section");story.id="shfStory";story.setAttribute("aria-label","رحلتك على المنصة");
story.innerHTML='<div class="stk"><div class="atm" aria-hidden="true"><svg viewBox="-100 -100 200 200"><g fill="none" stroke-width=".5"><path class="a1" d="M0-90A90 90 0 1 1 0 90A90 90 0 1 1 0-90Z"/><path class="a2" d="M0-66A66 66 0 1 1 0 66A66 66 0 1 1 0-66Z"/><circle class="a2" r="34"/><circle class="a1" r="22"/></g></svg></div><div class="hd"><h2>رحلتك على المنصة</h2><p>مرّر لأسفل وشوف خطوات المذاكرة معانا</p></div>'+
 STEPS.map(function(s,i){return '<div class="stf" data-i="'+i+'"><div class="tx"><small>الخطوة '+["الأولى","الثانية","الثالثة","الرابعة"][i]+'</small><h3>'+s[0]+'</h3><p>'+s[1]+'</p></div><div class="vs" aria-hidden="true">'+s[2]+'</div></div>'}).join("")+
 '<div class="rl" aria-hidden="true"><span class="tr"><i></i></span>'+STEPS.map(function(){return "<span></span>"}).join("")+'</div></div>';
var frames=story.querySelectorAll(".stf"),dots=story.querySelectorAll(".rl span:not(.tr)"),pct=story.querySelector(".pct"),sRaf=0,N=frames.length;
function clamp(v){return v<0?0:v>1?1:v}
var cs=-1,GLOW=[["72%","24%"],["28%","74%"],["66%","30%"],["38%","64%"]];
function storyUp(){
  sRaf=0;var r=story.getBoundingClientRect(),vh=innerHeight;if(r.bottom<0||r.top>vh){cs=-1;return}
  var span=story.offsetHeight-story.firstElementChild.offsetHeight;if(span<=0)return;
  var p=clamp(-r.top/span),s=p*(N-1),k=Math.min(N-1,Math.floor(s)),f=s-k;
  var e=f<.55?0:(function(t){return t*t*(3-2*t)})((f-.55)/.45),cur=k+e,lp=k===N-1?1:clamp(f/.55);
  if(cs<0)cs=cur;cs+=(cur-cs)*.16;if(Math.abs(cur-cs)<.0015)cs=cur;else sRaf=requestAnimationFrame(storyUp);
  story.style.setProperty("--p",p.toFixed(4));
  var g=GLOW[Math.round(cs)]||GLOW[0];story.style.setProperty("--gx",g[0]);story.style.setProperty("--hx",g[1]);
  frames.forEach(function(fr,i){var d=i-cs,a=clamp(Math.abs(d)*2),o=1-a;o=o*o*(3-2*o);
    var ty=(d<0?-1:1)*a*56,sc=d<0?1-.05*a:1-.05*a;
    fr.style.setProperty("--o",o.toFixed(3));fr.style.setProperty("--ty",ty.toFixed(1)+"px");fr.style.setProperty("--sc",sc.toFixed(4));fr.style.setProperty("--d",d.toFixed(3));
    fr.classList.toggle("on",o>.5);if(i===k)fr.style.setProperty("--lp",lp.toFixed(3));else fr.style.setProperty("--lp",i<k?1:0);
    fr.classList.toggle("done",i<k||(i===k&&lp>.55));
    fr.setAttribute("aria-hidden",o>.5?"false":"true")});
  dots.forEach(function(dt,i){dt.classList.toggle("on",i===Math.round(cs))});
  if(pct){var v=frames[N-1].style.getPropertyValue("--lp")||0;pct.textContent=Math.round(v*82)+"%"}
}
function storyGo(){if(!sRaf)sRaf=requestAnimationFrame(storyUp)}
if(still){frames.forEach(function(fr){fr.classList.add("on","done");fr.style.setProperty("--lp",1)});if(pct)pct.textContent="82%"}
else{addEventListener("scroll",storyGo,{passive:true});addEventListener("resize",storyGo,{passive:true})}

/* ===== 2) ترتيب الأقسام: الواجهة ← كتاب العلم ← علوم الشريعة ← أهلاً بيك + المراحل ← الكورسات ← رحلة الطالب ===== */
function order(){
  var ref=$("shfPhoto");if(!ref||!ref.parentNode)return;
  if(!story.isConnected)ref.after(story);
  ["shfRail","shfCubes","shfStory","shfIlm","shfStats","shfStageTitle","shfPills","coursesGrid","myProg"].forEach(function(id){var el=$(id);if(el){ref.after(el);ref=el}});
  storyGo();
}
order();

/* ===== 3) ساقية الكورسات بـ requestAnimationFrame: تتباطأ بنعومة عند المرور وتكمل تاني ===== */
var rail=$("shfRail"),tk=rail&&rail.querySelector(".tk"),vp=rail&&rail.querySelector(".vp");
if(rail&&tk&&vp){
  var stagger=function(){tk.querySelectorAll(".kc").forEach(function(c,i){c.style.setProperty("--i",i%8)})};
  stagger();new MutationObserver(stagger).observe(tk,{childList:true});
  if(window.IntersectionObserver)new IntersectionObserver(function(a){if(a[0].isIntersecting)rail.classList.add("seen")},{threshold:.15}).observe(rail);else rail.classList.add("seen");
  if(window.shfMobile){ /* موبايل: حركة CSS على كارت الشاشة بدل حساب كل فريم */
    if(!still){
      var wait=0;
      tk.classList.add("shf-run");
      vp.addEventListener("touchstart",function(){clearTimeout(wait);tk.classList.add("shf-pause")},{passive:true});
      var go2=function(){clearTimeout(wait);wait=setTimeout(function(){tk.classList.remove("shf-pause")},3500)};
      vp.addEventListener("touchend",go2,{passive:true});
      vp.addEventListener("touchcancel",go2,{passive:true});
    }
  } else if(!still){
    var x=0,v=0,SPEED=42,target=SPEED,last=0,half=0,inView=false,hold=false,mRaf=0,resume=0;
    var measure=function(){half=tk.scrollWidth/2};measure();
    if(window.ResizeObserver)new ResizeObserver(measure).observe(tk);
    var setHold=function(on){hold=on;target=on?0:SPEED;rail.classList.toggle("hold",on)};
    vp.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")setHold(true)});
    vp.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")setHold(false)});
    vp.addEventListener("focusin",function(){setHold(true)});
    vp.addEventListener("focusout",function(){setHold(false)});
    vp.addEventListener("touchstart",function(){clearTimeout(resume);setHold(true)},{passive:true});
    vp.addEventListener("touchend",function(){clearTimeout(resume);resume=setTimeout(function(){setHold(false)},1800)},{passive:true});
    var tick=function(t){
      mRaf=0;if(!inView||document.hidden){last=0;return}
      var dt=last?Math.min(.05,(t-last)/1000):0;last=t;
      v+=(target-v)*Math.min(1,dt*5);x-=v*dt;
      if(half>0){if(-x>=half)x+=half;if(x>0)x-=half}
      tk.style.transform="translate3d("+(hold&&Math.abs(v)<1?Math.round(x):x.toFixed(2))+"px,0,0)";
      mRaf=requestAnimationFrame(tick);
    };
    var kick=function(){if(!mRaf&&inView&&!document.hidden)mRaf=requestAnimationFrame(tick)};
    if(window.IntersectionObserver)new IntersectionObserver(function(a){inView=a[0].isIntersecting;kick()}).observe(vp);else{inView=true;kick()}
    document.addEventListener("visibilitychange",kick);
  }
}

/* ===== 4) انتقال فتح الكورس ===== */
var go=document.createElement("div");go.id="shfGo";go.setAttribute("role","status");go.setAttribute("aria-live","polite");
go.innerHTML='<div class="pn"></div><div class="em"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path class="s1" d="M0-42L12-28 30-30 28-12 42 0 28 12 30 30 12 28 0 42-12 28-30 30-28 12-42 0-28-12-30-30-12-28Z"/><path class="s2" d="M-17-17H17V17H-17ZM0-24L24 0 0 24-24 0Z"/></svg><b></b><small>جاري فتح الكورس…</small></div>';
document.body.appendChild(go);
var orig=window.enterCourse,lastEl=null,lastT=0,busy=false;
document.addEventListener("click",function(e){var el=e.target.closest&&e.target.closest('[data-id],.course-card,[onclick*="enterCourse"]');if(el){lastEl=el;lastT=Date.now()}},true);
if(typeof orig==="function"&&!still){
  window.enterCourse=function(id){
    var self=this,args=arguments;
    if(busy||Date.now()-lastT>1500||!lastEl||!lastEl.isConnected)return orig.apply(self,args);
    busy=true;
    var c=null;try{c=COURSES.find(function(k){return k.id===id})}catch(_){}
    go.querySelector("b").textContent=c?(c.title+(c.sub?" — "+c.sub:"")):"";
    var r=(lastEl.closest(".kc")||lastEl).getBoundingClientRect();
    go.className="";
    go.style.setProperty("--t",Math.max(0,r.top)+"px");go.style.setProperty("--r",Math.max(0,innerWidth-r.right)+"px");
    go.style.setProperty("--b",Math.max(0,innerHeight-r.bottom)+"px");go.style.setProperty("--l",Math.max(0,r.left)+"px");
    void go.offsetWidth;go.classList.add("on");
    setTimeout(function(){
      try{orig.apply(self,args)}catch(_){}
      var mc=$("mainContainer"),opened=mc&&mc.style.display!=="none";
      setTimeout(function(){go.classList.add("out");setTimeout(function(){go.className="";busy=false},400)},opened?280:0);
    },650);
  };
}

/* ===== 5) تبديل الثيم بمسح من اليمين لليسار (View Transitions + بديل للمتصفحات القديمة) ===== */
var baseToggle=window.toggleTheme,wiping=false;
if(typeof baseToggle==="function"){
  window.toggleTheme=function(){
    if(wiping)return;
    if(still)return baseToggle.apply(this,arguments);
    wiping=true;
    if(document.startViewTransition){
      var done=function(){root.classList.remove("shf-wipe");wiping=false};
      root.classList.add("shf-wipe");
      try{document.startViewTransition(function(){baseToggle()}).finished.then(done,done)}catch(_){done();baseToggle()}
      return;
    }
    var w=$("shfThemeWipe");if(!w){w=document.createElement("div");w.id="shfThemeWipe";w.setAttribute("aria-hidden","true");document.body.appendChild(w)}
    w.style.background=root.dataset.theme==="dark"?"#ffffff":"#0e2a23";
    w.className="";void w.offsetWidth;w.className="in";
    setTimeout(function(){baseToggle();w.className="out";setTimeout(function(){w.className="";wiping=false},440)},430);
  };
}
})();