# Quy ước kỹ thuật và bảo mật

## 1. Quy ước mã nguồn và đặt tên

Frontend dùng Next.js (App Router) với TypeScript ở chế độ strict. Backend dùng Java 17/21 với Spring Boot 3 và Spring Data JPA.

- Thư mục và route Next.js dùng `kebab-case`, ví dụ `gift-studio/`, `seasonal-campaigns/`.
- React Component dùng `PascalCase.tsx`, ví dụ `CardCanvasEditor.tsx`, `SeasonalSnowOverlay.tsx`.
- Lớp Java trong Spring Boot dùng `PascalCase.java` chia theo tầng và gói con nghiệp vụ (`controller`, `service`, `repository`, `model/entity`, `model/dto`, `mapper`, `security`, `exception`), ví dụ `PaymentService.java`.
- Cơ sở dữ liệu dùng MySQL 8.0 có 24 bảng, gồm [ảnh đánh giá](../data/migrations/UC-21-anh-danh-gia.sql), [bảng đánh giá](../data/migrations/UC-21-danh-gia-hop-qua.sql) và 22 bảng theo [erd.drawio](diagrams/erd.drawio). Bảng và cột dùng `snake_case` (khai báo bằng `@Table` và `@Column` trong JPA).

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

Khi đăng ký hoặc đăng nhập, nếu có nhiều ô cần sửa, API trả HTTP 400 kèm một thông báo cho mỗi ô trong `error.fields`. Ví dụ khi nhập sai email và bỏ trống mật khẩu đăng nhập

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Vui lòng kiểm tra lại thông tin đã nhập",
    "fields": {
      "email": "Địa chỉ email chưa hợp lệ",
      "password": "Vui lòng nhập mật khẩu"
    }
  }
}
```

Frontend hiển thị từng thông báo dưới ô có tên tương ứng và giữ lại dữ liệu đã nhập. Khi đăng ký bằng email đã dùng, API trả HTTP 409 (`DUPLICATE_EMAIL`) kèm `error.fields.email`.

Nếu không có `error.fields`, Frontend hiển thị `error.message` cho cả biểu mẫu. Hai trường hợp thường gặp là JSON sai cú pháp (400, `INVALID_REQUEST_BODY`) và sai email hoặc mật khẩu (401, `INVALID_CREDENTIALS`).

Frontend chỉ gắn lỗi 409 vào ô email khi mã lỗi là `DUPLICATE_EMAIL`. Các biểu mẫu khác cũng dùng `error.fields` nếu có. Đọc `error.code` để quyết định thao tác và hiển thị nguyên văn thông báo cho khách. Xem [hướng dẫn tích hợp](ban-giao.md#xử-lý-lỗi-trên-giao-diện).

| HTTP | Mã lỗi | Khi nào xảy ra |
| --- | --- | --- |
| 404 | `NOT_FOUND` | Không tìm thấy đường dẫn hoặc tài nguyên. |
| 405 | `METHOD_NOT_ALLOWED` | Đường dẫn có tồn tại nhưng không hỗ trợ phương thức đã gửi. Xem tiêu đề `Allow`. |
| 409 | `DATA_CONFLICT` | Dữ liệu vi phạm ràng buộc khi lưu. |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Định dạng nội dung gửi lên không được hỗ trợ. |
| 423 | `ACCOUNT_LOCKED` | Chờ hết thời gian khóa rồi đăng nhập lại. |
| 429 | `RATE_LIMIT_EXCEEDED` | Quét cùng mã QR quá nhiều lần trong một phút. |
| 503 | `PAYMENT_UNAVAILABLE`, `UPLOAD_UNAVAILABLE` | Giữ dữ liệu đã nhập, cho thử lại đúng thao tác. |

Các đường dẫn cần đăng nhập vẫn được kiểm tra quyền trước khi xử lý yêu cầu.

## 3. Yêu cầu bảo mật (Mục I.3 đề bài)

1. Mật khẩu được băm bằng `BCryptPasswordEncoder` (cost từ 10 trở lên) trong Spring Security và không trả về trường `mat_khau_bam` trong DTO response.
2. Xác thực dùng JWT Access Token (`jjwt`, mặc định 30 phút) kết hợp Refresh Token lưu trong cookie `HttpOnly`, `SameSite=Lax`, đường dẫn `/api/v1/auth`, mặc định 7 ngày. Bật `Secure` khi chạy HTTPS. Cấu hình localhost mặc định tắt thuộc tính này.
3. Phân quyền RBAC áp dụng `@PreAuthorize("hasRole('ADMIN')")` cho toàn bộ `/api/v1/admin/*`, đồng thời kiểm tra quyền sở hữu tài nguyên (`donHang.nguoiDung.maNguoiDung == maNguoiDung`) khi truy xuất đơn hàng hoặc hóa đơn.
4. Chống tấn công phổ biến:
   - SQL Injection: dùng Spring Data JPA / Hibernate với truy vấn tham số hóa, không nối chuỗi SQL thô.
   - XSS: kiểm tra dữ liệu đầu vào bằng Jakarta Validation (`@Valid`), lọc sạch nội dung lời chúc trước khi hiển thị và cấu hình Security Headers/CSP.
   - CSRF và giới hạn tần suất. Cấu hình CORS theo nguồn tin cậy, kiểm tra riêng các API nhận cookie và giới hạn tần suất cho `/api/v1/auth/login`, `/api/v1/greetings/{code}/scan` để hạn chế đăng nhập vét cạn và quét QR ảo.
5. Toàn vẹn thanh toán: kiểm tra chữ ký `HMAC-SHA256` của PayOS và đối chiếu số tiền `amount` giữa Webhook với bản ghi `don_hang` trong MySQL trước khi cập nhật trạng thái `paid`.
6. Nhật ký giám sát (`nhat_ky_an_toan`): ghi nhận các sự kiện đăng nhập thất bại, sai chữ ký thanh toán, hủy đơn bất thường và thao tác thay đổi giá hoặc chiến dịch của Admin để hiển thị lên Dashboard.

## 4. Quy chuẩn SEO và hiệu năng (Mục I.4 đề bài)

- Trang sản phẩm, danh mục và chiến dịch sự kiện render bằng SSR/SSG trên Next.js App Router, có đủ `title`, `description`, `openGraph`, `canonical` và JSON-LD Schema.
- Hiệu ứng động theo dịp (tuyết rơi, hoa mai, đèn lồng) tải chậm sau khi trang hiển thị xong, đặt `pointer-events: none` và tôn trọng `prefers-reduced-motion` để không làm giảm điểm Google Lighthouse.
- Ảnh sản phẩm dùng `next/image` (WebP/AVIF) kèm thuộc tính `alt` mô tả rõ ràng.
