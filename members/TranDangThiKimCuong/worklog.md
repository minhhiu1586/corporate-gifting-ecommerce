# Nhật ký tiến độ của Trần Đặng Thị Kim Cương (SV3)

Cập nhật sau mỗi phiên làm việc hoặc sau khi merge Pull Request.

## Trạng thái hiện tại
- `M0.3` (BRD, lý thuyết TMĐT, Excel yêu cầu và Use Case): Hoàn thành theo bảng tiến độ dự án, minh chứng commit `471f42d`.
- `M1.3` (Script dữ liệu mẫu 12 tháng và thống kê mô tả): Đang thực hiện — đã kiểm chứng dữ liệu, thống kê CSV và nạp/đọc lại MySQL với schema Hibernate thật; 35 JSON thiệp còn là bản nháp, chưa nghiệm thu nội dung/định dạng bàn giao. Ảnh và thumbnail chưa được cung cấp, đã liệt kê riêng là phụ thuộc tài nguyên.
- `M5.3` (API tổng hợp Event Logs và UTM Attribution): Chưa bắt đầu
- `M6.3` (Pipeline MySQL và Admin BI Dashboard ECharts): Chưa bắt đầu
- `M7.3` (Test bảo mật/E2E, tổng hợp báo cáo 8 chương và IEEE): Chưa bắt đầu

## Nhật ký theo ngày

| Ngày | Nhánh / Commit | Công việc đã làm | Tệp / Minh chứng | Ghi chú / Việc tiếp theo |
| --- | --- | --- | --- | --- |
| 2026-12-23 | `init` | Chốt phân vai SV3 (Data và Interactive Dashboard) | `members/TranDangThiKimCuong/README.md` | Hoàn thiện duyệt Bước 2 và chuẩn bị script seed dữ liệu 12 tháng |
| 2026-12-29 | `data/m1-3-seed-data` (nền `2ce6736`) | Viết script Python sinh 70 hộp quà, 35 mẫu thiệp, 450 đơn năm 2026, 6.000 hành vi, 1.000 lượt quét, 100 log an toàn; xuất SQL/CSV/JSON và thống kê | `data/seeds/README.md`, `data/exports/m1-3-2026/README.md`, `mysql_verification.json` | Kiểm tra biên chiết khấu/Premium/ship, dữ liệu lỗi, tái tạo; nạp MySQL 8.0.45 biệt lập, so sánh mọi trường và chặn nạp trùng. Ngày 29–31/12 là mô phỏng. Không gọi dịch vụ ngoài; ảnh còn thiếu được liệt kê, không thay mã module khác. |
| 2026-12-29 | `data/m1-3-seed-data` — rà soát lại | Rút kết luận hoàn thành trước đó. Sửa BCrypt/điện thoại mẫu và cờ thanh toán mô phỏng; bỏ dữ liệu lịch nhắc, giỏ hiện tại và CSV thô trùng lặp. Thay DDL tự dựng bằng kiểm chứng Hibernate/các bộ tính thật; kiểm tra thêm thống kê bàn giao | `data/seeds/REVIEW.md`, `BackendSeedCheck.java`, `test_seed.py` | M1.3 giữ Đang thực hiện: 35 JSON thiệp là bản nháp chờ đối chiếu bộ thiết kế/định dạng Studio. MySQL/Java chỉ chứng minh tương thích dữ liệu, không chứng minh giao diện, PayOS hoặc đăng nhập HTTP. |
