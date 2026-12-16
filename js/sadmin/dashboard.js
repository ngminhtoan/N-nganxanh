// Bảng điều khiển quản trị hệ thống Nông Sản Xanh (dữ liệu demo lưu trên trình duyệt).
import {
  initStorage, getFarms, saveFarms, getProducts, getUsers, saveUsers,
  getOrders, setItem, KEYS,
} from "../utils/storage.js";
import { requireAdminLogin, logout } from "../utils/auth.js";
import { formatVND } from "../utils/format.js";

initStorage();
const admin = requireAdminLogin("dang-nhap.html");
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

if(admin){
  const nameEl = document.getElementById("sadmin-name");
  nameEl.textContent = admin.name || "Quản trị viên";
  document.getElementById("sadmin-logout").addEventListener("click", () => { logout(); window.location.href = "dang-nhap.html"; });
  document.getElementById("footer-year").textContent = new Date().getFullYear();
  document.getElementById("today-label").textContent = new Intl.DateTimeFormat("vi-VN", { weekday:"long", day:"numeric", month:"long", year:"numeric" }).format(new Date());

  const allProducts = () => getProducts();
  const allFarms = () => getFarms();
  const allOrders = () => getOrders();
  const farmOwner = id => getUsers().find(user => user.type === "farm" && Number(user.farmId) === Number(id));
  const farmProductCount = (farmId, products = allProducts()) => products.filter(product => Number(product.farmId) === Number(farmId)).length;
  const initials = value => String(value || "NS").trim().split(/\s+/).slice(-2).map(part => part[0]).join("").toUpperCase();
  const standardsMarkup = standards => (standards || []).length ? `<div class="sadmin-cert-chips">${standards.map(value => `<span class="sadmin-cert-chip">${esc(value)}</span>`).join("")}</div>` : `<span class="sadmin-cert-empty">Chưa cập nhật</span>`;
  const farmMarkup = (farm, products) => `<div class="sadmin-farm-cell"><span class="sadmin-farm-avatar">${esc(initials(farm.name))}${farm.image ? `<img src="../${esc(farm.image)}" alt="Logo ${esc(farm.name)}" loading="lazy" onerror="this.remove()">` : ""}</span><span><strong>${esc(farm.name)}</strong><small>${esc(farm.type || "Nhà bán nông sản")}</small></span></div>`;
  const activeOrders = orders => orders.filter(order => !["cancelled", "canceled", "refunded"].includes(order.status));
  const orderLabel = status => ({ pending:"Chờ xác nhận", shipping:"Đang giao", completed:"Hoàn tất", cancelled:"Đã hủy", canceled:"Đã hủy", refunded:"Đã hoàn tiền" }[status] || status || "Khác");
  const drawBars = (target, orders) => {
    const configs = [ ["pending", "Chờ xác nhận"], ["shipping", "Đang giao"], ["completed", "Hoàn tất"], ["cancelled", "Đã hủy"] ];
    const maximum = Math.max(1, ...configs.map(([key]) => orders.filter(order => order.status === key || (key === "cancelled" && order.status === "canceled")).length));
    document.getElementById(target).innerHTML = configs.map(([key, label]) => {
      const count = orders.filter(order => order.status === key || (key === "cancelled" && order.status === "canceled")).length;
      return `<div class="sadmin-bar-row"><span>${label}</span><div class="sadmin-bar-track"><div class="sadmin-bar-fill" style="width:${count ? Math.max(5, count / maximum * 100) : 0}%"></div></div><strong>${count}</strong></div>`;
    }).join("");
  };

  /** Dựng phần tổng quan quản trị hệ thống. */
  function renderOverview(){
    const farms = allFarms(), products = allProducts(), orders = allOrders();
    const completed = orders.filter(order => order.status === "completed");
    document.getElementById("overview-farms").textContent = farms.length;
    document.getElementById("overview-products").textContent = products.length;
    document.getElementById("overview-orders").textContent = orders.length;
    document.getElementById("overview-revenue").textContent = formatVND(completed.reduce((sum, order) => sum + Number(order.total || 0), 0));
    drawBars("overview-order-bars", orders);
    document.getElementById("overview-order-summary").textContent = `${activeOrders(orders).length} đơn đang được theo dõi`;
    const farmWarnings = farms.reduce((sum, farm) => sum + (farm.warnings || []).length, 0);
    const pendingOrders = orders.filter(order => order.status === "pending").length;
    const pendingProducts = products.filter(product => product.approvalStatus === "pending").length;
    const attention = [
      ["◇", `<strong>${pendingProducts} sản phẩm</strong> đang chờ duyệt`, "products", pendingProducts],
      ["⚑", `<strong>${farmWarnings} cảnh báo chất lượng</strong> đã ghi nhận`, "farms", farmWarnings],
      ["▤", `<strong>${pendingOrders} đơn hàng</strong> chờ xác nhận`, "reports", pendingOrders],
    ];
    document.getElementById("overview-attention").innerHTML = attention.map(([icon, message, section, count]) => `<div class="sadmin-attention-item"><span class="sadmin-attention-icon">${icon}</span><p>${message}</p>${Number(count) ? `<button type="button" data-go="${section}">Xem →</button>` : ""}</div>`).join("");
    document.getElementById("overview-farm-rows").innerHTML = farms.slice().sort((a,b) => b.id-a.id).slice(0,4).map(farm => `<tr><td>${farmMarkup(farm, products)}</td><td>${esc(farm.province || "Chưa cập nhật")}</td><td>${standardsMarkup(farm.standards)}</td><td>${farmProductCount(farm.id, products)}</td><td><span class="sadmin-status"><i></i>Đang hoạt động</span></td></tr>`).join("") || `<tr><td colspan="5" class="sadmin-empty-cell">Chưa có nhà bán nào.</td></tr>`;
  }

  /** Dựng danh sách sản phẩm cần quản trị duyệt. */
  function renderProductReviews(){
    const products = allProducts();
    const query = document.getElementById("product-review-search").value.trim().toLowerCase();
    const filter = document.getElementById("product-review-filter").value;
    const statusOf = product => product.approvalStatus || "approved";
    const pending = products.filter(product => statusOf(product) === "pending").length;
    document.getElementById("product-stat-pending").textContent = pending;
    document.getElementById("product-stat-approved").textContent = products.filter(product => statusOf(product) === "approved").length;
    document.getElementById("product-stat-rejected").textContent = products.filter(product => statusOf(product) === "rejected").length;
    document.getElementById("product-stat-total").textContent = products.length;
    document.getElementById("nav-product-count").textContent = pending;
    const farms = allFarms();
    const rows = products.filter(product => {
      const farm = farms.find(entry => Number(entry.id) === Number(product.farmId));
      const haystack = [product.name, product.category, product.origin, farm?.name, farm?.province].join(" ").toLowerCase();
      return (filter === "all" || statusOf(product) === filter) && (!query || haystack.includes(query));
    }).sort((a,b) => {
      const priority = { pending:0, rejected:1, approved:2 };
      return priority[statusOf(a)] - priority[statusOf(b)] || Number(b.id)-Number(a.id);
    });
    const body = document.getElementById("sadmin-products-body");
    body.innerHTML = rows.length ? rows.map(product => {
      const farm = farms.find(entry => Number(entry.id) === Number(product.farmId));
      const status = statusOf(product);
      const statusInfo = status === "pending"
        ? `<span class="sadmin-status sadmin-status-warning"><i></i>Chờ duyệt</span>`
        : status === "rejected"
          ? `<span class="sadmin-status sadmin-status-pending"><i></i>Cần chỉnh sửa</span><small class="sadmin-review-note">${esc(product.approvalNote || "Chưa có ghi chú")}</small>`
          : `<span class="sadmin-status"><i></i>Đã duyệt</span>`;
      const price = product.priceType === "fixed" || product.priceType === "market" ? `${formatVND(product.price)}/${esc(product.unit || "kg")}` : esc(product.priceType || "Liên hệ");
      return `<tr><td><div class="sadmin-product-cell"><span class="sadmin-product-icon">◇</span><span><strong>${esc(product.name)}</strong><small>${esc(product.category || "Nông sản")}</small></span></div></td><td>${farm ? farmMarkup(farm, products) : `<span class="sadmin-cert-empty">Nhà bán #${Number(product.farmId) || "—"}</span>`}</td><td>${esc(product.origin || farm?.province || "Chưa cập nhật")}<br><small>${esc((product.standards || []).join(", ") || "Chưa có chứng nhận")}</small></td><td><strong>${price}</strong><br><small>${Number(product.stock) || 0} ${esc(product.unit || "kg")}</small></td><td>${statusInfo}</td><td><span class="sadmin-cert-empty">—</span></td></tr>`;
    }).join("") : `<tr><td colspan="6" class="sadmin-empty-cell">Không có sản phẩm phù hợp trạng thái này.</td></tr>`;
    document.getElementById("product-review-count").textContent = `Hiển thị ${rows.length} / ${products.length} sản phẩm`;
  }

  /** Dựng danh sách nhà vườn. */
  function renderFarms(){
    const farms = allFarms(), products = allProducts();
    const query = document.getElementById("farm-search").value.trim().toLowerCase();
    const filter = document.getElementById("farm-filter").value;
    const warningsTotal = farms.reduce((sum, farm) => sum + (farm.warnings || []).length, 0);
    document.getElementById("farm-stat-total").textContent = farms.length;
    document.getElementById("farm-stat-certified").textContent = farms.filter(farm => (farm.standards || []).length).length;
    document.getElementById("farm-stat-active").textContent = farms.filter(farm => farmProductCount(farm.id, products)).length;
    document.getElementById("farm-stat-warnings").textContent = warningsTotal;
    document.getElementById("nav-farm-count").textContent = farms.length;
    const filtered = farms.filter(farm => {
      const owner = farmOwner(farm.id);
      const haystack = [farm.name, farm.type, farm.province, farm.address, owner?.email].join(" ").toLowerCase();
      if(query && !haystack.includes(query)) return false;
      if(filter === "certified" && !(farm.standards || []).length) return false;
      if(filter === "warnings" && !(farm.warnings || []).length) return false;
      return true;
    });
    const body = document.getElementById("sadmin-farms-body");
    body.innerHTML = filtered.length ? filtered.map(farm => {
      const owner = farmOwner(farm.id), warnings = farm.warnings || [];
      return `<tr><td>${farmMarkup(farm, products)}</td><td>${esc(farm.address || farm.province || "Chưa cập nhật")}<br><small>${esc(owner?.email || farm.phone || "Chưa có thông tin liên hệ")}</small></td><td>${standardsMarkup(farm.standards)}</td><td><strong>${farmProductCount(farm.id, products)}</strong></td><td>${warnings.length ? `<span class="sadmin-status sadmin-status-warning"><i></i>${warnings.length} cảnh báo</span>` : `<span class="sadmin-cert-empty">Không có</span>`}</td><td><button type="button" class="sadmin-row-button js-farm-detail" data-id="${Number(farm.id)}">Chi tiết</button></td></tr><tr class="sadmin-farm-detail-row" id="farm-detail-${Number(farm.id)}" hidden><td colspan="6"><div class="sadmin-detail-panel"><div><strong>Giới thiệu</strong><p>${esc(farm.description || "Chưa có mô tả.")}</p><span>Địa chỉ: ${esc(farm.address || farm.province || "Chưa cập nhật")}</span><span>Tiêu chuẩn: ${esc((farm.standards || []).join(", ") || "Chưa cập nhật")}</span></div><div><strong>Ghi chú nội bộ</strong><textarea class="sadmin-note-input" data-id="${Number(farm.id)}" rows="2" placeholder="Ghi chú để quản trị viên theo dõi…">${esc(farm.adminNote || "")}</textarea><button type="button" class="sadmin-primary-button js-save-farm-note" data-id="${Number(farm.id)}">Lưu ghi chú</button></div></div></td></tr>`;
    }).join("") : `<tr><td colspan="6" class="sadmin-empty-cell">Không tìm thấy nhà bán phù hợp.</td></tr>`;
    document.getElementById("farm-table-count").textContent = `Hiển thị ${filtered.length} / ${farms.length} nhà bán`;
    body.querySelectorAll(".js-farm-detail").forEach(button => button.addEventListener("click", () => { const row = document.getElementById(`farm-detail-${button.dataset.id}`); row.hidden = !row.hidden; button.textContent = row.hidden ? "Chi tiết" : "Thu gọn"; }));
    body.querySelectorAll(".js-save-farm-note").forEach(button => button.addEventListener("click", () => {
      const farmList = allFarms(), farm = farmList.find(item => Number(item.id) === Number(button.dataset.id));
      if(!farm) return;
      farm.adminNote = body.querySelector(`.sadmin-note-input[data-id="${button.dataset.id}"]`).value.trim();
      saveFarms(farmList); button.textContent = "Đã lưu ✓"; setTimeout(() => { if(button.isConnected) button.textContent = "Lưu ghi chú"; }, 1500);
    }));
  }

  /** Dựng các báo cáo thống kê. */
  function renderReports(){
    const sampleReport = {
      revenue: "929.000 ₫", orders: 7, quantity: 18, average: "132.714,286 ₫",
      orderStatuses: [["pending", "Chờ xác nhận", 3], ["shipping", "Đang giao", 0], ["completed", "Hoàn tất", 7], ["cancelled", "Đã hủy", 0]],
      categories: [["Trái cây", 6], ["Rau củ", 3], ["Gạo", 3], ["Nông sản khô", 3], ["Cà phê", 2], ["Trà", 2]],
      farms: [
        { name: "Hợp tác xã Xoài Mỹ Phương", province: "Đà Lạt", products: 5, quantity: 8, revenue: "420.000 ₫" },
        { name: "Cơ sở Sản Xuất Gạo Phước Thành", province: "Vĩnh Long", products: 4, quantity: 6, revenue: "309.000 ₫" },
        { name: "HTX Bún, Miến, Phở, Khô Chi Lăng Khánh Xuân", province: "Đắk Lắk", products: 3, quantity: 4, revenue: "200.000 ₫" },
      ],
    };
    document.getElementById("report-revenue").textContent = sampleReport.revenue;
    document.getElementById("report-orders").textContent = sampleReport.orders;
    document.getElementById("report-quantity").textContent = sampleReport.quantity;
    document.getElementById("report-average").textContent = sampleReport.average;
    const maxStatus = Math.max(1, ...sampleReport.orderStatuses.map(([, , count]) => count));
    document.getElementById("report-order-bars").innerHTML = sampleReport.orderStatuses.map(([key, label, count]) => `<div class="sadmin-bar-row"><span>${label}</span><div class="sadmin-bar-track"><div class="sadmin-bar-fill" style="width:${count ? Math.max(5, count / maxStatus * 100) : 0}%"></div></div><strong>${count}</strong></div>`).join("");
    const maxCategory = Math.max(1, ...sampleReport.categories.map(([, count]) => count));
    document.getElementById("report-categories").innerHTML = sampleReport.categories.map(([name, count]) => `<div class="sadmin-category-row"><span>${esc(name)}</span><div class="sadmin-category-track"><i style="width:${count / maxCategory * 100}%"></i></div><strong>${count}</strong></div>`).join("");
    document.getElementById("report-farm-rows").innerHTML = sampleReport.farms.map(farm => `<tr><td><strong>${esc(farm.name)}</strong></td><td>${esc(farm.province)}</td><td>${farm.products}</td><td>${farm.quantity}</td><td><strong>${farm.revenue}</strong></td></tr>`).join("");
  }

  const sections = { overview:"Tổng quan", farms:"Nhà bán nông sản", products:"Duyệt sản phẩm", reports:"Báo cáo thống kê" };
  document.querySelectorAll(".sadmin-nav [data-section]").forEach(button => button.addEventListener("click", () => {
    const key = button.dataset.section;
    document.querySelectorAll(".sadmin-nav [data-section]").forEach(item => item.classList.toggle("is-active", item === button));
    document.querySelectorAll(".sadmin-section").forEach(section => section.classList.toggle("is-visible", section.id === `section-${key}`));
    document.getElementById("breadcrumb-current").textContent = sections[key];
    if(key === "overview") renderOverview(); if(key === "farms") renderFarms(); if(key === "products") renderProductReviews(); if(key === "reports") renderReports();
  }));
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-go]");
    if(button) document.querySelector(`.sadmin-nav [data-section="${button.dataset.go}"]`)?.click();
  });
  document.getElementById("farm-search").addEventListener("input", renderFarms);
  document.getElementById("farm-filter").addEventListener("change", renderFarms);
  document.getElementById("product-review-search").addEventListener("input", renderProductReviews);
  document.getElementById("product-review-filter").addEventListener("change", renderProductReviews);
  renderOverview(); renderFarms(); renderProductReviews(); renderReports();
}
