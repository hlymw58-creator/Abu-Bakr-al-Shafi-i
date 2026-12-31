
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
    }
    var chev=document.createElement('button');
    chev.type='button'; chev.className='lc-chev'; chev.innerHTML='<span>المحتويات</span><i aria-hidden="true">⌄</i>'; chev.setAttribute('aria-expanded','false');
    chev.addEventListener('click',function(e){ e.stopPropagation(); card.classList.toggle('open'); });
    new MutationObserver(function(){ chev.setAttribute('aria-expanded',String(card.classList.contains('open'))); }).observe(card,{attributes:true,attributeFilter:['class']});
    head.appendChild(chev);
    var more=document.createElement('div'); more.className='lc-more';
    var badge=card.querySelector('.attendance-badge');
    var info=document.createElement('div'); info.className='lc-info';
    info.innerHTML='<span>📌 <b>الحالة:</b> '+(badge?badge.textContent.trim():'')+'</span>';
    more.appendChild(info);
    more.appendChild(acts); if(cm) more.appendChild(cm);
    card.appendChild(more);
    // لو الطالب كان فاتح المحاضرة دي قبل إعادة رسم القايمة (تسجيل الحضور مثلاً) تفضل مفتوحة
    if(window.shfOpenCards&&window.shfOpenCards[card.id]){ card.classList.add('open'); setTimeout(function(){ card.dispatchEvent(new CustomEvent('lc-restore',{bubbles:true})); },0); }
  }
  var sch=false;
  function scan(){ document.querySelectorAll('.lecture-card:not([data-acc])').forEach(build); }
  new MutationObserver(function(){ if(!sch){sch=true;shfSoon(function(){sch=false;scan();});} })
    .observe(document.body,{childList:true,subtree:true});
  scan();
})();
