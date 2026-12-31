
(function(){
  var box=document.getElementById('halimAssistant'),drop=document.getElementById('hlmDrop');
  if(!box||!drop)return;
  try{if(sessionStorage.getItem('shf_hlm_off')==='1'){box.style.display='none';return}}catch(e){}
  var KEY='shf_hlm_pos',M=8,S=60;
  /* زر إغلاق المساعد */
  var x=document.createElement('button');x.type='button';x.className='hlm-x';x.setAttribute('aria-label','إغلاق المساعد');
  x.innerHTML='<svg viewBox="0 0 24 24" class="em-ico" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  drop.appendChild(x);
  x.addEventListener('pointerdown',function(e){e.stopPropagation()});
  x.addEventListener('click',function(e){
    e.stopPropagation();e.preventDefault();
    var c=document.getElementById('hlmClose');try{if(c)c.click()}catch(_){}
    box.style.display='none';
    try{sessionStorage.setItem('shf_hlm_off','1')}catch(_){}
  });
  /* اتجاه البابل حسب مكان القطرة: يمين الشاشة يفتح لليسار والعكس */
  function side(){
    var want=(drop.getBoundingClientRect().left+S/2<innerWidth/2)?'row':'row-reverse';
    if(box.style.flexDirection===want)return;
    var b=drop.getBoundingClientRect().left;
    box.style.flexDirection=want;
    var a=drop.getBoundingClientRect().left;
    box.style.left=(parseFloat(box.style.left)||0)+(b-a)+'px';
  }
  function clampPos(l,t){
    var off=drop.getBoundingClientRect().left-box.getBoundingClientRect().left;
    l=Math.min(Math.max(l,M-off),innerWidth-S-M-off);
    t=Math.min(Math.max(t,M),innerHeight-S-M);
    return [l,t];
  }
  function set(l,t){var c=clampPos(l,t);box.style.right='auto';box.style.left=c[0]+'px';box.style.top=c[1]+'px'}
  try{
    var sv=JSON.parse(localStorage.getItem(KEY)||'null');
    if(sv&&isFinite(sv.l)&&isFinite(sv.t)){set(sv.l,sv.t);side();set(parseFloat(box.style.left),parseFloat(box.style.top))}
  }catch(e){}
  /* السحب بالماوس واللمس */
  var sx,sy,ol,ot,down=false,moved=false,suppress=false;
  drop.addEventListener('pointerdown',function(e){
    if(e.button>0)return;
    var r=box.getBoundingClientRect();
    box.style.right='auto';box.style.left=r.left+'px';box.style.top=r.top+'px';
    sx=e.clientX;sy=e.clientY;ol=r.left;ot=r.top;down=true;moved=false;
    try{drop.setPointerCapture(e.pointerId)}catch(_){}
  });
  drop.addEventListener('pointermove',function(e){
    if(!down)return;
    var dx=e.clientX-sx,dy=e.clientY-sy;
    if(!moved&&Math.hypot(dx,dy)<6)return;
    moved=true;box.classList.add('shf-dragging');
    set(ol+dx,ot+dy);
  });
  function end(e){
    if(!down)return;down=false;
    try{drop.releasePointerCapture(e.pointerId)}catch(_){}
    box.classList.remove('shf-dragging');
    if(moved){
      suppress=true;setTimeout(function(){suppress=false},0);
      side();set(parseFloat(box.style.left),parseFloat(box.style.top));
      try{localStorage.setItem(KEY,JSON.stringify({l:parseFloat(box.style.left),t:parseFloat(box.style.top)}))}catch(_){}
    }
  }
  drop.addEventListener('pointerup',end);
  drop.addEventListener('pointercancel',end);
  box.addEventListener('click',function(e){if(suppress){e.stopImmediatePropagation();e.preventDefault()}},true);
  addEventListener('resize',function(){
    if(box.style.left){set(parseFloat(box.style.left),parseFloat(box.style.top));side()}
  });
})();
