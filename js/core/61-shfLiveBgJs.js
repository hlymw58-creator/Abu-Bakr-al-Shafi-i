
(function(){
  if(window.shfMobile)return; /* خلفية متحركة: ملغية على الموبايل */
  var cv=document.createElement("canvas");cv.id="shfLiveBg";cv.setAttribute("aria-hidden","true");
  document.body.prepend(cv);
  var x=cv.getContext("2d"),still=matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W=0,H=0,items=[],px=-999,py=-999,tx=0,ty=0,sx=0,sy=0,raf=0,last=0;
  function size(){
    var d=Math.min(devicePixelRatio||1,2),w=innerWidth,h=innerHeight;
    cv.width=w*d;cv.height=h*d;x.setTransform(d,0,0,d,0,0);
    if(w!==W||Math.abs(h-H)>140){W=w;H=h;seed()}
    draw(0);
  }
  function seed(){
    var n=Math.round(Math.min(90,Math.max(36,W*H/15000)));items=[];
    for(var i=0;i<n;i++){
      var t=i%7===0?"book":i%11===0?"star":"dot";
      items.push({t:t,x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*12,vy:-5-Math.random()*12,
        z:.4+Math.random()*.6,a:Math.random()*.6-.3,ox:0,oy:0,g:i%3===0});
    }
  }
  function draw(dt){
    var dark=document.documentElement.getAttribute("data-theme")==="dark";
    var green=dark?"98,206,156":"20,110,70",gold=dark?"235,194,90":"186,132,18";
    x.clearRect(0,0,W,H);
    sx+=(tx-sx)*.06;sy+=(ty-sy)*.06;
    for(var i=0;i<items.length;i++){
      var p=items[i];
      p.x=(p.x+p.vx*dt+W+40)%(W+40);p.y+=p.vy*dt;if(p.y<-30)p.y=H+30;
      var X=p.x-20+sx*p.z*34,Y=p.y+sy*p.z*34,dx=X-px,dy=Y-py,q=Math.hypot(dx,dy),ex=0,ey=0;
      if(q<140&&q>0){var f=(1-q/140)*46;ex=dx/q*f;ey=dy/q*f}
      p.ox+=(ex-p.ox)*.1;p.oy+=(ey-p.oy)*.1;X+=p.ox;Y+=p.oy;
      var c=p.g?gold:green;
      if(q<150){x.strokeStyle="rgba("+c+","+(.3*(1-q/150))+")";x.lineWidth=1;x.beginPath();x.moveTo(px,py);x.lineTo(X,Y);x.stroke()}
      if(p.t==="dot"){x.fillStyle="rgba("+c+",.42)";x.beginPath();x.arc(X,Y,1.4+p.z*2.2,0,6.284);x.fill();continue}
      x.save();x.translate(X,Y);x.rotate(p.a+Math.sin((last/1800)+i)*.12);x.scale(.7+p.z*.6,.7+p.z*.6);
      x.strokeStyle="rgba("+c+",.38)";x.lineWidth=1.6;x.lineJoin="round";x.beginPath();
      if(p.t==="book"){
        x.moveTo(0,-7);x.quadraticCurveTo(-8,-13,-17,-9);x.lineTo(-17,10);x.quadraticCurveTo(-8,6,0,11);
        x.quadraticCurveTo(8,6,17,10);x.lineTo(17,-9);x.quadraticCurveTo(8,-13,0,-7);x.lineTo(0,11);
      }else{
        x.arc(0,0,11,.63,5.65);x.bezierCurveTo(-4,-9,-4,9,8.9,6.5);x.closePath();
      }
      x.stroke();x.restore();
    }
  }
  function tick(t){
    raf=requestAnimationFrame(tick);
    var dt=last?Math.min(.05,(t-last)/1000):0;
    if(dt&&dt<.03&&W<768)return; /* 30 إطار تقريباً على الموبايل */
    last=t;
    if(document.querySelector("#pvOverlay.active"))return;
    draw(dt);
  }
  function run(){cancelAnimationFrame(raf);last=0;if(!still&&!document.hidden)raf=requestAnimationFrame(tick)}
  function point(cx,cy){px=cx;py=cy;tx=cx/W-.5;ty=cy/H-.5}
  if(!still){
    addEventListener("pointermove",function(e){point(e.clientX,e.clientY)},{passive:true});
    addEventListener("touchstart",function(e){point(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
    addEventListener("touchmove",function(e){point(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
    addEventListener("touchend",function(){px=py=-999},{passive:true});
    document.addEventListener("mouseleave",function(){px=py=-999});
    addEventListener("deviceorientation",function(e){
      if(e.gamma==null)return;
      tx=Math.max(-.5,Math.min(.5,e.gamma/60));ty=Math.max(-.5,Math.min(.5,(e.beta-45)/60));
    },{passive:true});
  }
  new MutationObserver(function(){draw(0)}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  addEventListener("resize",size,{passive:true});
  document.addEventListener("visibilitychange",run);
  size();run();
})();
