# Swagger cho nhóm Quà Tặng Việt

Mở [Swagger UI](https://quatangviet.tech/swagger-ui.html) và nhập tài khoản xem tài liệu do Hiếu bàn giao riêng. Không lưu mật khẩu trong Git, ảnh chụp hay nhóm chat chung. Trình duyệt có thể nhớ tài khoản trong phiên. Dùng cửa sổ riêng tư và đóng toàn bộ cửa sổ riêng tư sau khi dùng máy chung.

Thử GET /api/v1/health trước. Với chức năng yêu cầu đăng nhập, dùng POST /api/v1/auth/login bằng tài khoản thử của cửa hàng, sau đó nhập giá trị data.accessToken vào mục Authorize của BearerAuth. Tài khoản Swagger chỉ cho phép đọc tài liệu. Try it out gọi trực tiếp dữ liệu Azure của cả nhóm. Không dùng thông tin khách hàng thật. Tránh gửi email, tạo thanh toán hoặc gọi AI ngoài phạm vi đã thống nhất.

## Vận hành trên VPS

Chạy bash compose.sh trong thư mục bản phát hành. Nếu tệp ~/qtv-demo/private/swagger.users tồn tại và có nội dung, script yêu cầu quyền 600 và bật cấu hình services/swagger.yaml. Mỗi dòng gồm tên đăng nhập và bản băm bcrypt cách nhau một dấu cách. Dùng caddy hash-password --algorithm bcrypt với đầu vào riêng, không truyền mật khẩu trong đối số. Chỉ Caddy đọc tệp này. Thay đổi người dùng bằng cách cập nhật tệp và tạo lại container web.

Để tắt Swagger, chuyển swagger.users sang tên dự phòng ngoài Git, kiểm tra bằng `bash compose.sh config -q`, sau đó chạy `bash compose.sh up -d --no-deps --force-recreate backend web`. Thực hiện lại khi bật. Cấu hình mặc định tắt Springdoc và không nạp quy tắc Swagger. Kiểm tra cả /swagger-ui.html, /swagger-ui/index.html và /v3/api-docs sau khi đổi. Khi bật, cả ba phải trả 401 với khách và tài liệu phải dùng HTTPS. Không công khai cổng Backend.
