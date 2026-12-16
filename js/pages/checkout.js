// js/pages/checkout.js
import { initStorage, getProducts, saveProducts, getOrders, saveOrders, getFarms, isProductApproved } from "../utils/storage.js";
import { getCartWithProducts, removeCartItems } from "../utils/cart.js";
import { getCurrentUser, isLoggedIn } from "../utils/auth.js";
import { renderHeader } from "../components/header.js";
import { renderFooter } from "../components/footer.js";
import { formatVND } from "../utils/format.js";
import { validateVoucher, recordVoucherUse } from "../utils/voucher.js";

initStorage();
renderHeader("");
renderFooter();

const loginRequiredBox = document.getElementById("login-required");
const checkoutContent = document.getElementById("checkout-content");

if(!isLoggedIn()){
  loginRequiredBox.style.display = "block";
  checkoutContent.style.display = "none";
}else{
  loginRequiredBox.style.display = "none";
  checkoutContent.style.display = "grid";
  initCheckout();
}

/** Khởi tạo nội dung và xử lý thanh toán. */
function initCheckout(){
  const user = getCurrentUser();
  const allCartItems = getCartWithProducts();
  const selectionKey = "nsv_checkout_product_ids";
  let selectedIds;
  try{ selectedIds = JSON.parse(sessionStorage.getItem(selectionKey)); }catch{ selectedIds = null; }
  const cart = Array.isArray(selectedIds)
    ? allCartItems.filter(item => selectedIds.map(Number).includes(Number(item.productId)))
    : allCartItems;

  if(cart.length === 0){
    checkoutContent.innerHTML = `<div class="state-box" style="grid-column:1/-1;"><div class="glyph">🛒</div><p>${allCartItems.length ? "Bạn chưa chọn sản phẩm nào để thanh toán." : "Giỏ hàng đang trống, không thể đặt hàng."}</p><a href="gio-hang.html" class="btn btn-outline">Quay lại giỏ hàng</a></div>`;
    return;
  }

  document.getElementById("co-name").value = user.name || "";
  document.getElementById("co-phone").value = user.phone || "";
  document.getElementById("co-address").value = user.address || "";

  const reviewBox = document.getElementById("order-review");
  const farms = getFarms();
  const cartByFarm = new Map();
  cart.forEach(item => {
    const farmId = Number(item.product.farmId);
    if(!cartByFarm.has(farmId)) cartByFarm.set(farmId, []);
    cartByFarm.get(farmId).push(item);
  });
  const farmEntries = [...cartByFarm.entries()].map(([farmId, items]) => ({farmId, items}));
  const farmName = farmId => farms.find(f => Number(f.id) === farmId)?.name || "Nhà vườn";
  reviewBox.innerHTML = `<div class="checkout-card-heading checkout-review-heading"><span class="checkout-card-icon" aria-hidden="true">▤</span><div><h2>Đơn hàng của bạn</h2><p>${cart.length} sản phẩm · ${farmEntries.length} nhà vườn</p></div></div><div class="checkout-review-list">${farmEntries.map(({farmId,items}) => `<section class="checkout-farm-order"><strong>${farmName(farmId)}</strong>${items.map(item => `
    <div class="order-review-item">
      <span><strong>${item.product.name}</strong><small>Số lượng: ${item.quantity}</small></span>
      <b>${formatVND(item.product.price * item.quantity)}</b>
    </div>`).join("")}</section>`).join("")}</div>`;

  const subtotal=cart.reduce((sum,item)=>sum+item.product.price*item.quantity,0);
  const totalWeight=cart.reduce((sum,item)=>{
    const unit=(item.product.unit||"").toLowerCase();
    const weight=Number(item.product.weightKg)||(unit==="kg"?1:0);
    return sum+weight*item.quantity;
  },0);
  const shippingFee=totalWeight>5?100000:30000;
  const allocate = (amount, weights) => {
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    if(!weights.length) return [];
    let remaining = amount;
    return weights.map((weight, index) => {
      const part = index === weights.length - 1 ? remaining : Math.min(remaining, Math.floor(amount * weight / (totalWeight || weights.length)));
      remaining -= part;
      return part;
    });
  };
  const vendorSubtotals = farmEntries.map(({items}) => items.reduce((sum,item) => sum + item.product.price * item.quantity, 0));
  const vendorShipping = allocate(shippingFee, vendorSubtotals);
  let appliedVoucher=null, discount=0;
  let voucherResult=null;
  const renderTotal=()=>{
    document.getElementById("checkout-subtotal").textContent=formatVND(subtotal);
    document.getElementById("checkout-shipping").textContent=formatVND(shippingFee);
    document.getElementById("checkout-discount").textContent=`−${formatVND(discount)}`;
    document.getElementById("checkout-total").textContent=formatVND(Math.max(0,subtotal+shippingFee-discount));
  };
  renderTotal();
  document.getElementById("apply-voucher").addEventListener("click",()=>{
    const result=validateVoucher(document.getElementById("voucher-code").value,cart,{shippingFee});
    if(result.ok && result.voucher.type === "freeship" && result.voucher.farmId){
      const farmIndex=farmEntries.findIndex(entry => Number(entry.farmId) === Number(result.voucher.farmId));
      result.discount=farmIndex < 0 ? 0 : Math.min(vendorShipping[farmIndex],Number(result.voucher.value));
    }
    const message=document.getElementById("voucher-message");
    message.textContent=result.message;
    message.style.color=result.ok?"var(--color-primary)":"var(--color-danger)";
    appliedVoucher=result.ok?result.voucher:null; voucherResult=result.ok?result:null; discount=result.ok?result.discount:0; renderTotal();
  });

  document.getElementById("checkout-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("co-name").value.trim();
    const phone = document.getElementById("co-phone").value.trim();
    const address = document.getElementById("co-address").value.trim();
    const note = document.getElementById("co-note").value.trim();

    if(!name || !phone || !address){
      alert("Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ nhận hàng.");
      return;
    }

    // Kiểm tra lại tồn kho lần cuối trước khi tạo đơn
    const products = getProducts();
    for(const item of cart){
      const p = products.find(pp => pp.id === item.productId);
      if(!p || !isProductApproved(p) || p.stock < item.quantity){
        alert(`Sản phẩm "${item.product.name}" hiện không thể đặt hàng. Vui lòng cập nhật giỏ hàng.`);
        return;
      }
    }

    // Trừ tồn kho
    cart.forEach(item => {
      const p = products.find(pp => pp.id === item.productId);
      p.stock -= item.quantity;
    });
    saveProducts(products);

    // Chia phí vận chuyển và ưu đãi vào từng phần đơn theo nhà vườn.
    let vendorDiscount = farmEntries.map(() => 0);
    if(appliedVoucher && voucherResult){
      let eligibleWeights = farmEntries.map(({farmId,items}) => {
        if(appliedVoucher.farmId && Number(appliedVoucher.farmId) !== farmId) return 0;
        return items.filter(item => !appliedVoucher.category || item.product.category === appliedVoucher.category)
          .reduce((sum,item) => sum + item.product.price * item.quantity, 0);
      });
      if(appliedVoucher.type === "freeship"){
        eligibleWeights = farmEntries.map(({farmId},index) => appliedVoucher.farmId && Number(appliedVoucher.farmId) !== farmId ? 0 : vendorShipping[index]);
      }
      vendorDiscount = allocate(discount, eligibleWeights);
      vendorDiscount = vendorDiscount.map((part,index) => Math.min(part, appliedVoucher.type === "freeship" ? vendorShipping[index] : vendorSubtotals[index]));
      // Any capped remainder is distributed among eligible vendors with room.
      let remainder = Math.max(0, discount - vendorDiscount.reduce((sum,part) => sum + part,0));
      for(let i=0;i<vendorDiscount.length && remainder>0;i++){
        if(!eligibleWeights[i]) continue;
        const cap = appliedVoucher.type === "freeship" ? vendorShipping[i] : vendorSubtotals[i];
        const extra = Math.min(remainder, cap-vendorDiscount[i]);
        vendorDiscount[i] += extra; remainder -= extra;
      }
    }

    // Tạo một phần đơn riêng cho từng nhà vườn trong cùng lượt thanh toán.
    const orders = getOrders();
    let nextId = orders.length ? Math.max(...orders.map(o => Number(o.id)||0)) + 1 : 1001;
    const checkoutGroupId = nextId;
    const createdAt = new Date().toISOString().slice(0, 10);
    const newOrders = farmEntries.map(({farmId,items},index) => {
      const vendorSubtotal = vendorSubtotals[index];
      const vendorTotal = Math.max(0, vendorSubtotal + vendorShipping[index] - vendorDiscount[index]);
      return {
        id: nextId++, checkoutGroupId, farmId, userId: user.id,
        customerName: name, phone, address, note,
        items: items.map(i => ({ productId: i.productId, quantity: i.quantity })),
        subtotal: vendorSubtotal, shippingFee: vendorShipping[index], discount: vendorDiscount[index],
        voucherCode: vendorDiscount[index] ? appliedVoucher?.code || null : null,
        total: vendorTotal, status: "pending", createdAt,
      };
    });
    orders.push(...newOrders);
    saveOrders(orders);
    if(appliedVoucher) recordVoucherUse(appliedVoucher.code);
    removeCartItems(cart.map(item => item.productId));
    sessionStorage.removeItem(selectionKey);

    alert(`Đặt hàng thành công! Đơn được chia thành ${newOrders.length} phần theo nhà vườn để từng nơi xác nhận riêng.`);
    window.location.href = "lich-su-don-hang.html";
  });
}
