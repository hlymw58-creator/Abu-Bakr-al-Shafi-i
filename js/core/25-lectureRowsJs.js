
(function(){
  function build(card){
    if(card.getAttribute('data-acc')) return;
    var head=card.querySelector('.lecture-header'), acts=card.querySelector('.actions-group'),
        cm=card.querySelector('.cm-card-row');
    if(!head||!acts) return;
    card.setAttribute('data-acc','1'); card.classList.add('lc-row');
    var main=acts.querySelector('.btn-open-lecture,.btn-subscribe');
    if(main){
      main.classList.add('lc-main');
      var t=(main.textContent||'').trim();
      if(/الاشتراك مطلوب/.test(t)) main.textContent='🔒 اشترك للمشاهدة'; else if(/دخول المحاضرة/.test(t)) main.textContent='▶ مشاهدة المحاضرة'+(/✓/.test(t)?' ✓':'');
      head.appendChild(main);
    }
    var chev=document.createElement('button');
    chev.type='button'; chev.className='lc-chev'; chev.setAttribute('aria-label','التفاصيل'); chev.textContent='⌄';
    chev.addEventListener('click',function(e){ e.stopPropagation(); card.classList.toggle('open'); });
    head.appendChild(chev);
    var more=document.createElement('div'); more.className='lc-more';
    var badge=card.querySelector('.attendance-badge');
    var info=document.createElement('div'); info.className='lc-info';
    info.innerHTML='<span>📌 <b>الحالة:</b> '+(badge?badge.textContent.trim():'')+'</span>';
    more.appendChild(info);
    more.appendChild(acts); if(cm) more.appendChild(cm);
    card.appendChild(more);
  }
  var sch=false;
  function scan(){ document.querySelectorAll('.lecture-card:not([data-acc])').forEach(build); }
  new MutationObserver(function(){ if(!sch){sch=true;requestAnimationFrame(function(){sch=false;scan();});} })
    .observe(document.body,{childList:true,subtree:true});
  scan();
})();
