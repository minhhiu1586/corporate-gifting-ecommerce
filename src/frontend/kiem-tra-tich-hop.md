# Kiểm tra giao diện với Backend

Bản thử ngày 01/01/2027 chạy ở http://localhost:3119 và dùng Backend http://localhost:8119/api/v1. Cấu hình này dành cho máy kiểm thử của Hiếu. Mã nguồn giữ cấu hình mặc định của nhóm. Không đưa tài khoản mẫu lên website công khai.

## Chọn tài khoản để thử

Đã đăng nhập 10 tài khoản dưới đây qua API ngày 01/01/2027. Dùng mật khẩu mẫu trong [hướng dẫn dữ liệu M13](../../data/seeds/README.md) cho 9 tài khoản khách và doanh nghiệp. Tài khoản quản trị dùng mật khẩu riêng do Hiếu giữ. Các đơn, giỏ và hạn Premium có thể thay đổi sau khi thử.

| Email | Nên thử |
|---|---|
| m13-cn-001@example.invalid | Giỏ có 2 hộp, bản nháp đặt hàng và lịch nhắc |
| m13-cn-002@example.invalid | Premium đã hết hạn, đã lưu 5 mẫu yêu thích |
| m13-dn-101@example.invalid | Doanh nghiệp có Premium đến 30/01/2027, giỏ có 50 hộp |
| m13-cn-005@example.invalid | Vào /orders, thử đánh giá đơn QTV-M13-2026-0435 hoặc QTV-M13-2026-0025 |
| m13-cn-018@example.invalid | Xem đơn chờ thanh toán |
| m13-cn-023@example.invalid | Xem đơn đã thanh toán |
| m13-dn-117@example.invalid | Kiểm tra đơn đang chuẩn bị quà đã khóa tự hủy |
| m13-dn-114@example.invalid | Xem đơn đang giao |
| m13-cn-007@example.invalid | Xem đơn đã hủy |
| admin19@example.invalid | Vào /admin/store để quản lý cửa hàng |

Cả 70 hộp đang bán trong bản thử đều thiếu ảnh đại diện. Giao diện dùng luân phiên 12 hình minh họa. Mở /products/hop-qua-ben-lau, bấm kính lúp rồi nhấn Esc để đóng. Kiểm tra cùng một mẫu hộp ở danh mục, trang chi tiết và giỏ. Khi sản phẩm có ảnh riêng, giao diện ưu tiên ảnh đó.

## Cách xem bản ổn định trên máy Hiếu

Mở http://localhost:3119 sau khi chạy bản build. Nếu tab cũ còn báo thiếu Reviews, commerce.css hoặc ShoppingHelp, tải lại bằng Ctrl + F5. Khi sửa mã nguồn, dùng một thư mục làm việc riêng để tránh thay tệp trong lúc người khác đang xem.

Muốn khởi động lại bản xem thử, mở PowerShell trong src/frontend của nhánh giao diện. Cần có Backend cục bộ ở cổng 8119 và cổng 3119 còn trống. Dùng cùng tên máy localhost cho cả hai địa chỉ để giữ phiên đăng nhập.

```powershell
$env:NEXT_PUBLIC_API_URL = "http://localhost:8119/api/v1"
$env:NEXT_PUBLIC_SITE_URL = "http://localhost:3119"
npm run build -- --webpack
if ($LASTEXITCODE -eq 0) { npm run start -- -H 127.0.0.1 -p 3119 }
```

## Luồng cần kiểm tra trên trình duyệt

| Màn hình | Thao tác | Kết quả cần thấy |
|---|---|---|
| Trang chủ | Nhập số hộp, chọn ngân sách, người nhận, dịp và logo | Có tổng tiền dự kiến từ Backend. Quà Tết bán quanh năm. Trang chủ ưu tiên quà theo chiến dịch |
| Gợi ý | Đăng nhập rồi mở mục Đã xem và Dành cho bạn | Dữ liệu theo tài khoản hiện tại |
| Tư vấn | Hỏi cách thanh toán rồi yêu cầu viết code | Nhận hướng dẫn VietQR và lời từ chối câu hỏi ngoài phạm vi |
| Chi tiết sản phẩm | Mở sản phẩm có đánh giá và sản phẩm mới | Hiển thị số sao, nhận xét, ảnh nếu có và quà tương tự |
| Studio | Tạo thiệp, lưu yêu thích, thêm vào giỏ | Đúng mã hộp và thiết kế. Giữ nguyên thiết kế đã lưu khi hết Premium |
| /account/premium | Mở liên kết gia hạn trong email, đăng nhập | Quay lại trang gói. Gia hạn chỉ thành công khi ngày hết hạn tăng |
| /account/events | Tạo, tải lại rồi xóa một lịch nhắc | Lịch thuộc đúng tài khoản |
| Giỏ và thanh toán | Sửa số lượng, áp mã, thêm địa chỉ, chia hộp, lưu rồi xóa nháp | Tính lại phí và tổng tiền. Xóa thành công kể cả khi phản hồi không có data |
| /orders | Đổi nhanh từ Chờ thanh toán sang Đã giao hàng | Giữ đúng danh sách đã giao kể cả khi yêu cầu trước trả về muộn |
| /orders | Lọc theo từng trạng thái | Có sáu trạng thái đơn. Chờ hoàn tiền chỉ hiện ở thông tin thanh toán |
| /orders | Mở đơn đã giao, gửi đánh giá và thay ảnh | Mỗi hộp được đánh giá một lần trên mỗi đơn. Chỉnh sửa dùng PUT |
| /admin/store | Đăng nhập quản trị, lọc đơn, kiểm tra sản phẩm, chiến dịch, voucher, kiểm duyệt | Chỉ cho chuyển sang bước tiếp theo. Cả ẩn và hiện lại đánh giá đều cần lý do |
| /admin/store | Thử lại bằng tài khoản khách | Không hiện dữ liệu quản trị |
| Hành vi | Truy cập qua đường dẫn UTM, mở hộp, Studio, thêm vào giỏ và đến thanh toán | Ghi nhận tuần tự theo phiên. Đơn chờ thanh toán không được tính là mua hàng |

## Phạm vi và giới hạn

OpenAPI cục bộ có 74 thao tác trên 62 đường dẫn. Webhook PayOS do máy chủ nhận, API health dùng cho kiểm tra vận hành. Giao diện dùng đường dẫn tệp theo phản hồi của Backend. Không tạo nút gọi webhook từ trình duyệt. Trang quản lý cửa hàng độc lập với Dashboard BI.

Danh sách sản phẩm quản trị dùng API danh mục công khai do chưa có API liệt kê riêng cho quản trị. Muốn mở bán lại hộp đã ẩn cần biết mã hộp. Khi sửa chỉ gửi những trường đã thay đổi để tránh ghi đè tồn kho từ trang cũ.

Trong thư mục src/frontend, dùng Node 24 và chạy `node --test tests/*.test.mjs scripts/*.test.mjs`. Chạy `npx tsc --noEmit`, `npx eslint src scripts --max-warnings=0` và `npm run build -- --webpack` để kiểm tra biên dịch.

Đã thử trên API cục bộ với tài khoản khách, doanh nghiệp và quản trị. Đã kiểm tra cả lỗi 403 khi khách truy cập quản trị và lỗi 409 khi tổng tiền thay đổi. Chưa thử giao dịch PayOS, tải ảnh Cloudinary, gửi thư thật hoặc gọi AI trả phí trong đợt này. Chưa chạy lệnh gửi thư quản trị hoặc thay chiến dịch đang chạy. Chưa nghiệm thu các mục đó trong bảng API.

## Kết quả kiểm tra bằng Chrome ngày 01/01/2027

Bản build cục bộ đã mở được 13 trang. Kiểm tra ở chiều rộng 390 và 1366 px, trong đó giỏ hàng, thanh toán, Premium và Studio được mở ở cả hai kích thước. Từ danh mục có thể mở chi tiết, xem đánh giá, phóng to ảnh rồi đóng bằng Esc.

Đã thử đăng nhập từ chi tiết đơn QTV-M13-2026-0435 và quay lại đúng biểu mẫu đánh giá. Cả sáu bộ lọc đơn và mục Tất cả đều trả kết quả hợp lệ. Khi cố tình làm chậm phản hồi của giỏ và đơn hàng, giỏ có hàng không báo trống và bộ lọc giữ đúng lựa chọn cuối. Khách bị chặn ở trang quản trị, quản trị viên mở được trang này.

Chưa gửi đánh giá mới hoặc tạo giao dịch từ trình duyệt trong lần kiểm tra này. Khi chưa đăng nhập, yêu cầu khôi phục phiên có thể trả 401 và trang vẫn mở ở chế độ khách.

## Thử sửa thiệp và hỏi giá quà

1. Vào /studio, chạm vào tiêu đề hoặc lời chúc, gõ tiếng Việt và xem chữ trên thiệp thay đổi. Trên máy tính, ô nhập nằm trong mục Chữ. Trên điện thoại, ô nhập nằm dưới thiệp. Kéo chữ để di chuyển rồi thử Hoàn tác.
2. Ở mục Đã lưu, chọn Dùng mẫu gốc. Nút này lấy bố cục từ mẫu có sẵn. API danh sách thiết kế chưa trả lại nội dung từng lớp chữ đã lưu. Lời chúc qua mã QR được nhập riêng với phần chữ trên mặt thiệp.
3. Từ trang chủ, mở Tư vấn quà và hỏi “Tôi muốn tìm hộp quà giá rẻ”. Khi API không phân loại được câu hỏi này, kiểm tra giá và liên kết của tối đa ba mẫu đang bán. Hỏi tiếp “Giải cho tôi bài code được không” để kiểm tra giới hạn tư vấn của cửa hàng.

Đã thử trên Chrome ở chiều rộng 390 và 1420 px. Khi thử lưu, trình duyệt chặn tải ảnh ra ngoài và giả lập phản hồi lưu để đối chiếu nội dung mặt thiệp với lời chúc QR. Chưa thử lưu qua Cloudinary thật trong đợt này.
