# Kiểm thử hồi quy Backend ngày 30/12/2026

Bản kiểm tra `fb0e4b9`. Có thể bắt đầu tích hợp từng luồng với Frontend. Chưa nghiệm thu triển khai thực tế.

## Kết quả

| Phạm vi | Kết quả |
|---|---|
| Maven, JUnit với cấu hình test | 441/441 đạt, không bỏ qua ca nào |
| MySQL 9.6 riêng, REPEATABLE READ | 86/89 đạt trong lần chạy chung, 3/3 ca QR đạt khi chạy riêng |
| Swagger UI, OpenAPI 3.1 và đăng nhập trên H2 | HTTP 200, đăng nhập nhận được access token |
| CORS cho đăng nhập | Hai origin được phép trả 200, origin ngoài danh sách trả 403 |
| Đối chiếu phương thức và đường dẫn | 59 thao tác trên 49 đường dẫn khớp 58 dòng đã triển khai trong Excel. API-39 gộp POST và PATCH. |

Các ca MySQL là một phần của bộ JUnit. Lần chạy đầu chạm giới hạn 25 kết nối của máy thử. Có 42 ca lỗi khởi tạo, không có kiểm tra nghiệp vụ nào trả kết quả sai. Lần chạy lại dùng database mới, cho phép 120 kết nối và giảm số kết nối chờ tối thiểu của mỗi nhóm Hikari xuống 1. Các thay đổi này chỉ áp dụng cho lần kiểm thử.

Với MySQL, chạy riêng `QrScanIntegrationTest` trên schema thử trống với `-Dspring.sql.init.mode=always` và `-Dspring.sql.init.encoding=UTF-8` để nạp `qr-scans.sql`. Tệp này tham chiếu các ID cố định. Không bật nạp dữ liệu thử trên database nhóm.

Phạm vi 11 lớp gồm địa chỉ, chiến dịch, chiết khấu, quét QR, nhắc lịch, bản nháp, hai lớp đặt hàng đồng thời, QR theo dòng đơn, thanh toán và Premium. Các ca kiểm tra gồm tranh hộp cuối, tranh lượt voucher, đặt trùng, hoàn kho và mã khi hủy, xác nhận lại giá, webhook lặp và gia hạn gói.

Chưa kiểm tra mọi trường dữ liệu và mã phản hồi của 59 thao tác. Chưa chạy giao dịch PayOS, gửi thư Brevo, tải ảnh Cloudinary thật hoặc thao tác mua hàng trên giao diện. MySQL thử dùng schema Hibernate tạo, chưa chứng minh migration trên MySQL 8.0 của nhóm.

## Việc cần làm trước khi nghiệm thu

1. Hiếu bổ sung dấu bắt buộc cho `shipments` trên OpenAPI của API-22. Java đã dùng `@NotEmpty`, còn OpenAPI chỉ liệt kê `tongThanhToanDaXem` trong `required`. Thêm kiểm thử hợp đồng cho cả hai trường.
2. Phúc kiểm tra lại API-01, API-02 và API-08 đến API-10. Đã có lời gọi trong AuthContext và các trang danh mục, Excel vẫn ghi BE_DONE. Chỉ cập nhật trạng thái sau khi kiểm tra trên giao diện.
3. Phúc gửi tổng đã xem khi đặt hàng, hiển thị lại giá khi nhận 409 và chờ khách xác nhận. Thử từ giỏ tới hủy đơn và kiểm tra tồn kho.
4. Kim Cương hoàn thiện API-34 đến API-36 theo M6.3. Ba API Dashboard còn TODO và chưa có trong OpenAPI.
5. Trước khi đưa lên máy chủ, kiểm tra migration trên bản sao MySQL 8.0, gồm cột `thanh_toan.checkout_url`, rồi thử tích hợp dịch vụ ngoài với tài khoản thử.
