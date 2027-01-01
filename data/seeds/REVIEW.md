# Rà soát M1.3 — 01/01/2027

**Kết luận: Đang thực hiện, chưa đánh dấu hoàn thành toàn bộ.**
Phạm vi đối chiếu: M1.3/BG-03 và M1.3.1, schema/entity tại nền develop `aefe226`.
Không thay ERD, mã vai trò, backend, frontend hoặc yêu cầu của module khác.

| Tiêu chí | Kết quả | Bằng chứng/phạm vi |
| --- | --- | --- |
| Script tái tạo dữ liệu theo cấu hình năm 2026 | Đã kiểm tra | test_seed.py so hash SQL qua hai lần sinh |
| 70 sản phẩm, phân bổ Tết 20 và năm nhóm mỗi nhóm 10 | Đạt phần bản ghi | Validator và đọc lại MySQL/JPA; ảnh chưa có |
| 35 mẫu thiệp | Đạt cấu trúc, chờ nghiệm thu nội dung/hiển thị | check_studio.mjs gọi parser/serializer thật với payload object và string; kiểm tra cả 443 thiết kế cá nhân hóa. Không tải media hoặc chạy trình duyệt. |
| 450 đơn, trạng thái 405/4/3/3/5/30 | Đạt | order_status.csv, MySQL; 415 đã trả tiền, 30 hủy trước thanh toán |
| Thời gian 12 tháng/mùa vụ, chốt cuối 31/12 | Đã kiểm tra theo giả định | monthly.csv, order_timeline.csv, validator; 29–31/12 là mô phỏng |
| 6.000 hành vi, UTM và phễu | Đạt kịch bản đã ghi | funnel.csv, utm.csv; 2.000 phiên đơn giản hóa, không phải dữ liệu quan sát thị trường |
| 1.000 lượt quét và 100 log an toàn | Đạt kịch bản | QR/login burst đối chiếu ngưỡng hiện tại, thống kê trong qr_summary/security_summary |
| Quan hệ, số lượng hộp, tiền, Premium, voucher, ship | Đã kiểm tra | Python và chạy trực tiếp các lớp Java của backend trên dữ liệu |
| Schema thực tế và nạp MySQL | Đã kiểm tra | Hibernate thật tạo/validate 25 bảng/24 entity trên MySQL 8.0.45; đọc lại mọi trường. Bộ đọc Python nhận 261 cột. |
| M1.3.1: Phân bổ từng dòng/điểm | Đã kiểm tra | 1.789 dòng phân bổ cho 450 đơn, 78 đơn vừa nhiều dòng vừa nhiều điểm. Khóa cặp duy nhất, cùng đơn, số lượng dương, tổng khớp từng dòng/điểm. SQL đối chiếu 415 đơn trả tiền trước/sau nối DISTINCT đơn. |
| Bảng bổ sung | Đã kiểm tra | 300 địa chỉ, 6 giỏ chưa mua/6 bản nháp, 48 giao dịch Premium (43 đã trả gồm 20 gia hạn, 5 chờ), 140 nhãn người nhận. Hibernate đọc được DraftSnapshot và bộ sưu tập nhãn. |
| Chặn nạp vào bảng có dữ liệu | Đã kiểm tra | Nạp lần hai bị từ chối, số bản ghi không thay đổi |
| Bảng thống kê mô tả bàn giao | Đã kiểm tra | CSV đối chiếu dữ liệu, không chỉ kiểm tra file có tồn tại |
| Ảnh/thumbnail | Chưa có tài nguyên | asset_dependencies.csv liệt kê 70 ảnh sản phẩm + 35 thumbnail; không tự tạo URL giả |
| Đăng nhập HTTP, Canvas Studio, PayOS/Brevo/Cloudinary, Dashboard | Chưa kiểm tra, ngoài phần kiểm chứng seed | Không coi các kiểm tra dữ liệu là nghiệm thu các chức năng này |

## Điều đã sửa sau rà soát

- Đồng bộ 25 bảng, khóa dùng chung @MapsId, khóa ghép nhóm người nhận, primitive và mặc định nullable của địa chỉ.
- Cập nhật helper Java theo constructor/chữ ký PricingCalculator mới, kiểm tra cả tiền từng dòng và tổng.
  Điều kiện thành viên được cung cấp theo ngày đặt lịch sử; không dùng ngày hiện tại để sửa lịch sử.
- Voucher tính sau chiết khấu số lượng; giảm giá làm tròn đồng và phân bổ lũy kế theo mã quà.
- 15 đơn tự hủy và 15 quá hạn tự động có thời điểm/cờ hủy. Giao dịch hủy FAILED, điểm giao CANCELLED.
- Thiết bị hành vi chữ thường; begin_checkout không gắn mã đơn; phiên không có khoảng nghỉ quá 30 phút.
- Thêm dữ liệu Premium, địa chỉ và DraftSnapshot hợp lệ. Hai bảng đánh giá/ảnh còn trống, thuộc M6.3.2.

- Thay chuỗi mật khẩu không phải BCrypt bằng BCrypt cost 10, có mật khẩu demo công khai.
  Bổ sung điện thoại tài khoản theo định dạng hiện tại, giữ vai trò KHACH_HANG/DOANH_NGHIEP.
- Cờ chữ ký của giao dịch mẫu đã thanh toán phản ánh kịch bản thành công, có đánh dấu rõ mô phỏng;
  không để toàn bộ 415 giao dịch hiện thành lỗi chữ ký trong phân tích.
- Thay kiểm chứng DDL do Python dựng bằng schema tạo từ entity Hibernate thật và bộ tính Java thật.
- Bổ sung đối chiếu CSV, kiểm tra bằng chứng cũ bị hủy khi sinh lại; test cố tình sửa sai báo cáo phải phát hiện.
- Bỏ CSV thô trùng dữ liệu SQL/JSON và DDL tự dựng; không tạo lịch nhắc/email thật.
- Chỉnh ghi chú để không gọi kiểm tra cú pháp JSON là đã chứng minh thiệp hiển thị/chỉnh sửa được.

## Việc còn lại để nghiệm thu nội dung M1.3

1. Nghiệm thu nội dung và hiển thị trình duyệt của 35 mẫu thiệp. Định dạng đã đối chiếu parser/serializer hiện tại;
   kiểm tra này không thay cho nghiệm thu giao diện. Không xây hoặc sửa Studio của Phúc.
2. Liên kết ảnh/thumbnail khi tài nguyên được bàn giao. Đây là phụ thuộc tài nguyên đã ghi riêng,
   không tự mở rộng M1.3 thành công việc thiết kế bộ ảnh hoặc giao diện.
3. Sau khi thay dữ liệu, chạy lại generator, kiểm tra Python/CSV và MySQL/Java; bằng chứng trước không dùng cho dữ liệu mới.

Các tệp bằng chứng chỉ phản ánh đúng dataset có SHA-256 khớp. Xem validation.json,
mysql_verification.json, backend_verification.json, studio_verification.json và unit_tests.txt trong thư mục exports/m1-3-2026.
Số điều kiện kiểm tra trên từng bản ghi không được gọi là số test case; số test case là kết quả unittest.
