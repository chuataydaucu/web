# BỘ CÂU HỎI VẤN ĐÁP BẢO VỆ BÀI TẬP LỚN — NHÓM 3 (TAYFBOOK)

> **Quy tắc chấm của ThS. Phạm Ngọc Bích:** Mỗi nhóm có 10–20 phút trình bày, mở web + mã nguồn + Git. Cô không hỏi thuộc lòng định nghĩa mà hỏi **ngay trên sản phẩm của nhóm**. Trả lời được **≥ 2/3 câu hỏi** sẽ đạt điểm tối đa của từng câu.

---

## 1. Trịnh Duy Anh *(Trưởng nhóm / Scrum Master — Đăng nhập, Đăng ký OTP, Phân quyền, TDD Voucher)*
1. **Vì sao nhóm chọn Scrum mà không chọn Thác nước hay Xoắn ốc cho TayfBook?**
   * *Gợi ý trả lời*: Thời gian cố định 14 tuần với 6 SV, yêu cầu tính năng (OTP, VietQR, Voucher TDD, deploy online) thay đổi theo góp ý nên cần chia 2 Sprint để có bản web chạy được sớm thay vì chờ cuối kỳ (Thác nước) hay quá nặng chi phí quản trị rủi ro (Xoắn ốc).
2. **Mở code chỉ cho cô xem quy trình TDD của chức năng Voucher?**
   * *Gợi ý trả lời*: Mở `src/services/business/voucherService.test.js` (8 tests: rỗng, không tồn tại, `TAYF10` giảm 10% trần 50k, `GIAM30K` biên 149.999đ vs 150.000đ, hết hạn, bị tắt, không vượt tổng đơn) → chạy `npm test` (29/29 pass) → mở `voucherService.js` và bấm thử mã `TAYF10` trên trang `/checkout`.
3. **Làm sao đảm bảo Staff không gõ thẳng URL `/admin/users` để vào quản lý người dùng?**
   * *Gợi ý trả lời*: Mở `src/App.jsx`, chỉ vào component `AdminOnlyRoute` (kiểm tra `user.role !== 'admin'` → hiện Toast báo lỗi và `<Navigate to="/admin" replace />`).
4. **Tình huống đạo đức của nhóm liên quan đến nguyên tắc nào của ACM/IEEE?**
   * *Gợi ý trả lời*: Từ chối lưu `password` dạng thuần vào `localStorage` (dùng hàm `sanitizeUser` trong `AuthContext.jsx`) và không che giấu lỗi tồn kho bằng 0 — áp dụng Nguyên tắc 1 (Công chúng), 2 (Khách hàng), 3 (Sản phẩm) và 4 (Phán xét).

## 2. Trần Trung Hiếu *(Product Owner — Product Backlog, Trang chủ, Tìm kiếm/Lọc, Chi tiết & Đánh giá)*
1. **Chỉ cho cô tiêu chí chấp nhận “Cho trước – Khi – Thì” của chức năng Tìm kiếm hoặc Đăng ký?**
   * *Gợi ý trả lời*: Nêu rõ 3 vế Cho trước (Given) – Khi (When) – Thì (Then) như trong Chương 2 (mục 2.3.4) và mở `/search` bấm thử lọc theo từ khóa + danh mục + khoảng giá.
2. **Trong mã nguồn, trang Tìm kiếm đang tìm theo những trường nào?**
   * *Gợi ý trả lời*: Mở `src/pages/client/Search.jsx` (dòng 38–53): dùng `useMemo` lọc đồng thời `name`, `author`, `isbn`, `description`, `categoryIds` và `minPrice` / `maxPrice`.
3. **Yêu cầu phi chức năng có số đo của nhóm là gì và kiểm chứng thế nào?**
   * *Gợi ý trả lời*: Tải trang chủ ≤ 2,0 giây (đo tab Network), 100% không lộ `password` trong `localStorage` (tab Application), 29/29 Unit Test pass và 0 lỗi ESLint trên CI.

## 3. Trần Xuân Nguyên *(Giỏ hàng, Yêu thích & Thanh toán COD/VietQR)*
1. **Khi khách chưa đăng nhập hoặc thêm sách hết hàng (`stock = 0`) thì hệ thống xử lý thế nào?**
   * *Gợi ý trả lời*: Mở `src/context/CartContext.jsx` (`addToCart`): kiểm tra `!user`, `stock <= 0` (VD: *Nhà Giả Kim*), và `(existingItem?.quantity || 0) + addQty > stock` → chặn thêm và hiện Toast lỗi.
2. **Chỉ giá trị biên của phí vận chuyển trong code và trong Unit Test?**
   * *Gợi ý trả lời*: Mở `src/services/business/orderRules.js` (`FREE_SHIPPING_THRESHOLD = 300000`, `SHIPPING_FEE = 30000`) và `orderRules.test.js`: biên `299.999đ` tính `30.000đ`, biên `300.000đ` và `300.001đ` miễn phí `0đ`.
3. **Sau khi bấm Đặt hàng, tồn kho và trạng thái đơn cập nhật ra sao?**
   * *Gợi ý trả lời*: Mở `src/pages/client/Checkout.jsx`: kiểm tra lại tồn kho server → `POST /orders` (lưu kèm `voucherCode`, `discountAmount`) → `PATCH /products/:id` trừ tồn kho → tạo thông báo → mở Modal polling `getOrderById` mỗi 3 giây.

## 4. Lê Anh Tú *(Quản lý Sản phẩm & Danh mục Admin)*
1. **Các trường bắt buộc khi Admin thêm sách mới là gì?**
   * *Gợi ý trả lời*: Mở `src/pages/admin/ProductManage.jsx` (`handleSave`): bắt buộc Tên sách (`name`), Giá (`price`) và chọn ít nhất 1 danh mục (`categoryIds.length > 0`).
2. **Sản phẩm có thể thuộc nhiều danh mục cùng lúc không? Khớp Class Diagram như thế nào?**
   * *Gợi ý trả lời*: Có, lưu dưới dạng mảng `categoryIds[]` (quan hệ nhiều-nhiều `0..*` — `1..*` giữa `Product` và `Category` trên Class Diagram).
3. **Trang Quản lý sản phẩm có phân trang bao nhiêu bản ghi mỗi trang?**
   * *Gợi ý trả lời*: `itemsPerPage = 10`, kết hợp tìm kiếm theo tên, lọc danh mục và sắp xếp.

## 5. Nguyễn Tuấn Phong *(Quản lý Đơn hàng & Lịch sử đơn hàng)*
1. **Quyền chuyển trạng thái đơn hàng giữa Admin và Staff khác nhau ở đâu?**
   * *Gợi ý trả lời*: Mở `src/services/business/orderRules.js` (`canTransitionOrderStatus`): Admin toàn quyền; Staff chỉ được đi tuần tự từng bước (`targetLevel === currentLevel + 1`), được phép hủy trước khi hoàn thành, và bị chặn sửa đơn `Đã hoàn thành` hoặc `Đã hủy`.
2. **Sơ đồ Sequence UC11 khớp với hàm nào trong code?**
   * *Gợi ý trả lời*: `OrderManage.jsx` gọi `canTransitionOrderStatus()` từ `orderRules.js`, nếu hủy đơn thì mở Modal bắt buộc chọn/nhập lý do rồi gọi `api.patchOrder()`.
3. **Làm sao đảm bảo khách hàng vào `/profile` chỉ thấy đơn hàng của chính mình?**
   * *Gợi ý trả lời*: `api.getOrders('userId=...')` lọc chính xác theo `String(o.userId) === String(userId)`.

## 6. Nguyễn Đức Hùng *(Quản lý Người dùng, Dashboard, CI/CD, Deploy & Bảo trì)*
1. **Vì sao không thể khóa tài khoản Admin gốc và kiểm tra ở đâu?**
   * *Gợi ý trả lời*: Mở `src/pages/admin/UserManage.jsx` (`handleToggleActive`): kiểm tra `targetUser.id === '1' && targetUser.username === 'admin'` → hiện Toast lỗi và return ngay.
2. **Mở GitHub Actions giải thích pipeline CI của nhóm làm những bước gì?**
   * *Gợi ý trả lời*: Mở `.github/workflows/ci.yml`: mỗi lần `push` hoặc `pull_request` lên `main`/`develop`/`feature/**`, CI chạy tự động `npm ci` → `npm run lint` → `npm test` (29 tests) → `npm run build`.
3. **Làm sao web chạy được online trên Vercel mà không cần bật `json-server` trên máy?**
   * *Gợi ý trả lời*: Mở `src/services/api.js`: khi chạy ở tên miền khác `localhost` (`isOnlineFallbackMode()`), tầng Data Access tự động dùng dữ liệu khởi tạo từ `db.json` lưu vào `localStorage` để hỗ trợ đủ CRUD.
4. **Kể 3 loại bảo trì trong kế hoạch của nhóm và cách đánh số phiên bản?**
   * *Gợi ý trả lời*: Sửa lỗi (Corrective ~25%), Thích nghi (Adaptive ~20%, VD: chuyển sang backend PostgreSQL), Hoàn thiện (Perfective ~55%, VD: tích hợp VNPay thật); đánh số phiên bản theo Semantic Versioning `MAJOR.MINOR.PATCH` (`v1.0.0`, `v2.0.0`).
