
// الشات متاح فقط لمن سجّل دخوله وهو مشترك في كورس واحد على الأقل (غيّر القيمة لـ false لو عايزه لكل من سجّل دخول)
const CHAT_REQUIRE_SUB = true;
function chatAllowed() {
  return true; // الشات مفتوح للكل من غير اشتراك
  if (!CHAT_REQUIRE_SUB || currentStudent.isAdmin) return true;
  return COURSES.some((c) => { try { return !!c.isActive(currentStudent); } catch (_) { return false; } });
}
(function () {
  const b = document.createElement("button"); b.id = "chatFab"; b.type = "button"; b.textContent = "💬";
  b.setAttribute("aria-label", "تواصل مع الشيخ أو الدعم الفني"); b.title = "تواصل مع الشيخ / الدعم";
  b.onclick = () => { chatOpen ? closeChat() : openChat(); };
  document.body.appendChild(b);
  const _badge = chatBadge;
  chatBadge = function () {
    _badge();
    const n = chatUnread(); let e = b.querySelector("i");
    if (n) { if (!e) { e = document.createElement("i"); b.appendChild(e); } e.textContent = String(n); } else if (e) e.remove();
  };
  function sync() {
    const ok = chatAllowed();
    b.classList.toggle("show", ok);
    document.querySelectorAll('#sideNav .sb-item[data-k="chat"]').forEach((x) => { x.style.display = ok ? "" : "none"; });
    if (!ok && chatOpen) closeChat();
  }
  setInterval(sync, window.shfMobile ? 8000 : 1200); sync();
})();
