
window.addEventListener("load",function(){
  if(!window.gsap||!window.ScrollTrigger) return;
  ["ScrollTrigger","ScrollToPlugin","Flip","Observer","CustomEase","SplitText"].forEach(function(n){ if(window[n]) gsap.registerPlugin(window[n]); });
  var ST=window.ScrollTrigger, u=gsap.utils, root=document.documentElement, mm=gsap.matchMedia();
  ST.config({ignoreMobileResize:true});
  var ease="power3.out";
  try{ if(window.CustomEase) ease=CustomEase.create("shafei",".22,1,.36,1"); }catch(e){}
  gsap.defaults({duration:.55,ease:ease});

  mm.add({isDesktop:"(min-width:900px)",isMobile:"(max-width:899px)",reduceMotion:"(prefers-reduced-motion: reduce)"},function(ctx){
    var c=ctx.conditions;
    if(c.reduceMotion) return;
    var undo=[], seen=new WeakSet(), sch=false, rf=null, flipState=null, flipWait=null, pending=new Set(), pendingProg=false;
    var CARDS=".course-card,.pc-card";
    root.classList.add("gsap-on");

    /* 1) ظهور الكروت بتتابع عند التمرير (ScrollTrigger.batch) */
    function arm(nodes){
      var els=(nodes||u.toArray(".rv")).filter(function(e){return !seen.has(e)&&!e.classList.contains("in")});
      if(!els.length) return;
      els.forEach(function(e){seen.add(e)});
      gsap.set(els,{autoAlpha:0,y:24});
      ST.batch(els,{start:"top 92%",once:true,fastScrollEnd:true,onEnter:function(b){
        gsap.to(b,{autoAlpha:1,y:0,stagger:{each:.08,from:"start"},overwrite:true,clearProps:"opacity,visibility,transform"});
      }});
      clearTimeout(rf); rf=setTimeout(function(){ST.refresh()},250);
    }
    window.__shfArmReveals=arm;

    /* 2) مقدمة الهيرو: Timeline بـ labels و position parameter + SplitText بالكلمات (الحروف تفسد وصل العربي) */
    var hero=document.getElementById("heroSec");
    if(hero){
      var q=u.selector(hero), h2=q(".hero-text h2")[0], split=null;
      var tl=gsap.timeline({paused:true,delay:document.getElementById("hlIntro")?2.4:.1,defaults:{duration:.6}});
      tl.addLabel("text");
      if(h2&&window.SplitText){ try{ split=SplitText.create(h2,{type:"words"}); tl.from(split.words,{autoAlpha:0,y:24,stagger:.12},"text"); }catch(e){split=null} }
      if(!split&&h2) tl.from(h2,{autoAlpha:0,y:24},"text");
      tl.from(q(".hero-text p"),{autoAlpha:0,y:16,clearProps:"opacity,visibility,transform"},"text+=.3")
        .addLabel("teacher","text+=.2")
        .from(q(".hero-teacher"),{autoAlpha:0,duration:.8,clearProps:"opacity,visibility"},"teacher")
        .addLabel("cards","teacher+=.35")
        .from(q(".hero-cards .gc"),{autoAlpha:0,y:u.distribute({base:26,amount:18,from:"start"}),stagger:.1,clearProps:"opacity,visibility,transform"},"cards");
      tl.eventCallback("onComplete",function(){ if(split) split.revert(); });
      ST.create({trigger:hero,start:"top 90%",once:true,onEnter:function(){tl.play()}});
      var safe=setTimeout(function(){tl.play()},4500);
      undo.push(function(){clearTimeout(safe);tl.kill();if(split)split.revert();});

      /* 3) براليكس بالتمرير (scrub) — ديسكتوب فقط */
      if(c.isDesktop){
        gsap.to(q(".hero-teacher"),{yPercent:-5,ease:"none",scrollTrigger:{trigger:hero,start:"top top",end:"bottom top",scrub:.45,fastScrollEnd:true}});
      }

      /* 4) حركة الصورة مع الماوس: Observer + quickTo + utils.pipe (أداء عالي) */
      var img=hero.querySelector("#heroTeacher");
      if(c.isDesktop&&img&&window.Observer){
        var xTo=gsap.quickTo(img,"x",{duration:.6,ease:"power3"}), yTo=gsap.quickTo(img,"y",{duration:.6,ease:"power3"});
        var fx=u.pipe(u.mapRange(0,1,-10,10),u.clamp(-10,10),u.snap(.5));
        var ob=Observer.create({target:hero,type:"pointer",
          onMove:function(self){var r=hero.getBoundingClientRect();xTo(fx((self.x-r.left)/r.width));yTo(fx((self.y-r.top)/r.height));},
          onHoverEnd:function(){xTo(0);yTo(0);}});
        undo.push(function(){ob.kill()});
      }

      /* 5) تمرير ناعم لكروت الهيرو (ScrollToPlugin) بدل القفز */
      var hc=hero.querySelector(".hero-cards");
      if(hc&&window.ScrollToPlugin){
        var go=function(e){
          var a=e.target.closest&&e.target.closest("a[href^='#']"); if(!a) return;
          var el=document.getElementById(a.getAttribute("href").slice(1)); if(!el) return;
          e.preventDefault(); e.stopPropagation();
          var h=document.querySelector("header");
          gsap.to(window,{duration:.8,scrollTo:{y:el,offsetY:(h?h.offsetHeight:0)+12,autoKill:true}});
        };
        hc.addEventListener("click",go,true);
        undo.push(function(){hc.removeEventListener("click",go,true)});
      }
    }

    /* 6) قسم "مستوى تقدمك": Timeline على ScrollTrigger (transform فقط، بدون تحريك width) */
    function armProg(){
      var p=document.getElementById("myProg"); if(!p||p.getAttribute("data-g")) return;
      p.setAttribute("data-g","1");
      var qq=u.selector(p);
      var t=gsap.timeline({defaults:{duration:.5},scrollTrigger:{trigger:p,start:"top 88%",once:true}});
      t.from(qq(".mp-card"),{autoAlpha:0,y:20,stagger:.12,clearProps:"opacity,visibility,transform"})
       .from(qq(".mp-fill"),{scaleX:0,transformOrigin:"100% 50%",duration:.9,clearProps:"transform"},"<.2")
       .from(qq(".mp-level"),{autoAlpha:0,y:8,clearProps:"opacity,visibility,transform"},">-.3");
    }

    /* 7) Flip: انتقال سلس للكروت عند تغيير الصف (يعتمد على data-flip-id من عنوان الكارت) */
    if(window.Flip){
      var onTab=function(e){
        if(!(e.target.closest&&e.target.closest(".grade-tab"))) return;
        tag2(); if(!document.querySelector(CARDS)) return;
        flipState=Flip.getState(CARDS);
        clearTimeout(flipWait); flipWait=setTimeout(function(){flipState=null},800);
      };
      document.addEventListener("click",onTab,true);
      undo.push(function(){document.removeEventListener("click",onTab,true);clearTimeout(flipWait)});
    }
    function runFlip(){
      if(!flipState) return;
      tag2(); var s=flipState; if(!document.querySelector(CARDS)) return; flipState=null;
      u.toArray(CARDS).forEach(function(e){seen.add(e)});
      Flip.from(s,{duration:.5,ease:"power2.inOut",absolute:true,stagger:.04,
        onEnter:function(els){return gsap.fromTo(els,{autoAlpha:0,scale:.96},{autoAlpha:1,scale:1,duration:.4,clearProps:"opacity,visibility,transform"})}});
    }
    function tag2(){ u.toArray(CARDS).forEach(function(el){var h=el.querySelector("h3,h4,.pc-title"); if(h) el.setAttribute("data-flip-id",h.textContent.trim());}); }

    /* المحتوى ديناميكي: نراقب الإضافات ونفعّل كل جزء مرة واحدة */
    function collect(node){
      if(!node||node.nodeType!==1)return;
      if(node.matches&&node.matches(".rv"))pending.add(node);
      if(node.querySelectorAll)node.querySelectorAll(".rv").forEach(function(el){pending.add(el)});
      if(node.id==="myProg"||(node.querySelector&&node.querySelector("#myProg")))pendingProg=true;
    }
    var mo=new MutationObserver(function(records){
      records.forEach(function(record){record.addedNodes.forEach(collect)});
      if(sch)return;sch=true;
      requestAnimationFrame(function(){sch=false;if(window.Flip)runFlip();if(pending.size){var nodes=Array.from(pending);pending.clear();arm(nodes)}if(pendingProg){pendingProg=false;armProg()}});
    });
    mo.observe(document.body,{childList:true,subtree:true});
    arm();armProg();

    return function(){ mo.disconnect(); undo.forEach(function(f){f()}); clearTimeout(rf); delete window.__shfArmReveals; root.classList.remove("gsap-on"); };
  });
  window.addEventListener("pagehide",function(){mm.revert()});
});
