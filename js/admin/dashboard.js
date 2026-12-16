// Hiển thị dữ liệu nhà vườn đang đăng nhập trên bảng điều khiển HTX.
import { initStorage, getProducts, getOrders } from "../utils/storage.js";
import { requireFarmLogin, logout } from "../utils/auth.js";
import { formatVND, formatDate, orderStatusLabel } from "../utils/format.js";

initStorage();
const user = requireFarmLogin("../dang-nhap.html?role=farm");

if(user){
  document.getElementById("admin-user-name").textContent = user.name;
  const products = getProducts().filter(p => Number(p.farmId) === Number(user.farmId));
  const productIds = new Set(products.map(p => Number(p.id)));
  const allProducts = getProducts();
  const orders = getOrders().filter(order => Number(order.farmId) === Number(user.farmId)
    || (order.items || []).some(item => productIds.has(Number(item.productId))));

  document.getElementById("stat-total-products").textContent = products.length;
  document.getElementById("stat-active-products").textContent = products.filter(p => p.stock > 0 && p.seasonStatus !== "out-of-season").length;
  document.getElementById("stat-out-products").textContent = products.filter(p => p.stock <= 0).length;
  document.getElementById("stat-pending-orders").textContent = orders.filter(o => (o.farmStatuses?.[user.farmId] || o.status) === "pending").length;
  document.getElementById("stat-shipping-orders").textContent = orders.filter(o => (o.farmStatuses?.[user.farmId] || o.status) === "shipping").length;

  const revenue = orders.filter(o => (o.farmStatuses?.[user.farmId] || o.status) === "completed").reduce((sum, order) => {
    const ownTotal = (order.items || []).reduce((subtotal, item) => {
      const product = products.find(p => Number(p.id) === Number(item.productId));
      return subtotal + (product ? Number(product.price) * Number(item.quantity) : 0);
    }, 0);
    return sum + ownTotal;
  }, 0);
  document.getElementById("stat-revenue").textContent = formatVND(revenue);
  const taxRate = 10;
  document.getElementById("stat-net-revenue").textContent = formatVND(revenue * (1 - taxRate / 100));

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5);
  document.getElementById("recent-orders-body").innerHTML = recentOrders.length
    ? recentOrders.map(order => {
      const ownSubtotal = (order.items || []).reduce((sum, item) => {
        const product = products.find(p => Number(p.id) === Number(item.productId));
        return sum + (product ? Number(product.price) * Number(item.quantity) : 0);
      }, 0);
      const wholeSubtotal = (order.items || []).reduce((sum, item) => {
        const product = allProducts.find(p => Number(p.id) === Number(item.productId));
        return sum + (product ? Number(product.price) * Number(item.quantity) : 0);
      }, 0);
      const total = Number(order.farmId) === Number(user.farmId) ? order.total
        : (wholeSubtotal ? Math.round(Number(order.total || 0) * ownSubtotal / wholeSubtotal) : ownSubtotal);
      const status = order.farmStatuses?.[user.farmId] || order.status;
      const badge = orderStatusLabel(status);
      return `<tr><td>#${order.id}</td><td>${formatDate(order.createdAt)}</td><td>${formatVND(total)}</td>
        <td><span class="badge ${badge.badgeClass}">${badge.text}</span></td></tr>`;
    }).join("")
    : '<tr><td colspan="4">Chưa có đơn hàng nào thuộc nhà vườn của bạn.</td></tr>';

  document.getElementById("admin-logout").addEventListener("click", () => {
    logout();
    window.location.href = "../dang-nhap.html?role=farm";
  });
}
