# BỘ SƠ ĐỒ MÔ HÌNH HÓA HỆ THỐNG UML — WEBSITE BÁN SÁCH TAYFBOOK

> **Hướng dẫn chèn vào Word:** Các sơ đồ dưới đây viết bằng chuẩn **Mermaid**, khớp 100% với mã nguồn `src/` và dữ liệu `db.json` của dự án TayfBook. Bạn có thể dán từng khối mã vào [mermaid.live](https://mermaid.live) để xuất ảnh **PNG/SVG sắc nét** chèn trực tiếp vào Chương 2, Chương 3 và Chương 4 của Quyển báo cáo.

---

## 1. Sơ đồ Use Case tổng quát (Chương 2)

```mermaid
flowchart LR
    Guest["Khách vãng lai"]
    User["Khách hàng (user)"]
    Staff["Nhân viên (staff)"]
    Admin["Quản trị viên (admin)"]

    User --> Guest
    Admin --> Staff

    subgraph TayfBook["Hệ thống Website Bán Sách Trực Tuyến TayfBook"]
        UC1(("UC01: Xem & Tìm kiếm,\nLọc sách"))
        UC2(("UC02: Xem chi tiết sách"))
        UC3(("UC03: Đăng ký & Xác thực OTP"))
        UC4(("UC04: Đăng nhập / Đăng xuất"))
        UC5(("UC05: Quản lý Giỏ hàng\n& Yêu thích"))
        UC6(("UC06: Áp dụng Voucher\n& Thanh toán"))
        UC7(("UC07: Đánh giá sách (Review)"))
        UC8(("UC08: Xem lịch sử đơn &\nCập nhật hồ sơ"))
        UC9(("UC09: Xem Dashboard thống kê"))
        UC10(("UC10: Quản lý Sản phẩm\n& Danh mục"))
        UC11(("UC11: Quản lý & Chuyển\ntrạng thái Đơn hàng"))
        UC12(("UC12: Quản lý Người dùng\n(Khóa / Mở khóa)"))
        UC13(("UC13: Quản lý Giao diện\n& Cài đặt hệ thống"))
    end

    Guest --- UC1
    Guest --- UC2
    Guest --- UC3
    Guest --- UC4

    User --- UC5
    User --- UC6
    User --- UC7
    User --- UC8

    Staff --- UC9
    Staff --- UC10
    Staff --- UC11

    Admin --- UC12
    Admin --- UC13
```

---

## 2. Activity Diagram — Quy trình Mua sách, Áp dụng Voucher & Thanh toán (Chương 2)

```mermaid
flowchart TD
    Start(["Bắt đầu"]) --> Browse["Khách tìm kiếm / chọn sách"]
    Browse --> CheckLogin{"Đã đăng nhập?"}
    CheckLogin -- "Chưa" --> GoLogin["Chuyển sang /login đăng nhập"]
    GoLogin --> Browse
    CheckLogin -- "Rồi" --> CheckStock{"Tồn kho > 0 và\nSL <= Tồn kho?"}
    CheckStock -- "Không" --> ErrStock["Hiển thị Toast báo hết hàng /\nvượt tồn kho"]
    ErrStock --> Browse
    CheckStock -- "Có" --> AddCart["Thêm sách vào giỏ hàng (CartContext)"]
    AddCart --> GoCheckout["Chuyển sang trang Thanh toán (/checkout)"]
    GoCheckout --> InputInfo["Nhập thông tin nhận hàng &\nchọn COD / Chuyển khoản"]
    InputInfo --> HasVoucher{"Có nhập mã\nVoucher?"}
    HasVoucher -- "Có" --> ValidateVoucher{"applyVoucher()\nhợp lệ?"}
    ValidateVoucher -- "Không" --> ErrVoucher["Thông báo lỗi mã giảm giá"]
    ErrVoucher --> InputInfo
    ValidateVoucher -- "Có" --> ApplyDiscount["Trừ tiền giảm giá &\ncập nhật tổng tiền"]
    HasVoucher -- "Không" --> CalcShip["Tính phí ship (0đ nếu >= 300k,\n30k nếu < 300k)"]
    ApplyDiscount --> CalcShip
    CalcShip --> ValidateForm{"Thông tin & SĐT\nhợp lệ?"}
    ValidateForm -- "Không" --> ErrForm["Báo lỗi validate trên form"]
    ErrForm --> InputInfo
    ValidateForm -- "Có" --> ReCheckStock{"Kiểm tra lại tồn kho\ntrên API Server đủ?"}
    ReCheckStock -- "Không" --> ErrServerStock["Báo số lượng còn lại thực tế"]
    ErrServerStock --> Browse
    ReCheckStock -- "Đủ" --> CreateOrder["Tạo đơn hàng (POST /orders)\n& Trừ tồn kho (PATCH /products/:id)"]
    CreateOrder --> Notify["Tạo thông báo đơn hàng &\nXóa giỏ hàng"]
    Notify --> WaitModal["Mở Modal chờ xác nhận\n(Polling API mỗi 3 giây)"]
    WaitModal --> End(["Kết thúc"])
```

---

## 3. Class Diagram — Khớp thực thể dữ liệu & Tầng nghiệp vụ (Chương 3)

```mermaid
classDiagram
    class User {
        +String id
        +String username
        +String password
        +String fullName
        +String email
        +String phone
        +String address
        +String role
        +Boolean active
        +String createdAt
    }

    class Category {
        +String id
        +String name
    }

    class Product {
        +String id
        +String name
        +String author
        +Number price
        +Number oldPrice
        +Number discountPercentage
        +Number stock
        +String isbn
        +String image
        +String[] categoryIds
        +String description
    }

    class Order {
        +String id
        +String userId
        +String customerName
        +String phone
        +String email
        +String address
        +Number subtotal
        +Number shippingFee
        +String voucherCode
        +Number discountAmount
        +Number total
        +String paymentMethod
        +Boolean paymentConfirmed
        +String status
        +String createdAt
    }

    class OrderItem {
        +String id
        +String name
        +Number price
        +Number quantity
    }

    class Review {
        +String id
        +String productId
        +String userId
        +Number rating
        +String comment
        +String createdAt
    }

    class Notification {
        +String id
        +String userId
        +String orderId
        +String title
        +String message
        +Boolean isRead
    }

    class Voucher {
        +String code
        +String type
        +Number value
        +Number maxDiscount
        +Number minOrder
        +String expiresAt
        +Boolean active
    }

    class OrderRules {
        +FREE_SHIPPING_THRESHOLD : Number
        +SHIPPING_FEE : Number
        +calculateCartTotal(items) Number
        +calculateShippingFee(subtotal) Number
        +calculateOrderSummary(items, discount) Object
        +canTransitionOrderStatus(curr, target, isAdmin) Boolean
    }

    class VoucherService {
        +DEFAULT_VOUCHERS : Voucher[]
        +applyVoucher(rawCode, subtotal, vouchers, now) Object
    }

    class ValidationRules {
        +VIETNAM_PHONE_REGEX : RegExp
        +isValidVietnamPhone(phone) Boolean
        +validateRegistrationInput(data) Object
        +validateStockForCart(product, currQty, addQty) Object
    }

    class ApiService {
        +getProducts() Promise
        +patchProduct(id, data) Promise
        +getOrders(query) Promise
        +createOrder(data) Promise
        +patchOrder(id, data) Promise
        +getUsers(query) Promise
        +createUser(data) Promise
    }

    User "1" --> "0..*" Order : đặt hàng
    User "1" --> "0..*" Review : đánh giá
    User "1" --> "0..*" Notification : nhận thông báo
    Order "1" *-- "1..*" OrderItem : chứa
    Order "0..*" --> "0..1" Voucher : áp dụng
    Product "0..*" --> "1..*" Category : thuộc
    Product "1" --> "0..*" Review : có
    VoucherService ..> Voucher : xử lý
    OrderRules ..> Order : kiểm tra & tính toán
    ApiService ..> Product : CRUD
    ApiService ..> Order : CRUD
    ApiService ..> User : CRUD
```

---

## 4. Sequence Diagram — UC03: Đăng ký tài khoản & Xác thực OTP 6 số (Chương 3)

```mermaid
sequenceDiagram
    actor KH as Khách hàng
    participant UI as Register.jsx
    participant Val as ValidationRules
    participant Auth as AuthContext
    participant API as ApiService (db.json)

    KH->>UI: Nhập username, email, phone, password, confirmPassword
    KH->>UI: Nhấn "Đăng ký"
    UI->>Val: validateRegistrationInput(formData)
    alt Dữ liệu không hợp lệ (SĐT sai / Pass < 6 / Không khớp)
        Val-->>UI: { valid: false, message }
        UI-->>KH: Hiển thị thông báo lỗi
    else Dữ liệu hợp lệ
        UI->>Auth: checkDuplicateAccount({ username, email, phone })
        Auth->>API: getUsers()
        API-->>Auth: Danh sách users
        alt Đã tồn tại tài khoản trùng
            Auth-->>UI: { exists: true, message }
            UI-->>KH: Báo lỗi trùng thông tin
        else Không trùng lặp
            Auth-->>UI: { exists: false }
            UI-->>KH: Mở Modal chọn kênh nhận OTP (Email / SĐT)
            KH->>UI: Chọn kênh nhận OTP
            UI-->>KH: Sinh mã OTP 6 số (countdown 60s) & hiện Toast mã
            KH->>UI: Nhập mã OTP & nhấn Xác nhận
            alt OTP sai hoặc hết 60s
                UI-->>KH: Báo lỗi mã OTP không hợp lệ / hết hạn
            else OTP chính xác
                UI->>Auth: register(username, password, { email, phone })
                Auth->>API: createUser({ ..., role: 'user', active: true })
                API-->>Auth: User mới đã tạo
                Auth-->>UI: { success: true }
                UI-->>KH: Thông báo đăng ký thành công & chuyển /login
            end
        end
    end
```

---

## 5. Sequence Diagram — UC06: Áp dụng Voucher & Đặt hàng Thanh toán (Chương 3)

```mermaid
sequenceDiagram
    actor KH as Khách hàng
    participant UI as Checkout.jsx
    participant VS as VoucherService
    participant OR as OrderRules
    participant API as ApiService (db.json)
    participant Cart as CartContext

    KH->>UI: Nhập mã giảm giá (VD: TAYF10) & nhấn "Áp dụng"
    UI->>VS: applyVoucher(code, cartTotal, DEFAULT_VOUCHERS)
    VS-->>UI: { valid: true, discountAmount }
    UI->>OR: calculateOrderSummary(cart, discountAmount)
    OR-->>UI: { subtotal, shippingFee, discountAmount, finalTotal }
    UI-->>KH: Cập nhật tổng tiền thanh toán mới

    KH->>UI: Nhập thông tin nhận hàng, chọn COD/VietQR & nhấn "Đặt hàng"
    UI->>API: getProducts() (kiểm tra lại tồn kho thực tế)
    API-->>UI: Danh sách sản phẩm mới nhất
    alt Hết hàng hoặc tồn kho < số lượng đặt
        UI-->>KH: Báo lỗi số lượng tồn kho còn lại
    else Tồn kho đủ
        UI->>API: createOrder(newOrder kèm voucherCode & discountAmount)
        API-->>UI: savedOrder
        UI->>API: patchProduct(id, { stock: newStock }) (trừ tồn kho)
        UI->>API: createNotification(userId, orderId, ...)
        UI->>Cart: clearCart()
        UI-->>KH: Mở Modal chờ xác nhận (Polling getOrderById mỗi 3s)
    end
```

---

## 6. Sequence Diagram — UC11: Quản lý & Chuyển trạng thái đơn hàng (Admin vs Staff) (Chương 3)

```mermaid
sequenceDiagram
    actor NV as Nhân viên / Admin
    participant UI as OrderManage.jsx
    participant OR as OrderRules
    participant API as ApiService (db.json)

    NV->>UI: Mở trang /admin/orders
    UI->>API: getOrders()
    API-->>UI: Danh sách đơn hàng (sắp xếp mới nhất)
    NV->>UI: Chọn trạng thái mới cho đơn hàng (targetStatus)
    UI->>OR: canTransitionOrderStatus(currentStatus, targetStatus, isAdmin)
    alt Staff nhảy cóc hoặc sửa đơn Đã hoàn thành / Đã hủy
        OR-->>UI: false
        UI-->>NV: Vô hiệu hóa lựa chọn / Chặn thao tác
    else Hợp lệ
        OR-->>UI: true
        alt targetStatus == "Đã hủy"
            UI-->>NV: Mở Modal bắt buộc chọn / nhập lý do hủy
            NV->>UI: Nhập lý do & xác nhận hủy
        else Trạng thái khác
            UI-->>NV: Mở Modal xác nhận đổi trạng thái
            NV->>UI: Xác nhận
        end
        UI->>API: patchOrder(orderId, { status: targetStatus, ... })
        API-->>UI: Đơn hàng đã cập nhật
        UI-->>NV: Hiện Toast thành công & cập nhật bảng đơn hàng
    end
```

---

## 7. Sơ đồ Kiến trúc phân tầng 4 lớp & Đường ống CI/CD (Chương 3 & Chương 4)

```mermaid
flowchart TB
    subgraph L1["1. Presentation Layer (Tầng Giao diện)"]
        Pages["Client Pages & Admin Pages\n(Home, Search, Checkout, OrderManage...)"]
        Comps["UI Components\n(ClientLayout, AdminLayout, ProductCard, Modal)"]
    end

    subgraph L2["2. Application State Layer (Tầng Trạng thái)"]
        Ctx["React Contexts\n(AuthContext, CartContext, WishlistContext, ToastContext)"]
    end

    subgraph L3["3. Business Logic Layer (Tầng Xử lý nghiệp vụ — có Unit Test)"]
        Biz["src/services/business/\n(orderRules.js, validationRules.js, voucherService.js)"]
    end

    subgraph L4["4. Data Access Layer (Tầng Truy cập dữ liệu)"]
        Api["src/services/api.js"]
        DB[("Local: json-server db.json\nOnline: Seed db.json + localStorage")]
    end

    Pages --> Comps
    Pages --> Ctx
    Pages --> Biz
    Ctx --> Biz
    Ctx --> Api
    Pages --> Api
    Api --> DB
```

```mermaid
flowchart LR
    Dev["Lập trình viên\n(git push / PR)"] --> GH["GitHub Repository\n(main / feature/*)"]
    GH --> CI1["GitHub Actions\n1. npm ci"]
    CI1 --> CI2["2. npm run lint\n(ESLint)"]
    CI2 --> CI3["3. npm test\n(Vitest 29 tests)"]
    CI3 --> CI4["4. npm run build\n(Vite build)"]
    CI4 -- "Pass 100%" --> Review["Code Review &\nMerge PR + Git Tag"]
    Review --> Deploy["Vercel Auto Deploy\n(Production URL)"]
```
