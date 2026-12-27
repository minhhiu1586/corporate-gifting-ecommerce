# Nhật ký tiến độ của Nguyễn Minh Hiếu (SV1)

Cập nhật sau mỗi phiên làm việc hoặc sau khi merge Pull Request.

## Trạng thái hiện tại
- `M0.1` (ERD 18 bảng MySQL, Class Diagram và Excel API): Hoàn thành
- `M1.1` (Spring Boot 3 theo mô hình MVC, JPA MySQL, Auth JWT và bảo mật): Hoàn thành
- `M2.1` (API sản phẩm và chiến dịch mùa vụ): Chưa bắt đầu
- `M3.1` (API lưu thiết kế và tracking QR): Chưa bắt đầu
- `M4.1` (Đặt hàng nhiều địa chỉ, thanh toán PayOS và PDF hóa đơn): Chưa bắt đầu
- `M5.1` (API voucher và cron email tự động qua Brevo): Chưa bắt đầu
- `M7.1` (Deploy Backend/DB, benchmark và viết báo cáo): Chưa bắt đầu

## Nhật ký theo ngày

| Ngày | Nhánh / Commit | Công việc đã làm | Tệp / Minh chứng | Ghi chú / Việc tiếp theo |
| --- | --- | --- | --- | --- |
| 2026-12-23 | `main` (`471f42d`) | Chốt phân vai SV1, hoàn thiện ERD 18 bảng, Class Diagram 2 trang, 41 REST API trong Excel và bộ kiểm thử IEEE 829 | `docs/diagrams/`, `docs/specs/danh-sach-api.xlsx` | Chuyển sang dựng khung Backend Spring Boot 3 + MySQL 8.0 |
| 2026-12-24 | `feature/UC-01-backend-jpa-auth` | Khởi chạy Docker MySQL 8.0 cổng 3307, dựng khung Spring Boot 3.4.5 theo phân lớp MVC (18 bảng JPA), cài đặt `API-01`..`API-05` (BCrypt, JWT, `HttpOnly` Cookie, khóa 5 lần sai, RBAC), nâng cấp `README.md` | `src/backend/`, `docker-compose.yml`, `README.md`, `docs/specs/danh-sach-api.xlsx` | Chạy `mvn spring-boot:run` kiểm thử thực tế 18 bảng MySQL và bổ sung unit test cho `AuthService` |
| 2026-12-26 | `feature/UC-01-backend-jpa-auth` (`8d0cac8`, `666ac7a`, `95e9080`) | Kiểm thử thành công 18 bảng MySQL và 5/5 kịch bản `UC-01`, sửa lỗi `@Transactional` rollback khi sai mật khẩu, tích hợp Swagger UI và 8 unit test JUnit 5, cập nhật quy trình kiểm thử vào `CONTRIBUTING.md` | `AuthService.java`, `OpenApiConfig.java`, `AuthServiceTest.java`, `LoginAttemptServiceTest.java`, `CONTRIBUTING.md` | Đóng `M1.1`, đồng bộ code Frontend `UC-01` (PR #2) và chuyển sang `M2.1` (API Sản phẩm, Danh mục, Chiến dịch mùa vụ) |
| 2026-12-26 | `fix/UC-01-hoan-thien-xac-thuc` (`ebd2635`) | Sửa lỗi họ tên có thể chỉ còn một ký tự sau khi bỏ khoảng trắng. Giữ yêu cầu nhập số điện thoại cho cả hai loại tài khoản. Mã số thuế chi nhánh có thể nhập liền 13 số hoặc có dấu gạch nối, khi lưu dùng dạng `XXXXXXXXXX-XXX`. | 32/32 kiểm thử đạt. Swagger trả 201 khi tạo tài khoản doanh nghiệp và 409 khi dùng lại email. | Bước 8 sẽ bổ sung kiểm tra xác nhận mật khẩu và tự đăng nhập trên Frontend. |
| 2026-12-26 | `fix/UC-01-hoan-thien-xac-thuc` (`dead37e`) | Trả lỗi theo từng ô khi đăng ký, đăng nhập. Viết lại thông báo và bổ sung ví dụ yêu cầu, phản hồi cho 5 API xác thực trên Swagger. | `AuthApiContractTest.java`, `AuthServiceTest.java`, `docs/specs/danh-sach-api.xlsx`. Đã biên dịch bằng `mvn test-compile`. | Chờ kiểm tra lại JUnit và Swagger. API-01 và API-02 ở trạng thái `BE_DONE` đến khi Frontend hiển thị lỗi theo từng ô. |
| 2026-12-26 | `fix/UC-01-hoan-thien-xac-thuc` (`d341e20`) | Rút gọn phần xác thực. Swagger dùng chung DTO và thông báo lỗi với Backend. Gộp cấu hình đặt và xóa cookie, tách phần tạo người dùng sang mapper. | `AuthService.java`, `AuthApi.java`, `AuthApiContractTest.java`. Đã biên dịch bằng `mvn test-compile`. | Kiểm tra lại JUnit và Swagger, nhất là phản hồi 201 và lỗi theo từng ô khi đăng ký. |
| 2026-12-26 | `fix/UC-01-hoan-thien-xac-thuc` (`d341e20`) | Tách rõ hai trường hợp đăng nhập sai. Chuyển việc đọc JWT sang `JwtService` để lỗi truy vấn tài khoản không bị báo nhầm là hết phiên. | `AuthService.java`, `LoginAttemptService.java`, `AuthServiceTest.java`, `AuthApiContractTest.java`. Đã biên dịch bằng `mvn test-compile`. | Chờ chạy JUnit và kiểm tra đăng nhập, làm mới phiên trên Swagger. |
| 2026-12-26 | `fix/UC-01-hoan-thien-xac-thuc` (`c177356`) | Tập trung mã lỗi và thông báo trong `ErrorCode`. Xử lý lỗi 404, 405, 415 và xung đột dữ liệu. Biểu mẫu chỉ báo trùng email khi nhận `DUPLICATE_EMAIL`. | `GlobalExceptionHandler.java`, `AuthApiContractTest.java`, `RegisterForm.tsx`. Đã kiểm tra biên dịch Backend, TypeScript và ESLint trên hai tệp Frontend. | Bước 2.1 đạt 48/48 kiểm thử JUnit, gồm 12 ca kiểm tra hợp đồng API. Chưa ghi nhận kết quả thử thủ công trên Swagger UI. |
| 2026-12-26 | `fix/UC-01-hoan-thien-xac-thuc` | Tách chuẩn hóa dữ liệu khỏi DTO đăng ký. Từ chối loại tài khoản không hợp lệ và bỏ qua thông tin doanh nghiệp khi khách đăng ký cá nhân. | `RegistrationNormalizer.java`, `RegistrationValidator.java`, `RegisterRequest.java`, `AuthApiContractTest.java`. | Bước 2.2 đạt 53/53 kiểm thử JUnit. Chưa ghi nhận kết quả thử API-01 trên Swagger UI. |
| 2026-12-26 | `fix/UC-01-hoan-thien-xac-thuc` (`ba6b2f8`) | Tách tài liệu Swagger của 5 API tài khoản và thêm mẫu đăng ký cá nhân, doanh nghiệp. Chuyển `/api/v1/admin/ping` sang `AdminController`, giữ nguyên quyền quản trị. | `documentation/AuthApi.java`, `AuthExamples.java`, `AuthApiContractTest.java`, `AdminControllerTest.java`. Đã biên dịch bằng `mvn test-compile`. | Bước 2.3 đạt 59/59 kiểm thử JUnit, gồm hai mẫu đăng ký từ OpenAPI và kiểm tra quyền quản trị. Chưa ghi nhận kiểm tra thủ công trên Swagger UI. |
| 2026-12-27 | UC-10 | Thống nhất cách tính chiết khấu theo từng mã hộp quà cho cá nhân và doanh nghiệp. | BRD, SRS, wireframe, sơ đồ, đặc tả API và kiểm thử. | Đã cập nhật quy tắc. Chưa triển khai API giỏ hàng và đặt hàng. |
| 2026-12-27 | Đồng bộ tài liệu SV1 | Cập nhật 18 bảng, 42 mã API và 36 ca kiểm thử. Tách nhập CSV cho doanh nghiệp khỏi miễn Premium cho cả hai loại tài khoản. | ERD, sơ đồ lớp, tài liệu tích hợp và ba bảng tính. | Chưa chạy các ca mới. Phân bổ từng dòng theo điểm giao mới là đề xuất. |
