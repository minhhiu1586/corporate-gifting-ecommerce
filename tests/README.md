# Bộ kiểm thử và đánh giá thực nghiệm (`tests/`)

Kiểm tra bộ lọc báo cáo năm 2026 trên điện thoại và máy tính. Tránh chuyển tiền thật khi thử PayOS. Xem [bản tích hợp ngày 02/01/2027](../docs/ban-giao.md).


Thư mục này lưu kịch bản và mã kiểm thử phục vụ Chương 7 (Kiểm thử, đánh giá và demo hệ thống):

- `api/`: kiểm thử API nghiệp vụ (đăng ký, đăng nhập, lọc sản phẩm, lưu thiết kế Canvas, tạo đơn nhiều địa chỉ, tính chiết khấu theo số lượng và xuất hóa đơn PDF).
- `security/`: kiểm thử các ca bảo mật cơ bản:
  1. Gọi `GET /api/v1/admin/ping`. Thiếu Bearer trả 401, tài khoản khách trả 403, quản trị viên trả 200.
  2. Nhập chuỗi SQL Injection vào ô tìm kiếm hoặc đăng nhập.
  3. Nhập mã XSS vào nội dung lời chúc trên thiệp.
  4. Giả mạo chữ ký HMAC tại Webhook/Return URL thanh toán Sandbox (hệ thống phải từ chối và ghi log vào `nhat_ky_an_toan`).
  5. Gửi liên tiếp yêu cầu đăng nhập sai hoặc quét QR lặp lại để kiểm tra giới hạn tần suất và cảnh báo trên Dashboard.
- `e2e/`: kịch bản chạy đầu cuối lúc bảo vệ, đi từ đường dẫn chiến dịch UTM, xem và lọc hộp quà, mở Canvas Studio thiết kế thiệp có chữ ký và QR, nhập nhiều địa chỉ kèm voucher, thanh toán Sandbox, quét QR xem lời chúc, rồi kiểm tra dữ liệu cập nhật và lọc chéo trên Admin BI Dashboard.
