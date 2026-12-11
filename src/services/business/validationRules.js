// Tầng xử lý nghiệp vụ Kiểm tra dữ liệu & Tồn kho (Business Logic Layer)

export const VIETNAM_PHONE_REGEX = /^(0|\+84)\d{9,10}$/;

/**
 * Kiểm tra số điện thoại hợp lệ tại Việt Nam (10-11 chữ số, bắt đầu bằng 0 hoặc +84).
 */
export const isValidVietnamPhone = (phone) => {
  if (!phone || typeof phone !== 'string') return false;
  return VIETNAM_PHONE_REGEX.test(phone.trim());
};

/**
 * Kiểm tra dữ liệu đầu vào khi đăng ký tài khoản khách hàng.
 */
export const validateRegistrationInput = ({
  username = '',
  email = '',
  phone = '',
  password = '',
  confirmPassword = '',
} = {}) => {
  if (!username.trim() || !email.trim() || !phone.trim() || !password || !confirmPassword) {
    return { valid: false, message: 'Vui lòng điền đầy đủ thông tin.' };
  }

  if (!isValidVietnamPhone(phone)) {
    return {
      valid: false,
      message: 'Số điện thoại phải gồm 10-11 số và bắt đầu bằng 0 hoặc +84.',
    };
  }

  if (password.length < 6) {
    return { valid: false, message: 'Mật khẩu phải có ít nhất 6 ký tự.' };
  }

  if (password !== confirmPassword) {
    return { valid: false, message: 'Mật khẩu xác nhận không khớp.' };
  }

  return { valid: true, message: '' };
};

/**
 * Kiểm tra tồn kho khi thêm sản phẩm vào giỏ hàng.
 */
export const validateStockForCart = (product, currentQtyInCart = 0, addQty = 1) => {
  if (!product) {
    return { valid: false, message: 'Sản phẩm không hợp lệ' };
  }
  const stock = Number(product.stock ?? 0);
  const reqAdd = Number(addQty ?? 1);
  const existing = Number(currentQtyInCart ?? 0);

  if (stock <= 0) {
    return { valid: false, message: `"${product.name}" hiện đã hết hàng` };
  }
  if (reqAdd <= 0 || Number.isNaN(reqAdd)) {
    return { valid: false, message: 'Số lượng thêm phải lớn hơn 0' };
  }
  if (existing + reqAdd > stock) {
    return { valid: false, message: `"${product.name}" chỉ còn ${stock} sản phẩm trong kho` };
  }
  return { valid: true, message: '' };
};
