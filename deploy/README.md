# Cập nhật bản demo Quà Tặng Việt trên Azure

Đóng gói toàn bộ src/frontend từ cùng một commit. Kiểm tra Báo cáo sau khi thay phiên bản. Xem [bản tích hợp ngày 02/01/2027](../docs/ban-giao.md).


Xem [cách thay khóa và bật từng dịch vụ](dich-vu.md) trước khi kết nối Cloudinary, Brevo, PayOS hoặc DeepSeek. Bản mặc định không gọi các dịch vụ này.

Đặt `SITE=quatangviet.tech` trong `~/qtv-demo/.env`. Caddy chuyển www và địa chỉ sslip.io cũ về tên miền chính, giữ nguyên đường dẫn. Nếu chuyển VPS, kiểm tra lại địa chỉ sslip.io trong Caddyfile trước khi phát hành.

Bộ cấu hình này dùng cho VPS đã có MySQL và Docker Compose. Khi cập nhật, giữ nguyên dự án Compose `qtv-demo`, volume `qtv-demo_mysql` và tệp `~/qtv-demo/.env`. Không chạy trên database trống. Hibernate chỉ kiểm tra cấu trúc. Nếu cần đổi bảng, sao lưu và chạy migration đã kiểm thử trước khi phát hành.

## Kiểm thử và đóng gói

Dùng Java 21, Maven, Git và Bash tại thư mục gốc. Chỉ đóng gói từ bản Git sạch để JAR và Frontend cùng phiên bản.

```bash
mvn -B -f src/backend/pom.xml clean verify
bash deploy/package.sh
tar tzf qtv-release.tar.gz
```

Gói chứa JAR, mã Frontend từ HEAD, Dockerfile, Compose, Caddyfile và lệnh cập nhật. Không nhập dữ liệu mẫu khi phát hành. Tệp SQL M1.3 của Kim Cương chỉ dùng cho database thử nghiệm riêng. Không đổi tên database trong SQL để chạy trên VPS.

## GitHub Actions

Workflow kiểm thử trên máy GitHub khi push lên develop, main, feature hoặc fix và khi mở PR vào develop hoặc main. Bước build thử dùng example.org. Khi phát hành, VPS build lại Frontend với SITE trong .env. SITE chỉ chứa tên miền. Các khóa dịch vụ ngoài vẫn tắt.

Để dùng Run workflow, đưa workflow lên nhánh mặc định. Tạo môi trường azure-demo, giới hạn main và develop đã bảo vệ, yêu cầu người duyệt nếu gói GitHub hỗ trợ. Nếu chưa cô lập được runner, chỉ chạy CI và bỏ chọn deploy.

Chỉ dùng runner Linux riêng có nhãn qtv-deploy, giới hạn runner group cho workflow đã duyệt trên nhánh tin cậy. Không để PR hoặc mã chưa duyệt chạy trên máy có quyền SSH. Nếu tài khoản không hỗ trợ giới hạn này, không đăng ký runner. Runner cần alias SSH qtv-server trỏ tới azureuser trên VPS, IP nguồn được phép qua cổng 22 và khóa máy chủ đã đối chiếu độc lập. Giữ khóa riêng ngoài Git. Không mở SSH cho mọi IP.

Bật VPS, chọn Actions, chọn workflow Azure, chọn Run workflow trên develop hoặc main và đánh dấu deploy. Sau khi kiểm thử đạt, runner gửi gói qua SSH. Mỗi bản nằm trong thư mục riêng dưới ~/qtv-demo/releases. Tệp .env liên kết tới cấu hình hiện có. Không tạo lại container db. Kiểm tra HTTPS của trang chủ và /api/v1/health sau khi cập nhật.

## Sao lưu MySQL

Sau khi build Frontend và trước khi thay các container, release.sh chạy backup.sh. Nếu tạo bản sao hoặc kiểm tra tệp nén thất bại, quá trình phát hành dừng lại. Trước khi chạy migration, hãy chủ động sao lưu từ thư mục bản đang chạy.

```bash
file=$(bash backup.sh) && bash check-restore.sh "$file"
```

Bản sao nằm trong ~/qtv-demo/backups, chỉ tài khoản chủ sở hữu được đọc theo quyền tệp thông thường. Tệp chứa dữ liệu khách hàng, chưa mã hóa và vẫn nằm trên cùng VPS. Không đưa vào Git. Theo dõi dung lượng vì các bản cũ được giữ lại. Cần lưu bản mã hóa ngoài VPS trước khi xóa máy.

Lệnh check-restore.sh nhập dữ liệu vào MySQL tạm, tắt mạng và lịch sự kiện, đối chiếu số bảng rồi dọn container cùng volume tạm. Lệnh này không ghi vào database demo và chưa so sánh từng dòng.

## Kiểm tra và khôi phục

Trong thư mục bản phát hành trên VPS, chạy `sudo docker compose -p qtv-demo ps` và `sudo docker compose -p qtv-demo logs --tail=80 backend`. Nếu lỗi, chuyển về thư mục bản tốt trước đó và chạy `bash release.sh`. Nếu cần quay lại bản gốc, kiểm tra đúng ảnh Frontend và bản sao MySQL trước. Trong ~/qtv-demo, dùng `bash compose.sh up -d --force-recreate --no-deps backend frontend web` để giữ các cấu hình dịch vụ và Swagger. Kiểm tra lại HTTPS. Các lệnh này không hoàn tác migration. Không xóa volume MySQL.

## Tài liệu API cho nhóm

Xem [hướng dẫn Swagger](swagger.md) để đăng nhập và quản lý quyền xem tài liệu trên VPS.


## Kiểm tra trước buổi báo cáo

Bản ngày 01/01/2027 được phát hành qua SSH sau khi [CI đạt](https://github.com/minhhiu1586/corporate-gifting-ecommerce/actions/runs/53120146180). Nhánh tích hợp chưa được gộp vào main hoặc develop. Nút triển khai trên GitHub cần workflow trên nhánh mặc định và runner riêng đã giới hạn quyền.

1. Mở https://quatangviet.tech/api/v1/health và kiểm tra trạng thái UP. Dùng cửa sổ riêng tư kiểm tra Swagger yêu cầu đăng nhập.
2. Đăng nhập tài khoản khách thử. Chọn Xuân An Khang, một hộp, mẫu thiệp Tết thường. Nhập lời chúc rồi lưu vào giỏ. Kiểm tra số lượng và tên thiết kế.
3. Chọn địa chỉ thử. Đối chiếu tiền hàng và phí giao trước khi đặt. Phí thay đổi theo tọa độ. Không đưa thông tin thật của người nhận lên màn hình.
4. Mở /orders, kiểm tra đơn chờ thanh toán. Phân biệt QR lời chúc với VietQR thanh toán. Chưa có xác nhận giao dịch thật. Không chuyển tiền khi diễn thử.
5. Hủy đơn thử ngay và kiểm tra tồn kho. Nếu cần trình bày thanh toán thành công, dùng kết quả PaymentServiceTest và PaymentConcurrencyTest trên dữ liệu giả lập.

Website có 3 hộp quà và 35 mẫu thiệp từ bộ dữ liệu nhóm. Chỉ nhập mẫu thiệp vào bảng trống, bỏ năm cũ và chuyển nội dung sang các trường title, body của Studio. Ảnh xem trước còn thiếu. Chưa áp dụng voucher và chiết khấu số lượng trên website. Dùng VoucherServiceTest, PricingCalculatorTest và ProductDiscountIntegrationTest để minh họa riêng.

Sau khi phát hành, kiểm tra lại bằng trình duyệt cả hai luồng mua có thiệp và không có thiệp. Kết quả HTTP 200 chỉ cho biết trang phản hồi.

## Kết nối khi dựng trang

Trong Docker, Next.js dùng INTERNAL_API_URL trỏ tới http://backend:8080/api/v1 trên mạng riêng. Trình duyệt dùng NEXT_PUBLIC_API_URL qua HTTPS. Khi kiểm tra bản mới, mở trực tiếp một đường dẫn sản phẩm rồi thử mục Dành cho bạn với tài khoản khách hàng.
