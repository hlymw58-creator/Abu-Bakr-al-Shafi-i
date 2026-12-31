
/* يقيس ارتفاع شريط التحكم فعلياً ويسيب له مساحة، ويحمي ضغطات التحكم من الوصول لطبقة اللمس */
(function(){
  'use strict';
  var box=null, ro=null, mo=null;
  function sync(){
    box=document.getElementById('pvVideoBox'); if(!box) return;
    var c=box.querySelector('.plyr__controls');
    var hidden=!c||box.querySelector('.plyr--hide-controls');
    var h=(c&&!hidden)?Math.ceil(c.getBoundingClientRect().height):0;
    box.style.setProperty('--pv-ctrl-h',(h>0?h:0)+'px');
  }
  function watch(){
    box=document.getElementById('pvVideoBox'); if(!box||mo) return;
    mo=new MutationObserver(function(){sync();rebind();});
    mo.observe(box,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    window.addEventListener('resize',sync,{passive:true});
    window.addEventListener('orientationchange',function(){setTimeout(sync,200);});
    sync(); rebind();
  }
  function rebind(){
    var c=box&&box.querySelector('.plyr__controls');
    if(c&&window.ResizeObserver){
      if(ro) ro.disconnect();
      ro=new ResizeObserver(sync); ro.observe(c);
    }
  }
  if(document.readyState!=='loading') watch(); else document.addEventListener('DOMContentLoaded',watch);
})();
