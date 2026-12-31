
(function(){
  function fill(card){
    var id=card.id.replace(/^card-/,''), more=card.querySelector('.lc-more');
    if(!more||card.classList.contains('locked')||card.querySelector('.btn-subscribe')||typeof lpRender!=='function'||!window.lectureIndex&&typeof lectureIndex==='undefined')return;
    var box=more.querySelector('.cx-contents');
    if(!box){
      var w=document.createElement('button');w.type='button';w.className='cx-watch';var tt=card.querySelector('.lecture-title');w.innerHTML='<span></span>';w.firstChild.textContent=(tt?tt.textContent.replace('✓','').trim():'مشاهدة الفيديو');
      w.addEventListener('click',function(e){e.stopPropagation();var m=card.querySelector('.lc-main,.btn-open-lecture');if(m)m.click();});
      box=document.createElement('div');box.className='cx-contents';
      box.addEventListener('click',function(e){e.stopPropagation();setTimeout(function(){fill(card);},400);});
      more.insertBefore(box,more.firstChild);more.insertBefore(w,box);
    }
    var real=document.getElementById('lpContents');if(real&&real!==box)real.id='lpContents__tmp';
    box.id='lpContents';
    try{lpRender(id);}catch(_){box.innerHTML='';}
    box.removeAttribute('id');if(real&&real!==box)real.id='lpContents';
    card.classList.toggle('cx-has',!!box.innerHTML);
  }
  document.addEventListener('lc-restore',function(e){fill(e.target);});
  document.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('.lc-row .lecture-header,.lc-row .lc-chev');if(!t)return;
    var card=t.closest('.lecture-card');setTimeout(function(){var o=card.classList.contains('open');(window.shfOpenCards=window.shfOpenCards||{})[card.id]=o;if(o)fill(card);},0);
  },true);
})();
