// Hiển thị dữ liệu doanh thu minh họa cố định; không tính hoặc lưu số liệu.
import { requireFarmLogin, logout } from "../utils/auth.js";
import { FARM_REVENUE_DEMO as data } from "../data/farm-dashboard-demo.js";

const user = requireFarmLogin("../dang-nhap.html?role=farm");

if(user){
  document.getElementById("admin-user-name").textContent = user.name;
  document.getElementById("admin-logout").addEventListener("click", () => {
    logout();
    window.location.href = "../dang-nhap.html?role=farm";
  });

  document.getElementById("rv-gross-revenue").textContent = data.gross;
  document.getElementById("rv-order-count").textContent = data.completedOrders;
  document.getElementById("rv-product-sold-count").textContent = data.productCount;
  document.getElementById("rv-period-caption").textContent = data.period.caption;
  document.getElementById("rv-period-gross").textContent = data.period.gross;
  document.getElementById("rv-period-orders").textContent = data.period.completedOrders;
  document.getElementById("rv-period-products").textContent = data.period.quantity;
  document.getElementById("rv-products-body").innerHTML = data.products.map(product => `
    <tr><td>${product.name}</td><td>${product.quantity}</td><td>${product.unitPrice}</td><td><strong>${product.revenue}</strong></td></tr>
  `).join("");
  document.getElementById("rv-net-preview").innerHTML = `
    <div class="summary-row"><span>Doanh thu (gian hàng đã bán)</span><span>${data.gross}</span></div>
    <div class="summary-row"><span>Thuế (10%)</span><span>− ${data.tax}</span></div>
    <div class="summary-row total"><span>Doanh thu sau thuế</span><span>${data.net}</span></div>`;
  document.getElementById("rv-month-chart").innerHTML = data.months.map((month, index) => `
    <div class="revenue-month" title="Tháng ${index + 1}">
      <div class="revenue-month-value">${month.label}</div>
      <div class="revenue-month-track"><span class="revenue-month-bar" style="height:${month.height}%"></span></div>
      <span class="revenue-month-label">T${index + 1}</span>
    </div>
  `).join("");
  document.getElementById("rv-history-body").innerHTML = data.history.map(record => `
    <tr><td>${record.date}</td><td>${record.gross}</td><td>${record.taxRate}</td><td>${record.tax}</td><td><strong>${record.net}</strong></td><td>${record.orders}</td></tr>
  `).join("");
}
