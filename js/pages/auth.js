// js/pages/auth.js
import { initStorage } from "../utils/storage.js";
import { login, logout, registerCustomer, registerFarm, isLoggedIn, getCurrentUser } from "../utils/auth.js";
import { renderHeader } from "../components/header.js";
import { renderFooter } from "../components/footer.js";

initStorage();
renderHeader("");
renderFooter();

/* ---------- Trang đăng nhập ---------- */
const loginForm = document.getElementById("login-form");
if(loginForm){
  const passwordInput = document.getElementById("login-password");
  const passwordToggle = document.querySelector(".password-visibility-toggle");
  passwordToggle?.addEventListener("click", () => {
    const shouldShow = passwordInput.type === "password";
    passwordInput.type = shouldShow ? "text" : "password";
    passwordToggle.innerHTML = shouldShow
      ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a15.8 15.8 0 0 1-3 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 4.1-.8"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    passwordToggle.setAttribute("aria-label", shouldShow ? "Ẩn mật khẩu" : "Hiện mật khẩu");
    passwordToggle.setAttribute("aria-pressed", String(shouldShow));
  });

  const farmAuthMode = new URLSearchParams(window.location.search).get("role") === "farm";
  const currentUser = getCurrentUser();
  if(farmAuthMode && currentUser?.type === "farm"){
    window.location.replace("admin/index.html");
  }
  let loginRole = farmAuthMode ? "farm" : "customer";
  if(farmAuthMode){
    document.body.classList.add("farm-auth-mode");
    const brandLink = document.querySelector(".auth-panel-brand");
    if(brandLink) brandLink.href = "admin/index.html";
    document.querySelectorAll("[data-login-role]").forEach(button => {
      button.classList.toggle("is-active", button.dataset.loginRole === "farm");
    });
    const heading = document.querySelector(".auth-panel h2");
    if(heading) heading.textContent = "Đăng nhập HTX";
    const storyTitle = document.querySelector(".auth-story h1");
    if(storyTitle) storyTitle.innerHTML = "Không gian quản lý,<br><span class=\"auth-title-accent\">dành cho HTX.</span>";
    const storyText = document.querySelector(".auth-story p");
    if(storyText) storyText.textContent = "Đăng nhập để quản lý sản phẩm, đơn hàng và doanh thu của hợp tác xã.";
  }
  document.querySelectorAll("[data-login-role]").forEach(button => {
    button.addEventListener("click", () => {
      if(button.dataset.loginRole === "farm" && getCurrentUser()?.type === "farm"){
        window.location.replace("admin/index.html");
        return;
      }
      loginRole = button.dataset.loginRole;
      document.body.classList.toggle("farm-auth-mode", loginRole === "farm");
      document.querySelectorAll("[data-login-role]").forEach(item => item.classList.toggle("is-active", item === button));
      const heading = document.querySelector(".auth-panel h2");
      const subtitle = document.querySelector(".auth-panel .sub");
      if(heading) heading.textContent = loginRole === "farm" ? "Đăng nhập HTX" : "Đăng nhập";
      if(subtitle) subtitle.textContent = loginRole === "farm" ? "Đăng nhập để quản lý gian hàng và mùa vụ" : "Đăng nhập để mua sắm và theo dõi đơn hàng";
      const storyTitle = document.querySelector(".auth-story h1");
      const storyText = document.querySelector(".auth-story p");
      if(storyTitle) storyTitle.innerHTML = loginRole === "farm" ? "Không gian quản lý,<br><span class=\"auth-title-accent\">dành cho HTX.</span>" : "Nông sản chất lượng,<br><span class=\"auth-title-accent\">an tâm chọn lựa.</span>";
      if(storyText) storyText.textContent = loginRole === "farm" ? "Đăng nhập để quản lý sản phẩm, đơn hàng và doanh thu của hợp tác xã." : "Kết nối trực tiếp với nhà vườn và hợp tác xã, khám phá nông sản chất lượng từ khắp mọi miền Việt Nam.";
    });
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const note = document.getElementById("form-note");
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    clearErrors(loginForm);
    let ok = true;
    if(!isValidEmail(email)){ showFieldError("login-email", "Email không hợp lệ."); ok = false; }
    if(password.length < 6){ showFieldError("login-password", "Mật khẩu tối thiểu 6 ký tự."); ok = false; }
    if(!ok) return;

    const result = login(email, password);
    if(!result.ok){
      showNote(note, result.message, false);
      return;
    }
    const expectedType = loginRole;
    if(result.user.type !== expectedType){
      logout();
      showNote(note, loginRole === "farm" ? "Tài khoản này không thuộc HTX / Nhà vườn. Hãy chọn Khách hàng hoặc kiểm tra lại email." : "Tài khoản này không thuộc Khách hàng. Nếu bạn là HTX / Nhà vườn, hãy chọn đúng không gian đăng nhập.", false);
      return;
    }
    showNote(note, `Đăng nhập thành công! Xin chào ${result.user.name}.`, true);
    setTimeout(() => {
      window.location.replace(result.user.type === "admin" ? "sadmin/index.html" : result.user.type === "farm" ? "admin/index.html" : "tai-khoan.html");
    }, 350);
  });
}

/* ---------- Trang đăng ký ---------- */
const registerForm = document.getElementById("register-form");
if(registerForm){
  if(isLoggedIn()) window.location.replace(getSignedInLandingPage());

  let role = "customer";
  const roleButtons = document.querySelectorAll(".role-toggle button");
  const farmFields = document.getElementById("farm-only-fields");

  roleButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      role = btn.dataset.role;
      roleButtons.forEach(b => b.classList.toggle("is-active", b === btn));
      farmFields.style.display = role === "farm" ? "block" : "none";
    });
  });

  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const note = document.getElementById("form-note");
    clearErrors(registerForm);

    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;
    const confirm = document.getElementById("reg-confirm").value;
    const phone = document.getElementById("reg-phone").value.trim();
    const address = document.getElementById("reg-address").value.trim();
    const description = document.getElementById("reg-description") ? document.getElementById("reg-description").value.trim() : "";

    let ok = true;
    const nameLabel = role === "farm" ? "reg-name" : "reg-name";
    if(name.length < 2){ showFieldError(nameLabel, role === "farm" ? "Vui lòng nhập tên nhà vườn/HTX." : "Vui lòng nhập họ tên."); ok = false; }
    if(!isValidEmail(email)){ showFieldError("reg-email", "Email không hợp lệ."); ok = false; }
    if(password.length < 6){ showFieldError("reg-password", "Mật khẩu tối thiểu 6 ký tự."); ok = false; }
    if(confirm !== password){ showFieldError("reg-confirm", "Mật khẩu nhập lại không khớp."); ok = false; }
    if(phone.length < 8){ showFieldError("reg-phone", "Số điện thoại không hợp lệ."); ok = false; }
    if(address.length < 4){ showFieldError("reg-address", "Vui lòng nhập địa chỉ."); ok = false; }
    if(!ok) return;

    const result = role === "farm"
      ? registerFarm({ name, email, password, phone, address, description })
      : registerCustomer({ name, email, password, phone, address });

    if(!result.ok){
      showNote(note, result.message, false);
      return;
    }
    showNote(note, "Đăng ký thành công! Bạn có thể đăng nhập ngay bây giờ.", true);
    registerForm.reset();
  });
}

/** Kiểm tra email có đúng định dạng cơ bản hay không. */
function isValidEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

/** Chọn trang đích phù hợp với vai trò sau đăng nhập. */
function getSignedInLandingPage(){
  const user = getCurrentUser();
  if(user?.type === "admin") return "sadmin/index.html";
  return user?.type === "farm" ? "admin/index.html" : "tai-khoan.html";
}

/** Hiển thị lỗi xác thực cho trường biểu mẫu. */
function showFieldError(fieldId, message){
  const field = document.getElementById(fieldId).closest(".field");
  field.classList.add("has-error");
  field.querySelector(".field-error").textContent = message;
}
/** Xóa các lỗi xác thực trong biểu mẫu. */
function clearErrors(form){
  form.querySelectorAll(".field").forEach(f => f.classList.remove("has-error"));
}
/** Hiển thị thông báo kết quả cho người dùng. */
function showNote(el, message, success){
  el.textContent = message;
  el.classList.add("is-visible");
  el.classList.toggle("is-success", !!success);
  el.classList.toggle("is-error", !success);
}
