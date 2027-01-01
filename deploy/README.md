# Cập nhật bản demo Quà Tặng Việt trên Azure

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

Trong thư mục bản phát hành trên VPS, chạy `sudo docker compose -p qtv-demo ps` và `sudo docker compose -p qtv-demo logs --tail=80 backend`. Nếu lỗi, chuyển về thư mục bản tốt trước đó và chạy `bash release.sh`. Để quay về bản demo ban đầu, vào ~/qtv-demo và chạy `sudo docker compose -p qtv-demo up -d --build --force-recreate --no-deps backend frontend web`. Kiểm tra lại HTTPS. Các lệnh này không hoàn tác migration. Không xóa volume MySQL.

## Tài liệu API cho nhóm

Xem [hướng dẫn Swagger](swagger.md) để đăng nhập và quản lý quyền xem tài liệu trên VPS.
