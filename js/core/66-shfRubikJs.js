
(function(){
  if(window.shfMobile)return; /* مكعب 3D: ملغي على الموبايل */
  var old=document.querySelector("#shfCubes .cb3");if(!old)return;
  var box=old.cloneNode(false);old.replaceWith(box);
  var view=document.createElement("div");view.className="rkv";box.appendChild(view);
  var still=matchMedia("(prefers-reduced-motion: reduce)").matches,G=64,list=[];
  var faces=["","rotateY(180deg) ","rotateY(90deg) ","rotateY(-90deg) ","rotateX(90deg) ","rotateX(-90deg) "];
  for(var x=-1;x<=1;x++)for(var y=-1;y<=1;y++)for(var z=-1;z<=1;z++){
    if(!x&&!y&&!z)continue;
    var el=document.createElement("div");el.className="rk"+(y<0?" gr":"");
    el.innerHTML=faces.map(function(f){return '<b style="transform:'+f+'translateZ(31px)"></b>'}).join("");
    view.appendChild(el);list.push({el:el,m:new DOMMatrix().translate(x*G,y*G,z*G)});
  }
  function rot(a,d){return new DOMMatrix().rotateAxisAngle(a===0?1:0,a===1?1:0,a===2?1:0,d)}
  function layer(mv){return list.filter(function(c){return Math.round([c.m.m41,c.m.m42,c.m.m43][mv.a]/G)===mv.l})}
  function paint(c,m){c.el.style.transform=(m||c.m).toString()}
  var queue=[],scr=[],cur=null,boom=false,seen=true,spin=35,last=0,wait=600;
  for(var i=0;i<12;i++){
    var mv={a:i%3,l:Math.random()<.5?-1:1,d:Math.random()<.5?-90:90};
    layer(mv).forEach(function(c){c.m=rot(mv.a,mv.d).multiply(c.m)});scr.push(mv);
  }
  function inverse(a){return a.slice().reverse().map(function(m){return{a:m.a,l:m.l,d:-m.d}})}
  queue=inverse(scr);var solving=true;
  list.forEach(function(c){paint(c)});
  function finish(){if(!cur)return;var r=rot(cur.mv.a,cur.mv.d);cur.set.forEach(function(c){c.m=r.multiply(c.m);paint(c)});cur=null}
  function frame(t){
    requestAnimationFrame(frame);
    var dt=Math.min(50,t-last);last=t;
    if(!seen||document.hidden)return;
    if(!boom)spin+=dt*.012;
    view.style.transform="rotateX(-28deg) rotateY("+spin+"deg)";
    if(boom)return;
    if(cur){
      cur.t+=dt;var k=Math.min(1,cur.t/520),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,r=rot(cur.mv.a,cur.mv.d*e);
      cur.set.forEach(function(c){paint(c,r.multiply(c.m))});
      if(k===1){finish();wait=130}
    }else if((wait-=dt)<=0){
      if(!queue.length){solving=!solving;queue=solving?inverse(scr):scr.slice();wait=solving?500:2200;return}
      var n=queue.shift();cur={mv:n,set:layer(n),t:0};
    }
  }
  function rnd(n){return(Math.random()*2-1)*n}
  function scatter(){
    if(boom)return;finish();boom=true;view.classList.add("boom");
    list.forEach(function(c){paint(c,new DOMMatrix().translate(rnd(190),rnd(150),rnd(190)).multiply(c.m).rotateAxisAngle(rnd(1),rnd(1),rnd(1),rnd(220)))});
  }
  function join(){
    if(!boom)return;list.forEach(function(c){paint(c)});
    setTimeout(function(){boom=false;view.classList.remove("boom")},900);
  }
  box.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")scatter()});
  box.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")join()});
  box.addEventListener("pointerup",function(e){if(e.pointerType!=="mouse")boom?join():scatter()});
  box.addEventListener("keydown",function(e){if(e.key==="Enter")boom?join():scatter()});
  if(window.IntersectionObserver)new IntersectionObserver(function(a){seen=a[0].isIntersecting}).observe(box);
  view.style.transform="rotateX(-28deg) rotateY(35deg)";
  if(!still)requestAnimationFrame(frame);
})();
