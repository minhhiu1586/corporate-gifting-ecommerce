# 01. Tổng quan dự án và Yêu cầu nghiệp vụ cốt lõi (BRD)

**Tên thương hiệu hệ thống:** Quà Tặng Việt.<br>
**Đề tài:** Hệ thống TMĐT Quà tặng doanh nghiệp và Cá nhân hóa thiệp, chữ ký điện tử.<br>
**Môn học:** Thương mại điện tử, mã lớp `261ECOM430984_01`.<br>
**Giảng viên hướng dẫn:** ThS. Đoàn Minh Trí.

## 1. Bảng định nghĩa hệ thống (Mục I.1 đề bài)

| Thành phần | Nội dung |
| --- | --- |
| Mô hình TMĐT | B2B2C Corporate Gifting kết hợp Mass Customization (cá nhân hóa hàng loạt sản phẩm vật lý gắn kèm nội dung số) |
| Đối tượng người dùng | Khách hàng doanh nghiệp (HR/Admin/Marketing đặt quà số lượng lớn), Khách lẻ (đặt quà tặng đối tác/thầy cô), Người nhận quà (quét QR xem thiệp và video lời chúc không cần đăng nhập), Quản trị viên hệ thống (Admin/BI) |
| Dịch vụ TMĐT tích hợp | 1. Thanh toán Sandbox (PayOS VietQR động) có kiểm tra chữ ký HMAC.<br>2. QR Code động dẫn tới trang lời chúc/video cá nhân hóa và xuất hóa đơn PDF có mã xác thực.<br>3. Bản đồ Leaflet (OpenStreetMap) chọn điểm giao và tính phí vận chuyển cho nhiều địa chỉ.<br>4. Trình thiết kế hộp quà và thiệp trực tuyến (Canvas/SVG) kèm chữ ký điện tử. |
| Kênh Tiếp thị số | Chiến dịch theo lịch sự kiện năm (Tết, 8/3, 20/11, Trung thu, Noel) kèm giao diện động theo mùa và Landing Page gắn UTM; Technical/On-page SEO từ khóa quà tặng doanh nghiệp; Voucher và chiết khấu theo số lượng; Email nhắc sự kiện khách hàng đã lưu và email nhắc giỏ hàng bỏ quên |
| Bài toán Trực quan hóa | Biểu đồ xu hướng nhu cầu quà tặng theo mùa vụ (Time-series), tỷ lệ quét QR lời chúc từ người nhận (đo lường độ lan tỏa thương hiệu), phân tích cơ cấu combo quà phổ biến và tỷ lệ nâng cấp cá nhân hóa, bản đồ đơn hàng nhiều địa chỉ theo tỉnh thành (Geo-map), phễu chuyển đổi theo nguồn UTM, giám sát an toàn vận hành |

## 2. Vận dụng lý thuyết Thương mại điện tử vào hệ thống

### 2.1. Mô hình kinh doanh TMĐT
- Định vị giá trị: giúp doanh nghiệp xem trước trực quan hộp quà, thiệp in logo và chữ ký lãnh đạo; đặt số lượng lớn giao nhiều địa chỉ trong một đơn; và đo lường được mức độ tương tác của người nhận qua lượt quét QR.
- Doanh thu gồm tiền bán hộp quà sau chiết khấu, phụ phí cá nhân hóa từng hộp và tiền đăng ký hoặc gia hạn thành viên Premium. Theo dõi doanh thu thành viên riêng khi tính giá trị trung bình đơn quà.

### 2.2. Chuỗi giá trị TMĐT và hành vi khách hàng số
Hệ thống triển khai đủ 5 khâu của chuỗi giá trị giao dịch:
1. Thu hút truy cập: SEO từ khóa quà tặng doanh nghiệp, chiến dịch mùa vụ gắn UTM, email nhắc sự kiện.
2. Khám phá và cá nhân hóa: chọn hộp quà/combo, tự thiết kế thiệp, tải logo và ký chữ ký điện tử trên Canvas.
3. Đặt hàng và thanh toán: gom nhiều combo kèm thiết kế thiệp riêng vào chung giỏ hàng, nhập 1 hoặc nhiều địa chỉ giao, thanh toán Sandbox xác thực HMAC và xuất hóa đơn PDF.
4. Chuẩn bị và giao nhận: xưởng in thiệp, gắn logo, dán mã QR ở trạng thái Đang chuẩn bị quà (`preparing`) rồi bàn giao vận chuyển tới từng điểm nhận.
5. Hậu mãi và giữ chân khách hàng: người nhận quét QR xem lời chúc/video (tạo độ lan tỏa thương hiệu) và hệ thống gửi email nhắc trước các dịp lễ năm sau.

### 2.3. Khung Tiếp thị số RACE (Reach, Act, Convert, Engage)
- Reach: tối ưu Technical SEO và On-page SEO (Next.js SSR, Meta/OG, `sitemap.xml`, `robots.txt`, JSON-LD) cùng Landing Page chiến dịch sự kiện gắn UTM.
- Act: theo dõi hành vi xem sản phẩm và mở trình thiết kế thiệp (`product_view`, `open_editor`).
- Convert: thúc đẩy chốt đơn bằng Voucher, chiết khấu theo số lượng từng mã hộp quà (mặc định từ 10, 30 và 100 hộp, có thể thay đổi hoặc tắt theo mã) và tự động miễn phụ phí Premium khi tiền hàng sau chiết khấu đạt 10.000.000đ.
- Engage: ghi nhận lượt quét QR lời chúc của người nhận và gửi email tự động nhắc sự kiện khách đã lưu (`su_kien_da_luu`).

### 2.4. 6 yếu tố xây dựng niềm tin và bảo mật trong TMĐT
- Toàn vẹn (Integrity): kiểm tra chữ ký HMAC và đối chiếu số tiền ở Webhook thanh toán Sandbox.
- Chống chối bỏ (Non-repudiation): xuất hóa đơn PDF có mã xác thực duy nhất và lưu nhật ký `nhat_ky_an_toan`.
- Xác thực (Authenticity): xác thực bằng JWT Access Token và Refresh Token lưu cookie `HttpOnly`, phân quyền RBAC theo vai trò.
- Bảo mật (Confidentiality): băm mật khẩu bằng `bcrypt`, truyền tải qua HTTPS.
- Quyền riêng tư (Privacy): kiểm tra quyền sở hữu khi xem đơn hàng, danh sách địa chỉ người nhận và hóa đơn.
- Sẵn sàng (Availability): giới hạn tần suất (rate-limit) chống đăng nhập vét cạn và lọc quét QR spam/click ảo.

### 2.5. Hệ thống chỉ số phân tích TMĐT trên Dashboard (KPIs)
- AOV (Average Order Value): giá trị đơn hàng trung bình, so sánh đơn có Premium Add-on và đơn tiêu chuẩn.
- Conversion Rate và Funnel Drop-off: CR hoàn tất phễu yêu cầu `page_view` → `product_view` → `add_to_cart` → `begin_checkout` → `purchase` theo thứ tự; `open_editor` là nhánh tùy chọn đo riêng. CR có purchase theo nguồn đếm phiên có purchase hợp lệ / tổng phiên, kể cả thiếu các bước tracking giữa. Hai chỉ số có nhãn riêng; tỷ lệ bỏ giỏ dựa trên phiên thêm giỏ và hoàn tất phễu.
- Marketing Attribution: hiệu quả doanh thu và đơn hàng theo từng nguồn `utm_source` và `utm_campaign`.
- Seasonality Trend: xu hướng nhu cầu quà tặng theo chu kỳ sự kiện năm.
- Brand Reach (QR Scan Rate): tỷ lệ đơn có ít nhất một lượt quét QR hợp lệ trong kỳ / số đơn đã kích hoạt QR thuộc cohort đang xem; tách lượt nghi spam và không nhân số đơn theo số thiết kế/thiệp/điểm giao.
- Operational Risk: tỷ lệ lỗi thanh toán, tỷ lệ hủy đơn bất thường, số cảnh báo đăng nhập sai và quét QR spam.

## 3. Yêu cầu nghiệp vụ cốt lõi (BRD)

### Nhóm 1: Nghiệp vụ TMĐT nền tảng
- `BR-01` Tài khoản và phân quyền. Khách tự đăng ký với vai trò KHACH_HANG hoặc DOANH_NGHIEP. Cả hai phải nhập số điện thoại. Doanh nghiệp nhập thêm tên công ty và mã số thuế. Quản trị viên dùng tài khoản ADMIN đã được cấp.
- `BR-02` Danh mục hộp quà/combo và tìm kiếm: quản lý 60 đến 80 hộp quà/combo theo dịp lễ, thành phần combo và tồn kho; tìm kiếm và lọc đa tiêu chí theo từ khóa, dịp lễ, mức giá mỗi hộp và khả năng cá nhân hóa.
- `BR-03` Giỏ hàng, chiết khấu theo số lượng và quản lý trạng thái đơn: hỗ trợ thêm nhiều loại combo (mỗi dòng có thể gắn thiết kế thiệp riêng hoặc dùng thiệp mặc định) trong cùng 1 giỏ hàng; tính chiết khấu theo từng mã hộp quà cho cả khách cá nhân và doanh nghiệp; quản lý trạng thái đơn gồm Chờ thanh toán (`pending`), Đã thanh toán (`paid`), Đang chuẩn bị quà (`preparing`), Đang giao (`shipping`), Hoàn tất (`delivered`) và Đã hủy (`cancelled`). Khách chỉ được tự hủy đơn trước khi đơn chuyển sang Đang chuẩn bị quà (`preparing`).

### Nhóm 2: Nghiệp vụ đặc thù (Cá nhân hóa, QR và Giao nhiều địa chỉ)
- `BR-04` Trình thiết kế hộp quà và thiệp (Canvas/SVG): chọn mẫu thiệp theo dịp, sửa lời chúc, đổi font tiếng Việt và màu chữ, tải logo công ty, chèn sticker/icon và ký chữ ký điện tử trực tiếp trên thiệp.
- `BR-05` Thiệp tiêu chuẩn miễn phí. Khách cá nhân và doanh nghiệp có thể mua Premium 20.000đ/hộp hoặc đăng ký 99.000đ/30 ngày. Thành viên còn hạn được miễn phụ phí thiết kế số không giới hạn số hộp. Đơn có tiền hàng sau chiết khấu đạt 10.000.000đ cũng được miễn, xét trước voucher và phí giao hàng. Xem [UC-07](02-usecase-srs.md#uc-07-cá-nhân-hóa-và-thành-viên-premium).
- `BR-06` Mã QR lời chúc cá nhân hóa: sinh mã QR động gắn lên thiệp; người nhận quét QR mở trang `/greeting/:code` không cần đăng nhập để xem lời chúc/video; hệ thống ghi nhận lượt quét và tự đánh dấu lượt quét bất thường (spam/click ảo).
- `BR-07` Đặt hàng giao nhiều địa chỉ và bản đồ tính ship: cho phép giao 1 địa chỉ hoặc nhiều địa chỉ trong cùng 1 đơn (cả hai loại tài khoản nhập tay, doanh nghiệp có thể tải danh sách từ tệp CSV), xác định vị trí trên bản đồ Leaflet và tính phí vận chuyển theo từng điểm giao.
- `BR-08` Thanh toán Sandbox và hóa đơn PDF: tích hợp PayOS (VietQR động) có xác thực chữ ký HMAC; tự xuất hóa đơn/chứng từ PDF có mã xác thực sau khi thanh toán thành công.

### Nhóm 3: Tiếp thị số và đo lường
- `BR-09` Chiến dịch và giao diện động theo lịch sự kiện năm: Admin bật/tắt chiến dịch (Tết, 8/3, 20/11, Trung thu, Noel) để website tự đổi bảng màu, banner và hiệu ứng động tải chậm.
- `BR-10` Technical SEO, Voucher và Email nhắc sự kiện: chuẩn SEO trên Next.js (URL slug, Meta/OG, `robots.txt`, `sitemap.xml`, JSON-LD, Lighthouse >= 90); quản lý mã giảm giá; khách lưu ngày sự kiện quan trọng để hệ thống tự gửi email nhắc trước hạn gắn `utm_source=email&utm_medium=reminder&utm_campaign=event_reminder`.
- `BR-11` Event Tracking tự chủ: ghi nhận chuỗi sự kiện hành vi người dùng từ lúc vào web đến lúc mua hàng kèm `utm_source`, `utm_campaign`, `device_type`.

### Nhóm 4: Quản trị và Admin BI Dashboard
- `BR-12` BI Dashboard tương tác và giám sát an toàn: kết nối trực tiếp MySQL (60 đến 80 sản phẩm, 300 đến 500 đơn hàng chuỗi thời gian 6 đến 12 tháng, trên 3.000 log hành vi) để hiển thị ít nhất 5 biểu đồ ECharts có bộ lọc động, lọc chéo (Cross-filtering), xem chi tiết (Drill-down), Tooltip đa chiều và khu vực giám sát an toàn vận hành.

## REQ-031. Đánh giá sau khi nhận quà

Người mua muốn chia sẻ trải nghiệm với từng hộp quà đã nhận. Khách khác xem điểm và nhận xét công khai để chọn quà. Quản trị viên có thể ẩn hoặc khôi phục nhận xét có lý do. Chỉ người mua được sửa điểm.

## REQ-032. Gợi ý hộp quà

Người mua muốn so sánh tối đa ba lựa chọn cho cùng số lượng và tổng ngân sách. Mỗi lựa chọn cần đủ tồn, phù hợp với dịp và nhu cầu logo nếu khách có chọn. Khách vẫn dùng bộ lọc được khi chatbot gián đoạn.

Khách có thể so sánh quà cùng danh mục và xem quà bán chạy. Người mua đăng nhập có thêm gợi ý theo lịch sử mua và xem lại các quà đã quan tâm.
