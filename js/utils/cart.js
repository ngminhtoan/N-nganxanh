// js/utils/cart.js
// Giỏ hàng lưu trong localStorage dạng [{ productId, quantity }].
// Không cho phép số lượng mua vượt quá tồn kho (stock) của sản phẩm.

import { KEYS, getItem, setItem, getProducts, isProductApproved } from "./storage.js";

/** Lấy các dòng sản phẩm trong giỏ hàng. */
export function getCart(){
  return getItem(KEYS.CART, []);
}

/** Lưu giỏ hàng và cập nhật bộ đếm trên biểu tượng giỏ. */
function saveCart(cart){
  setItem(KEYS.CART, cart);
  refreshCartBadge();
}

/**
 * Thêm sản phẩm vào giỏ, giới hạn theo tồn kho.
 * Trả về { ok, message } để trang gọi hàm này hiển thị phản hồi phù hợp.
 */
export function addToCart(productId, quantity = 1){
  const product = getProducts().find(p => p.id === Number(productId));
  if(!product) return { ok: false, message: "Sản phẩm không tồn tại." };
  if(!isProductApproved(product)) return { ok: false, message: "Sản phẩm đang chờ quản trị viên duyệt." };
  if(product.stock <= 0) return { ok: false, message: "Sản phẩm tạm hết hàng." };
  if(product.seasonStatus === "out-of-season") return { ok: false, message: "Sản phẩm đã hết mùa." };
  if(product.priceType === "contact") return { ok: false, message: "Vui lòng liên hệ nhà vườn để đặt sản phẩm này." };

  const cart = getCart();
  const existing = cart.find(i => i.productId === product.id);
  const currentQty = existing ? existing.quantity : 0;
  const nextQty = Math.min(currentQty + quantity, product.stock);

  if(existing) existing.quantity = nextQty;
  else cart.push({ productId: product.id, quantity: nextQty });

  saveCart(cart);
  return { ok: true, message: "Đã thêm vào giỏ hàng.", capped: nextQty < currentQty + quantity };
}

/** Cập nhật số lượng sản phẩm trong giỏ theo tồn kho. */
export function updateCartQuantity(productId, quantity){
  const product = getProducts().find(p => p.id === Number(productId));
  const cart = getCart();
  const item = cart.find(i => i.productId === Number(productId));
  if(!item) return;
  let qty = Math.max(1, quantity);
  if(product && isProductApproved(product)) qty = Math.min(qty, product.stock);
  item.quantity = qty;
  saveCart(cart);
}

/** Xóa một sản phẩm khỏi giỏ hàng. */
export function removeFromCart(productId){
  const cart = getCart().filter(i => i.productId !== Number(productId));
  saveCart(cart);
}

/** Xóa nhiều sản phẩm khỏi giỏ hàng. */
export function removeCartItems(productIds){
  const ids = new Set(productIds.map(Number));
  saveCart(getCart().filter(item => !ids.has(Number(item.productId))));
}

/** Xóa toàn bộ sản phẩm khỏi giỏ hàng. */
export function clearCart(){
  saveCart([]);
}

/** Danh sách giỏ hàng kèm thông tin sản phẩm đầy đủ (để render). */
export function getCartWithProducts(){
  const products = getProducts();
  return getCart()
    .map(item => ({ ...item, product: products.find(p => p.id === item.productId) }))
    .filter(i => i.product && isProductApproved(i.product));
}

/** Đếm tổng số lượng sản phẩm trong giỏ. */
export function cartCount(){
  return getCartWithProducts().reduce((sum, i) => sum + i.quantity, 0);
}

/** Tính tổng tiền giỏ hàng. */
export function cartTotal(){
  return getCartWithProducts().reduce((sum, i) => sum + i.product.price * i.quantity, 0);
}

/** Cập nhật số hiển thị trên icon giỏ hàng ở header, nếu header đã render. */
export function refreshCartBadge(){
  const badge = document.getElementById("cart-count");
  if(badge) badge.textContent = cartCount();
}
