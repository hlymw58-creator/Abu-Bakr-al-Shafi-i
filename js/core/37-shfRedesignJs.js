
(function(){
  /* 1) مدير النوافذ: نافذة واحدة مفتوحة في كل وقت */
  function closeAll(except){
    try{document.querySelectorAll('.dropdown.open').forEach(function(d){if(d.id!==except)d.classList.remove('open')})}catch(e){}
    try{if(except!=='support'){var s=document.getElementById('supportWidget');if(s)s.classList.remove('active')}}catch(e){}
    try{if(except!=='chat'&&typeof chatOpen!=='undefined'&&chatOpen&&typeof closeChat==='function')closeChat()}catch(e){}
  }
  function wrap(name,pre){
    var o=window[name]; if(typeof o!=='function')return;
    window[name]=function(){try{pre.apply(null,arguments)}catch(e){} return o.apply(this,arguments)};
  }
  wrap('toggleMenu',function(id){closeAll(id)});
  wrap('toggleSupportMenu',function(){closeAll('support')});
  wrap('openChat',function(){closeAll('chat')});
  try{
    function watchModal(el){
      if(!el||el.__shfObserved)return;el.__shfObserved=true;
      new MutationObserver(function(){
        var open=getComputedStyle(el).display!=='none';
        if(open&&!el.__shfOpen)closeAll();el.__shfOpen=open;
      }).observe(el,{attributes:true,attributeFilter:['style','class']});
    }
    document.querySelectorAll('.modal-overlay').forEach(watchModal);
    new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType!==1)return;if(n.matches&&n.matches('.modal-overlay'))watchModal(n);if(n.querySelectorAll)n.querySelectorAll('.modal-overlay').forEach(watchModal)})})}).observe(document.body,{childList:true,subtree:true});
  }catch(e){}

  /* 2) Reveal the platform sections once as they enter the viewport. */
  var revealEls=document.querySelectorAll('.shf-rv');
  if('IntersectionObserver' in window){var sectionIO=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in','is-drawn');sectionIO.unobserve(e.target)}})},{threshold:.15,rootMargin:"180px 0px 180px 0px"});revealEls.forEach(function(el){sectionIO.observe(el)})}else revealEls.forEach(function(el){el.classList.add('in','is-drawn')});

  /* 3) استبدال الإيموجي بأيقونات SVG تتبع لون النص (أي إيموجي غير معرّف بيتشال) */
  var P={
    0x1F514:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    0x1F464:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    0x1F6AA:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    0x1F3A7:'<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><path d="M21 19a2 2 0 0 1-2 2h-1v-7h3zM3 19a2 2 0 0 0 2 2h1v-7H3z"/>',
    0x1F511:'<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 9.2-9.2M16 7l3 3"/>',
    0x1F4AC:'<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z"/>',
    0x1F4DA:'<path d="M2 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H2zM22 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z"/>',
    0x2705:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    0x274C:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
    0x1F512:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    0x26A0:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.01"/>'
  };
    var IC={
   heart:'<path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z"/>',
   star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
   light:'<rect x="8" y="2" width="8" height="20" rx="3"/><circle cx="12" cy="7" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="17" r="1.2"/>',
   cup:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M10 17h4"/>',
   file:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
   cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
   mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
   grad:'<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11.5V16c3 2.5 9 2.5 12 0v-4.5"/>',
   film:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
   target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
   phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
   refresh:'<path d="M20 12a8 8 0 0 0-14-5M4 4v4h4M4 12a8 8 0 0 0 14 5M20 20v-4h-4"/>',
   home:'<path d="M3 11 12 3l9 8M5 10v10h14V10"/>',
   hour:'<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
   plus:'<path d="M12 5v14M5 12h14"/>',
   x:'<path d="m6 6 12 12M18 6 6 18"/>',
   tick:'<path d="m5 12 5 5 9-10"/>',
   moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
   sound:'<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
   pen:'<path d="M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19z"/>',
   save:'<path d="M5 3h11l4 4v14H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
   ban:'<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
   gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
   help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17v.01"/>',
   pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
   link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
   eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
   chart:'<path d="M3 3v18h18M7 15l4-4 3 3 6-7"/>',
   folder:'<path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
   shield:'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
   alert:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.01"/>',
   mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
   trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
   users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a7 7 0 0 1 4 6"/>',
   user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
   mobile:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
   lock:P[0x1F512]
  };
  var MAP={heart:[0x2764,0x1F90D,0x1F49A],star:[0x2B50,0x1F31F,0x2605],light:[0x1F6A6],cup:[0x1F3C6],file:[0x1F4DD,0x1F4C4],cal:[0x1F5D3,0x1F4C5],mail:[0x2709],grad:[0x1F393],film:[0x1F3AC],target:[0x1F3AF],phone:[0x1F4DE],refresh:[0x1F504],home:[0x1F3E0],hour:[0x23F3],plus:[0x2795],x:[0x2715,0x2716],tick:[0x2714],moon:[0x1F319],sound:[0x1F50A],pen:[0x270F,0x270D],save:[0x1F4BE],ban:[0x1F6AB],gear:[0x2699],help:[0x2753],pin:[0x1F4CD],link:[0x1F517],eye:[0x1F440],chart:[0x1F4C8],folder:[0x1F5C2],shield:[0x1F6E1],alert:[0x1F6A8],mic:[0x1F399],trash:[0x1F5D1],users:[0x1F465],user:[0x1F468,0x1F466],mobile:[0x1F4F1],lock:[0x1F510]};
  Object.keys(MAP).forEach(function(k){MAP[k].forEach(function(c){P[c]=IC[k]})});
  P[0x1F4D6]=P[0x1F4DA];
  var DEC={};[0x1F389,0x2728,0x1F680,0x1F44B,0x1F4AA,0x1F525,0x1F381,0x1F44D,0x1F4A7,0x1F33F].forEach(function(c){DEC[c]=1});
  var RE=/(?:\p{Extended_Pictographic}|\p{Emoji_Modifier})(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*/gu;
  function keep(cp){return cp<0x2190||cp===0x2122||(cp>=0x2190&&cp<=0x21FF)||(cp>=0x2500&&cp<=0x25FF)||(cp>=0x2600&&cp<=0x2605)||cp===0x2713}
  var SKIP='script,style,textarea,input,noscript,[contenteditable],#chatPanel';
  function icon(p){var s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','em-ico');s.setAttribute('aria-hidden','true');s.innerHTML=p;return s}
  function fix(root){
    if(!root||root.nodeType===8)return;
    if(root.nodeType===1&&root.closest&&root.closest(SKIP))return;
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[],n;
    while((n=w.nextNode())){RE.lastIndex=0;if(RE.test(n.nodeValue)&&!(n.parentNode.closest&&n.parentNode.closest(SKIP)))list.push(n)}
    shfChunk(list,function(t){
      var v=t.nodeValue,f=document.createDocumentFragment(),last=0,m,ch=false;RE.lastIndex=0;
      while((m=RE.exec(v))){
        var cp=m[0].codePointAt(0); if(keep(cp))continue;
        ch=true; f.appendChild(document.createTextNode(v.slice(last,m.index)));
        if(P[cp])f.appendChild(icon(P[cp]));else if(!DEC[cp]&&v.trim()===m[0])f.appendChild(icon('<circle cx="12" cy="12" r="8"/>'));
        last=m.index+m[0].length;
      }
      if(!ch)return;
      f.appendChild(document.createTextNode(v.slice(last)));
      if(t.parentNode)t.parentNode.replaceChild(f,t);
    });
  }
  function shfChunk(a,f){if(!window.shfMobile){a.forEach(f);return}var i=0;(function step(){var end=Date.now()+8;while(i<a.length&&Date.now()<end)f(a[i++]);if(i<a.length)setTimeout(step,32)})()}
  var q=[],busy=false;
  function flush(){busy=false;var a=q;q=[];a.forEach(fix)}
  new MutationObserver(function(ms){
    ms.forEach(function(m){
      if(m.type==='characterData')q.push(m.target.parentNode);
      else m.addedNodes.forEach(function(x){q.push(x)});
    });
    if(!busy){busy=true;requestAnimationFrame(flush)}
  }).observe(document.body,{childList:true,subtree:true,characterData:true});
  if(window.shfMobile)setTimeout(function(){fix(document.body)},1500);else fix(document.body);
})();
