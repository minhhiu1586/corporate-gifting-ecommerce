# Kế hoạch kiểm thử phần mềm (IEEE 829) và hướng dẫn kiểm thử bằng F12

Hệ thống: Quà Tặng Việt (Hệ thống TMĐT Quà tặng doanh nghiệp và Cá nhân hóa thiệp, chữ ký điện tử).
Tài liệu đi kèm bảng tính thực thi: [danh-sach-test-case.xlsx](danh-sach-test-case.xlsx) (gồm 76 ca kiểm thử phủ đủ 8 Use Case ưu tiên, UC-21, UC-22, UC-23 và bảng Checklist F12 DevTools).

## 1. Mục tiêu và 4 mức độ kiểm thử

Quy trình kiểm thử bám sát chuẩn IEEE 829 (6 bước: lập kế hoạch, phân tích đặc tả, thiết kế ca kiểm thử bằng EP/BVA/Decision Table, chuẩn bị dữ liệu Seed, thực thi và ghi nhận báo cáo lỗi) trên 4 mức:

1. Kiểm thử đơn vị (Unit Testing, White-box): sử dụng JUnit 5 và Mockito trong `src/backend`, cô lập hoàn toàn khỏi MySQL và cổng PayOS bằng Mock/Stub. Tập trung đạt độ phủ nhánh (Branch Coverage) tối thiểu 80% cho các lớp tính chiết khấu theo số lượng, tính phí vận chuyển Haversine và xác thực chữ ký HMAC.
2. Kiểm thử tích hợp (Integration Testing): kiểm tra luồng Controller gọi Service xuống Repository (Component Integration) và kiểm tra kết nối với PayOS Sandbox, Brevo API, Cloudinary (System Integration) qua Spring Boot Test và Postman.
3. Kiểm thử hệ thống (System Testing, Black-box): kiểm thử đầu cuối (End-to-End) trên trình duyệt từ giao diện Next.js qua API Spring Boot xuống MySQL, kết hợp soi gói tin trực tiếp bằng công cụ F12 DevTools.
4. Kiểm thử chấp nhận (Acceptance Testing): đối chiếu 100% các yêu cầu Must-have (M) trong [danh-sach-yeu-cau.xlsx](../docs/specs/danh-sach-yeu-cau.xlsx), điểm Google Lighthouse (SEO từ 90 trở lên, Performance từ 85 trở lên) và chạy thử kịch bản demo bảo vệ.

## 2. Thiết kế ca kiểm thử hộp đen (EP, BVA và Decision Table)

### 2.1. Phân hoạch tương đương (EP) và Phân tích giá trị biên (BVA) cho số lượng hộp quà và chiết khấu theo số lượng

Quy tắc nghiệp vụ: số lượng đặt hợp lệ từ 1 đến tồn kho (ví dụ tồn kho 120 hộp). Tính riêng từng mã hộp quà cho cả hai loại tài khoản. Dưới 10 hộp giảm 0%, từ 10 đến 29 hộp giảm 5%, từ 30 đến 99 hộp giảm 10%, từ 100 hộp trở lên giảm 15%.

| Giá trị kiểm thử | Phân loại | Kết quả mong đợi |
| :--- | :--- | :--- |
| `0` hoặc `-5` | Dưới biên dưới (Invalid EP) | Báo lỗi số lượng phải lớn hơn 0, API trả HTTP `400` |
| `1` | Chính biên dưới (Valid BVA) | Thêm giỏ thành công, chiết khấu `0%` |
| `9` | Dưới biên bậc 1 (Valid BVA) | Chiết khấu `0%` |
| `10` | Chính biên bậc 1 (Valid BVA) | Áp dụng chiết khấu `5%` |
| `29` | Dưới biên bậc 2 (Valid BVA) | Chiết khấu `5%` |
| `30` | Chính biên bậc 2 (Valid BVA) | Áp dụng chiết khấu `10%` |
| `99` | Dưới biên bậc 3 (Valid BVA) | Chiết khấu `10%` |
| `100` | Chính biên bậc 3 (Valid BVA) | Áp dụng chiết khấu `15%` |
| `121` (khi tồn kho 120) | Vượt biên tồn kho (Invalid BVA) | Chặn đặt hàng, API trả HTTP `409 Conflict` |

#### Kiểm tra cách cộng số lượng trong UC-10

Chạy từng trường hợp cho cả cá nhân và doanh nghiệp với giá A là 500.000đ, B là 300.000đ. Đối chiếu giỏ hàng và đơn đã tạo trước voucher, phí ship và phụ phí.

| Giỏ hàng | Kết quả mong đợi |
|---|---|
| 20 A và 20 B | Mỗi mã giảm 5%, tổng giảm 800.000đ |
| 12 A và 18 A khác thiệp, giao hai nơi | 30 A giảm 10%, tổng giảm 1.500.000đ |
| Giảm 30 A còn 29 A | Tính lại 5%, giảm 725.000đ |
| Hai đơn riêng, mỗi đơn 15 A | Mỗi đơn giảm 5%, tương ứng 375.000đ |

### 2.2. Bảng quyết định về phụ phí Premium

| Thiết kế | Gói 30 ngày | Tiền hàng sau chiết khấu | Phụ phí |
|---|---|---|---|
| Tiêu chuẩn | Bất kỳ | Bất kỳ | 0đ |
| Premium | Còn hạn | Dưới 10 triệu đồng | 0đ |
| Premium | Còn hạn | Từ 10 triệu đồng | 0đ, không cộng thêm ngày |
| Premium | Chưa mua hoặc hết hạn | Dưới 10 triệu đồng | 20.000đ mỗi hộp dùng Premium |
| Premium | Chưa mua hoặc hết hạn | Từ 10 triệu đồng | 0đ |

Thử cả cá nhân và doanh nghiệp. Tính ngưỡng trên tiền hàng sau chiết khấu số lượng, trước voucher, phí vận chuyển và phụ phí. Dùng TC-08-10 để kiểm tra hai mức 9.999.999đ và 10.000.000đ. Kiểm tra riêng quyền nhập CSV của doanh nghiệp.

### 2.3. Các ca bổ sung và cách đối chiếu

| Mã ca | Điều cần kiểm tra |
|---|---|
| TC-04-04 | Thiệp trang trí vẫn lưu được khi không có lời chúc hoặc video. |
| TC-07-01 đến TC-07-03 | Miễn phí theo gói, gia hạn một lần dù PayOS gửi lặp, giữ mẫu khi hết hạn. |
| TC-08-11 đến TC-08-14 | So khớp từng dòng và điểm giao. Tổng đúng vẫn có thể chia sai mẫu. API-22 dùng `maMucGioHang`, API-24 trả `maDongDon`. |
| TC-08-15 đến TC-08-17 | Kiểm tra thứ tự chuẩn bị và giao hàng, tự hủy khi quá hạn và khách hủy sau khi đã trả tiền. Đối chiếu kho và lượt voucher trước và sau mỗi lần hủy. |
| TC-13-04 đến TC-13-06 | Kiểm tra sai số tiền, tiền đến sau khi hủy và hạn 15 phút tính từ lúc tạo đơn. |
| TC-18-02 và TC-18-03 | Kiểm tra gửi lại khi Brevo báo lỗi và liên kết UTM. Liên kết còn chờ triển khai, kiểm tra riêng với việc nhận được email. |

Dùng cơ sở dữ liệu thử riêng, PayOS giả lập và hộp thư thử nghiệm. API-60 có thể gửi cả email nhắc giỏ hàng. Khi thử sai số tiền, tạo thông báo có chữ ký hợp lệ cho số tiền lệch để kiểm tra đúng nhánh `PAYMENT_AMOUNT_MISMATCH`. Nếu sửa nội dung sau khi ký, kết quả sẽ là `INVALID_PAYMENT_SIGNATURE`.

Chỉ chủ đơn được tự hủy khi đơn còn `pending` hoặc `paid`. Với `preparing`, `shipping`, `delivered` và `cancelled`, kiểm tra nút hủy đã khóa và API-25 trả 400 `ORDER_CANCEL_LOCKED`. Khi đã thu tiền, đối chiếu `REFUND_PENDING` và QR bị vô hiệu hóa.

Giữ `PENDING` khi chưa chạy. Sau khi chạy, ghi kết quả quan sát vào cột J và chọn `PASS` hoặc `FAIL` ở cột K. Tách kết quả kiểm thử giao diện khỏi kết quả JUnit.

## 3. Hướng dẫn kiểm thử thủ công bằng Chrome DevTools (F12)

Đây là phương pháp kiểm thử trực quan để nhóm tự kiểm tra dữ liệu đi qua giữa Frontend (Next.js) và Backend (Spring Boot) mà không cần cài thêm công cụ phức tạp.

### Bước 1: Mở F12 và cấu hình tab Network
1. Mở trang web trên trình duyệt Chrome hoặc Edge, nhấn phím `F12` (hoặc `Ctrl + Shift + I`).
2. Chuyển sang tab **Network**, tích chọn ô **Preserve log** (giữ lại lịch sử request khi chuyển trang) và bấm lọc **Fetch/XHR** để chỉ xem các lệnh gọi API.
3. Nhấn biểu tượng xóa (Clear) trước khi thực hiện mỗi Test Case để dễ theo dõi.

### Bước 2: Các hạng mục cần kiểm tra trong tab Network
1. **Kiểm tra Endpoint và Method:** xác nhận Frontend gọi đúng đường dẫn (ví dụ `POST /api/v1/orders`, `GET /api/v1/products?dipLe=tet`).
2. **Kiểm tra HTTP Status Code:**
   - Thành công: `200 OK` (lấy dữ liệu, cập nhật) hoặc `201 Created` (tạo đơn, đăng ký).
   - Lỗi đầu vào / nghiệp vụ: `400 Bad Request` (sai định dạng, sai số hộp phân bổ, hủy đơn đang chuẩn bị quà).
   - Lỗi xác thực / phân quyền: `401 Unauthorized` (chưa đăng nhập) hoặc `403 Forbidden` (tài khoản khách cố gọi `/api/v1/admin/ping`).
   - Lỗi tranh chấp tồn kho: `409 Conflict` (đặt vượt số lượng tồn kho).
3. **Kiểm tra Payload và Response:** bấm vào từng dòng request, mở tab **Payload** xem JSON gửi đi và tab **Response** xem JSON trả về có khớp cấu trúc tài liệu API hay không, tuyệt đối không để lộ mật khẩu hoặc stack trace Java khi có lỗi.
4. **Kiểm tra thời gian phản hồi (Time):** API lọc sản phẩm cần dưới `300ms`, API tổng hợp BI Dashboard cần dưới `2000ms`.

### Bước 3: Kiểm tra bảo mật ở tab Application và tab Console
1. **Tab Application (Cookies):** sau khi đăng nhập thành công, kiểm tra cookie refreshToken phải có dấu tích ở cột **HttpOnly** (để script trình duyệt không đọc trộm được token).
2. **Tab Console:** thực hiện thử chèn chuỗi `<script>alert(1)</script>` vào ô lời chúc thiệp; kiểm tra trang `/greeting/{code}` hiển thị dưới dạng văn bản thuần, không bật hộp thoại cảnh báo và không có lỗi đỏ (Uncaught Error) trong Console.
3. **Tab Lighthouse:** chạy kiểm tra trên trang chủ và trang chi tiết sản phẩm ở chế độ ẩn danh, chụp màn hình điểm SEO (từ 90 trở lên) và Performance (từ 85 trở lên) lưu vào thư mục `results/eval/` để đưa vào Chương 7 báo cáo.

## 4. Tiêu chí kết thúc kiểm thử (Exit Criteria)

1. 100% ca kiểm thử có mức ưu tiên High đạt trạng thái `PASS` trong file [danh-sach-test-case.xlsx](danh-sach-test-case.xlsx).
2. Không còn lỗi nghiêm trọng (Critical/Blocker) liên quan tới trừ tồn kho, tính sai tiền, xác thực HMAC PayOS hoặc lộ quyền Admin.
3. Lưu đầy đủ ảnh chụp bằng chứng F12 Network và điểm Lighthouse vào `results/eval/`.

## UC-23. Chatbot

Xem [bộ 100 câu](uc23-questions.psv) và [kết quả thử DeepSeek](uc23-results.md). JUnit sử dụng dữ liệu giả lập. Gọi API-76 trên Swagger có thể phát sinh phí nếu đã bật nhà cung cấp.
