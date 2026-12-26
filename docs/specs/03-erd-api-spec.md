# 03. Thiết kế cơ sở dữ liệu (ERD MySQL), Class Diagram và đặc tả API

Các sơ đồ thiết kế đen trắng chuẩn báo cáo (mở trực tiếp bằng draw.io):
- Class Diagram UML 2.5: [../diagrams/class-diagram.drawio](../diagrams/class-diagram.drawio)
- ERD MySQL 8.0 chuẩn Crow's Foot (3NF): [../diagrams/erd.drawio](../diagrams/erd.drawio)
- Sơ đồ luồng dữ liệu DFD (Mức 0 và Mức 1): [../diagrams/dfd.drawio](../diagrams/dfd.drawio)
- Sơ đồ kiến trúc hệ thống: [../diagrams/architecture.drawio](../diagrams/architecture.drawio)

## 1. Sơ đồ lớp tổng quát (Class Diagram)

```mermaid
classDiagram
    class User {
        -id: Long
        -email: String
        -passwordHash: String
        -fullName: String
        -role: UserRole
        +register() User
        +verifyPassword(raw: String) Boolean
    }
    class CorporateCustomer {
        -companyName: String
        -taxCode: String
        +getB2BDiscountRate(qty: int) Decimal
        +isEligibleFreePremium(total: Decimal) Boolean
    }
    class SeasonalCampaign {
        -id: Long
        -themeKey: String
        -effectType: String
        -isActive: Boolean
        +activate() void
    }
    class Category {
        -id: Long
        -name: String
        -occasionTag: String
    }
    class Product {
        -id: Long
        -name: String
        -basePrice: Decimal
        -stockQty: int
        +checkStock(qty: int) Boolean
    }
    class GiftTemplate {
        -id: Long
        -name: String
        -isPremium: Boolean
        -addonFee: Decimal
    }
    class CustomDesign {
        -id: Long
        -canvasJson: Json
        -previewImageUrl: String
        -signatureUrl: String
        +calculateAddonFee() Decimal
    }
    class QrGreeting {
        -uniqueCode: String
        -messageText: String
        -videoUrl: String
        -isActive: Boolean
        +activate() void
    }
    class QrScan {
        -ipHash: String
        -deviceType: String
        -isSuspicious: Boolean
    }
    class Order {
        -orderCode: String
        -grandTotal: Decimal
        -status: OrderStatus
        -invoiceVerifyCode: String
        +calculateTotals() Decimal
        +markPaid() void
    }
    class OrderItem {
        -quantity: int
        -unitPrice: Decimal
        -addonFee: Decimal
    }
    class OrderShipment {
        -recipientName: String
        -provinceCode: String
        -itemQty: int
        -shippingFee: Decimal
    }
    class Payment {
        -provider: String
        -transactionRef: String
        -amount: Decimal
        -signatureValid: Boolean
        +verifySignature(hmac: String) Boolean
    }
    class IPaymentGateway {
        <<interface>>
        +createPaymentLink(order: Order) String
        +verifyWebhook(payload: Json, sig: String) Boolean
    }
    class PayOSGateway {
        +createPaymentLink(order: Order) String
        +verifyWebhook(payload: Json, sig: String) Boolean
    }
    class VNPayGateway {
        +createPaymentLink(order: Order) String
        +verifyWebhook(payload: Json, sig: String) Boolean
    }
    class InvoicePdfService {
        <<service>>
        +generateInvoicePdf(order: Order) String
    }

    User <|-- CorporateCustomer
    SeasonalCampaign o-- Product
    Category "1" -- "0..*" Product
    GiftTemplate "1" -- "0..*" CustomDesign
    CustomDesign "1" -- "0..1" QrGreeting
    QrGreeting "1" -- "0..*" QrScan
    User "1" -- "0..*" Order
    Order "1" *-- "1..*" OrderItem
    Order "1" *-- "1..*" OrderShipment
    Product "1" -- "0..*" OrderItem
    CustomDesign "0..1" -- "0..1" OrderItem
    Order "1" -- "0..*" Payment
    Payment ..> IPaymentGateway
    IPaymentGateway <|.. PayOSGateway
    IPaymentGateway <|.. VNPayGateway
    InvoicePdfService ..> Order
```

## 2. Sơ đồ quan hệ thực thể (ERD cho MySQL 8.0)

```mermaid
erDiagram
    users ||--o{ orders : places
    users ||--o{ custom_designs : creates
    users ||--o{ saved_events : saves
    users ||--o{ security_audit_logs : triggers
    categories ||--o{ products : contains
    seasonal_campaigns ||--o{ products : features
    gift_templates ||--o{ custom_designs : bases_on
    orders ||--|{ order_items : includes
    orders ||--|{ order_shipments : delivers_to
    orders ||--o{ payments : paid_by
    orders }o--o| vouchers : applies
    products ||--o{ order_items : ordered_in
    custom_designs ||--o| order_items : attached_to
    custom_designs ||--o| qr_greetings : generates
    qr_greetings ||--o{ qr_scans : tracked_by
    orders ||--o{ qr_greetings : activates

    users {
        bigint id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        varchar company_name
        varchar tax_code
        enum role "customer|corporate|admin"
        datetime created_at
    }

    categories {
        bigint id PK
        varchar name
        varchar slug UK
        varchar occasion_tag
    }

    seasonal_campaigns {
        bigint id PK
        varchar name
        varchar slug UK
        varchar theme_key "default|tet|noel|womens_day|mid_autumn|teachers_day"
        varchar primary_color
        varchar accent_color
        varchar effect_type "none|snow|blossom|lantern|confetti"
        varchar banner_url
        datetime start_date
        datetime end_date
        boolean is_active
    }

    products {
        bigint id PK
        bigint category_id FK
        bigint campaign_id FK
        varchar name
        varchar slug UK
        text description
        decimal base_price
        int stock_qty
        json images_json
        json combo_items_json
        boolean customizable
        boolean is_active
    }

    gift_templates {
        bigint id PK
        varchar name
        varchar occasion_tag
        varchar thumbnail_url
        json canvas_schema_json
        boolean is_premium
        decimal addon_fee
    }

    custom_designs {
        bigint id PK
        bigint user_id FK
        bigint template_id FK
        json canvas_json
        varchar preview_image_url
        varchar logo_url
        varchar signature_url
        boolean is_premium
        decimal addon_fee
        datetime created_at
    }

    vouchers {
        bigint id PK
        varchar code UK
        enum discount_type "percent|fixed"
        decimal discount_value
        decimal min_order_value
        int max_uses
        int used_count
        datetime expires_at
    }

    orders {
        bigint id PK
        varchar order_code UK
        bigint user_id FK
        bigint voucher_id FK
        decimal subtotal
        decimal b2b_discount
        decimal voucher_discount
        decimal addon_total
        decimal shipping_total
        decimal grand_total
        enum status "pending|paid|preparing|shipping|delivered|cancelled"
        varchar invoice_pdf_url
        varchar invoice_verify_code UK
        varchar utm_source
        varchar utm_campaign
        datetime created_at
    }

    order_items {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        bigint custom_design_id FK
        int quantity
        decimal unit_price
        decimal addon_fee
    }

    order_shipments {
        bigint id PK
        bigint order_id FK
        varchar recipient_name
        varchar recipient_phone
        varchar address_line
        varchar province_code
        varchar province_name
        decimal lat
        decimal lng
        int item_qty
        decimal shipping_fee
        enum status "pending|shipped|delivered"
    }

    payments {
        bigint id PK
        bigint order_id FK
        varchar provider "payos|vnpay"
        varchar transaction_ref UK
        decimal amount
        enum status "pending|success|failed"
        boolean signature_valid
        json raw_payload
        datetime paid_at
    }

    qr_greetings {
        bigint id PK
        varchar unique_code UK
        bigint order_id FK
        bigint custom_design_id FK
        varchar sender_company
        varchar recipient_name
        text message_text
        varchar video_url
        boolean is_active
        datetime created_at
    }

    qr_scans {
        bigint id PK
        bigint greeting_id FK
        varchar ip_hash
        varchar device_type
        boolean is_suspicious
        datetime scanned_at
    }

    saved_events {
        bigint id PK
        bigint user_id FK
        varchar event_title
        varchar occasion_tag
        date event_date
        int remind_days_before
        int last_reminded_year
    }

    event_logs {
        bigint id PK
        varchar session_id
        bigint user_id FK
        varchar event_name "page_view|product_view|open_editor|add_to_cart|begin_checkout|purchase"
        bigint product_id
        varchar utm_source
        varchar utm_medium
        varchar utm_campaign
        varchar device_type
        json metadata_json
        datetime created_at
    }

    security_audit_logs {
        bigint id PK
        bigint user_id FK
        varchar event_type "LOGIN_FAILED|PAYMENT_SIGNATURE_MISMATCH|ABNORMAL_CANCEL|SUSPICIOUS_QR_SCAN|ADMIN_ACTION"
        varchar severity "low|medium|high"
        varchar ip_hash
        json details_json
        datetime created_at
    }
```

## 3. Hợp đồng REST API (`/api/v1`)

Bảng tính chi tiết 41 endpoint kết nối FE và BE (kèm Request, Response, HTTP Status và cột Trạng thái theo dõi tích hợp): [danh-sach-api.xlsx](danh-sach-api.xlsx).

### 3.1. Xác thực và tài khoản
- `POST /api/v1/auth/register` (API-01) tạo tài khoản `KHACH_HANG` hoặc `DOANH_NGHIEP`. Cả hai đều cần số điện thoại. Doanh nghiệp phải nhập thêm tên công ty và mã số thuế. Với tài khoản cá nhân, API bỏ qua hai trường này. Nếu `vaiTro` bị bỏ trống hoặc có giá trị khác hai loại trên, API trả HTTP 400 kèm `error.fields.vaiTro`. Khi thành công, API trả HTTP 201 kèm thông tin tài khoản.
- `POST /api/v1/auth/login` (API-02) nhận email và mật khẩu, trả `accessToken` cùng thông tin người dùng và đặt cookie `refreshToken` dạng `HttpOnly`. Backend ghi nhận các lần đăng nhập thất bại trong `security_audit_logs`.
- `POST /api/v1/auth/refresh` (API-03) dùng cookie `refreshToken` để cấp `accessToken` mới.
- `POST /api/v1/auth/logout` (API-04) yêu cầu trình duyệt xóa cookie `refreshToken`. Frontend xóa `accessToken` đã lưu.
- `GET /api/v1/auth/me` (API-05) trả thông tin tài khoản ứng với `accessToken` trong tiêu đề `Authorization: Bearer <JWT>`.

Theo REQ-001, Frontend kiểm tra xác nhận mật khẩu trước khi gửi API-01 và gọi API-02 ngay sau khi nhận HTTP 201 để khách tự đăng nhập. Khi API trả lỗi, Frontend đọc `error.fields` theo [quy ước phản hồi](../quy-uoc-ky-thuat.md#2-định-dạng-rest-api).

### 3.2. Storefront, sản phẩm và chiến dịch mùa vụ
- `GET /api/v1/campaigns/active`: lấy cấu hình chiến dịch mùa vụ đang kích hoạt (theme, màu sắc, banner, hiệu ứng).
- `GET /api/v1/campaigns/:slug`: lấy thông tin trang chiến dịch theo sự kiện.
- `GET /api/v1/products`: tìm kiếm và lọc sản phẩm theo `q`, `category`, `occasion`, `minPrice`, `maxPrice`, `customizable`, `sort`, `page`, `limit`.
- `GET /api/v1/products/:slug`: chi tiết hộp quà, thành phần combo và đánh giá.

### 3.3. Canvas Studio và QR lời chúc
- `GET /api/v1/templates?occasion=...`: danh sách mẫu thiệp và hộp quà (`standard` và `premium`).
- `POST /api/v1/uploads/media`: tải logo doanh nghiệp hoặc ảnh preview thiết kế lên Cloudinary.
- `POST /api/v1/designs`: lưu thiết kế Canvas, chữ ký điện tử và sinh mã `qr_greetings` (`unique_code`).
- `GET /api/v1/greetings/:code`: trả nội dung thiệp và video lời chúc cho người nhận.
- `POST /api/v1/greetings/:code/scan`: ghi nhận lượt quét QR và kiểm tra giới hạn chống spam.

### 3.4. Giỏ hàng, đặt hàng nhiều địa chỉ, thanh toán và PDF
- `POST /api/v1/shipping/quote`: tính phí vận chuyển cho danh sách nhiều địa chỉ (`province_code`, `lat`, `lng`, `qty`).
- `POST /api/v1/vouchers/validate`: kiểm tra điều kiện và tính mức giảm của voucher.
- `POST /api/v1/orders`: tạo đơn hàng nhiều địa chỉ kèm chiết khấu B2B, phụ phí Premium Add-on và tham số UTM.
- `POST /api/v1/payments/create`: tạo phiên thanh toán Sandbox (PayOS VietQR hoặc VNPay).
- `POST /api/v1/payments/webhook`: nhận Webhook/IPN từ cổng thanh toán, kiểm tra chữ ký HMAC, cập nhật đơn và xuất hóa đơn PDF.
- `GET /api/v1/orders/:code/invoice`: tải file hóa đơn PDF có mã xác thực.

### 3.5. Lịch sự kiện, tracking và Admin BI Dashboard
- `GET`, `POST`, `DELETE /api/v1/saved-events`: quản lý lịch sự kiện nhắc quà của khách hàng.
- `POST /api/v1/events/track`: ghi nhận sự kiện hành vi người dùng kèm UTM và `device_type`.
- `PATCH /api/v1/admin/campaigns/:id/activate`: kích hoạt chiến dịch mùa vụ (yêu cầu quyền `admin`).
- `GET /api/v1/admin/dashboard/overview`: chỉ số KPI tổng quan theo bộ lọc `from`, `to`, `occasion`, `utm_source`.
- `GET /api/v1/admin/dashboard/seasonal-trends`: dữ liệu chuỗi thời gian theo mùa vụ.
- `GET /api/v1/admin/dashboard/qr-reach`: tỷ lệ quét QR lời chúc và mức độ tương tác theo doanh nghiệp/chiến dịch.
- `GET /api/v1/admin/dashboard/combo-breakdown`: cơ cấu combo quà phổ biến và tỷ lệ chọn Premium Add-on (hỗ trợ xem chi tiết xuống sản phẩm).
- `GET /api/v1/admin/dashboard/geo-orders`: phân bố đơn hàng nhiều địa chỉ theo tỉnh thành Việt Nam.
- `GET /api/v1/admin/dashboard/utm-funnel`: phễu chuyển đổi và doanh thu theo nguồn traffic UTM.
- `GET /api/v1/admin/dashboard/security-monitor`: thống kê an toàn vận hành từ `security_audit_logs` và `payments`.
