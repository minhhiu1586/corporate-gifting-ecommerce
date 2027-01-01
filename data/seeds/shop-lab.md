# Thử cửa hàng trên máy cá nhân

Dùng MySQL riêng ở 127.0.0.1 cổng 33319, schema corporate_gifting_m13_2026. Tắt dịch vụ ngoài và lịch gửi thư. Sau khi Backend tạo bảng trống, nhập `data/exports/m1-3-2026/fixture/seed.sql` rồi chạy `data/seeds/shop-lab.sql` một lần. Không dùng trên Azure.

Dùng mật khẩu mẫu trong README của thư mục này.

* m13-cn-001@example.invalid có giỏ, bản nháp và lịch nhắc.
* m13-cn-002@example.invalid đã hết hạn Premium.
* m13-dn-101@example.invalid còn hạn Premium và có 50 hộp trong giỏ.

Mã THU10 giảm 10.000 đồng trong 30 ngày kể từ lúc nhập. Ảnh đánh giá chỉ để minh họa. Script không cấp quyền quản trị.
