// js/pages/products.js
import { initStorage, getPublicProducts, getFarms, getVouchers } from "../utils/storage.js";
import { addToCart } from "../utils/cart.js";
import { renderHeader } from "../components/header.js";
import { renderFooter } from "../components/footer.js";
import { productCardHtml, bindAddToCartButtons, showCartNotice } from "../components/product-card.js";
import { filterProducts, sortProducts } from "../utils/filter.js";
import { CATEGORIES } from "../data/products.js";

initStorage();
renderHeader("products");
renderFooter();

const products = getPublicProducts();
const farms = getFarms();
const provinces = [...new Set(farms.map(f => f.province))].sort();
const standards = [...new Set(products.flatMap(p => p.standards || []))].sort();

const grid = document.getElementById("product-grid");
const resultCount = document.getElementById("result-count");
const sortSelect = document.getElementById("sort-select");
const filterMobileToggle = document.getElementById("filter-mobile-toggle");
const filterMobileContent = document.getElementById("filter-mobile-content");
const filterMobileMedia = window.matchMedia("(max-width: 1100px)");

/** Dựng danh sách mã giảm giá còn hiệu lực. */
function renderVouchers(){
  const box=document.getElementById("catalog-voucher-list");
  const now=new Date();
  const available=getVouchers().filter(v=>now<=new Date(v.endAt) && (v.usageLimit==null || v.usedCount<v.usageLimit));
  if(!available.length){box.innerHTML='<p class="catalog-voucher-empty">Hiện chưa có mã giảm giá.</p>';return;}
  const dateText=date=>new Date(date).toLocaleDateString("vi-VN");
  box.innerHTML=available.map(v=>{
    const offer=v.type==="freeship"?`Giảm phí vận chuyển đến ${Number(v.value).toLocaleString("vi-VN")}đ`:v.type==="percent"?`Giảm ${v.value}%${v.maxDiscount?`, tối đa ${Number(v.maxDiscount).toLocaleString("vi-VN")}đ`:""}`:`Giảm ${Number(v.value).toLocaleString("vi-VN")}đ`;
    const rules=[v.minOrder?`Đơn từ ${Number(v.minOrder).toLocaleString("vi-VN")}đ`:"",v.farmName?`Sản phẩm của ${v.farmName}`:"",v.category?`Danh mục ${v.category}`:"",v.minWeight?`Từ ${v.minWeight} kg hàng`:"",v.daysOfWeek?"Chỉ Thứ 7, Chủ Nhật":"",v.timeStart?`${v.timeStart}–${v.timeEnd}`:"",`HSD ${dateText(v.endAt)}`].filter(Boolean).join(" · ");
    return `<article class="catalog-voucher"><div class="catalog-voucher-cut" aria-hidden="true"></div><div class="catalog-voucher-offer">${offer}</div><strong class="catalog-voucher-name">${v.name}</strong><p>${rules}</p><div class="catalog-voucher-code-row"><code>${v.code}</code><button type="button" class="catalog-voucher-copy" data-voucher-code="${v.code}">Sao chép mã</button></div></article>`;
  }).join("");
}
renderVouchers();
document.getElementById("catalog-voucher-list").addEventListener("click",async event=>{
  const button=event.target.closest("[data-voucher-code]");if(!button)return;
  const code=button.dataset.voucherCode;
  try{await navigator.clipboard.writeText(code);button.textContent="Đã sao chép ✓";}
  catch{window.prompt("Sao chép mã giảm giá:",code);}
  window.setTimeout(()=>{button.textContent="Sao chép mã";},1800);
});

/** Đồng bộ trạng thái bộ lọc trên giao diện di động. */
function syncMobileFilterMenu(){
  const isSmallScreen = filterMobileMedia.matches;
  filterMobileContent.hidden = isSmallScreen;
  filterMobileToggle.setAttribute("aria-expanded", String(!isSmallScreen));
}

syncMobileFilterMenu();
filterMobileMedia.addEventListener("change", syncMobileFilterMenu);

filterMobileToggle.addEventListener("click", () => {
  const expanded = filterMobileToggle.getAttribute("aria-expanded") === "true";
  filterMobileToggle.setAttribute("aria-expanded", String(!expanded));
  filterMobileContent.hidden = expanded;
});

/* ---------- Sinh bộ lọc động ---------- */
document.getElementById("filter-category").innerHTML = radioGroup("category", "all", "Tất cả", CATEGORIES.map(c => ({ value: c.key, label: c.key })));
document.getElementById("filter-province").innerHTML = radioGroup("province", "all", "Tất cả", provinces.map(p => ({ value: p, label: p })));
const farmsForFilter = [...farms].sort((a, b) => {
  const aPriority = a.type === "Hợp tác xã" ? 0 : 1;
  const bPriority = b.type === "Hợp tác xã" ? 0 : 1;
  return aPriority - bPriority || a.name.localeCompare(b.name, "vi");
});
document.getElementById("filter-farm").innerHTML = radioGroup("farm", "all", "Tất cả", farmsForFilter.map(f => ({ value: f.id, label: f.name })));
document.getElementById("filter-standard").innerHTML = radioGroup("standard", "all", "Tất cả", standards.map(s => ({ value: s, label: s })));
document.getElementById("filter-season").innerHTML = radioGroup("season", "all", "Tất cả", [
  { value: "in-season", label: "Đang vào mùa" },
  { value: "limited", label: "Nguồn cung hạn chế" },
  { value: "pre-order", label: "Đặt trước" },
  { value: "out-of-season", label: "Đã hết mùa" },
]);

/** Tạo nhóm nút lựa chọn cho bộ lọc. */
function radioGroup(name, defaultValue, defaultLabel, options){
  const all = [{ value: defaultValue, label: defaultLabel }, ...options];
  return all.map(o => `
    <label>
      <input type="radio" name="${name}" value="${o.value}" ${o.value === defaultValue ? "checked" : ""}>
      ${o.label}
    </label>`).join("");
}

/* ---------- Đọc filter hiện tại từ form ---------- */
function readFilters(){
  const val = (name) => {
    const el = document.querySelector(`input[name="${name}"]:checked`);
    return el && el.value !== "all" ? el.value : null;
  };
  return {
    category: val("category"),
    province: val("province"),
    farmId: val("farm"),
    standard: val("standard"),
    seasonStatus: val("season"),
    minPrice: document.getElementById("price-min").value || null,
    maxPrice: document.getElementById("price-max").value || null,
  };
}

/** Áp dụng điều kiện lọc và cập nhật danh sách. */
function applyAndRender(){
  const filters = readFilters();
  let list = filterProducts(products, farms, filters);
  list = sortProducts(list, sortSelect.value);

  resultCount.textContent = `${list.length} sản phẩm`;
  if(list.length === 0){
    grid.innerHTML = `<div class="state-box" style="grid-column:1/-1;"><div class="glyph"><svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-package-x" aria-hidden="true" style="display:inline-block; width:52px; height:52px; vertical-align:middle;"><path d="M12 22V12"/><path d="m16.5 14.5 5 5"/><path d="m16.5 19.5 5-5"/><path d="M21 10.5V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l.13-.074"/><path d="M3.29 7 12 12l8.71-5"/><path d="m7.5 4.27 8.997 5.148"/></svg></div><p>Chưa có sản phẩm phù hợp bộ lọc.</p></div>`;
    return;
  }
  grid.innerHTML = list.map(p => productCardHtml(p, farms.find(f => f.id === p.farmId), "", { showOrigin: false })).join("");
  bindAddToCartButtons(grid, addToCart, showCartNotice);
}

/* ---------- Áp dụng ?cat= và ?season= từ URL (link từ trang chủ/footer) ---------- */
const urlParams = new URLSearchParams(window.location.search);
const urlCat = urlParams.get("cat");
if(urlCat){
  const radio = document.querySelector(`input[name="category"][value="${CSS.escape(urlCat)}"]`);
  if(radio) radio.checked = true;
}
const urlSeason = urlParams.get("season");
if(urlSeason){
  const radio = document.querySelector(`input[name="season"][value="${CSS.escape(urlSeason)}"]`);
  if(radio){
    radio.checked = true;
    radio.closest("[data-filter-item]").classList.add("is-open");
  }
}

document.getElementById("filter-panel").addEventListener("change", applyAndRender);
sortSelect.addEventListener("change", applyAndRender);
document.getElementById("price-min").addEventListener("input", applyAndRender);
document.getElementById("price-max").addEventListener("input", applyAndRender);
document.getElementById("filter-reset").addEventListener("click", (e) => {
  e.preventDefault();
  document.querySelectorAll('#filter-panel input[type=radio][value="all"]').forEach(r => r.checked = true);
  document.getElementById("price-min").value = "";
  document.getElementById("price-max").value = "";
  applyAndRender();
});

/* ---------- Menu xổ (accordion) cho từng nhóm bộ lọc ---------- */
document.querySelectorAll("[data-filter-item] .filter-accordion-head").forEach(head => {
  head.addEventListener("click", () => {
    head.closest("[data-filter-item]").classList.toggle("is-open");
  });
});

applyAndRender();
