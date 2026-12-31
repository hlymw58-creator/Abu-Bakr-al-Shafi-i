
(function(){
  var b=document.getElementById("langBtn");if(!b)return;
  var m=document.createElement("div"),timer;m.id="langMenu";
  m.innerHTML='<button type="button" data-l="ar" lang="ar" data-no-i18n>العربية</button><button type="button" data-l="en" lang="en" data-no-i18n>English</button>';
  document.body.appendChild(m);
  function cur(){return b.textContent.trim().toUpperCase()==="EN"?"ar":"en"}
  function open(){
    clearTimeout(timer);
    [].forEach.call(m.children,function(o){o.classList.toggle("cur",o.dataset.l===cur())});
    var r=b.getBoundingClientRect();
    m.style.top=(r.bottom+10)+"px";
    m.style.left=Math.max(8,Math.min(window.innerWidth-166,r.left+r.width/2-75))+"px";
    m.classList.add("on");
  }
  function close(){timer=setTimeout(function(){m.classList.remove("on")},200)}
  b.removeAttribute("onclick");b.onclick=null;b.removeAttribute("title");
  b.addEventListener("click",function(e){e.stopPropagation();open()});
  b.addEventListener("mouseenter",open);b.addEventListener("focus",open);
  b.addEventListener("mouseleave",close);m.addEventListener("mouseleave",close);
  m.addEventListener("mouseenter",function(){clearTimeout(timer)});
  m.addEventListener("click",function(e){
    var o=e.target.closest("button");if(!o)return;
    m.classList.remove("on");
    if(o.dataset.l!==cur())toggleLanguage();
  });
  document.addEventListener("click",function(e){if(!m.contains(e.target))m.classList.remove("on")});
  window.addEventListener("scroll",function(){m.classList.remove("on")},true);
})();
