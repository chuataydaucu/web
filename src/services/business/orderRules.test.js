import { describe, it, expect } from 'vitest';
import {
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FEE,
  calculateCartTotal,
  calculateShippingFee,
  calculateOrderSummary,
  canTransitionOrderStatus,
} from './orderRules';

describe('Nghiệp vụ Đơn hàng & Thanh toán (orderRules)', () => {
  describe('calculateCartTotal - Tính tổng tiền giỏ hàng', () => {
    it('trả về 0 khi giỏ hàng rỗng hoặc không phải mảng', () => {
      expect(calculateCartTotal([])).toBe(0);
      expect(calculateCartTotal(null)).toBe(0);
    });

    it('tính chính xác tổng tiền nhiều sản phẩm', () => {
      const items = [
        { id: '2', name: 'Conan Tập 100', price: 25000, quantity: 2 },
        { id: '3', name: 'Đắc Nhân Tâm', price: 85000, quantity: 1 },
      ];
      expect(calculateCartTotal(items)).toBe(135000);
    });

    it('bỏ qua các phần tử có giá hoặc số lượng âm / không hợp lệ', () => {
      const items = [
        { id: '1', price: -50000, quantity: 1 },
        { id: '2', price: 79000, quantity: -2 },
        { id: '3', price: 85000, quantity: 2 },
      ];
      expect(calculateCartTotal(items)).toBe(170000);
    });
  });

  describe('calculateShippingFee - Phân hoạch tương đương & Giá trị biên (Ngưỡng 300.000đ)', () => {
    it('trả về 0đ khi tổng tiền <= 0 (giá trị biên dưới)', () => {
      expect(calculateShippingFee(0)).toBe(0);
      expect(calculateShippingFee(-10000)).toBe(0);
    });

    it('tính phí 30.000đ khi tổng tiền < 300.000đ (biên 299.999đ)', () => {
      expect(calculateShippingFee(1)).toBe(SHIPPING_FEE);
      expect(calculateShippingFee(150000)).toBe(SHIPPING_FEE);
      expect(calculateShippingFee(FREE_SHIPPING_THRESHOLD - 1)).toBe(SHIPPING_FEE);
    });

    it('miễn phí vận chuyển (0đ) khi tổng tiền >= 300.000đ (biên 300.000đ và 300.001đ)', () => {
      expect(calculateShippingFee(FREE_SHIPPING_THRESHOLD)).toBe(0);
      expect(calculateShippingFee(FREE_SHIPPING_THRESHOLD + 1)).toBe(0);
      expect(calculateShippingFee(500000)).toBe(0);
    });
  });

  describe('calculateOrderSummary - Tổng hợp chi phí đơn hàng', () => {
    it('tính đúng đơn hàng có phí ship và giảm giá', () => {
      const items = [{ price: 100000, quantity: 2 }]; // 200.000đ (< 300k => ship 30k)
      const summary = calculateOrderSummary(items, 20000);
      expect(summary).toEqual({
        subtotal: 200000,
        shippingFee: 30000,
        discountAmount: 20000,
        finalTotal: 210000,
      });
    });

    it('không để giảm giá vượt quá tiền hàng (tổng thanh toán không âm)', () => {
      const items = [{ price: 50000, quantity: 1 }];
      const summary = calculateOrderSummary(items, 999999);
      expect(summary.discountAmount).toBe(50000);
      expect(summary.finalTotal).toBe(30000); // chỉ còn phí ship
    });
  });

  describe('canTransitionOrderStatus - Phân quyền chuyển trạng thái (Admin vs Staff)', () => {
    it('Admin được phép chuyển sang mọi trạng thái hợp lệ kể cả nhảy cóc', () => {
      expect(canTransitionOrderStatus('Chờ xử lý', 'Đã hoàn thành', true)).toBe(true);
      expect(canTransitionOrderStatus('Đã hoàn thành', 'Đã hủy', true)).toBe(true);
    });

    it('từ chối nếu trạng thái đích không thuộc danh sách hợp lệ', () => {
      expect(canTransitionOrderStatus('Chờ xử lý', 'Trạng thái lạ', true)).toBe(false);
    });

    it('Staff chỉ được chuyển tuần tự từng bước (+1 level)', () => {
      expect(canTransitionOrderStatus('Chờ xử lý', 'Đã xác nhận', false)).toBe(true);
      expect(canTransitionOrderStatus('Đã xác nhận', 'Đang giao', false)).toBe(true);
      expect(canTransitionOrderStatus('Đang giao', 'Đã hoàn thành', false)).toBe(true);
      // Nhảy cóc bị chặn
      expect(canTransitionOrderStatus('Chờ xử lý', 'Đang giao', false)).toBe(false);
      expect(canTransitionOrderStatus('Chờ xử lý', 'Đã hoàn thành', false)).toBe(false);
    });

    it('Staff được phép hủy đơn trước khi hoàn thành, nhưng bị chặn với đơn Đã hoàn thành / Đã hủy', () => {
      expect(canTransitionOrderStatus('Chờ xử lý', 'Đã hủy', false)).toBe(true);
      expect(canTransitionOrderStatus('Đang giao', 'Đã hủy', false)).toBe(true);
      expect(canTransitionOrderStatus('Đã hoàn thành', 'Đã hủy', false)).toBe(false);
      expect(canTransitionOrderStatus('Đã hủy', 'Chờ xử lý', false)).toBe(false);
    });
  });
});
