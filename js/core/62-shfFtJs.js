
(function(){
  var ft=document.getElementById("siteFooter"),inner=ft&&ft.querySelector(".ft-inner");if(!inner)return;
  var links=inner.querySelector(".ft-links"),bottom=inner.querySelector(".ft-bottom");
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
  function col(title,cls){var c=el("div","ft-col "+(cls||""));if(title)c.appendChild(el("h3","",title));inner.insertBefore(c,bottom);return c}
  function btn(c,label,fn){var b=el("button","",label);b.type="button";b.onclick=fn;c.appendChild(b)}
  var about=col("","ft-about"),logo=document.querySelector("#brandHome img");
  if(logo){var im=el("img");im.src=logo.src;im.alt="";about.appendChild(im)}
  about.appendChild(el("h3","","منصة الشافعي الصغير"));
  about.appendChild(el("p","","منصة تعليمية للأستاذ أبو بكر الشافعي."));
  var quick=col("روابط سريعة");
  btn(quick,"الصفحة الرئيسية",function(){goHome();scrollTo({top:0,behavior:"smooth"})});
  btn(quick,"الكورسات",function(){var g=document.getElementById("coursesGrid");if(!g||!g.offsetParent)goHome();setTimeout(function(){var t=document.getElementById("coursesGrid");if(t)t.scrollIntoView({behavior:"smooth"})},150)});
  btn(quick,"حسابي",function(){if(currentStudent)openAccount();else openAuth()});
  try{var years=col("الصفوف الدراسية");GRADES.forEach(function(g){btn(years,g.label,function(){openGrade(g.id);scrollTo({top:0,behavior:"smooth"})})})}catch(_){}
  col("تواصل معنا").appendChild(links);
  var fx=el("div","ft-fx");fx.setAttribute("aria-hidden","true");
  [["h","18%","9s","0s","#19B878"],["h","62%","13s","-6s","#D9A62E"],["v","22%","8s","-3s","#D9A62E"],["v","71%","11s","-7s","#19B878"]].forEach(function(a){
    var i=el("i",a[0]);i.style.cssText="--p:"+a[1]+";--d:"+a[2]+";animation-delay:"+a[3]+";--c:"+a[4];fx.appendChild(i)});
  inner.prepend(fx);

  var cv=el("canvas");cv.id="shfTiles";cv.setAttribute("aria-hidden","true");ft.prepend(cv);
  var x=cv.getContext("2d"),W=0,H=0,mx=-999,my=-999,raf=0,seen=false,still=(window.shfMobile||matchMedia("(prefers-reduced-motion: reduce)").matches);
  function size(){var d=Math.min(devicePixelRatio||1,1.5);W=ft.clientWidth;H=ft.clientHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);draw(0)}
  function hex(cx,cy,r){x.beginPath();for(var k=0;k<6;k++){var a=k*Math.PI/3,px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r*.46;k?x.lineTo(px,py):x.moveTo(px,py)}x.closePath()}
  function draw(t){
    if(!W)return;x.clearRect(0,0,W,H);
    var dark=document.documentElement.getAttribute("data-theme")==="dark",shift=ft.getBoundingClientRect().top*.004;
    var r=W<600?34:54,sx=r*1.55,sy=r*.82;
    for(var row=0,y=76;y<H+r;row++,y+=sy){
      for(var col=0,X=(row%2)*sx/2*1.9;X<W+r;col++,X+=sx*1.9){
        for(var half=0;half<1;half++){
          var w=Math.sin(t/900+X*.011+y*.02+shift)*9,q=Math.hypot(X-mx,(y-my)*1.8),lift=q<170?(1-q/170)*26:0,top=y-w-lift;
          var near=Math.min(1,(y-60)/150),l=(dark?20:42)+((row*7+col*13)%5)*2.5+lift*.5;
          x.globalAlpha=.35+near*.65;
          x.fillStyle="hsl(158,38%,"+(l-14)+"%)";hex(X,top+12,r*.93);x.fill();x.fillRect(X-r*.93,top,r*1.86,12);
          x.fillStyle="hsl(158,38%,"+l+"%)";hex(X,top,r*.93);x.fill();
        }
      }
    }
    x.globalAlpha=1;
  }
  var lastT=0;
  function tick(t){raf=requestAnimationFrame(tick);if(t-lastT<33)return;lastT=t;draw(t)}
  function run(){cancelAnimationFrame(raf);if(seen&&!still&&!document.hidden)raf=requestAnimationFrame(tick)}
  function move(cx,cy){var b=ft.getBoundingClientRect();mx=cx-b.left;my=cy-b.top}
  ft.addEventListener("pointermove",function(e){move(e.clientX,e.clientY)},{passive:true});
  ft.addEventListener("touchmove",function(e){move(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
  ft.addEventListener("pointerleave",function(){mx=my=-999});
  if(window.ResizeObserver)new ResizeObserver(size).observe(ft);else{addEventListener("resize",size);size()}
  if(window.IntersectionObserver)new IntersectionObserver(function(a){seen=a[0].isIntersecting;run()}).observe(ft);else{seen=true;run()}
  document.addEventListener("visibilitychange",run);
})();
