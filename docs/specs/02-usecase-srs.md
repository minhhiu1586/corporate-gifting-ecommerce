# 02. Use Case và đặc tả yêu cầu phần mềm (SRS)

Hệ thống: Quà Tặng Việt (Hệ thống TMĐT Quà tặng doanh nghiệp và Cá nhân hóa thiệp, chữ ký điện tử).

Danh sách 30 yêu cầu (20 Functional và 10 Non-Functional kèm Acceptance Criteria và MoSCoW), bảng 8 Actor, 20 Use Case và 8 bản đặc tả 12 trường Cockburn được lưu trong file trang tính [danh-sach-yeu-cau.xlsx](danh-sach-yeu-cau.xlsx) để nhóm tiện chỉnh sửa và bổ sung.

Sơ đồ Use Case chuẩn UML 2.5 (có đủ quan hệ `<<include>>`, `<<extend>>`, Generalization và đánh dấu viền đậm 8 Use Case ưu tiên) nằm tại [../diagrams/use-case-diagram.drawio](../diagrams/use-case-diagram.drawio).

## 1. Tóm tắt Actor và nhóm Use Case ưu tiên

Hệ thống gồm 4 Primary Actor (Khách hàng, Khách hàng doanh nghiệp kế thừa Khách hàng, Người nhận quà, Quản trị viên) và 4 Secondary Actor (Cổng thanh toán PayOS/VNPay, Dịch vụ bản đồ Leaflet/OSM, Dịch vụ lưu trữ Cloudinary, Hệ thống Email Brevo).

8 Use Case ưu tiên đã đặc tả đầy đủ 12 trường trong sheet `Đặc tả Use Case (12 trường)` của file Excel:
1. `UC-01`: Đăng ký và đăng nhập hệ thống (JWT HttpOnly Cookie, RBAC, khóa tạm khi sai mật khẩu).
2. `UC-04`: Thiết kế hộp quà và thiệp trên Canvas/SVG (bao gồm `UC-05` tạo mã QR lời chúc, mở rộng bởi `UC-07` nâng cấp gói Premium Add-on).
3. `UC-08`: Tạo đơn hàng 1 hoặc nhiều địa chỉ dành cho mọi Khách hàng (bao gồm `UC-09` tính phí ship qua bản đồ và `UC-10` tính chiết khấu bậc B2B; mở rộng bởi `UC-11` áp Voucher và `UC-12` nhập danh sách địa chỉ CSV kèm tự động miễn Premium theo ngưỡng 10.000.000đ cho Khách hàng doanh nghiệp).
4. `UC-13`: Thanh toán đơn hàng (kế thừa bởi `UC-14` PayOS VietQR động và `UC-15` VNPay Sandbox; bao gồm `UC-16` xuất hóa đơn PDF có mã xác thực).
5. `UC-17`: Quét mã QR xem lời chúc cá nhân hóa (không cần đăng nhập, có chống spam/quét ảo).
6. `UC-18`: Lưu lịch sự kiện và nhận email nhắc tự động (kèm cơ chế nhắc giỏ hàng bỏ quên).
7. `UC-19`: Cấu hình chiến dịch và giao diện mùa vụ (Tết, Noel, 8/3, Trung thu, 20/11).
8. `UC-20`: Xem Admin BI Dashboard và giám sát an toàn vận hành (5 biểu đồ tương tác ECharts, KPI AOV, Conversion Rate, Cart Abandonment Rate, Marketing Attribution, Seasonality Trend, QR Brand Reach).

## 2. Quy tắc trạng thái đơn hàng

Vòng đời đơn hàng gồm 6 trạng thái: Chờ thanh toán (`pending`), Đã thanh toán (`paid`), Đang chuẩn bị quà (`preparing`), Đang giao (`shipping`), Hoàn tất (`delivered`) và Đã hủy (`cancelled`). Khách hàng chỉ được tự hủy đơn khi đơn còn ở trạng thái `pending` hoặc `paid`; khi đơn đã chuyển sang Đang chuẩn bị quà (`preparing`), hệ thống khóa nút tự hủy để tránh thất thoát hàng in logo riêng.

## 3. Yêu cầu phi chức năng cốt lõi

- Hiệu năng và SEO: điểm Google Lighthouse trên trang chủ và trang sản phẩm đạt SEO từ 90 trở lên, Performance từ 85 trở lên, Best Practices từ 90 trở lên; API lọc sản phẩm trung bình dưới 300ms; lọc chéo Dashboard dưới 2 giây.
- An toàn và niềm tin TMĐT: đáp ứng đủ 6 yếu tố (Toàn vẹn HMAC, Chống chối bỏ bằng hóa đơn PDF và audit log, Xác thực JWT/RBAC, Bảo mật bcrypt/HTTPS, Quyền riêng tư theo chủ đơn, Sẵn sàng bằng rate-limit chống spam).
- Tương thích thiết bị: giao diện Responsive trên Mobile (`375px`), Tablet (`768px`) và Desktop (`1440px`), trang lời chúc QR tải dưới 3 giây trên điện thoại.
