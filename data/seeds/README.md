# M1.3 — Dữ liệu mẫu và cách kiểm chứng

**Đang thực hiện, chưa nghiệm thu toàn bộ M1.3.** Script và dữ liệu đã có;
35 JSON thiệp đã chuyển sang cấu trúc Studio v1, có kiểm tra parser/serializer thật;
chưa nghiệm thu nội dung và hiển thị trên trình duyệt.
Ảnh/thumbnail còn thiếu được liệt kê riêng; không xây frontend hoặc làm bộ ảnh trong task này.
Xem [bảng rà soát](REVIEW.md) để phân biệt phần đã kiểm chứng và phần còn thiếu.

## Bộ dữ liệu

- Năm **2026**, chốt **31/12/2026 23:59:59**, giờ Việt Nam. Tất cả đều giả lập;
  ngày 29–31/12 được mô phỏng theo yêu cầu, không phải dữ liệu kinh doanh thật.
- 70 sản phẩm: Tết 20; Noel, 8/3, Trung thu, 20/11, onboarding/tri ân mỗi nhóm 10.
- 35 bản ghi thiệp/JSON Studio v1: Tết 10, mỗi nhóm còn lại 5.
- 150 tài khoản: 100 KHACH_HANG (80 có đơn), 50 DOANH_NGHIEP (40 có đơn).
  Giữ tên/mã hiện hành của entity và đặc tả; nhãn diễn giải không phải vai trò mới.
- 450 đơn: giao 405, đang giao 4, chuẩn bị 3, paid 3, pending 5, hủy 30.
  30 đơn hủy trước thanh toán; **415 đơn đã thanh toán = 415 purchase**, không phải chỉ còn 415 đơn.
- 6.000 hành vi: page_view 2.000, product_view 1.600, open_editor 800,
  add_to_cart 650, begin_checkout 535, purchase 415.
- 1.000 lượt quét (950 thường, 50 nghi spam), 100 log an toàn.
- Schema hiện tại: 25 bảng/261 cột, gồm khóa dùng chung của bản nháp và khóa ghép nhóm người nhận.
- 300 địa chỉ; 6 giỏ chưa tạo đơn kèm 6 bản nháp còn trong hạn tại snapshot.
- 48 giao dịch Premium: 43 đã trả tiền (gồm 20 lần gia hạn), 5 chờ; 3 thành viên còn hạn tại snapshot.
- 1.789 dòng phân bổ cho 450 đơn, có 78 đơn vừa nhiều dòng vừa nhiều điểm giao.
- 140 nhãn người nhận cho 70 hộp quà. Hai bảng đánh giá/ảnh để trống, thuộc M6.3.2;
  su_kien_da_luu để trống, không tạo lịch nhắc/email thật.

Phễu đơn giản hóa: 2.000 phiên, một page_view, tối đa một sự kiện mỗi loại/một đơn mỗi phiên.
535 phiên checkout gồm 450 có đơn, 85 chưa tạo đơn. Có người chưa đăng nhập và tài khoản chưa mua.
Các tỷ lệ chủ động phục vụ đồ án, không đại diện thị trường.

## Sinh và kiểm tra offline

Python 3.10+, chỉ thư viện chuẩn. Chạy từ thư mục gốc repo:

```powershell
python -X utf8 data/seeds/generate.py
python -X utf8 data/seeds/validate.py data/exports/m1-3-2026/fixture/dataset.json --reports data/exports/m1-3-2026
python -X utf8 -m unittest discover -s data/seeds -p test_seed.py -v
node data/seeds/check_studio.mjs
```

Đầu ra data/exports/m1-3-2026/:

- fixture/seed.sql để nạp; fixture/dataset.json để đối chiếu từng trường.
- CSV thống kê tháng, khách, sản phẩm/tồn kho, trạng thái, dịp, UTM, phễu, điểm giao, QR, an toàn.
- order_timeline.csv lưu mốc mô phỏng ngoài schema, không thêm cột backend.
- asset_dependencies.csv liệt kê tài nguyên chưa có; để NULL thay cho đường dẫn hỏng.
- allocation_summary.csv thống kê phân bổ và giá trị đơn trả tiền theo DISTINCT đơn, không nhân theo điểm giao.
- studio_verification.json chứng minh parser/serializer hiện tại giữ đúng nội dung JSON, không chứng minh ảnh/render trình duyệt.
- validation.json ghi kết quả kiểm tra và hash các service làm căn cứ.
- mysql_verification.json và backend_verification.json chỉ được tạo sau khi kiểm chứng thành công.

Cùng seed 24110173/cấu hình/mã nguồn tạo cùng dữ liệu. Sinh lại xóa bằng chứng cũ trong thư mục xuất,
không xóa dữ liệu MySQL. Đã bỏ CSV thô từng bảng và DDL do Python tự dựng.
Có thể dùng --config và --output; đổi năm phải sửa cả snapshot, lịch lễ và lịch nghỉ giả định.
Các số lượng có kịch bản cố định, cần rà lại kịch bản khi thay quy mô.

## Nạp và đối chiếu MySQL/backend thật

Cần MySQL 8, Java/Javac 21+, Maven. Build đúng backend hiện tại rồi dùng schema M1.3 trống:

```powershell
mvn -f src/backend/pom.xml -DskipTests package
python -X utf8 data/seeds/verify_mysql.py --mysql "C:/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe" --host 127.0.0.1 --port 3306 --user TEN_TAI_KHOAN --ask-password --backend-jar src/backend/target/backend-0.1.0.jar
```

Nếu Maven không có trong PATH, máy kiểm tra có bản đi kèm NetBeans:

```powershell
& "C:/Program Files/Apache NetBeans/java/maven/bin/mvn.cmd" -f src/backend/pom.xml -DskipTests package
```

Mật khẩu nhập tại terminal, không ghi Git/báo cáo; có thể dùng MYSQL_PWD local.
Schema mặc định corporate_gifting_m13_2026 tách khỏi database đang dùng.
Cờ --backend-jar tạo bảng bằng Hibernate create-only, cần schema chưa có bảng;
không xóa bảng hoặc dữ liệu để ghi đè. Cần quyền tạo schema/bảng/routine.

Quy trình kiểm chứng:

1. Kiểm tra JSON và SQL khớp JSON/generator trước khi ghi database.
2. Tạo bảng bằng entity Hibernate thực tế từ backend jar.
3. Nạp transaction InnoDB, giữ khóa ngoại, dừng khi bảng không trống/lỗi INSERT.
4. Đọc lại mọi trường, so sánh dữ liệu và kiểm tra lại CSV thống kê.
5. Thử nạp lần hai; xác nhận bị chặn, không mất bản ghi.
6. Hibernate validate schema và đếm qua JPA; đối chiếu PricingCalculator, ShippingCalculator,
   VoucherService và BCrypt của backend với dữ liệu sinh.

Bỏ --backend-jar chỉ kiểm tra import vào schema hiện có; báo cáo sẽ ghi chưa xác minh nguồn schema/bộ tính.
Đối chiếu SHA-256 dataset trong hai báo cáo để phát hiện bằng chứng cũ.
Java helper dùng dependency lấy đúng từ jar đã build, không sửa backend, không khởi động HTTP/scheduler.
Bằng chứng của nhánh dùng MySQL tạm ở 3308, tách biệt MySQL 3306 của người dùng.

## Quy tắc dữ liệu

- Giảm theo **đơn + mã sản phẩm**: 10/30/100 hộp giảm 5%/10%/15%, cả hai vai trò.
  Cùng mã khác thiệp vẫn cộng; không cộng khác mã/đơn hoặc nhân số hộp theo điểm giao.
- Sau chiết khấu đạt 10 triệu hoặc có thành viên Premium còn hạn tại ngày đặt thì miễn Premium,
  xét trước voucher/ship. Gia hạn nối tiếp hạn cũ; không xét theo ngày chạy kiểm thử hiện tại.
  Chưa đạt: 20.000đ mỗi hộp dùng Premium.
- Theo OrderService hiện tại, voucher xét/tính trên tiền hàng **sau chiết khấu số lượng**.
  Kiểm tra hạn tại ngày tạo đơn; hoàn lượt dùng khi hủy. Không đổi chính sách backend trong M1.3.
- Ship: 25.000 + min(round_half_up(km × 2.500), 180.000) + 5.000 × max(0, hộp − 1).
  Haversine từ kho cấu hình, làm tròn 2 số lẻ trước phí; đối chiếu bằng Java thật.
- Có đơn hơn 3 điểm giao. phan_bo_giao_hang lưu đúng từng dòng tới từng điểm của cùng đơn;
  tổng theo dòng và theo điểm phải khớp. Không suy diễn phân bổ cho dữ liệu cũ của nhóm.
- Giảm giá làm tròn đồng theo tổng từng mã sản phẩm, phân bổ phần chênh lũy kế về dòng.
- 30 đơn hủy trước thanh toán gồm 15 khách tự hủy, 15 hết hạn tự động sau 15 phút.
  Giao dịch của đơn hủy là FAILED, điểm giao là CANCELLED theo backend hiện tại.
- Tồn đầu giả định bao phủ cả giữ hàng tạm của đơn hủy, kiểm tra không âm theo lịch sử.
- Tính lùi từ ngày cần quà, xét số lượng, lịch nghỉ và thời gian chuẩn bị; không rải ngày quanh lễ.
  Nguồn mốc lễ trong config; lịch làm việc/nghỉ là giả định riêng, không áp cho mọi doanh nghiệp.
- Đơn cuối năm còn xử lý có lịch nhận đầu 2027 để tri ân/gặp khách hoặc onboarding ít người.
  5 đơn pending vẫn trong hạn 15 phút theo TTL hiện tại của gateway.
- QR: 5 lượt đầu/phút thường, 6–10 nghi spam, tiếp theo bị chặn và ghi QR_SCAN_SPAM.
  Login: 4 LOGIN_FAILED rồi LOGIN_BRUTE_FORCE lần 5. Các burst có dữ liệu để đối chiếu.

## Giới hạn phải giữ rõ

Tài khoản dùng mật khẩu demo công khai M13Demo2026!, lưu BCrypt cost 10 đã kiểm tra bằng Spring BCrypt.
Không có ADMIN hoặc mật khẩu thật; chưa kiểm thử đăng nhập qua HTTP.
Tên/email/công ty/mã thuế/điện thoại/địa chỉ là dữ liệu sinh, không liên hệ hoặc gửi email.

415 giao dịch thành công có cờ chữ ký đúng với kịch bản mô phỏng. Payload ghi synthetic=true,
providerContacted=false, signature_result_is_simulated=true. Không coi là bằng chứng PayOS/HMAC Sandbox.
35 JSON đã đối chiếu cấu trúc Studio; ảnh/thumbnail và hiển thị trình duyệt còn thiếu nghiệm thu.
check_studio.mjs cần Node 24, không cài package; chỉ chạy parser/serializer, không tải media hay gọi API.
Helper Java dùng điều kiện thành viên tại ngày đặt hàng làm đầu vào cho PricingCalculator thật;
không gọi API Premium hoặc dùng ngày hệ thống để sửa lại lịch sử.
