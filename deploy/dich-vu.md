# Thay khóa và bật từng dịch vụ trên Azure

Chỉ dùng các bước này với bản phát hành có compose.sh và thư mục services. Bản demo ban đầu chưa có hai thành phần này. Không chép toàn bộ .env của laptop lên máy chủ. Không gửi khóa qua chat hoặc lưu trong Git. Các tệp .example chỉ chứa tên biến và hạn mức ban đầu.

## Chuẩn bị khóa

1. Cloudinary. Vào Settings, API Keys của đúng môi trường sản phẩm. Tạo cặp khóa mới. Giữ tên cloud nếu vẫn dùng tài khoản cũ. Cần CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY và CLOUDINARY_API_SECRET. Thử tải một ảnh mẫu, mở URL trả về và kiểm tra ảnh trong Media Library.
2. Brevo. Vào SMTP & API, chọn API Keys và tạo khóa mới. Dùng BREVO_API_KEY và BREVO_SENDER_EMAIL của người gửi đã xác minh. Kiểm tra các lịch gửi tự động và người nhận trong database trước khi bật. Chỉ thử OTP với hộp thư do nhóm kiểm soát.
3. PayOS. Trong kênh thanh toán, kiểm tra cách đổi bộ thông tin kết nối và thời điểm khóa cũ hết hiệu lực. Đối soát giao dịch đang chờ trước khi đổi. Dùng đúng bộ PAYOS_CLIENT_ID, PAYOS_API_KEY và PAYOS_CHECKSUM_KEY cùng kênh. Cấu hình webhook https://quatangviet.tech/api/v1/payments/payos/webhook. URL quay về và hủy hiện đều là trang chủ. Kiểm tra chữ ký và trạng thái đơn trên môi trường thử nghiệm trước khi cho phép thanh toán thật. Không dùng chuyển hướng trình duyệt để kết luận đã nhận tiền.
4. DeepSeek. Backend hiện chỉ gọi ModelAPI.vn tại https://modelapi.vn/v1. Tạo khóa mới ở nhà cung cấp này. Dùng AI_API_KEY và AI_MODEL đúng tên được tài khoản hỗ trợ. AI_DAILY_LIMIT giới hạn tổng lượt trò chuyện, AI_PROVIDER_DAILY_LIMIT giới hạn lượt gọi nhà cung cấp. Hai giá trị mặc định bằng 0. Chỉ tăng khi đã thống nhất ngân sách. Hạn mức nhà cung cấp lưu trong volume quota.

Nếu khóa đã lộ, thu hồi sớm và kiểm tra nhật ký sử dụng. Cập nhật cả môi trường local dùng cùng khóa. Không cần tạo lại tài khoản dịch vụ.

## Bật trên VPS

Vào thư mục bản phát hành đang chạy thuộc ~/qtv-demo/releases. Kiểm tra .env liên kết tới ~/qtv-demo/.env. Ví dụ dưới đây dùng cloudinary. Thay tên đó bằng brevo, payos hoặc deepseek khi cần. Không dùng tệp ví dụ làm nơi lưu khóa.

```bash
umask 077
mkdir -p -m 700 ~/qtv-demo/private
service=cloudinary
file="$HOME/qtv-demo/private/.env.$service.local"
test -e "$file" || cp "services/$service.example" "$file"
chmod 600 "$file"
nano "$file"
```

Điền mỗi biến đúng một dòng, không thêm dòng trắng hoặc biến khác. Dùng dấu nháy đơn quanh giá trị nếu có ký tự đặc biệt. Không chạy lệnh in toàn bộ cấu hình vì có thể hiện khóa. Kiểm tra bằng lệnh sau, chỉ áp dụng khi đã sẵn sàng bật dịch vụ.

```bash
bash compose.sh config -q && bash compose.sh up -d --no-deps --force-recreate backend
```

Chờ Backend khởi động rồi kiểm tra https://quatangviet.tech/api/v1/health và thử chức năng tương ứng. API health chỉ xác nhận Backend đang chạy. Docker cấp kết nối Internet cho Backend khi có ít nhất một tệp dịch vụ. Các cổng nội bộ vẫn đóng. Người có quyền quản trị Docker có thể xem biến môi trường.

Để tắt, chuyển tệp ra khỏi tên đang được script nhận diện rồi tạo lại Backend. Ví dụ trong cùng phiên SSH, dùng `mv -i "$file" "$file.disabled"` rồi chạy lại lệnh kiểm tra và cập nhật ở trên. Khi không còn tệp nào, Backend chỉ dùng mạng nội bộ. Dùng bash compose.sh cho các lần cập nhật tiếp theo để giữ cấu hình dịch vụ.
