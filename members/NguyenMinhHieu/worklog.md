# Nhật ký tiến độ của Nguyễn Minh Hiếu (SV1)

Cập nhật sau mỗi phiên làm việc hoặc sau khi merge Pull Request.

## Trạng thái hiện tại
- `M0.1` (ERD 18 bảng MySQL, Class Diagram và Excel API): Hoàn thành
- `M1.1` (Spring Boot 3 theo mô hình MVC, JPA MySQL, Auth JWT và bảo mật): Hoàn thành
- `M2.1` (API sản phẩm và chiến dịch mùa vụ): Hoàn thành
- `M3.1` (API lưu thiết kế và tracking QR): Hoàn thành
- `M4.1` (Đặt hàng nhiều địa chỉ, thanh toán PayOS và PDF hóa đơn): Hoàn thành
- `M5.1` (API voucher và cron email tự động qua Brevo): Hoàn thành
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
| 2026-12-26 | `fix/UC-01-hoan-thien-xac-thuc` | Dùng lại bộ đọc JWT, tách phần khóa tài khoản và chuyển kiểm thử dữ liệu đăng ký sang lớp riêng. Bổ sung kiểm thử JWT, cookie và tài khoản đang khóa. | `RegistrationValidatorTest.java`, `JwtServiceTest.java`, `AuthCookieServiceTest.java`, `AuthServiceTest.java`. Đã biên dịch bằng `mvn test-compile`. | Bước 2.4 đạt 77/77 kiểm thử JUnit. Bước 2.5 chờ kiểm tra đăng nhập, làm mới phiên và đăng xuất trên Swagger UI. |
| 2026-12-27 | UC-10 | Thống nhất cách tính chiết khấu theo từng mã hộp quà cho cá nhân và doanh nghiệp. | BRD, SRS, wireframe, sơ đồ, đặc tả API và kiểm thử. | Đã cập nhật quy tắc. Chưa triển khai API giỏ hàng và đặt hàng. |
| 2026-12-27 | UC-10 | Đổi tên bảng và trường chiết khấu theo số lượng, bỏ ngưỡng tối đa và giá ưu đãi. | Entity, ERD, Class Diagram, API-10, API-16 và SQL chuyển đổi. | Biên dịch thành công bằng `mvn clean test-compile`. Đã thử chuyển đổi và hoàn tác trên ba bảng tạm MySQL. Cấu trúc sau hoàn tác khớp bản đầu. Bảng tạm không sao chép khóa ngoại. Đã sao lưu cấu trúc và chuyển đổi ba bảng trống trên MySQL cục bộ. Giữ đủ 18 bảng, 6 khóa ngoại liên quan và 7 tài khoản. Biên dịch lại thành công bằng `mvn test-compile`. |
| 2026-12-27 | Đồng bộ tài liệu SV1 | Cập nhật 18 bảng, 42 mã API và 36 ca kiểm thử. Tách nhập CSV cho doanh nghiệp khỏi miễn Premium cho cả hai loại tài khoản. | ERD, sơ đồ lớp, tài liệu tích hợp và ba bảng tính. | Chưa chạy các ca mới. Phân bổ từng dòng theo điểm giao mới là đề xuất. |
| 2026-12-27 | UC-10 | Cập nhật Class Diagram và DFD. Xuất lại ảnh DFD mức 0, bổ sung ảnh DFD mức 1 và lớp xử lý nghiệp vụ. | `docs/diagrams/`, README và đặc tả API. | Đã kiểm tra liên kết đến 7 ảnh của 5 sơ đồ. |
| 2026-12-27 | Hợp đồng API | Khôi phục bốn khai báo XML bị thiếu ở trang Danh sách API. | `docs/specs/danh-sach-api.xlsx` | Excel mở đủ 3 trang và đọc đúng 42 mã API. Dữ liệu, công thức và định dạng giữ nguyên. |
| 2026-12-27 | UC-10 | Đồng bộ DFD mức 0 và mức 1. Bổ sung luồng giỏ hàng, chiết khấu theo mã, thanh toán, gửi hóa đơn và cập nhật đơn. | `dfd.drawio`, `dfd-muc-0.jpg`, `dfd-muc-1.png` | Đã đối chiếu tác nhân và chiều trao đổi dữ liệu ở hai mức, kiểm tra đường nối và ảnh xuất. |
| 2026-12-27 | `feature/UC-02-product-campaign-api` | Cài đặt 8 API Module 2 cho danh mục, tìm kiếm lọc hộp quà đa tiêu chí, chiết khấu số lượng, chiến dịch mùa vụ và quản trị sản phẩm/chiến dịch (API-06..10, API-32, API-39, API-41), chia gói con theo nghiệp vụ và bổ sung 5 lớp Unit Test JUnit 5 + Mockito. | `controller/`, `service/`, `repository/`, `model/dto/`, `docs/specs/danh-sach-api.xlsx` | Đạt 95/95 kiểm thử JUnit 5 (`mvn test`), kiểm thử thực tế thành công trên Swagger UI và nối thật `API-06` đổi giao diện Tết trên Frontend. Đóng `M2.1`, tạo PR vào `develop` và chuyển sang `M3.1`. |
| 2026-12-28 | `feature/UC-04-canvas-qr-api` | Cài đặt 5 API Module 3 cho mẫu thiệp, tải ảnh Cloudinary (có lưu cục bộ khi dev), lưu thiết kế Canvas chống XSS, sinh mã QR động bằng ZXing và ghi nhận lượt quét QR chống spam 429 (API-11..15) kèm 4 lớp Unit Test. | `controller/design/`, `service/design/`, `repository/design/`, `model/dto/design/`, `docs/specs/danh-sach-api.xlsx` | Đạt 106/106 kiểm thử JUnit 5 (`mvn test`) và kiểm thử thực tế thành công trên Swagger UI (sinh mã QR, lọc XSS, chặn spam 429). Đóng `M3.1`, tạo PR vào `develop` và chuyển sang `M4.1`. |
| 2026-12-28 | `feature/UC-06-checkout-payos-pdf` | Cài đặt 14 API Module 4 gồm giỏ hàng, chiết khấu số lượng, miễn phí Premium từ 10 triệu, tính ship Haversine nhiều địa chỉ, tạo/hủy đơn (khóa hủy từ `preparing`), quản trị trạng thái đơn, PayOS VietQR v2 thật (có hạn 15 phút + HMAC-SHA256) và xuất hóa đơn PDF OpenPDF (API-16..20, API-22..28, API-33, API-38) kèm 5 lớp Unit Test. | `controller/order/`, `controller/payment/`, `service/order/`, `service/payment/`, `.env.example`, `docs/specs/danh-sach-api.xlsx` | Đạt 117/117 kiểm thử JUnit 5 (`mvn test`) và test tạo mã VietQR PayOS thật thành công. Đóng `M4.1`, tạo PR vào `develop` và chuyển sang `M5.1`. |
| 2026-12-28 | `feature/UC-11-voucher-events-brevo` | Cài đặt 5 API Module 5 cho kiểm tra/tạo Voucher, quản lý lịch sự kiện khách lưu (API-21, API-29, API-30, API-37, API-40), tích hợp Brevo REST API v3 gửi email thật kèm hóa đơn PDF sau thanh toán, sửa upload Cloudinary Base64 và `@Scheduled` nhắc sự kiện / giỏ hàng bỏ quên >24h kèm 3 lớp Unit Test. | `controller/marketing/`, `service/marketing/`, `MediaUploadService.java`, `docs/specs/danh-sach-api.xlsx` | Đạt 124/124 kiểm thử JUnit 5 (`mvn test`), test gửi email Brevo thật vào Gmail và kiểm tra voucher thành công. Đóng `M5.1` và hoàn tất toàn bộ các module Backend lõi của SV1 (`M0.1` đến `M5.1`). |
| 2026-12-28 | 8 nhánh `fix/*` sau rà soát Backend | Rà soát tổng thể và tách 8 nhánh sửa lỗi độc lập: webhook chuẩn PayOS v2 + lưu `orderCode`, nhúng font `Be Vietnam Pro` cho hóa đơn PDF tiếng Việt, chống bán âm kho và vượt lượt mã giảm giá khi đặt đồng thời, hoàn lượt voucher + khóa QR + ghi nhật ký hủy đơn nhiều lần, xử lý lỗi upload quá 5MB/sai kiểu tham số, kiểm tra định dạng mã số thuế VAT + dùng chung logic voucher, bổ sung `/api/v1/health`, `GET /api/v1/designs`, `GET /api/v1/admin/campaigns` và đồng bộ tài liệu tiến độ. | `fix/payos-webhook-v2`, `fix/invoice-pdf-vietnamese-font`, `fix/order-atomic-stock-voucher`, `fix/order-cancel-refund-audit`, `fix/exception-handler-upload-params`, `fix/order-vat-and-voucher-reuse`, `fix/ops-health-and-list-endpoints`, `fix/docs-sync-progress-specs` | Đã biên dịch sạch trên từng nhánh và đẩy lên GitHub để tạo Pull Request vào `develop`. |
| 2026-12-28 | `fix/UC-08-thoi-diem-huy-don` | Lưu thời điểm khách hủy đơn để đếm số lần hủy trong 24 giờ. Cập nhật ERD và sơ đồ lớp thực thể. | `data/migrations/UC-08-thoi-diem-huy-don.sql`, `DonHangRepositoryTest`, `OrderServiceTest` | 137/137 kiểm thử đạt. Đã kiểm tra khởi động và truy vấn trên MySQL 8.0. Chỉ chạy SQL một lần trên cơ sở dữ liệu chưa có cột `thoi_diem_huy`. |
| 2026-12-28 | `fix/UC-13-xu-ly-thanh-toan-sau-khi-huy-don` | Giữ nguyên đơn đã hủy khi PayOS báo tiền về, đánh dấu giao dịch cần hoàn và cảnh báo quản trị viên. Chỉ gửi hóa đơn sau khi lưu thanh toán thành công. | `PaymentService`, `RefundService`, `PaymentConcurrencyTest`, `docs/specs/03-erd-api-spec.md` | 150/150 kiểm thử đạt. Thử xử lý đồng thời trên H2 và kiểm tra truy vấn khóa trên MySQL 8.0.46. Hoàn tiền thủ công. |
| 2026-12-28 | `fix/UC-01-cau-hinh-moi-truong` | Tách cấu hình dev, test và prod. Bỏ mã VietQR mô phỏng, ngừng ghi ảnh mới lên máy và không báo gửi thư thành công khi thiếu cấu hình Brevo. | `src/backend/src/main/resources/`, `src/backend/src/test/resources/`, `README.md` | 159/159 kiểm thử đạt. Chạy thử dev và prod với MySQL 8.0.46 ở chế độ chỉ đọc. Chưa triển khai lên máy chủ. |
| 2026-12-29 | `fix/UC-08-ngan-tao-don-trung` | Ngăn tạo hai đơn từ cùng một giỏ. Khi khách đặt hàng, chỉ xóa các dòng đã đưa vào đơn. | `OrderService`, `CartService`, `CheckoutConcurrencyTest` | Đạt 163/163 kiểm thử. Đã thử trên H2 khi khách bấm đặt hai lần, thêm hàng trong lúc đặt, tranh mua hộp cuối hoặc dùng lượt giảm giá cuối. |
| 2026-12-29 | `fix/UC-08-tu-dong-huy-don-qua-han` | Giữ hàng 15 phút từ lúc tạo đơn. Kiểm tra PayOS trước khi hủy, hoàn kho và voucher một lần, không cộng vào số lần khách tự hủy. | `OrderExpiryScheduler`, `OrderService`, `PayOsVietQrGateway`, `data/migrations/UC-08-huy-tu-dong.sql`, ERD và sơ đồ lớp | `mvn test-compile` thành công. Đã kiểm tra ba trang sơ đồ và ảnh PNG. Chưa chạy JUnit, Swagger hoặc SQL trên MySQL của nhóm. |
| 2026-12-29 | `docs/UC-08-ke-hoach-mo-rong` | Phân công tra cứu và lưu địa chỉ, đánh giá hộp quà kèm ảnh Cloudinary, gợi ý quà và thử nghiệm chatbot AI. Bổ sung việc phối hợp về đặt hàng, thanh toán và thống kê đơn hủy. | `docs/tien-do.csv` | Thêm 15 việc có tiêu chí nghiệm thu. Giữ nguyên 16 việc cũ. Chưa triển khai chức năng mới. |
| 2026-12-29 | `fix/UC-06-kiem-tra-ton-kho-gio-hang` | Kiểm tra tổng số hộp cùng mã khi thêm hoặc sửa giỏ, kể cả khác thiệp. Báo số lượng còn có thể chọn và chặn đặt hộp quà đã ngừng bán. | `CartService`, `StockValidator`, `OrderService`, API-17, API-18 và API-22 | `mvn test-compile` thành công. Đã kiểm tra mô tả HTTP 409 trên Swagger. Chờ chạy JUnit và thử các thao tác giỏ hàng. |
| 2026-12-29 | `fix/UC-08-kiem-tra-thong-tin-giao-hang` | Kiểm tra thông tin người nhận, vị trí và số hộp tại từng điểm giao. Báo số hộp thiếu hoặc thừa trước khi trừ kho. Giữ riêng người nhận cùng địa chỉ. | API-20, API-22, `ShipmentApiContractTest`, `OrderServiceTest`, `CheckoutConcurrencyTest` | `mvn test-compile` thành công. Chờ chạy JUnit và kiểm tra nghiệp vụ trên Swagger. |
| 2026-12-29 | `fix/UC-08-thong-bao-loi-nghiep-vu` | Dùng chung điều kiện kiểm tra mã giảm giá. Báo đúng lý do khi hủy đơn, thanh toán và tải hóa đơn. Hiển thị thời gian khóa tài khoản và trả lỗi theo ô quản trị. | `VoucherService`, `OrderService`, `PaymentService`, `LoginAttemptService`, `docs/ban-giao.md` và hợp đồng API | Đã biên dịch mã nguồn và kiểm thử bằng `mvn test-compile`. Đã kiểm tra đặc tả Swagger và định dạng Excel. Chờ chạy JUnit và thử nghiệp vụ chung cho bước 6. |
| 2026-12-29 | `fix/UC-08-thong-bao-loi-nghiep-vu` | Đối chiếu API-23 và API-24 với Swagger. Ghi cách đọc danh sách đơn, phân trang, chi tiết đơn và lỗi từng ô để Phúc nối giao diện. | `docs/specs/danh-sach-api.xlsx` (H26, H27), `docs/ban-giao.md`, `docs/tien-do.csv` | JUnit đạt 222/222. Swagger đạt các ca TC-01 đến TC-22 trên môi trường thử. Bộ lọc ngày quản trị mới kiểm tra bằng JUnit. Chưa nghiệm thu giao diện. |
| 2026-12-29 | `feature/UC-09-tra-cuu-dia-chi` | Bổ sung API-43 và API-44 để chọn tỉnh, thành phố và tra cứu phường, xã, đặc khu trực thuộc. Giữ cách tính phí và dữ liệu đơn cũ. | `LocationController`, `LocationService`, `resources/data/`, `docs/specs/danh-sach-api.xlsx` | Đã đối chiếu 34 mã tỉnh và 3.321 mã cấp xã với Cục Thống kê. JUnit đạt 229/229. Đã kiểm tra mẫu trên Swagger và nhận đúng lỗi 400, 404. |
| 2026-12-29 | `feature/UC-09-so-dia-chi-giao-hang` | Thêm sổ địa chỉ cá nhân và doanh nghiệp. Kiểm tra phường, xã theo tỉnh, giới hạn từng tài khoản và chọn lại mặc định khi xóa. Giữ nguyên đơn cũ. | API-45 đến API-49, SQL UC-09, ERD, lớp thực thể và hướng dẫn tích hợp | JUnit đạt 240/240, gồm 11 ca sổ địa chỉ. Swagger đạt 16/16 ca trên H2. Tài khoản B không xem được địa chỉ của A. Các yêu cầu sửa, chọn mặc định và xóa đều trả 404. Dữ liệu của A giữ nguyên. Chưa chạy SQL trên MySQL. |
| 2026-12-29 | `feature/UC-08-luu-ban-nhap-dat-hang` | Lưu biểu mẫu đặt hàng trong 12 giờ, kể cả người nhận từ CSV. Chống ghi đè giữa các tab, kiểm tra giỏ khi khôi phục và xóa nháp cùng giao dịch tạo đơn. | API-50 đến API-52, SQL UC-08, ERD, hướng dẫn Phúc | JUnit đạt 251/251. Trên Swagger H2, bản nháp vẫn còn khi phân bổ thiếu một hộp. Sau khi đặt đủ hai hộp, lịch sử ghi nhận một đơn 448.625 đồng, giỏ hàng và bản nháp đều trống. Chưa đối chiếu trực tiếp mã HTTP khi xóa nháp và tạo đơn. Chưa chạy SQL trên MySQL. |
| 2026-12-29 | `fix/UC-17-kiem-tra-trang-thai-qr` | Kiểm tra trạng thái đơn, kích hoạt và hạn của thiệp trước khi cho xem nội dung hoặc ghi lượt quét. Dùng chung thông báo khi không mở được thiệp. | `GreetingService`, `MaQrLoiChuc`, API-14 và API-15 | JUnit đạt 262/262, gồm 11 ca kiểm tra hai API lời chúc. TC-01 đến TC-04 đạt trên Swagger H2. Cả hai API đều từ chối mã chưa thanh toán hoặc đã hủy dù cờ kích hoạt vẫn bật. |
| 2026-12-29 | `fix/UC-17-tach-ma-qr-theo-don-hang` | Giữ mã gốc cho đơn đầu, cấp QR mới khi đặt lại và trả ảnh in theo từng dòng trong chi tiết đơn. | `GreetingQrService`, `OrderService`, API-13, API-22 và API-24 | JUnit đạt 267/267, gồm trường hợp hủy một trong hai đơn đã thanh toán. TC-01 đến TC-04 đạt trên Swagger H2. Đơn 100 hộp và đơn 50 hộp dùng cùng thiết kế nhưng có mã riêng. Sau khi hủy đơn 50 hộp, mã của đơn này trả 404 và đơn 100 hộp giữ nguyên mã gốc. |
| 2026-12-29 | `fix/UC-17-kiem-tra-thiet-ke-hop-qua` | Kiểm tra thiết kế khi thêm vào giỏ và đặt hàng. Cho lưu thiệp chỉ có trang trí. Chỉ cấp QR khi có lời chúc hoặc liên kết video HTTPS hợp lệ. | `DesignService`, `CartService`, `OrderService`, API-13, API-17, API-22 và API-24 | JUnit đạt 281/281, gồm TC-05 về quyền sử dụng thiết kế và dữ liệu cũ. TC-01 đến TC-04 đạt trên Swagger H2. Đơn 378.625 đồng giữ đúng thiết kế và không có QR. Đã thử định dạng liên kết video, chưa kiểm tra phát video. |
| 2026-12-29 | `fix/UC-17-kiem-soat-luot-quet-qr` | Đánh dấu lượt quét bất thường, ghi cảnh báo và giới hạn số lần ghi theo IP và mã QR. Bổ sung truy vấn đếm lượt hợp lệ và hướng dẫn Phúc, Kim Cương. | `GreetingService`, `LuotQuetQrRepository`, API-14, API-15 | JUnit đạt 290/290, gồm quét đồng thời và kiểm tra nhật ký. TC-01 đến TC-04 đạt 47/47 yêu cầu HTTP theo OpenAPI trên H2. Lượt 31 bị giới hạn nhưng vẫn mở được thiệp. |
| 2026-12-30 | `fix/UC-10-thong-nhat-cach-tinh-tien` | Làm tròn chiết khấu theo mã quà và voucher đến đồng. Dùng cùng cách tính cho giỏ, bản nháp và đơn hàng. Khi miễn Premium, từng dòng có phụ phí bằng 0. | `PricingCalculator`, `OrderService`, `VoucherService`, `PayOsVietQrGateway` | JUnit đạt 302/302, gồm kiểm tra số tiền trên PDF và yêu cầu gửi PayOS giả lập. Đạt 63/63 yêu cầu HTTP theo OpenAPI trên H2 với 8 đơn và 2 lần đổi số lượng. Chưa giao dịch thật. |
| 2026-12-30 | `fix/UC-11-tinh-voucher-sau-chiet-khau` | Xét mức tối thiểu và tính voucher trên tiền hàng sau chiết khấu. API-21 tự đọc giỏ, bỏ qua tiền do Frontend gửi. Cập nhật REQ-013 và hướng dẫn Phúc. | `VoucherService`, `DraftReviewer`, `OrderService`, API-21, API-22 và API-50 | JUnit đạt 308/308. Đạt 72/72 yêu cầu HTTP theo OpenAPI trên H2, gồm 6 đơn thành công. Đơn thiếu 1đ bị từ chối, giữ nguyên giỏ, bản nháp, kho và lượt dùng. Mã 100% vẫn giữ phí giao hàng và Premium. |
| 2026-12-30 | `feature/UC-07-goi-premium` | Đăng ký và gia hạn Premium 99.000đ/30 ngày. Miễn phí thiết kế số theo hạn gói hoặc ngưỡng đơn hàng. Nhắc trước 3 ngày, lưu 5 hoặc 50 thiết kế yêu thích. | API-53 đến API-56, webhook API-27, Studio, giỏ, nháp, đơn và SQL UC-07 | JUnit đạt 317/317. Đạt 149/149 yêu cầu HTTP theo OpenAPI trên H2, gồm mua đồng thời, thông báo lặp và tách quyền hai tài khoản. PayOS và Brevo giả lập. Đã thử SQL trên MySQL 9.6 tạm, chưa nâng cấp MySQL nhóm. |
| 2026-12-30 | `docs/UC-07-so-do-premium` | Cập nhật đăng ký, gia hạn Premium và thiết kế yêu thích trên 5 sơ đồ. Đổi ảnh DFD mức 0 sang PNG. | `docs/diagrams/`, README và đặc tả cơ sở dữ liệu | Đối chiếu 21 bảng, tên 240 cột và 25 quan hệ khóa ngoại với MySQL 8.0.46 trên máy Hiếu. Kiểm tra bố cục 7 trang và xuất đủ 7 ảnh PNG. |
| 2026-12-30 | `feature/UC-10-chiet-khau-mac-dinh` | Thêm ba bậc giảm mặc định khi tạo hộp quà qua API-39. Cho phép thay mức giảm ở cùng mốc hoặc tắt theo mã. | `AdminProductService`, API-39, UC-10 và hướng dẫn tích hợp | JUnit đạt 326/326, gồm 9 bài mới. Đạt 45/45 yêu cầu HTTP theo OpenAPI trên H2. Đã kiểm tra các mốc 9, 10, 29, 30, 99, 100, 101 hộp và giữ cấu hình khi chỉ sửa tồn kho. |
| 2026-12-30 | `feature/UC-08-phan-bo-giao-hang` | Lưu số hộp theo từng dòng quà và điểm giao, kiểm tra bản nháp và giữ số hộp trên đơn cũ. Cập nhật 5 sơ đồ, 7 PNG, hợp đồng và hướng dẫn tích hợp. | API-22, API-24, API-50, API-51, SQL UC-08 | Đạt 337/337 JUnit, 45/45 yêu cầu HTTP theo OpenAPI trên H2. Thử 4 đơn gồm cùng sản phẩm khác thiệp và khác sản phẩm. MySQL 9.6 tạm chặn trùng, số lượng không dương và sai khóa ngoại. Chưa nâng cấp MySQL đang dùng. |
| 2026-12-30 | `feature/UC-08-phan-bo-giao-hang` | Sao lưu 21 bảng và 45 bản ghi, sau đó thêm bảng phân bổ trên MySQL 8.0.46 cục bộ của Hiếu. | `data/migrations/UC-08-phan-bo-giao-hang.sql` | Bản xuất 21 bảng cũ trước và sau nâng cấp có cùng mã SHA-256. Đối chiếu 22 bảng, 244 tên cột và 27 quan hệ khóa ngoại với ERD. Bảng mới trống, đơn và giao dịch chờ thanh toán giữ nguyên trạng thái. |
| 2026-12-30 | `refactor/UC-08-tach-truy-van-don-hang` | Chuyển truy vấn danh sách và chi tiết đơn sang dịch vụ chỉ đọc. Dùng chung kiểm tra chủ đơn với phần xuất hóa đơn. Cập nhật trang xử lý nghiệp vụ của sơ đồ lớp. | `OrderQueryService`, API-23, API-24 | 344/344 JUnit đạt, gồm 7 ca mới. Chạy 61 yêu cầu HTTP trên H2 trước và sau khi tách. Hai mô tả OpenAPI và 20 phản hồi truy vấn khớp sau khi loại trừ mã đơn, ngày tạo và dữ liệu QR sinh tự động. |
| 2026-12-30 | `refactor/UC-08-tach-xu-ly-huy-don` | Tách xử lý khách tự hủy và hủy quá hạn. Giữ bước kiểm tra PayOS trước khi khóa đơn, kiểm tra lại giao dịch sau khi khóa. Cập nhật sơ đồ lớp. | `OrderCancellationService`, `OrderExpiryScheduler`, API-25 | Đạt 346/346 JUnit, gồm hủy đồng thời và hoàn tác giao dịch. Trước và sau khi tách đều đạt 85/85 yêu cầu HTTP trên H2. Hợp đồng API-23 đến API-25 và 31 phản hồi khớp sau khi bỏ qua mã đơn, ngày tạo và dữ liệu QR sinh tự động. |
| 2026-12-30 | `refactor/UC-08-tach-kiem-tra-quyen-don-hang` | Tách kiểm tra chủ đơn và cập nhật sơ đồ lớp. Giữ giao dịch ở dịch vụ gọi, chỉ khóa đơn khi hủy hoặc tạo thanh toán. | `OrderAccessService`, API-24, API-25, API-26, API-28 | Đạt 352/352 JUnit, gồm 6 ca mới. Trên H2 với PayOS giả lập, đạt 111/111 yêu cầu HTTP mỗi phiên bản. Đã kiểm tra tải PDF và các lỗi 401, 403, 404. Năm mô tả OpenAPI và 55 phản hồi JSON khớp sau khi loại trừ các giá trị sinh tự động. |
| 2026-12-30 | `docs/UC-08-dong-bo-hop-dong-api` | Bổ sung API-57 đến API-61, làm rõ quyền chủ đơn, mã lỗi, dữ liệu thiết kế, phân trang và điều kiện gửi phân bổ quà. | `docs/specs/danh-sach-api.xlsx`, `docs/specs/03-erd-api-spec.md`, `docs/ban-giao.md` | Excel mở và tính đúng 61 mã, gồm 53 BE_DONE, 4 DONE và 4 TODO. Đã đối chiếu 58 thao tác với controller, giữ nguyên định dạng và trạng thái của 56 mã cũ. |
| 2026-12-30 | `docs/UC-08-dong-bo-nghiep-vu` | Đối chiếu đặc tả đặt hàng, PayOS, Premium và Brevo với Backend. Bổ sung 16 ca kiểm thử và ghi rõ phần còn chờ tích hợp. | `docs/specs/02-usecase-srs.md`, `docs/specs/danh-sach-yeu-cau.xlsx`, `tests/ke-hoach-kiem-thu.md`, `tests/danh-sach-test-case.xlsx` | Excel đếm đúng 30 yêu cầu, 20 mã Use Case, 8 bản đặc tả và 52 ca PENDING. Giữ nguyên định dạng và kết quả cũ. Chưa chạy các ca trong bảng. |
| 2026-12-30 | `docs/UC-08-dong-bo-tai-lieu-du-an` | Cập nhật quy ước 22 bảng chuẩn 3NF, sửa đường dẫn gói module trong phân công, tách `DesignService` và `GreetingQrService` trên Class Diagram, làm rõ `UC-07` trên Use Case Diagram và tổng hợp danh sách tích hợp còn lại cho Phúc, Kim Cương. | `docs/diagrams/class-diagram.drawio`, `docs/diagrams/use-case-diagram.drawio`, `docs/quy-uoc-ky-thuat.md`, `docs/phan-cong.md`, `docs/tien-do.csv`, `docs/ban-giao.md` | Cả 2 sơ đồ đạt 0 lỗi, 0 cảnh báo trên `validate_drawio.py`. Cần xuất lại 2 ảnh PNG (`class-diagram-service.png`, `use-case-diagram.png`) từ draw.io Web vì máy chưa cài draw.io Desktop CLI. |
| 2026-12-30 | `fix/UC-08-ma-don-va-ton-kho` | Nâng cấp sinh mã đơn 8 ký tự kèm kiểm tra trùng tối đa 10 lần, khóa bản ghi `FOR UPDATE` khi quản trị cập nhật hộp quà để tránh ghi đè tồn kho và gom hoàn kho theo mã hộp quà tăng dần khi hủy đơn. | `OrderService`, `OrderCancellationService`, `AdminProductService`, `HopQuaRepository`, `DonHangRepository` và 3 lớp Unit Test | Đã biên dịch sạch mã nguồn và kiểm thử (`mvn test-compile`), chờ chạy `mvn test`. |
| 2026-12-30 | `fix/UC-16-dong-bo-trang-thai-diem-giao` | Đồng bộ cột `diem_giao_hang.trang_thai_giao` khi quản trị chuyển đơn qua `PREPARING`, `SHIPPING`, `DELIVERED` và khi đơn bị hủy thủ công hoặc hủy tự động quá hạn. | `DiemGiaoHangRepository`, `AdminOrderService`, `OrderCancellationService`, `AdminOrderServiceTest`, `OrderCancellationServiceTest` | Đã biên dịch sạch mã nguồn và kiểm thử (`mvn test-compile`), chờ chạy `mvn test`. |
| 2026-12-30 | `fix/UC-18-email-nhac-lich-va-chien-dich` | Bổ sung liên kết UTM và thoát ký tự HTML cho email nhắc sự kiện, nhắc giỏ hàng bỏ quên, nhắc gia hạn Premium qua Brevo; tự động quay về giao diện mặc định khi chiến dịch mùa vụ đã quá hạn `ngay_ket_thuc`. | `ReminderSchedulerService`, `PremiumReminderSender`, `CampaignService`, `ReminderSchedulerServiceTest`, `CampaignServiceTest` | Đã biên dịch sạch mã nguồn và kiểm thử (`mvn clean test-compile`), chờ chạy `mvn test`. |
| 2026-12-30 | `docs/UC-12-thong-nhat-du-lieu-bi` | Chốt quy chuẩn 6 sự kiện hành vi (`nhat_ky_hanh_vi`), quy ước UTM khớp email Brevo, nguyên tắc chống đếm trùng `purchase` và công thức tách doanh thu đơn quà, Premium, hủy đơn, QR cho BI Dashboard. | `docs/ban-giao.md` | Hoàn tất toàn bộ giai đoạn 12 (`12.1` đến `12.7`), sẵn sàng chuyển sang Bước 13 (kiểm thử tổng hợp MySQL, JUnit và Swagger). |
| 2026-12-30 | `fix/UC-19-kich-hoat-chien-dich` | Sửa lỗi bấm kích hoạt lần hai làm tắt chiến dịch. Khóa các chiến dịch theo thứ tự mã trong giao dịch. | `AdminCampaignService`, `ChienDichMuaRepository`, `CampaignActivationTest`, `AdminCampaignServiceTest` | JUnit đạt 394/394. Kiểm tra HTTP theo OpenAPI trên H2, kích hoạt lần lượt 1, 1, 2, 2 và mã 999 trả 404, chiến dịch 2 vẫn bật. |
| 2026-12-30 | `fix/UC-08-kiem-soat-dat-hang-dong-thoi` | Kiểm tra khách tranh mua, gửi lặp, hai thiết kế cùng sản phẩm và hoàn tác khi voucher sai. Giữ nguyên mã nghiệp vụ. | `OrderConcurrencyTest`, `POST /api/v1/orders` | Đạt 6/6 trên H2 và MySQL 9.6.0 riêng (REPEATABLE READ). JUnit toàn Backend đạt 400/400. Swagger UI trả 200, gọi API trên H2 tạo đơn trả 201 và gửi lại trả 400. |
| 2026-12-30 | `fix/UC-11-voucher-dong-thoi` | Kiểm tra 10 giỏ khác sản phẩm cùng dùng lượt cuối và 5 yêu cầu hủy một đơn. Xác nhận lượt hoàn dùng lại được và hủy lặp không ảnh hưởng đơn khác. | `OrderConcurrencyTest`, `docs/tien-do.csv` | JUnit đạt 402/402. MySQL 9.6 riêng đạt 8/8 ca đồng thời và hoàn tác. Qua HTTP theo OpenAPI trên H2, kiểm tra mã hai lần không mất lượt, hết lượt trả INVALID_VOUCHER và hủy xong dùng lại được. |
| 2026-12-30 | `test/UC-14-thanh-toan-dong-thoi` | Kiểm tra webhook lặp, sai số tiền, hủy và hết hạn khi nhận tiền. Xác nhận QR, PDF, tồn kho và voucher sau hủy. | `PaymentConcurrencyTest`, `OrderConcurrencyTest` | JUnit đạt 407/407. MySQL riêng đạt 16/16 và 9/9. HTTP trên H2 từ chối sai chữ ký và lệch 1 đồng. Thử riêng bộ sinh mã với đơn 1 và 1001 trong cùng giây cho mã trùng, chưa sửa. Chưa chuyển tiền thật. |
| 2026-12-30 | `fix/UC-14-tai-su-dung-vietqr` | Cấp mã PayOS theo mã thanh toán, lưu checkout_url và kiểm tra trạng thái trước khi cấp lại QR. | `PaymentService`, `PayOsVietQrGateway`, `UC-14-checkout-url.sql`, `docs/ban-giao.md` | JUnit đạt 413/413, MySQL 9.6 riêng đạt 39/39. Migration giữ 21 bản ghi thử. HTTP trên H2 và PayOS giả lập trả cùng liên kết khi gọi API-26 hai lần. API-27 từ chối sai chữ ký, thiếu hoặc thừa 1 đồng. Chưa nâng cấp MySQL nhóm. |
| 2026-12-30 | `test/UC-07-gia-han-premium` | Kiểm tra đăng ký đồng thời, quyền sở hữu, hai lần gia hạn, giới hạn 50 mẫu và hết hạn trong lúc đặt hàng. | `PremiumIntegrationTest`, `docs/tien-do.csv` | JUnit đạt 418/418 và Premium đạt 10/10 trên MySQL 9.6 riêng. HTTP trên H2 dùng PayOS giả lập. Gói hết hạn sau khi xem giỏ có thể tăng phí 40.000đ cho 2 hộp mà chưa yêu cầu xác nhận lại. |
| 2026-12-30 | `fix/UC-08-xac-nhan-tong-tien` | API-22 yêu cầu tongThanhToanDaXem. Nếu tổng tăng hoặc giảm, trả 409 và giữ giỏ, bản nháp, tồn kho, lượt voucher. | `OrderCreateRequest`, `OrderService`, Excel API và UC-08, tài liệu bàn giao | JUnit 419/419, MySQL 9.6 riêng 31/31. HTTP theo OpenAPI trên H2 trả 400 khi thiếu, null hoặc âm, 409 khi lệch 1đ hai chiều và 201 khi đúng. Chưa nối Frontend. |
| 2026-12-30 | `fix/UC-18-nhac-lich-va-gio-hang` | Nhắc sự kiện đang bật hằng năm, chuyển 29/2 sang 28/2 ở năm thường. Nhắc cả giỏ một lần sau 24 giờ từ thay đổi cuối. | `ReminderSender`, `ReminderSchedulerService`, `CartService`, `BrevoEmailService`, BRD, SRS và Excel | JUnit 424/424, MySQL 9.6 riêng 36/36. Gọi API-60 hai lần trên H2 với Brevo giả lập, lần đầu gửi một thư mỗi loại, lần sau không gửi trùng. |
| 2026-12-30 | `fix/UC-01-cau-hinh-prod` | Kiểm tra URL HTTPS, danh sách CORS và thời hạn JWT ở prod. | `ProductionConfig`, `SecurityConfig`, `ProductionConfigTest`, README | JUnit 441/441. Swagger UI và đăng nhập trên H2 thành công. CORS trả 200 với hai địa chỉ được phép và 403 với địa chỉ khác. |
| 2026-12-30 | `fb0e4b9` | Kiểm thử hồi quy Backend và đối chiếu OpenAPI với Excel. | `tests/hoi-quy-backend-2026-12-30.md` | JUnit 441/441. MySQL 86 ca đạt khi chạy chung, 3 ca QR đạt khi chạy riêng. Cần bổ sung shipments vào danh sách bắt buộc của API-22 trên OpenAPI. |
| 2026-12-30 | `fix/UC-08-hop-dong-dat-hang` | Bổ sung shipments vào danh sách bắt buộc trên Swagger API-22 và kiểm tra cả hai trường khi đặt hàng. | `OrderCreateRequest`, `ShipmentApiContractTest` | JUnit 442/442. HTTP trên H2 trả 400 đúng trường khi thiếu shipments, gửi danh sách rỗng hoặc thiếu tongThanhToanDaXem. |
| 2026-12-30 | `550e236` | So sánh database tạo mới với bản nâng cấp từ ad0c063, đối chiếu ERD và nạp seed M1.3. | `tests/kiem-tra-migration-2026-12-30.md` | 8 migration chạy được trên MySQL 9.6 thử. Hai bản qua validate nhưng khác ràng buộc. ERD thiếu checkout_url. Dữ liệu mẫu chưa có phân bổ. |
| 2026-12-30 | `fix/UC-07-rang-buoc-dia-chi-premium` | Bổ sung 5 CHECK cho địa chỉ và Premium, mặc định da_nhac bằng 0 và SQL nâng cấp. | `DiaChiGiaoHang`, `GiaoDichPremium`, `data/migrations/UC-07-kiem-tra-dia-chi-premium.sql` | JUnit 444/444, MySQL 9.6 riêng 15/15. SQL dừng khi dữ liệu sai, chạy lại được trên cả ba schema thử. Swagger UI và hai API đọc trả 200 trên H2. Chưa chạy trên database nhóm. |
| 2026-12-30 | `fix/UC-08-khoa-ngoai-ban-nhap` | Thống nhất quy tắc xóa bản nháp theo tài khoản. | `BanNhapDatHang`, `CheckoutDraftServiceTest`, `data/migrations/UC-08-khoa-ngoai-ban-nhap.sql` | JUnit 445/445. MySQL riêng giữ nháp khi khóa, xóa nháp khi xóa tài khoản và chặn xóa nếu còn đơn. SQL chạy lại được. Swagger UI và GET /api/v1/checkout/draft trả 200 trên H2. Chưa chạy SQL trên database nhóm. |
| 2026-12-30 | `ad8e0ad` | Kiểm tra cấu trúc MySQL trước và sau nâng cấp, hướng dẫn chọn từng migration và đối chiếu liên kết PayOS. | `data/kiem-tra-cau-truc.sql`, `data/README.md`, `README.md` | MySQL 9.6 riêng không báo lệch trên hai schema đã cập nhật. Phát hiện 7 sai lệch trên bản cũ, 22 bảng thiếu trên database trống và xác nhận UC-14 bổ sung checkout_url. Chưa chạy trên database nhóm. |
| 2026-12-30 | `832835d` | Đối chiếu Hibernate tạo mới với nâng cấp từ 18 bảng trống qua 10 migration. | `tests/kiem-tra-migration-2026-12-30.md` | MySQL 9.6 riêng, cả hai bản qua validate, mỗi bản nạp được 4 đơn và 4 QR. Bản nâng cấp còn thêm chỉ mục hỗ trợ hoàn tác UC-10. |
| 2026-12-30 | UC-14 | Bổ sung checkoutUrl vào ERD và lớp ThanhToan, cập nhật PaymentGateway, PayOsVietQrGateway và luồng xác nhận tổng tiền, tra cứu PayOS. | `docs/diagrams/`, `docs/specs/03-erd-api-spec.md` | Đối chiếu đủ 245 tên cột. Kiểm tra 7 trang không có lỗi hình học. Đã xuất lại 5 PNG bằng trình kết xuất Draw.io cục bộ. |
| 2026-12-30 | `docs/UC-08-ban-giao-tich-hop` | Cập nhật thứ tự nối giỏ hàng, thanh toán, API-31 và bàn giao dữ liệu Dashboard. | `docs/ban-giao.md`, `docs/phan-cong.md`, `README.md` | Đối chiếu 61 mã API, mã nguồn và tiến độ. Chưa nghiệm thu luồng mua hàng trên giao diện. |

## 30/12/2026. M2.1.1, bước 14.5.1

Đã bổ sung UC-21, API-62 đến 67, SQL và hướng dẫn tích hợp. Kiểm tra quyền chủ đơn, chặn gửi trùng đồng thời, sửa khi bị ẩn và tính điểm công khai. Maven đạt 455/455. Chạy riêng 10/10 ca HTTP trên MySQL 9.6 cổng 33219 sau nâng cấp, gồm kiểm tra Swagger UI và OpenAPI. Chưa áp dụng SQL lên database nhóm. Còn ảnh Cloudinary, sơ đồ và nghiệm thu giao diện.

## 30/12/2026. M2.1.1, bước 14.5.2

Đã thêm API-68 đến 70 và bảng anh_danh_gia. Backend đạt 460/460 kiểm thử. MySQL 9.6 riêng đạt 14/14 ca UC-21, gồm kiểm tra HTTP, Swagger UI, OpenAPI và hai lượt tranh vị trí cuối. Cloudinary được giả lập. Chưa chạy SQL trên dữ liệu nhóm. Phúc cần dùng mã ảnh mới sau khi thay. Kim Cương chỉ đếm ảnh có xoa_luc IS NULL. Còn kiểm tra tích hợp thật và cập nhật sơ đồ.

## 30/12/2026. Bước 14.5.3, sơ đồ UC-21

Đã cập nhật kiến trúc, Use Case, DFD hai mức, ERD và hai trang sơ đồ lớp. ERD có 24 bảng và 30 khóa ngoại. DFD mức 1 bổ sung tiến trình 7.0 và kho D9. Kiểm tra bố cục 7 trang không có lỗi hoặc cảnh báo. Xuất 7 PNG ở tỷ lệ 200% và giữ nguyên tên ảnh để các liên kết trong báo cáo tiếp tục hoạt động.

## 30/12/2026. Bước 14.6.1, M2.1.2

Đã thêm API-71 gợi ý tối đa 3 sản phẩm, tính giá theo tổng ngân sách và quyền lợi Premium. Chặn dùng recommendations làm đường dẫn sản phẩm mới. Maven đạt 466/466. MySQL 9.6 riêng đạt 5/5 ca gợi ý với HTTP, Swagger UI và OpenAPI. Không thay đổi cấu trúc database. Chờ tích hợp giao diện, chưa cá nhân hóa theo lịch sử.

## 30/12/2026. M2.1.2, bước 14.6.2

Bổ sung API-72 đến 75, đọc đơn đã giao và lượt xem gắn với tài khoản. Đạt 472/472 kiểm thử Backend và 11/11 ca UC-22 trên MySQL 9.6 riêng, có kiểm tra HTTP và OpenAPI. Ghi kế hoạch Gemini Free Tier tại docs/ban-giao.md. Chưa tích hợp AI hoặc giao diện. Phần phân loại quà theo nhóm người nhận sẽ thực hiện ở bước 14.6.3.

## 30/12/2026. M2.1.2, bước 14.6.3

API-39 cho phép chọn trong tám nhóm người nhận. API-10 trả danh sách nhóm của từng hộp quà. API-71 lọc theo một nhóm khi khách chọn. Đã thử migration trên bản sao cấu trúc MySQL 9.6 riêng, Hibernate validate và 13/13 ca UC-22 qua HTTP đạt. Toàn bộ Backend đạt 474/474. Chưa chạy trên database nhóm. Còn phân nhóm người nhận cho quà mẫu, tích hợp giao diện và cập nhật sơ đồ cho bảng thứ 25.

## 30/12/2026. M2.1.3, bước 14.7.2

Đã tích hợp DeepSeek qua ModelAPI.vn để phân loại câu hỏi và lấy tiêu chí chọn quà. JUnit đạt 495/495, gồm 21 ca chatbot dùng phản hồi giả lập. Chưa có API công khai để thử trên Swagger. Tiếp theo cần nối danh mục và chính sách đã duyệt, kiểm tra dữ liệu gửi đi và giới hạn lượt gọi.

## 30/12/2026. M2.1.3, bước 14.7.3 đến 14.7.6

Đã thêm API-76 trên nhánh feature/UC-23-chatbot-deepseek, commit c565551. Chatbot hỏi thêm số hộp và tổng ngân sách, dùng cùng dịch vụ với API-71. Lưu tiêu chí 30 phút, áp hạn mức theo IP, tài khoản và tiến trình. Backend đạt 505/505 JUnit, trong đó nhóm tích hợp danh mục và chatbot cũng đạt 15/15 khi chạy riêng trên MySQL 9.6, có kiểm tra HTTP, Swagger UI và OpenAPI.

[100 lượt ModelAPI.vn](../../tests/uc23-results.md) có 86 câu khớp, 4 câu sai và 10 lượt không nhận được phản hồi. Ghi nhận 29.392 token, trung vị 6.655 ms trên 90 lượt thành công. Chưa có sao kê chi phí. Cần xử lý câu hỏi hủy đơn, hóa đơn, độ trễ và kiểm tra quyền riêng tư trước khi mở rộng.

Đã cập nhật ba tệp Excel, hợp đồng API, hướng dẫn cho Phúc và Kim Cương, 5 tệp Draw.io và 7 PNG. ERD gồm 25 bảng, 261 cột, 31 khóa ngoại. Chưa nghiệm thu giao diện, đo lường hoặc thay đổi database nhóm.

## 30/12/2026. M2.1.3, bước 14.7.7

Thêm hướng dẫn thường gặp, kiểm tra thông tin cá nhân và tách hạn mức DeepSeek khỏi hạn mức API-76. JUnit đạt 520/520. Phát lại 100 phản hồi cũ, 92 câu đúng loại, 8 câu thiếu phản hồi. Không gọi thêm ModelAPI.vn. Còn xác minh chi phí thực thu và quyền riêng tư trước khi mở rộng.

## 31/12/2026. Bước 15, Backend

Thống nhất điều kiện bán từ danh mục đến đặt hàng. Kiểm tra giá VND và ngưỡng miễn Premium, xử lý ngân sách lớn có đơn vị tiền trong chatbot. Đạt 524/524 JUnit và 29/29 ca tích hợp chọn lọc trên MySQL 9.6 riêng, gồm Swagger UI và OpenAPI. Không gọi DeepSeek thật và không cập nhật dữ liệu nhóm.

## 31/12/2026. Bước 15, giao diện

Đối chiếu cách tính giảm giá và Premium với Backend, chặn số lượng vượt kho, cập nhật kiểu dữ liệu của nhóm người nhận và tạm khóa liên kết chưa có trang. Đã kiểm tra ESLint, TypeScript và 7 ca tính giá. Giữ nguyên trạng thái nghiệm thu của Phúc và Kim Cương.

## 31/12/2026. Dọn tệp tạm

Đã dọn log JVM, cache, bản kiểm tra 513f9c1 và bốn .gitkeep dư. Giữ dữ liệu thử DeepSeek, ảnh tải lên và cấu hình riêng.

## 31/12/2026. Bước 16, ổn định Backend

Kiểm tra quyền hiện tại, giới hạn số hộp và tiền, đối soát đơn thiếu webhook PayOS và cảnh báo xác nhận Premium muộn. Dùng giờ Việt Nam, sửa nhận diện ngân sách bắt đầu bằng 84 và lưu thời điểm gọi AI trên đĩa. Phiên trò chuyện vẫn ở bộ nhớ.

Maven đạt 535/535 ca. Chạy lại 61 ca trên MySQL 9.6 riêng, gồm kiểm tra Swagger UI và OpenAPI qua HTTP. Nhóm Premium đạt 11/11 khi chạy riêng do giới hạn kết nối. Dùng mô phỏng cho PayOS và DeepSeek. Chưa xác minh trên MySQL 8.0.

## 31/12/2026. Chỉnh cách diễn đạt trong tài liệu

Giải thích cách phân loại hộp quà theo nhóm người nhận, cách dùng bộ lọc và cách tính doanh thu khi một hộp quà thuộc nhiều nhóm. Làm rõ hướng dẫn khởi động Backend và tích hợp chatbot.

## 31/12/2026. Bước 17.1 đến 17.5

Đã lưu [minh chứng Backend](../../results/README.md) cho M7.1. JUnit đạt 535/535. MySQL riêng đạt 61 ca chạy lại và một ca đo bổ sung. Đã kiểm tra quyền truy cập, đo 150 lượt trên ba API và đối chiếu I.3.3, I.7. Còn kiểm tra trên môi trường triển khai và viết báo cáo.
## 31/12/2026. Triển khai Azure

Đã kiểm tra bản demo sau khi bật lại VPS. Thêm cấu hình Docker và [hướng dẫn cập nhật](../../deploy/README.md). JUnit đạt 535/535. Đã kiểm tra gói phát hành, Bash, YAML và Compose tại máy cá nhân. Chưa chạy workflow trên GitHub hoặc thay bản đang phục vụ.
## 31/12/2026. Kiểm tra dữ liệu M1.3 trên Azure

Đã nhập thử seed.sql trên MySQL 8.0.46 cách ly với cấu trúc 25 bảng của VPS. Số dòng của 18 bảng khớp dataset.json. Không thấy chênh lệch tổng tiền hoặc tổng số hộp giao khi đối chiếu các đơn có đủ chi tiết và điểm giao. Bảy bảng mới trống. Danh sách tài nguyên ghi thiếu 70 ảnh hộp quà và 35 ảnh mẫu thiệp. Bộ kiểm thử Python cũ dừng khi đọc BanNhapDatHang. Đã dọn container tạm, chưa nhập vào database demo.

## 01/01/2027. Đổi tên miền Azure

Đã chuyển website sang https://quatangviet.tech. Trang chủ, đăng nhập, Studio và API sản phẩm trả HTTP 200. Đã kiểm tra HTTPS, CORS và chuyển hướng 308 từ www và sslip.io. Giữ nguyên MySQL. Chưa thử tạo và quét QR mới.

## 01/01/2027. Bước 18.2, chuẩn bị kết nối dịch vụ

Đã thử cấu hình Compose với khóa giả trên VPS cho sáu trường hợp và kiểm tra lỗi thiếu khóa Brevo. Xem [hướng dẫn thay khóa](../../deploy/dich-vu.md). Chưa phát hành cấu hình mới hoặc gọi dịch vụ thật.

## 01/01/2027. Bước 18.4, Swagger trên Azure

Đã kiểm tra 62 đường dẫn OpenAPI trên database thử tách biệt. Cả ba tài khoản đọc được tài liệu qua HTTPS. Khách nhận 401 trên giao diện, tài nguyên, JSON và YAML. Giỏ hàng vẫn yêu cầu phiên đăng nhập của ứng dụng. Chưa bàn giao mật khẩu cho thành viên.

## 01/01/2027. Kiểm tra dịch vụ và sao lưu Azure

Bước 18.2. Backend đã nạp cấu hình Brevo, Cloudinary, PayOS và DeepSeek. Brevo đã chuyển thư thử nhưng lệnh PowerShell gửi trực tiếp làm mất dấu. Đã kiểm tra UTF-8 ngoại tuyến. Chưa gửi lại hay đổi webhook PayOS.

Bước 18.5. Maven verify đạt 535 bài kiểm thử. Đã đóng gói thử và khôi phục 25 bảng trong MySQL tách mạng trên VPS. Cần tích hợp Frontend mới và bản sửa /orders trước khi phát hành. Chưa chạy workflow trên GitHub.

## 01/01/2027. Cập nhật Frontend sau PR #26

Đã bỏ hai khoảng trắng trước tên page.tsx để Next.js nhận trang /orders. Build thành công, 7 kiểm thử giá và 535 bài JUnit đạt. Đã cập nhật riêng Frontend trên Azure và giữ bản cũ để khôi phục. Sau khi khởi động, /cart, /checkout, /orders và /orders/TEST trả HTTP 200. API giỏ hàng, bản nháp và đơn hàng trả 401 khi chưa đăng nhập. Chưa kiểm thử đặt đơn bằng tài khoản thật.

## 01/01/2027. Kiểm tra dịch vụ và đặt hàng trên Azure

Đăng ký và đăng nhập bằng tài khoản thử thành công. Đã thêm một hộp, tính phí, tạo đơn, kiểm tra tổng tiền và hủy. Giỏ trống, tồn kho trở về 150, không phát sinh thanh toán. Cloudinary nhận một ảnh và trả ảnh qua HTTPS. Brevo báo delivered cho một thư gửi trực tiếp từ VPS. Chatbot dùng một lượt, nhận ra dịp Tết và đối tác, cần hỏi số lượng vì khách chỉ đưa đơn giá. Webhook từ chối chữ ký sai. Chưa đổi địa chỉ webhook hoặc thanh toán thật. Kiểm tra bằng API, chưa thao tác toàn bộ qua giao diện.

## 01/01/2027. Bước 18.3, kết nối Frontend tới Azure

Đã thêm npm run dev:azure và hướng dẫn tại src/frontend/README.md. Kiểm tra qua HTTP trên localhost cổng 3100 đạt đăng ký, đăng nhập, làm mới phiên, đọc giỏ hàng và đăng xuất. Đã kiểm tra từ chối nguồn khác, TypeScript, ESLint và 7 ca tính giá. Cần nhóm kiểm tra giao diện trên trình duyệt của từng máy.

## 01/01/2027. Tích hợp Frontend và cấu hình Azure

Đã hợp nhất bản sửa /orders và dev:azure với cấu hình Swagger, dịch vụ và sao lưu. Maven verify đạt 535 ca, kiểm thử giá đạt 7 ca. Brevo xác nhận đã chuyển một thư từ BrevoEmailService với tiêu đề tiếng Việt đúng. PayOS chỉ kiểm thử giả lập, giữ nguyên webhook.

## 01/01/2027. Kiểm tra quy trình GitHub Actions

Lần đầu chạy trên GitHub dừng ở bước Maven. Đã đặt thư mục Backend và múi giờ Việt Nam, thêm báo cáo lỗi và kiểm thử giá trên Node 24. Đã lưu bản sao MySQL mã hóa bằng tài khoản Windows ngoài Git.

## 01/01/2027. Phát hành và kiểm tra đơn có thiệp trên Azure

Đã đẩy nhánh tích hợp. CI đạt ở c2fe303. Website dùng gói a92c0af có cùng mã ứng dụng. Kiểm tra HTTP trang chính và quyền Swagger đạt. Đã thêm 35 mẫu vào bảng trống. Đơn thử có QR đúng tên miền, tổng 303.625đ. Hủy thành công, giỏ trống và tồn kho trở lại như cũ. Bản sao sau nghiệm thu đã được mã hóa ngoài VPS và thử khôi phục 25 bảng. Chưa thử thanh toán thật hoặc nghiệm thu giao diện.

## 01/01/2027. Giao diện cửa hàng theo dịp

Đã chỉnh trang chủ, danh mục, chi tiết hộp quà, tài khoản, Studio, giỏ hàng, đặt hàng, đơn hàng và thiệp. Khách có thể mua thẳng hoặc làm thiệp ở trang chi tiết. Giỏ cập nhật sau khi thêm từ Studio. Khi phí giao còn thay đổi, trang đặt hàng chỉ hiện tạm tính.

Build, TypeScript, ESLint, 7 bài tính giá và kiểm tra kết nối Azure đều đạt. Đã kiểm tra HTTP của 9 trang, các khoảng giá trả đúng 250.000đ, 350.000đ và 550.000đ theo dữ liệu hiện tại. Chưa kiểm tra trực quan trên thiết bị, chưa nghiệm thu luồng đăng nhập và đặt hàng qua giao diện mới. Chưa phát hành.

## 01/01/2027

Bổ sung dữ liệu thử cho 450 đơn và kiểm tra 1.746 dòng phân bổ trên MySQL 9.6.

## 01/01/2027

Gỡ liên kết trùng và ẩn 20 hộp quà Tết ngoài chiến dịch. Đã kiểm tra trang thường và đường dẫn cũ.

## 01/01/2027

Thêm mục chọn quà nhanh theo người nhận, số hộp và tổng ngân sách. Thử với 10 hộp cho đối tác, ngân sách 5 triệu đồng.

## 01/01/2027

Đổi bố cục cửa hàng, thêm 12 hình minh họa hộp quà và hướng dẫn đặt quà. Build và ba ca theo mùa đạt, chờ xem trên trình duyệt.

## 01/01/2027

Nối các màn hình khách hàng và quản trị với Backend. Đạt 13 kiểm thử Frontend, đã thử API cục bộ. Chờ kiểm tra giao diện và dịch vụ thật.

## 01/01/2027

Dựng lại 12 mẫu hộp quà ở ba độ phân giải và thêm nút phóng to. Đã kiểm tra 36 tệp ảnh và đăng nhập 10 tài khoản qua API cục bộ. Cả 13 kiểm thử Frontend đều đạt.

## 01/01/2027

Sửa lỗi lọc đơn, trạng thái giỏ khi tải và đường quay lại sau đăng nhập. Đã chạy 16 kiểm thử Frontend và mở 13 trang trên Chrome với bản build cục bộ.

## 01/01/2027

Sửa thao tác chạm để nhập chữ và kéo để di chuyển trên thiệp. Tách ô nhập lời chúc QR, thêm nút dùng lại mẫu gốc. Cập nhật khung tư vấn và gợi ý quà còn hàng khi dịch vụ không nhận diện được yêu cầu tìm quà giá rẻ.

Đã thử trên Chrome ở hai kích thước màn hình. Cả 20 kiểm thử Frontend, TypeScript, ESLint và bản build đều đạt. Đã kiểm tra dữ liệu gửi đi bằng phản hồi lưu giả lập, chưa tải ảnh lên dịch vụ thật.

## 01/01/2027

Sửa câu hỏi mua sản phẩm theo mức tiền ở giao diện tư vấn. Khi chưa nêu số lượng, giao diện gợi ý một hộp và ghi rõ giá chưa gồm phí giao. Đã thử câu 500k, đổi sang hai hộp và kiểm tra từ chối yêu cầu viết code trên Chrome. Cả 22 kiểm thử Frontend đều đạt.

## 01/01/2027

Mở danh mục và chi tiết quà Tết quanh năm. Trang chủ ưu tiên quà theo chiến dịch hoặc quà doanh nghiệp vào ngày thường. Đã thử trên Chrome.

## 02/01/2027

Xử lý lời chào, cảm ơn và tạm biệt ngay trên giao diện, giữ ngân sách đang tư vấn. Đạt 24 kiểm thử Frontend.

### UC-23 (02/01/2027)

Frontend gửi nguyên câu hỏi. Backend phân biệt giá mỗi hộp và tổng ngân sách, giữ tiêu chí qua các lượt. Đạt 165 kiểm thử Backend và 10 kiểm thử Frontend. Chưa thử DeepSeek thật.

### UC-19 (02/01/2027)

Giữ giao diện xem thử khi tải lại tab quản trị. Không cho chiến dịch hết hạn thay thế chiến dịch đang chạy. Đạt 11 kiểm thử JUnit và TypeScript. Chrome giữ Giáng sinh sau khi tải lại và về Tết khi mất phiên.

### UC-06 (02/01/2027)

Tách khu quản trị khỏi trang mua hàng. Thêm điều hướng theo URL, bảng đơn hàng và nút xóa bộ lọc. Đã kiểm tra TypeScript, ESLint, lọc đơn và sáu mục trên Chrome ở chiều rộng 390 px.

### UC-21 (02/01/2027)

Sửa cách lấy danh sách bán chạy để hiện đánh giá trên trang chủ. Bổ sung 33 nhận xét giả lập cho đơn M13 đã giao trên máy, không dùng làm phản hồi thật. Chrome hiện 6 nhận xét khác nhau. TypeScript và ESLint đạt.

### UC-23 (02/01/2027)

Giữ cuộc trò chuyện khi mở chi tiết sản phẩm từ gợi ý. Chrome đã kiểm tra ở 390 và 1366 px với phản hồi chatbot giả lập và dữ liệu sản phẩm thật trên máy.

### UC-23 (02/01/2027)

Chatbot hỏi lại khi thiếu đơn vị và lọc theo mức giá tối thiểu trước khi lấy ba mẫu. Đạt 145 kiểm thử và thử trực tiếp ba câu trên cổng 8080, không gọi DeepSeek.

### UC-23 (02/01/2027)

DeepSeek viết lời tư vấn dựa trên tối đa ba mẫu quà và sáu lượt tiêu chí. Backend giữ giá, hạn mức và câu trả lời dự phòng. Đạt 171 kiểm thử cục bộ.

### UC-19 (02/01/2027)

Trang tổng quan lấy số liệu từ API. Đã thử phân trang bốn danh sách và kiểm tra giao diện ngày thường sau đăng xuất trên Chrome. Đạt TypeScript, ESLint và 6 kiểm thử Frontend.

### UC-19 (02/01/2027)

Đưa thanh xem thử lên đầu trang cho quản trị viên Dev. Đã kiểm tra về trang chủ, thoát xem thử và mở quản lý chiến dịch ở 390 và 1440 px.

### UC-19 (02/01/2027)

Căn thẳng cột thời gian và trạng thái, đổi tên nhóm quà tri ân. Kiểm tra Chrome ở 390 và 1440 px, TypeScript và ESLint.

### 02/01/2027 | Đánh giá trang chủ

Sửa cách đọc danh sách bán chạy. Điểm trung bình và bộ lọc cùng tính trên các nhận xét đã tải. Chrome hiển thị 6 nhận xét, mở thêm thành 12 và lọc đúng 5 sao ở 390 px. TypeScript và ESLint đạt.

### 02/01/2027 | Chuẩn bị tích hợp cửa hàng

Gom 30 commit thành 8 nhóm và giữ nhánh gốc tại ef38c53. Đã đối chiếu nội dung trước khi ghi nhật ký. Dọn 24 tệp tạm, giữ dữ liệu, thư mục làm việc và log đang mở.

### 02/01/2027 | Tích hợp develop 1805bbf

Giữ một trang quản trị, thêm mục Báo cáo BI, dùng lịch sự kiện của nhóm và bỏ phần đánh giá trùng. Bộ lọc đơn dùng trạng thái chờ thanh toán. Maven verify trên bản sao riêng đạt 652 bài và đóng gói JAR. Frontend đạt 24 bài và build Webpack thành công. Dữ liệu mẫu đạt 20 bài. Chưa kiểm thử trực tiếp trên Azure.

### 02/01/2027 | Email hóa đơn và thiệp

API-22 và dữ liệu bản nháp nhận thêm emailHoaDon và shipments[].emailNhanThiep (tùy chọn). Khi bỏ trống email hóa đơn, Backend dùng email tài khoản. Thiệp gửi theo phân bổ sau thanh toán khi địa chỉ cửa hàng dùng HTTPS. Cần chạy data/migrations/UC-08-email-hoa-don-va-thiep.sql một lần trước khi nâng cấp MySQL cũ. Phúc và Kim Cương cần đồng bộ hợp đồng trong docs/specs/danh-sach-api.xlsx. Đã kiểm tra bằng email giả lập.

### 02/01/2027 | Kiểm tra thanh toán PayOS

Nút kiểm tra gọi POST /api/v1/payments/payos/check với soDonHang trước khi tải lại đơn. Chỉ chủ đơn được đối soát. Kết quả true yêu cầu đọc lại trạng thái đơn, kể cả đơn đã hủy. Đã kiểm tra 59 bài thanh toán, TypeScript và ESLint. Cần bổ sung dòng API trong danh-sach-api.xlsx.

### 02/01/2027 | Danh mục trên Azure

Đã sao lưu MySQL và thêm 71 hộp quà, 7 danh mục, 140 liên kết người nhận, 212 mức chiết khấu, 8 chiến dịch và 2 voucher còn hạn. API trả về tổng cộng 74 hộp quà. Giữ nguyên 3 tài khoản và 2 đơn hàng. Không nhập lịch sử, đánh giá hay tài khoản mẫu.

### 02/01/2027 | Dữ liệu minh họa trên Azure

Đã thử khôi phục và nhập trên MySQL riêng trước khi bổ sung 450 đơn QTV-M13-2026, 470 đánh giá, 6.000 hành vi và 1.000 lượt quét. 144 khách mẫu bị khóa. Bảy tài khoản có mật khẩu riêng ngoài Git. Dữ liệu từ bộ mẫu dùng mã từ 20001, tránh xóa theo khoảng mã vì đơn thật có thể phát sinh sau đó. Báo cáo demo tính 415 thanh toán DEMO, giữ nguyên xác minh PayOS. Chrome hiện 4 hộp quà bán chạy và 6 nhận xét. Kiểm tra lại API báo cáo khi tài khoản quản trị hết khóa.

### 02/01/2027 | Đồng bộ nhận xét trên Azure

Đã thay lịch sử M13 mô phỏng theo bản local, khớp 474 nhận xét và 62 ảnh đính kèm. Mã kiểm tra nội dung hai bên trùng nhau. Giữ tài khoản Azure, không sao chép giao dịch thật. Chrome hiển thị 4 hộp quà bán chạy và 6 đánh giá đầu tiên. Ghi chú minh họa ở chân trang và cảnh báo chuyển tiền tại PayOS.

### 02/01/2027 | Đánh giá toàn cửa hàng

GET /api/v1/reviews nhận page, limit, stars tùy chọn. Tổng và điểm trung bình tính trên mọi đánh giá công khai của sản phẩm đang bán. Meta phân trang theo bộ lọc. Đã đối chiếu 474 bản ghi giữa local và Azure, kiểm tra Chrome và triển khai review03. Cần bổ sung dòng API trạng thái DONE trong danh-sach-api.xlsx.

## 02/01/2027 | Báo cáo quản trị trên Azure

Đã dọn 7 bản dựng và gói tạm, cập nhật tiến độ đơn hàng, PayOS và báo cáo. Phát hành toàn bộ Frontend từ de76dab. Đạt 24 kiểm thử, TypeScript, ESLint và Docker. Chrome hiển thị 8 biểu đồ ở 390 và 1420 px, cả ba API trả 200. Chưa nghiệm thu lọc chéo và xuất ảnh.

### Chi tiết hộp quà và gợi ý trên Azure

Next.js gọi Backend qua mạng riêng của Docker khi dựng trang. Trình duyệt vẫn dùng HTTPS. Cấp quyền ghi thư mục cache cho tài khoản node. Ẩn hai tab cá nhân với quản trị viên vì API trả 403. Đã kiểm tra 24 ca Frontend, TypeScript và ESLint.

### Rà soát trước khi hợp nhất UC-08

Sửa cách cập nhật hàm chọn vị trí và xóa gợi ý cũ khi nhập địa chỉ, tên sản phẩm hoặc mã đơn. Đạt 656 JUnit, 24 kiểm thử Frontend, TypeScript và ESLint trên ba tệp đã sửa. Còn 12 lỗi React Hooks có sẵn trên develop ở quản trị, lịch và đánh giá. Đã thử trang sản phẩm trên Azure với ba vai trò trước khi sửa ba tệp này.

### UC-08 | Sửa các lỗi React Hooks còn lại

Đã sửa 12 lỗi trong quản trị, lịch nhắc và đánh giá. Chặn lưu nếu tải chi tiết sản phẩm thất bại. ESLint trên src/frontend/src không còn lỗi, TypeScript đạt, 24 kiểm thử Frontend và 204 kiểm thử Backend liên quan mua hàng đều đạt. Đã mở lịch nhắc cục bộ bằng dữ liệu giả lập và kiểm tra các trang mua hàng trên Azure ở chế độ chỉ đọc. Chưa đặt đơn qua trình duyệt hoặc thanh toán thật.

### UC-06 | Biểu tượng và lời giới thiệu cửa hàng

Thay biểu tượng Next.js bằng hộp quà đỏ ở sáu kích thước. Dùng chung tiêu đề và mô tả cho trang chủ và bản xem trước liên kết. Đã kiểm tra favicon, Open Graph, TypeScript và ESLint cục bộ.

Viết lại lời giới thiệu trang chủ theo cách trò chuyện với người mua. Đã kiểm tra thẻ og:description trên máy.

### UC-01 | Tài khoản thử nghiệm

Bổ sung 5 tài khoản trên local và 6 trên Azure. Mỗi nơi có 12 tài khoản hoạt động và 1 tài khoản bị khóa để thử phân quyền. Đã kiểm tra đăng nhập bằng một tài khoản mới ở mỗi nơi. Giữ nguyên dữ liệu cũ và lưu danh sách ngoài Git.

### UC-06 | Kiểm tra bản Azure ngày 02/01/2027

Đã triển khai Frontend ecb88a3, kiểm tra biểu tượng, mô tả và sửa phân trang sitemap. Azure khớp 74/74 sản phẩm, local khớp 71/71. Đã kiểm tra ba vai trò và tám biểu đồ. Xem kết quả Lighthouse và kịch bản trong results. Còn kiểm tra toàn bộ luồng mua qua trình duyệt và đo lại hiệu năng.

### UC-14 | Kiểm tra Backend ngày 02/01/2027

Đạt 656 JUnit. Đối chiếu 79 thao tác Swagger và kiểm tra năm yêu cầu HTTP. Ghi các trường còn thiếu trong [biên bản Backend](../../results/backend-2027-01-02.md). Chưa gửi email hoặc chuyển tiền thật.

### UC-18 | Email cửa hàng

Thư nhắc sự kiện, giỏ hàng và Premium dùng quatangviet.tech, giữ UTM. Hóa đơn và thiệp dùng chung bố cục. Đạt 658 JUnit, sau khi đổi phông chữ đã chạy lại 22 ca liên quan. Kiểm tra mẫu ở 360 và 640 px trên Chrome. Chưa gửi thư mới qua Brevo.

Đã cập nhật hợp đồng 78 mã, kiểm tra đủ 79 thao tác và đối chiếu PayOS từ Azure. Dọn các gói triển khai và log tạm. Bản đóng gói mới đạt 658 JUnit.

### 03/01/2027 | UC-20 | Đơn hàng theo nguồn truy cập

Trên Azure, năm 2026 có 415 đơn thanh toán nhưng phễu và bảng nguồn ghi 0. Báo cáo giờ dùng cùng điều kiện cho giao dịch DEMO thuộc bộ M13 năm 2026 khi chạy profile demo và không bật prod. Giữ nguyên kiểm tra chữ ký PayOS khi ghi sự kiện mua hàng. Không đổi API.

Đã chạy 660 ca JUnit, gồm 12 ca Dashboard. Đối chiếu riêng trên H2 với 6.000 sự kiện trong data/exports/m1-3-2026/fixture/dataset.json, chuyển thanh toán mô phỏng sang DEMO và đặt cờ chữ ký bằng false trong bộ nhớ. Có 2.000 phiên và 415 đơn, gồm Facebook 132, Google 129, email 79 và trực tiếp 75, khớp utm.csv. Chưa triển khai lên Azure.
