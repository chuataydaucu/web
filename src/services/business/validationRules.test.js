import { describe, it, expect } from 'vitest';
import {
  isValidVietnamPhone,
  validateRegistrationInput,
  validateStockForCart,
} from './validationRules';

describe('Nghiệp vụ Kiểm tra dữ liệu & Tồn kho (validationRules)', () => {
  describe('isValidVietnamPhone - Kiểm tra định dạng SĐT Việt Nam', () => {
    it('chấp nhận SĐT 10-11 số bắt đầu bằng 0 hoặc +84', () => {
      expect(isValidVietnamPhone('0987654321')).toBe(true);
      expect(isValidVietnamPhone('01234567890')).toBe(true);
      expect(isValidVietnamPhone('+84987654321')).toBe(true);
    });

    it('từ chối SĐT rỗng, chứa chữ cái, sai đầu số hoặc thiếu/thừa chữ số', () => {
      expect(isValidVietnamPhone('')).toBe(false);
      expect(isValidVietnamPhone('098765432')).toBe(false); // 9 số (biên dưới)
      expect(isValidVietnamPhone('098765432109')).toBe(false); // 12 số (biên trên)
      expect(isValidVietnamPhone('1987654321')).toBe(false); // sai đầu số
      expect(isValidVietnamPhone('0987abc321')).toBe(false); // chứa chữ
    });
  });

  describe('validateRegistrationInput - Validate form đăng ký', () => {
    const validForm = {
      username: 'duyanh03',
      email: 'duyanh@gmail.com',
      phone: '0987654321',
      password: 'password123',
      confirmPassword: 'password123',
    };

    it('hợp lệ khi tất cả trường đều đúng chuẩn', () => {
      expect(validateRegistrationInput(validForm)).toEqual({ valid: true, message: '' });
    });

    it('báo lỗi khi bỏ trống trường bắt buộc', () => {
      const res = validateRegistrationInput({ ...validForm, email: '   ' });
      expect(res.valid).toBe(false);
      expect(res.message).toContain('đầy đủ thông tin');
    });

    it('báo lỗi khi mật khẩu < 6 ký tự (biên 5 ký tự) và chấp nhận biên 6 ký tự', () => {
      const tooShort = validateRegistrationInput({
        ...validForm,
        password: '12345',
        confirmPassword: '12345',
      });
      expect(tooShort.valid).toBe(false);

      const exactBoundary = validateRegistrationInput({
        ...validForm,
        password: '123456',
        confirmPassword: '123456',
      });
      expect(exactBoundary.valid).toBe(true);
    });

    it('báo lỗi khi mật khẩu xác nhận không khớp', () => {
      const res = validateRegistrationInput({ ...validForm, confirmPassword: 'khac' });
      expect(res.valid).toBe(false);
      expect(res.message).toContain('không khớp');
    });
  });

  describe('validateStockForCart - Ràng buộc tồn kho giỏ hàng', () => {
    it('chặn sản phẩm đã hết hàng (stock = 0)', () => {
      const res = validateStockForCart({ name: 'Nhà Giả Kim', stock: 0 }, 0, 1);
      expect(res.valid).toBe(false);
      expect(res.message).toContain('hết hàng');
    });

    it('cho phép thêm khi tổng số lượng <= tồn kho (giá trị biên bằng stock)', () => {
      const res = validateStockForCart({ name: 'Conan Tập 100', stock: 13 }, 10, 3);
      expect(res.valid).toBe(true);
    });

    it('chặn thêm khi tổng số lượng vượt quá tồn kho (biên stock + 1)', () => {
      const res = validateStockForCart({ name: 'Conan Tập 100', stock: 13 }, 10, 4);
      expect(res.valid).toBe(false);
      expect(res.message).toContain('chỉ còn 13');
    });
  });
});
