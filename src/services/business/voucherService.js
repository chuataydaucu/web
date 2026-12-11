// Tầng xử lý nghiệp vụ Mã giảm giá (Voucher) — Phát triển theo quy trình TDD

export const DEFAULT_VOUCHERS = [
  {
    code: 'TAYF10',
    description: 'Giảm 10% giá trị đơn hàng (tối đa 50.000đ)',
    type: 'percent',
    value: 10,
    maxDiscount: 50000,
    minOrder: 0,
    expiresAt: '2027-12-31T23:59:59Z',
    active: true,
  },
  {
    code: 'GIAM30K',
    description: 'Giảm trực tiếp 30.000đ cho đơn từ 150.000đ',
    type: 'fixed',
    value: 30000,
    minOrder: 150000,
    expiresAt: '2027-12-31T23:59:59Z',
    active: true,
  },
  {
    code: 'EXPIRED2025',
    description: 'Mã khuyến mãi cũ đã hết hạn (dùng để kiểm thử)',
    type: 'fixed',
    value: 20000,
    minOrder: 0,
    expiresAt: '2025-12-31T23:59:59Z',
    active: true,
  },
];

/**
 * Kiểm tra và tính số tiền giảm giá khi áp dụng mã Voucher cho đơn hàng.
 * @param {string} rawCode - Mã người dùng nhập
 * @param {number} subtotal - Tổng tiền hàng trước giảm giá
 * @param {Array} vouchers - Danh sách mã giảm giá hiện có
 * @param {Date} now - Thời điểm kiểm tra (cho phép truyền vào để test xác định)
 */
export const applyVoucher = (
  rawCode,
  subtotal,
  vouchers = DEFAULT_VOUCHERS,
  now = new Date()
) => {
  const code = String(rawCode || '').trim().toUpperCase();
  const orderAmount = Number(subtotal || 0);

  if (!code) {
    return {
      valid: false,
      code: '',
      discountAmount: 0,
      message: 'Vui lòng nhập mã giảm giá.',
    };
  }

  const voucher = vouchers.find((v) => String(v.code).toUpperCase() === code);
  if (!voucher) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      message: `Mã giảm giá "${code}" không tồn tại.`,
    };
  }

  if (voucher.active === false) {
    return {
      valid: false,
      code: voucher.code,
      discountAmount: 0,
      message: `Mã giảm giá "${voucher.code}" hiện không còn hiệu lực.`,
    };
  }

  if (voucher.expiresAt && new Date(voucher.expiresAt).getTime() < now.getTime()) {
    return {
      valid: false,
      code: voucher.code,
      discountAmount: 0,
      message: `Mã giảm giá "${voucher.code}" đã hết hạn sử dụng.`,
    };
  }

  const minOrder = Number(voucher.minOrder || 0);
  if (orderAmount < minOrder) {
    return {
      valid: false,
      code: voucher.code,
      discountAmount: 0,
      message: `Đơn hàng cần đạt tối thiểu ${minOrder.toLocaleString('vi-VN')}đ để dùng mã "${voucher.code}".`,
    };
  }

  let discount;
  if (voucher.type === 'percent') {
    discount = Math.floor((orderAmount * Number(voucher.value || 0)) / 100);
    if (voucher.maxDiscount) {
      discount = Math.min(discount, Number(voucher.maxDiscount));
    }
  } else {
    discount = Number(voucher.value || 0);
  }

  const safeDiscount = Math.max(0, Math.min(discount, orderAmount));

  return {
    valid: true,
    code: voucher.code,
    voucher,
    discountAmount: safeDiscount,
    message: `Áp dụng mã "${voucher.code}" thành công (-${safeDiscount.toLocaleString('vi-VN')}đ).`,
  };
};
