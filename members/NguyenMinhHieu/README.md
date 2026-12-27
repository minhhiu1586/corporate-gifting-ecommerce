# Không gian làm việc của Nguyễn Minh Hiếu (`24110211`)

Vai trò: SV1 (Backend, Services và Security).
Các mã công việc: `M0.1`, `M1.1`, `M2.1`, `M3.1`, `M4.1`, `M5.1`, `M7.1`.

## Danh sách đầu việc chính
1. Thiết kế sơ đồ ERD MySQL 8.0, Class Diagram và đặc tả hợp đồng REST API tại `docs/specs/03-erd-api-spec.md`.
2. Cài đặt Spring Boot 3, JPA Entity MySQL, Spring Security (BCrypt, JWT Bearer và cookie HttpOnly cho Refresh Token), phân quyền RBAC, chống SQLi/XSS/CSRF, rate-limit và ghi `nhat_ky_an_toan`.
3. Viết API sản phẩm, danh mục, chiến dịch mùa vụ, lưu thiết kế Canvas (Cloudinary), sinh QR động (ZXing) và ghi nhận `luot_quet_qr` có chống spam.
4. Viết API giỏ hàng, đặt hàng nhiều địa chỉ, chiết khấu theo số lượng, tính phí ship bằng công thức Haversine theo khu vực, thanh toán PayOS (VietQR động, HMAC-SHA256) và xuất hóa đơn PDF (OpenPDF) có mã xác thực.
5. Viết API voucher, lịch sự kiện khách lưu và `@Scheduled` gửi email nhắc sự kiện/giỏ hàng bỏ quên qua Brevo REST API.
6. Deploy Backend và MySQL (Render/Railway và Aiven/TiDB Cloud), đo độ trễ API và viết phần Kiến trúc, CSDL, Dịch vụ TMĐT và Bảo mật trong báo cáo.
