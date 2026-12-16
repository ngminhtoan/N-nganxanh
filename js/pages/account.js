// js/pages/account.js
import { initStorage } from "../utils/storage.js";
import { getCurrentUser, requireLogin, logout } from "../utils/auth.js";
import { renderHeader } from "../components/header.js";
import { renderFooter } from "../components/footer.js";

initStorage();
renderHeader("");
renderFooter();

if(getCurrentUser()?.type === "admin"){
  window.location.replace("sadmin/index.html");
}else if(getCurrentUser()?.type === "farm"){
  window.location.replace("admin/index.html");
}else if(requireLogin("dang-nhap.html")){
  const user = getCurrentUser();

  document.getElementById("acc-name").textContent = user.name;
  document.getElementById("info-email").textContent = user.email;
  document.getElementById("info-phone").textContent = user.phone || "—";
  document.getElementById("info-address").textContent = user.address || "—";

  document.getElementById("logout-btn").addEventListener("click", () => {
    logout();
    window.location.href = "index.html";
  });
}
