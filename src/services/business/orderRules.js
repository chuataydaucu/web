// Tầng xử lý nghiệp vụ Đơn hàng & Thanh toán (Business Logic Layer)

export const FREE_SHIPPING_THRESHOLD = 300000;
export const SHIPPING_FEE = 30000;

export const ORDER_STATUSES = [
  'Chờ xác nhận thanh toán',
  'Chờ xử lý',
  'Đã xác nhận',
  'Đang giao',
  'Đã hoàn thành',
  'Đã hủy',
];

export const STATUS_LEVEL = {
  'Chờ xác nhận thanh toán': 0,
  'Chờ xử lý': 0,
  'Đã xác nhận': 1,
  'Đang giao': 2,
  'Đã hoàn thành': 3,
};

/**
 * Tính tổng tiền hàng trong giỏ (chưa tính phí vận chuyển và giảm giá).
 */
export const calculateCartTotal = (items = []) => {
  if (!Array.isArray(items)) return 0;
  return items.reduce((total, item) => {
    const price = Number(item?.price ?? 0);
    const qty = Number(item?.quantity ?? 0);
    if (Number.isNaN(price) || Number.isNaN(qty) || price < 0 || qty < 0) {
      return total;
    }
    return total + price * qty;
  }, 0);
};

/**
 * Tính phí vận chuyển:
 * - Đơn hàng rỗng (<= 0): 0đ
 * - Từ 300.000đ trở lên: Miễn phí (0đ)
 * - Dưới 300.000đ: 30.000đ
 */
export const calculateShippingFee = (subtotal) => {
  const amount = Number(subtotal ?? 0);
  if (Number.isNaN(amount) || amount <= 0) return 0;
  return amount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
};

/**
 * Tổng hợp chi phí đơn hàng (tạm tính, phí ship, giảm giá, tổng thanh toán cuối).
 */
export const calculateOrderSummary = (items = [], discountAmount = 0) => {
  const subtotal = calculateCartTotal(items);
  const shippingFee = calculateShippingFee(subtotal);
  const safeDiscount = Math.max(0, Math.min(Number(discountAmount) || 0, subtotal));
  const finalTotal = Math.max(0, subtotal - safeDiscount + shippingFee);

  return {
    subtotal,
    shippingFee,
    discountAmount: safeDiscount,
    finalTotal,
  };
};

/**
 * Kiểm tra quyền chuyển trạng thái đơn hàng theo vai trò:
 * - Admin: toàn quyền chuyển sang bất kỳ trạng thái hợp lệ nào.
 * - Staff: chỉ được chuyển tuần tự từng bước (+1 level) hoặc hủy trước khi Đã hoàn thành;
 *          không được chỉnh sửa đơn đã ở trạng thái "Đã hoàn thành" hoặc "Đã hủy".
 */
export const canTransitionOrderStatus = (currentStatus, targetStatus, isAdmin = false) => {
  if (!ORDER_STATUSES.includes(targetStatus)) return false;

  const normalizedCurrent = currentStatus || 'Chờ xử lý';
  if (normalizedCurrent === targetStatus) return true;
  if (isAdmin) return true;

  if (normalizedCurrent === 'Đã hoàn thành' || normalizedCurrent === 'Đã hủy') {
    return false;
  }

  if (targetStatus === 'Đã hủy') {
    return true;
  }

  const currentLevel = STATUS_LEVEL[normalizedCurrent] ?? 0;
  const targetLevel = STATUS_LEVEL[targetStatus];
  if (targetLevel === undefined) return false;

  return targetLevel === currentLevel + 1;
};
