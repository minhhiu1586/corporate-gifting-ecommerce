# Quy ước kỹ thuật và bảo mật

## 1. Quy ước mã nguồn và đặt tên

Cả Frontend (`Next.js`) và Backend (`Express + Prisma`) dùng TypeScript ở chế độ strict.

- Thư mục và route Next.js dùng `kebab-case`, ví dụ `gift-studio/`, `seasonal-campaigns/`.
- React Component dùng `PascalCase.tsx`, ví dụ `CardCanvasEditor.tsx`, `SeasonalSnowOverlay.tsx`.
- Service, controller và file tiện ích dùng `kebab-case.ts`, ví dụ `payment-webhook.service.ts`.
- Bảng và cột trong MySQL dùng `snake_case` (khai báo bằng `@map` và `@@map` trong Prisma).

## 2. Định dạng REST API

Mọi endpoint Backend đặt dưới tiền tố `/api/v1` và trả về JSON theo mẫu thống nhất:

```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 80
  },
  "message": "OK"
}
```

Khi xảy ra lỗi:

```json
{
  "success": false,
  "error": {
    "code": "INVALID_PAYMENT_SIGNATURE",
    "message": "Chữ ký xác thực thanh toán không hợp lệ"
  }
}
```

## 3. Yêu cầu bảo mật (Mục I.3 đề bài)

1. Mật khẩu được băm bằng `bcrypt` (cost từ 10 trở lên) và không trả về trường `password_hash` trong response API.
2. Xác thực dùng JWT Access Token (hạn 15 đến 30 phút) kết hợp Refresh Token lưu trong cookie `HttpOnly`, `Secure`, `SameSite=Lax`.
3. Phân quyền RBAC áp dụng middleware `requireRole(['admin'])` cho toàn bộ `/api/v1/admin/*`, đồng thời kiểm tra quyền sở hữu tài nguyên (`order.user_id === req.user.id`) khi truy xuất đơn hàng hoặc hóa đơn.
4. Chống tấn công phổ biến:
   - SQL Injection: dùng Prisma ORM với truy vấn tham số hóa, không nối chuỗi SQL thô.
   - XSS: kiểm tra dữ liệu đầu vào bằng `zod`, lọc sạch nội dung lời chúc trước khi hiển thị, cấu hình `helmet` và CSP headers.
   - CSRF và Rate Limit: khai báo CORS whitelist rõ ràng và giới hạn tần suất gọi API cho `/auth/login`, `/greetings/:code/scan` để hạn chế đăng nhập vét cạn và quét QR ảo.
5. Toàn vẹn thanh toán: kiểm tra chữ ký HMAC và đối chiếu số tiền `amount` giữa Webhook/IPN với bản ghi `orders` trong MySQL trước khi cập nhật trạng thái `paid`.
6. Nhật ký giám sát (`security_audit_logs`): ghi nhận các sự kiện đăng nhập thất bại, sai chữ ký thanh toán, hủy đơn bất thường và thao tác thay đổi giá hoặc chiến dịch của Admin để hiển thị lên Dashboard.

## 4. Quy chuẩn SEO và hiệu năng (Mục I.4 đề bài)

- Trang sản phẩm, danh mục và chiến dịch sự kiện render bằng SSR/SSG trên Next.js App Router, có đủ `title`, `description`, `openGraph`, `canonical` và JSON-LD Schema.
- Hiệu ứng động theo dịp (tuyết rơi, hoa mai, đèn lồng) tải chậm sau khi trang hiển thị xong, đặt `pointer-events: none` và tôn trọng `prefers-reduced-motion` để không làm giảm điểm Google Lighthouse.
- Ảnh sản phẩm dùng `next/image` (WebP/AVIF) kèm thuộc tính `alt` mô tả rõ ràng.
