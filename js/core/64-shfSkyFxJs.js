
(function(){
  var root=document.documentElement;
  document.addEventListener("click",function(e){
    if(!e.target.closest||!e.target.closest("#themeBtn"))return;
    setTimeout(function(){
      var old=document.getElementById("skyPop");if(old)old.remove();
      var d=document.createElement("div");d.id="skyPop";d.setAttribute("aria-hidden","true");
      d.style.background=(root.getAttribute("data-theme")==="dark"?'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 120 90%27%3E%3Ccircle cx=%2776%27 cy=%2730%27 r=%2722%27 fill=%27%23FFF3B0%27/%3E%3Cg transform=%27translate%2812 28%29 scale%282.3%29%27 fill=%27%239FB0EA%27%3E%3Ccircle cx=%2710%27 cy=%2714%27 r=%277%27/%3E%3Ccircle cx=%2719%27 cy=%2710%27 r=%279%27/%3E%3Ccircle cx=%2729%27 cy=%2714%27 r=%277%27/%3E%3Crect x=%2710%27 y=%2713%27 width=%2719%27 height=%278%27/%3E%3C/g%3E%3C/svg%3E")':'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 120 90%27%3E%3Ccircle cx=%2770%27 cy=%2735%27 r=%2729%27 fill=%27%23FFD43B%27 opacity=%27.35%27/%3E%3Ccircle cx=%2770%27 cy=%2735%27 r=%2724%27 fill=%27%23FFC107%27/%3E%3Cg transform=%27translate%2810 45%29 scale%281.6%29%27 fill=%27%23fff%27%3E%3Ccircle cx=%2710%27 cy=%2714%27 r=%277%27/%3E%3Ccircle cx=%2719%27 cy=%2710%27 r=%279%27/%3E%3Ccircle cx=%2729%27 cy=%2714%27 r=%277%27/%3E%3Crect x=%2710%27 y=%2713%27 width=%2719%27 height=%278%27/%3E%3C/g%3E%3C/svg%3E")')+" center/contain no-repeat";
      document.body.appendChild(d);setTimeout(function(){d.remove()},1600);
    },120);
  });
})();
