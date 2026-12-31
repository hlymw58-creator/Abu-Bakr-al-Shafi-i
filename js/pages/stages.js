
(function(){
  var bar=document.getElementById('shfPills'),title=document.getElementById('shfStageTitle'),grid=document.getElementById('coursesGrid');
  if(!bar||!grid)return;
  var ind=bar.querySelector('.shf-ind'),btns=bar.querySelectorAll('button'),stage='sec',busy=false;
  var LBL={sec:'المرحلة الثانوية',prep:'المرحلة الإعدادية'};
  function move(){var b=bar.querySelector('button.on');if(b&&ind){ind.style.left=b.offsetLeft+'px';ind.style.width=b.offsetWidth+'px'}}
  function apply(){
    var hs=grid.querySelectorAll('.gr-stage'),has=hs.length>0;
    bar.style.display=title.style.display=has?'':'none';
    if(!has)return;
    var match=false;hs.forEach(function(h){if(h.textContent.trim()===LBL[stage])match=true});
    hs.forEach(function(h){
      var show=!match||h.textContent.trim()===LBL[stage],row=h.nextElementSibling;
      h.style.display=show?'':'none';if(row&&row.classList.contains('gr-row'))row.style.display=show?'':'none';
    });
    move();
  }
  btns.forEach(function(b){b.addEventListener('click',function(){
    stage=b.dataset.stage;btns.forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-selected',on)});apply();
  })});
  new MutationObserver(function(){if(busy)return;busy=true;requestAnimationFrame(function(){busy=false;apply()})}).observe(grid,{childList:true});
  addEventListener('resize',move);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(move);
  apply();setTimeout(move,300);
})();
