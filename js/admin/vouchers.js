import { requireFarmLogin, logout } from "../utils/auth.js";

const user=requireFarmLogin("../dang-nhap.html?role=farm");
if(user){
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  document.getElementById("admin-user-name").textContent=user.name;
  document.getElementById("admin-logout").addEventListener("click",()=>{logout();window.location.href="../dang-nhap.html?role=farm";});
  const form=document.getElementById("voucher-form"), tbody=document.getElementById("farm-vouchers-body"), message=document.getElementById("voucher-form-message");
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const data=new FormData(form), code=String(data.get("code")).trim().toUpperCase();
    const type=data.get("type"), value=Number(data.get("value"));
    const money=n=>`${Number(n||0).toLocaleString("vi-VN")}đ`;
    const typeLabel=type==="percent"?`${value}%${data.get("maxDiscount")?` (tối đa ${money(data.get("maxDiscount"))})`:""}`:type==="freeship"?`Hỗ trợ đến ${money(value)}`:money(value);
    const category=String(data.get("category")||"");
    const start=String(data.get("startAt")||"").replace("T"," ");
    const end=String(data.get("endAt")||"").replace("T"," ");
    tbody.innerHTML=`<tr><td><strong>${esc(code)}</strong><br>${esc(data.get("name"))}</td><td>${esc(typeLabel)}</td><td>${Number(data.get("minOrder"))?`Đơn từ ${money(data.get("minOrder"))}`:"Không yêu cầu đơn tối thiểu"}${category?`<br>${esc(category)}`:"<br>Tất cả sản phẩm của gian hàng"}</td><td>${esc(start)}<br>đến ${esc(end)}</td><td>0/${esc(data.get("usageLimit"))}</td></tr>`;
    message.textContent="Đã tạo mã giảm giá mẫu bên dưới. Mã chưa được lưu hoặc phát hành.";
    message.className="voucher-form-message is-success";
    alert("Đã tạo mã giảm giá mẫu bên dưới. Mã chưa được lưu hoặc phát hành.");
  });
}
