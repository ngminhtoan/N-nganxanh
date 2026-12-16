// Dữ liệu minh họa tĩnh cho giao diện HTX/nhà vườn.
export const FARM_DASHBOARD_DEMO = {
  stats: {
    totalProducts: "1",
    activeProducts: "1",
    outOfStock: "0",
    pendingOrders: "0",
    shippingOrders: "0",
    grossRevenue: "255.000đ",
    netRevenue: "229.500đ",
  },
  recentOrders: [
    { id: "1006", date: "28/11/2026", total: "143.000đ", status: "Hoàn thành", statusClass: "badge-order-completed" },
    { id: "1001", date: "10/9/2026", total: "330.000đ", status: "Hoàn thành", statusClass: "badge-order-completed" },
  ],
};

export const FARM_REVENUE_DEMO = {
  gross: "255.000đ",
  completedOrders: "2",
  productCount: "1",
  products: [
    { name: "Xoài Cát Hòa Lộc", quantity: "3 kg", unitPrice: "85.000đ/kg", revenue: "255.000đ" },
  ],
  tax: "25.500đ",
  net: "229.500đ",
  period: { caption: "Cả năm 2026", gross: "255.000đ", completedOrders: "2", quantity: "3" },
  months: [
    { label: "—", height: 0 }, { label: "—", height: 0 }, { label: "—", height: 0 },
    { label: "—", height: 0 }, { label: "—", height: 0 }, { label: "—", height: 0 },
    { label: "—", height: 0 }, { label: "—", height: 0 }, { label: "170.000đ", height: 100 },
    { label: "—", height: 0 }, { label: "85.000đ", height: 50 }, { label: "—", height: 0 },
  ],
  history: [
    { date: "8/12/2026", gross: "255.000đ", taxRate: "10%", tax: "25.500đ", net: "229.500đ", orders: "2 đơn" },
    { date: "10/11/2026", gross: "170.000đ", taxRate: "10%", tax: "17.000đ", net: "153.000đ", orders: "1 đơn" },
  ],
};
