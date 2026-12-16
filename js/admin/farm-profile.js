// Hồ sơ nhà vườn/HTX hiển thị dữ liệu hiện có; nút lưu chỉ giữ giao diện.
import { getFarms } from "../utils/storage.js";
import { requireFarmLogin, logout } from "../utils/auth.js";

const user = requireFarmLogin("../dang-nhap.html?role=farm");

if(user){
  document.getElementById("admin-user-name").textContent = user.name;
  document.getElementById("admin-logout").addEventListener("click", () => {
    logout();
    window.location.href = "../dang-nhap.html?role=farm";
  });

  const farm = getFarms().find(item => Number(item.id) === Number(user.farmId));
  if(farm){
    document.getElementById("fp-name").value = farm.name || "";
    document.getElementById("fp-type").value = farm.type || "";
    document.getElementById("fp-province").value = farm.province || "";
    document.getElementById("fp-address").value = farm.address || "";
    document.getElementById("fp-phone").value = farm.phone || "";
    document.getElementById("fp-description").value = farm.description || "";
  }
  document.getElementById("farm-profile-form").addEventListener("submit", event => {
    event.preventDefault();
  });
}
