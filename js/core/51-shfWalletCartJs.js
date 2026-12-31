
(function () {
  var wallet = document.querySelector('.hdr-actions [title="المحفظة"]');
  var cart = document.querySelector('.hdr-actions [title="سلة الكورسات"]');
  if (!wallet || !cart) return;
  wallet.id = "walletBtn";
  cart.id = "cartBtn";
  cart.classList.add("icon-btn");

  wallet.querySelector("svg").outerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="15" height="6" rx="2" fill="#66bb6a"/><rect x="2" y="7" width="20" height="14" rx="3" fill="#c98a12"/><rect x="13" y="11" width="9" height="6" rx="2" fill="#ffd166"/><circle cx="16.5" cy="14" r="1.3" fill="#8a5700"/></svg>';
  cart.querySelector("svg").outerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l4-7M17 10l-4-7" stroke="#1565c0" stroke-width="2" stroke-linecap="round"/><path d="M4 10h16l-1.8 9.2a2 2 0 0 1-2 1.8H7.8a2 2 0 0 1-2-1.8z" fill="#fb8c00"/><rect x="2" y="8.5" width="20" height="3.5" rx="1.75" fill="#1e88e5"/><path d="M9 14v4M12 14v4M15 14v4" style="stroke:#fff;stroke-width:1.6;stroke-linecap:round"/></svg>';
  // المقابض لازم تتلوّن رغم قاعدة stroke:none
  cart.querySelector("path").style.stroke = "#1565c0";

  var panel = document.createElement("div");
  panel.id = "walletPanel";
  panel.hidden = true;
  document.body.appendChild(panel);

  wallet.addEventListener("click", function (e) {
    e.stopPropagation();
    if (!panel.hidden) { panel.hidden = true; return; }
    var amount = document.getElementById("walletAmount").textContent;
    panel.innerHTML = "<p>رصيد محفظتك</p><b></b><p></p>";
    panel.querySelector("b").textContent = amount;
    panel.lastChild.textContent = parseFloat(amount.replace(/,/g, "")) ? "رصيدك جاهز للاستخدام" : "فلوسك صفر يا صاحبي 😄";
    panel.hidden = false;
    var r = wallet.getBoundingClientRect();
    var left = r.left + r.width / 2 - panel.offsetWidth / 2;
    panel.style.left = Math.max(8, Math.min(left, innerWidth - panel.offsetWidth - 8)) + "px";
    panel.style.top = r.bottom + 10 + "px";
  });
  panel.addEventListener("click", function (e) { e.stopPropagation(); });
  document.addEventListener("click", function () { panel.hidden = true; });
  window.addEventListener("scroll", function () { panel.hidden = true; }, { passive: true });
  window.addEventListener("hashchange", function () { panel.hidden = true; });
})();
