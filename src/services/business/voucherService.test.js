import { describe, it, expect } from 'vitest';
import { applyVoucher, DEFAULT_VOUCHERS } from './voucherService';

describe('Chức năng Áp dụng Mã giảm giá (Voucher) — Phát triển theo TDD', () => {
  const fixedNow = new Date('2026-12-12T00:00:00Z');

  it('từ chối khi mã giảm giá rỗng hoặc không tồn tại', () => {
    const emptyRes = applyVoucher('   ', 200000, DEFAULT_VOUCHERS, fixedNow);
    expect(emptyRes.valid).toBe(false);
    expect(emptyRes.discountAmount).toBe(0);

    const unknownRes = applyVoucher('KHONGTONTAI', 200000, DEFAULT_VOUCHERS, fixedNow);
    expect(unknownRes.valid).toBe(false);
    expect(unknownRes.message).toContain('không tồn tại');
  });

  it('áp dụng thành công mã giảm theo phần trăm (TAYF10: giảm 10%, tối đa 50.000đ) không phân biệt hoa thường', () => {
    const res = applyVoucher('  tayf10 ', 200000, DEFAULT_VOUCHERS, fixedNow);
    expect(res.valid).toBe(true);
    expect(res.code).toBe('TAYF10');
    expect(res.discountAmount).toBe(20000);
  });

  it('giới hạn mức giảm tối đa (maxDiscount) cho mã phần trăm', () => {
    const res = applyVoucher('TAYF10', 1000000, DEFAULT_VOUCHERS, fixedNow);
    expect(res.valid).toBe(true);
    expect(res.discountAmount).toBe(50000); // 10% là 100k nhưng trần là 50k
  });

  it('áp dụng thành công mã giảm cố định (GIAM30K: giảm 30.000đ cho đơn >= 150.000đ)', () => {
    const res = applyVoucher('GIAM30K', 150000, DEFAULT_VOUCHERS, fixedNow); // giá trị biên đúng 150k
    expect(res.valid).toBe(true);
    expect(res.discountAmount).toBe(30000);
  });

  it('từ chối khi giá trị đơn hàng chưa đạt ngưỡng tối thiểu (biên 149.999đ)', () => {
    const res = applyVoucher('GIAM30K', 149999, DEFAULT_VOUCHERS, fixedNow);
    expect(res.valid).toBe(false);
    expect(res.discountAmount).toBe(0);
    expect(res.message).toContain('tối thiểu');
  });

  it('từ chối mã giảm giá đã hết hạn sử dụng', () => {
    const res = applyVoucher('EXPIRED2025', 300000, DEFAULT_VOUCHERS, fixedNow);
    expect(res.valid).toBe(false);
    expect(res.discountAmount).toBe(0);
    expect(res.message).toContain('hết hạn');
  });

  it('từ chối mã giảm giá đã bị vô hiệu hóa (active = false)', () => {
    const customVouchers = [
      { code: 'OFF50K', type: 'fixed', value: 50000, minOrder: 0, active: false },
    ];
    const res = applyVoucher('OFF50K', 200000, customVouchers, fixedNow);
    expect(res.valid).toBe(false);
    expect(res.message).toContain('không còn hiệu lực');
  });

  it('không cho phép số tiền giảm vượt quá tổng tiền hàng', () => {
    const customVouchers = [
      { code: 'BIG100K', type: 'fixed', value: 100000, minOrder: 0, active: true },
    ];
    const res = applyVoucher('BIG100K', 60000, customVouchers, fixedNow);
    expect(res.valid).toBe(true);
    expect(res.discountAmount).toBe(60000);
  });
});
