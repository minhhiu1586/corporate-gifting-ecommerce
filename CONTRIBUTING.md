# Quy ước đóng góp và làm việc nhóm

## 1. Quy trình nhánh Git

- `main`: nhánh ổn định dùng để deploy và demo, không push trực tiếp (chỉ merge từ `develop`).
- `develop`: nhánh tích hợp chung hằng ngày của cả 3 thành viên.
- Nhánh tính năng theo Use Case: `feature/UC-XX-<mo-ta-ngan>`, ví dụ `feature/UC-01-dang-nhap-jwt`, `feature/UC-04-canvas-studio`, `feature/UC-08-dat-hang-da-dia-chi`, `feature/UC-20-bi-dashboard`.
- Nhánh sửa lỗi, tài liệu hoặc dữ liệu: `fix/<mo-ta>`, `docs/<mo-ta>`, `data/<mo-ta>`, ví dụ `fix/loi-phi-ship-haversine`, `data/seed-400-don-hang-12-thang`.

## 2. Quy ước viết Commit (Conventional Commits)

Sử dụng tiếng Việt có dấu theo mẫu:

`<type>(<scope>): <mô tả ngắn gọn> (#UC-XX)`

Hậu tố `(#UC-XX)` dùng cho các commit cài đặt hoặc kiểm thử gắn với Use Case cụ thể.

Các loại `<type>` quy định:
- `feat`: thêm tính năng mới.
- `fix`: sửa lỗi.
- `docs`: cập nhật tài liệu, đặc tả, sơ đồ.
- `refactor`: tái cấu trúc mã nguồn (không thêm tính năng, không sửa lỗi).
- `test`: thêm hoặc cập nhật kiểm thử.
- `data`: sinh dữ liệu mẫu (Seed Data), truy vấn hoặc pipeline dữ liệu.
- `chore`: cấu hình môi trường, Docker, build, thư viện.

Ví dụ commit đạt chuẩn:
- `feat(auth): cài đặt đăng nhập JWT Bearer và cookie HttpOnly cho Refresh Token và khóa tạm sau 5 lần sai (#UC-01)`
- `feat(order): tạo đơn hàng nhiều địa chỉ và tính phí ship Haversine (#UC-08)`
- `fix(payment): kiểm tra lại chữ ký HMAC-SHA256 từ Webhook PayOS (#UC-13)`
- `test(order): bổ sung unit test giá trị biên chiết khấu theo số lượng (#UC-08)`
- `data(seed): nạp 60 hộp quà, 400 đơn hàng 12 tháng và 4000 event logs vào MySQL`

Khi sửa nhiều lần cho cùng một phần việc nhỏ chưa push lên remote, ưu tiên gộp commit (`git commit --amend` hoặc squash) để lịch sử Git gọn gàng.

## 3. Quy tắc Pull Request và phối hợp nhóm

1. Chạy kiểm tra build, test ở máy cá nhân trước khi mở Pull Request vào `develop`, đồng thời cập nhật nhật ký tiến độ tại `members/<TenThanhVien>/worklog.md` và `docs/tien-do.csv`.
2. Khi thay đổi bảng CSDL MySQL (JPA Entity) hoặc hợp đồng API, bắt buộc cập nhật [docs/specs/danh-sach-api.xlsx](docs/specs/danh-sach-api.xlsx) và gắn 2 thành viên còn lại vào danh sách review.
3. Không ghi đè làm mất định dạng (font, màu, độ rộng cột) của các tệp Excel nhóm đã format (`danh-sach-yeu-cau.xlsx`, `danh-sach-api.xlsx`, `danh-sach-test-case.xlsx`).
4. Tuyệt đối không đưa tệp `.env`, mật khẩu MySQL, khóa bí mật PayOS, API key Brevo hoặc Cloudinary lên Git.

## 4. Kiểm thử Backend (JUnit 5 và Swagger UI)

Nhóm thống nhất dùng kết hợp **Swagger UI** để kiểm thử API trực quan hằng ngày và **Unit Test (JUnit 5 + Mockito)** chọn lọc cho các nghiệp vụ, bảo mật trọng yếu (đăng nhập, khóa tài khoản, chiết khấu theo số lượng, tính phí ship Haversine, xác thực chữ ký PayOS).

### Chạy Unit Test tự động (không cần bật MySQL)

```powershell
cd src/backend
mvn test
```

Yêu cầu đạt `Failures: 0, Errors: 0` trước khi tạo Pull Request vào `develop`.

### Kiểm thử API trực quan trên trình duyệt với Swagger UI

1. Khởi chạy MySQL (`docker compose up -d mysql`) và Backend (`cd src/backend` rồi `mvn spring-boot:run`).
2. Mở trình duyệt truy cập `http://localhost:8080/swagger-ui.html`.
3. Gọi `POST /api/v1/auth/login` để lấy `accessToken`, bấm nút **Authorize** ở góc trên bên phải và dán token vào ô nhập để kiểm thử các API yêu cầu đăng nhập hoặc phân quyền.
4. Kiểm tra quyền với `GET /api/v1/admin/ping`. Không có Bearer trả 401, khách đã đăng nhập trả 403 và quản trị viên trả 200. Che token, mật khẩu và giá trị cookie trong ảnh minh chứng.
