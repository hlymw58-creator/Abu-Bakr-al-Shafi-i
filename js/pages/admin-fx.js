
(function(){
  var v=document.getElementById("admin-dashboard-view"),b=document.getElementById("adminBody");
  if(!v||!b)return;
  var fx=document.createElement("div");fx.id="admFx";fx.setAttribute("aria-hidden","true");
  var star='<svg viewBox="-50 -50 100 100">'+[34,48].map(function(r){return '<g transform="scale('+r/48+')"><rect x="-34" y="-34" width="68" height="68"/><rect x="-34" y="-34" width="68" height="68" transform="rotate(45)"/></g>'}).join("")+'<circle r="18"/><circle r="49"/></svg>';
  var h='<i class="blob" style="--c:rgba(7,91,66,.2);top:-20vmax;left:-10vmax"></i><i class="blob" style="--c:rgba(201,163,78,.26);bottom:-22vmax;right:5vw;animation-delay:-7s"></i><i class="blob" style="--c:rgba(46,160,120,.16);top:30vh;left:35vw;animation-delay:-3s"></i>';
  h+=[["-90px","auto","auto","-90px",340],["auto","-60px","-60px","auto",250],["18%","auto","auto","24%",110],["auto","8%","22%","auto",150]].map(function(p,i){return '<i class="star" style="left:'+p[0]+';right:'+p[1]+';bottom:'+p[2]+';top:'+p[3]+';width:'+p[4]+'px;animation-duration:'+(50+i*12)+'s;animation-direction:'+(i%2?"reverse":"normal")+'">'+star+'</i>'}).join("");
  for(var i=0;i<18;i++)h+='<i class="dot" style="left:'+(i*5.6+2)+'%;--s:'+(8+i*7%12)+'px;--t:'+(11+i*5%9)+'s;--d:-'+(i*13%17)+'s"></i>';
  fx.innerHTML=h;v.prepend(fx);
  function mark(){var n=b.querySelectorAll("input");b.classList.toggle("fx-login",n.length===1&&(n[0].type==="password"||/pass|pin/i.test(n[0].id)))}
  new MutationObserver(mark).observe(b,{childList:true,subtree:true});mark();
  v.addEventListener("click",function(e){
    var t=e.target.closest(".btn-submit,.adm-btn,.shf-adm-tab,.shf-adm-return");if(!t)return;
    var r=t.getBoundingClientRect(),s=document.createElement("span");s.className="fx-rip";
    s.style.left=(e.clientX-r.left)+"px";s.style.top=(e.clientY-r.top)+"px";t.appendChild(s);setTimeout(function(){s.remove()},650);
  });
})();
