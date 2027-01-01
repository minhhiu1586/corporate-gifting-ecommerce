# M5.3 — Event Tracking, phễu và nguồn UTM

Trạng thái: Đang thực hiện — **backend đã kiểm chứng, chờ tích hợp M5.2**.
Đã kiểm tra hồi quy trên nhánh M6.3, nền `develop` tại `5a0643c` (25 bảng, 76 mã API), ngày 02/01/2027.
Số test và hash nguồn mới nhất nằm trong `results/analytics/m5-3/unit_verification.json`
và `mysql_verification.json`; dùng JDK 21/MySQL 8.
M6.3 tái sử dụng service tổng hợp qua overload lọc nguồn; lời gọi hai tham số cũ vẫn giữ hành vi.
Overload xác định UTM đầu phiên và loại purchase trùng trên toàn khoảng ngày trước khi lọc nguồn;
lọc không được chuyển một đơn từ nguồn đầu sang nguồn của log purchase trùng. `eventCounts`,
các bộ đếm lỗi/trùng và số phiên sau đó chỉ tính những phiên có nguồn đầu khớp bộ lọc.
CR của attribution là phiên có purchase hợp lệ / tổng phiên nguồn; CR hoàn tất chuỗi năm bước
trên Dashboard là chỉ số khác, được hiển thị nhãn và mẫu số riêng.
Chưa nghiệm thu tracking frontend M5.2 hoặc toàn bộ ứng dụng.

## 1. Phạm vi và hợp đồng

- Cương phụ trách API-31 và kiểm tra/tổng hợp `nhat_ky_hanh_vi` trong package `analytics`.
- Phúc phụ trách SDK `src/frontend/src/lib/tracker.ts` và gắn sự kiện vào giao diện M5.2.
- Tái sử dụng schema 25 bảng, JWT, sản phẩm, đơn và thanh toán hiện có. Không đổi entity,
  ERD, chính sách tính tiền, webhook hoặc dịch vụ của các thành viên khác.
- `API-34`, `API-35`, `API-36` và giao diện Dashboard thuộc M6.3; chưa triển khai trong M5.3.
- Bộ test Controller dùng chung được bổ sung mock repository analytics mới để các test cũ
  vẫn khởi động được khi tắt DataSource; không thay đổi hành vi kiểm thử của module khác.

Nguồn: `danh-sach-api.xlsx` (API-31), `phan-cong.md` (M5.3), `ban-giao.md` (BG-07),
BR-11, REQ-019 và đề bài môn học mục I.2/I.4/I.7. Đề yêu cầu tracking thao tác thật kết hợp
lịch sử mô phỏng. Các quy ước phiên/UTM dưới đây là thiết kế triển khai, không phải trích nguyên văn đề.

## 2. API-31

`POST /api/v1/events/track`, JSON; phản hồi HTTP 201:

```json
{"success":true,"data":{"tracked":true},"message":"Đã ghi nhận sự kiện hành vi"}
```

Ví dụ sự kiện đầu phiên:

```json
{
  "maPhien": "m53-550e8400-e29b-41d4-a716-446655440000",
  "loaiSuKien": "page_view",
  "duongDanTrang": "/campaigns/tet",
  "utmSource": "facebook",
  "utmMedium": "social",
  "utmCampaign": "tet_2026",
  "loaiThietBi": "mobile"
}
```

| Trường | Quy ước |
|---|---|
| `maPhien` | Bắt buộc; 1–64 ký tự chữ/số/gạch ngang/gạch dưới, bắt đầu bằng chữ hoặc số. SDK nên dùng UUID mới |
| `loaiSuKien` | Bắt buộc; đúng một trong sáu loại ở bảng dưới, viết thường |
| `duongDanTrang` | Bắt buộc; đường dẫn nội bộ bắt đầu `/`, tối đa 255 ký tự. Không nhận URL ngoài; query và fragment bị bỏ trước khi lưu |
| `maDoiTuong` | Số nguyên dương nếu có; ý nghĩa theo bảng sự kiện |
| `utmSource`, `utmMedium`, `utmCampaign` | Không bắt buộc; giới hạn 50/50/80 ký tự. Chữ, số, dấu cách, `.`, `_`, `-`; loại bỏ khoảng trắng đầu/cuối. Source/medium chuyển thường, campaign giữ nguyên hoa/thường |
| `loaiThietBi` | `desktop`, `mobile`, `tablet` (không phân biệt hoa/thường); thiếu thì suy đoán từ User-Agent, mặc định desktop nếu không nhận diện được. Giá trị lưu luôn viết thường |

| Sự kiện | Khi gửi từ storefront | `maDoiTuong` |
|---|---|---|
| `page_view` | Trang đã hiển thị; không phát lại chỉ vì component re-render | Không cần |
| `product_view` | Đã tải và xem được sản phẩm | `maHopQua` tồn tại |
| `open_editor` | Mở Studio cho sản phẩm đã chọn | `maHopQua` tồn tại, không phải `maMauThiep` |
| `add_to_cart` | API thêm giỏ thành công | `maHopQua` tồn tại |
| `begin_checkout` | Bắt đầu bước checkout | Phải bỏ hoặc null, theo quy chuẩn bàn giao hiện tại |
| `purchase` | Sau khi frontend xác nhận đơn đã thanh toán từ backend | `maDonHang` nội bộ, không phải chuỗi `soDonHang` |

Hành vi thông thường nhận cả guest và người đăng nhập. Nếu có Access Token hợp lệ, gửi
`Authorization: Bearer ...`; backend tự gắn tài khoản. Không gửi user ID, timestamp hoặc IP trong body.
Refresh Token không gửi vào API này. Trang greeting dùng API lượt quét QR riêng; không nhân đôi nó thành purchase.

Lỗi dùng định dạng chung `success=false, error.code, error.message, error.fields` nếu có:

- 400 `VALIDATION_ERROR`: dữ liệu, loại sự kiện, mã đối tượng hoặc phiên không hợp lệ.
- 400: purchase chưa có thanh toán hợp lệ; không lưu log lỗi đó thành purchase.
- 401: purchase không có tài khoản xác thực hoặc tài khoản trong token không còn tồn tại.
- 403: đơn không thuộc tài khoản, hoặc tài khoản bị vô hiệu hóa.
- 404: không tìm thấy sản phẩm/đơn được tham chiếu.
- 429: vượt hạn mức gửi log; SDK chờ và không gửi vòng lặp vô hạn.

## 3. Phiên, thiết bị và UTM

1. Tạo `maPhien` ngẫu nhiên khi bắt đầu truy cập. Chỉ dùng cho analytics, không dùng làm chứng thực.
2. SDK tạo phiên mới sau **hơn 30 phút không hoạt động**, khi đăng xuất hoặc đổi tài khoản.
   Backend từ chối tái sử dụng phiên hết hạn, hoặc phiên đã xác định thuộc tài khoản khác.
3. Guest đăng nhập trong cùng hành trình được giữ phiên. Các log guest trước đó giữ user null;
   phân tích nối bằng `maPhien`, không tự sửa lịch sử hoặc giả định người dùng đã đăng nhập trước đó.
4. **First touch trong phiên**: log đầu tiên quyết định source/medium/campaign và thiết bị.
   Các log sau lấy lại giá trị đầu phiên, kể cả khi URL trang sau không còn UTM.
5. Source đầu phiên trống thì `direct`; medium/campaign thiếu thì null. Nguồn mới trong cùng
   phiên không ghi đè nguồn đầu; không ghép phỏng đoán giữa các phiên hoặc thiết bị.
   Email nhắc lịch mới dùng `utm_source=email`, `utm_medium=reminder`, campaign là
   `event_reminder`, `abandoned_cart` hoặc `premium_renewal`, theo `docs/ban-giao.md`.
6. SDK cần xếp hàng theo thứ tự thao tác và đợi log đầu phiên được ghi trước khi gửi các log sau.
   Backend dùng giờ máy chủ `Asia/Ho_Chi_Minh`, không nhận thời gian client.
7. Máy chủ đơn hiện tại tuần tự hóa việc ghi cùng phiên bằng mutex hữu hạn, giữ đến sau commit.
   Nếu triển khai nhiều replica, cần phối hợp khóa khởi tạo phiên dùng chung; không coi mutex trong JVM
   hoặc giới hạn tần suất hiện tại là cơ chế phân tán.

Không lưu URL có query/token. IP lấy từ kết nối HTTP, lưu SHA-256 thay vì IP thô. Khi deploy sau
reverse proxy cần cấu hình proxy tin cậy đúng ở hạ tầng; API không tự tin header X-Forwarded-For tùy ý.
Hạn mức tại một instance: 60 request/phiên/60 giây, 300 request/IP/60 giây, tối đa 10.000 khóa trong bộ nhớ.
Đây là cửa sổ cố định kể từ request đầu; NAT/proxy có thể dùng chung hạn mức IP.

## 4. Purchase và gửi lặp

- Yêu cầu đăng nhập, đơn thuộc tài khoản đang gửi.
- Đơn hiện ở `PAID`, `PREPARING`, `SHIPPING` hoặc `DELIVERED`; có bản ghi thanh toán `PAID`,
  cờ chữ ký hợp lệ, tiền tệ VND, số tiền khớp đơn và thời điểm thanh toán không ở tương lai.
- `PENDING`, chưa thanh toán, sai tiền/chữ ký, đơn đã hủy/hoàn tiền không được ghi purchase mới.
- Transaction khóa hàng đơn và dùng READ_COMMITTED: các request purchase cùng đơn được tuần tự hóa,
  kể cả gửi bằng phiên khác. Đơn đã có purchase thì trả `tracked=true`, không thêm bản ghi.
- Kiểm tra này **đọc kết quả thanh toán đã lưu**, không tự xác minh lại chữ ký PayOS, không gọi cổng
  thanh toán và không thay đổi trạng thái đơn. Cờ hợp lệ trong fixture kiểm thử là mô phỏng, không phải
  minh chứng thanh toán PayOS thật.
- Không loại trùng mù mọi `page_view`/`add_to_cart`: khách có thể thực hiện nhiều lần hợp lệ.
  SDK phải tránh phát trùng do re-render; bộ tổng hợp phễu đếm phiên, không đếm số lần phát.
- Không có SDK/return page hoặc webhook tích hợp thì API không tự phát sinh purchase. Không tuyên bố
  đã đo đủ mọi giao dịch nếu khách thanh toán rồi đóng trang. Tích hợp tự phát từ webhook cần phối hợp Hiếu,
  không tự sửa module thanh toán trong M5.3.

## 5. Tổng hợp và cách đọc kết quả

`BehaviorAnalyticsService.summarize(from, to)` là service nội bộ, không mở thêm API ngoài hợp đồng.
Thời gian local Việt Nam, khoảng **[from, to)**; ví dụ năm 2026 là 2026-01-01T00:00 đến 2027-01-01T00:00.

- `eventCount`, `eventCounts`: số log thô trong khoảng lọc, không phải số khách hoặc đơn.
- `sessionCount`: số `maPhien` khác nhau có hoạt động trong khoảng.
- Phễu kín theo thứ tự: `page_view → product_view → add_to_cart → begin_checkout → purchase`.
  Mỗi phiên tối đa một lần ở mỗi bước; bước xảy ra sai thứ tự không được tính hồi tố.
- `open_editor` là nhánh tùy chọn; `editorSessions` đếm phiên mở editor sau khi đã vào bước product_view.
  Không ép khách dùng thiệp mặc định phải qua Studio.
- Phễu dùng các bước quan sát trong khoảng lọc. Phiên đi qua ranh giới kỳ có thể thiếu bước đầu trong kỳ;
  vẫn thuộc sessionCount nhưng không tự được bù vào phễu. Không gọi đây là phân tích cohort xuyên kỳ.
- Attribution nhóm theo `(source, medium, campaign)` đầu phiên; mỗi đơn hợp lệ gán một lần cho log purchase
  hợp lệ sớm nhất trong khoảng. Có thể có đơn được gán nguồn nhưng thiếu chuỗi quan sát đầy đủ để vào phễu kín.
- CR từng nhóm = **số phiên có ít nhất một purchase hợp lệ / số phiên hoạt động**, không phải số đơn / phiên.
  Một phiên hai đơn có orders=2, convertingSessions=1; CR không vượt 100%.
- `paymentValue` là tổng giá trị thanh toán của đơn hợp lệ (đã giảm giá, gồm ship/Premium), không phải
  doanh thu kế toán. Đơn đã hủy/hoàn tiền theo trạng thái hiện tại bị loại; chưa dựng lại snapshot trạng thái quá khứ.
- `invalidPurchaseEvents`/`duplicatePurchaseEvents` cho biết log lịch sử không khớp thanh toán/chủ đơn/thời gian,
  hoặc trùng đơn; không cộng các log đó vào kết quả mua hàng hợp lệ.
- Không có dữ liệu: trả số 0 và danh sách attribution rỗng; không chia cho 0.

## 6. Kiểm chứng và bàn giao

Chạy bộ kiểm thử backend bằng **JDK 21** và Maven có sẵn:

```powershell
cd src/backend
mvn test
```

Chạy kiểm chứng MySQL/HTTP biệt lập từ thư mục gốc, không dùng database nhóm:

```powershell
python tests/analytics/verify_mysql.py --java-home "C:/duong-dan/jdk-21" --maven "C:/duong-dan/mvn.cmd"
```

Runner dùng MySQL cài sẵn (mặc định `C:/Program Files/MySQL/MySQL Server 8.0`), khởi chạy riêng tại
127.0.0.1:3308 với dữ liệu thử trong thư mục tạm, tạo schema riêng `corporate_gifting_m53_24110173`,
chạy test rồi dừng server. Root không mật khẩu chỉ dùng trong instance biệt lập này. Từ chối port đã có server.
Không sửa hoặc kết nối tới service MySQL 3306/3307 của nhóm. Không nâng Java/Spring hoặc cài thêm dependency dự án.
Maven chạy offline; lần đầu cần tải dependency kiểm thử qua `mvn test` thông thường.

Năm ca tích hợp kiểm tra HTTP thật → security/JWT thật → transaction/JPA → MySQL:

1. Guest vào từ UTM, tiếp tục bằng Access Token thật được cấp cho fixture, đi qua checkout rồi purchase
   và gửi lại; lưu log/giữ nguồn/phễu đúng. Không gọi API đăng nhập hay API thanh toán của module khác.
2. Bốn purchase đồng thời, khác phiên, cùng đơn: chỉ có một bản ghi trong database.
3. Sai chữ ký đã lưu/sai số tiền/sai tiền tệ/đơn đã hủy: không được tính purchase.
4. Đọc lại dữ liệu M1.3 (không sửa fixture): 6.000 log, 2.000 phiên, phễu 2.000/1.600/650/535/415,
   800 phiên editor, 415 đơn được gán nguồn, không có purchase sai/trùng.
5. Bốn request đầu cùng một phiên đến đồng thời, UTM khác nhau: tất cả log giữ nguồn của request được ghi đầu tiên.

Ca HTTP đầu tiên cũng xác nhận khoảng lọc thời gian [from, to) bao gồm cận đầu và loại đúng cận cuối.

Kết quả MySQL chỉ có giá trị nếu hash nguồn trong `results/analytics/m5-3/mysql_verification.json` còn khớp.
Đây là Spring context riêng M5.3, không phải kiểm chứng toàn bộ Spring Boot app, UI, Studio hay dịch vụ bên ngoài.

Đã tiếp nhận bản sửa query hủy đơn của Hiếu khi đồng bộ `develop` tại `dce52d7`;
ghi chú về `DonHang.ngayCapNhat` ở nền cũ không còn là vấn đề đang chờ xử lý.
M5.3 không chỉnh sửa repository hoặc entity của module đơn hàng.

Ca đọc lại seed M1.3 chỉ tải các bảng cần cho analytics. Đây là kiểm chứng phễu/UTM trên dữ liệu
lịch sử, không phải nghiệm thu toàn bộ seed. Kiểm chứng seed đủ 25 bảng và chính sách giá
nằm riêng tại data/exports/m1-3-2026, trong phạm vi đồng bộ M1.3/M1.3.1 của nhánh này.
Context test đã bổ sung AccountAccess theo bộ lọc JWT hiện tại; runner kiểm tra 25 bảng.
Chatbot thuộc M5.3.1, không triển khai trong nhánh này.

Để nghiệm thu M5.3 cuối cùng, phối hợp Phúc chạy trên storefront thật:

- Link UTM → xem sản phẩm → thêm giỏ → checkout → thanh toán sandbox, log và nguồn khớp từng bước.
- Có nhánh dùng Studio và nhánh thiệp mặc định; guest đăng nhập không mất nguồn.
- Tải lại trang thành công không nhân purchase; đơn pending/cancelled không được đếm mua.
- Lưu ảnh Network/SQL hoặc kết quả query đã che token/thông tin cá nhân, cùng kết quả tổng hợp.

Khi backend đã kiểm chứng mà SDK chưa bàn giao, ghi **"Backend đã kiểm chứng, chờ tích hợp M5.2"**;
không ghi "chưa làm", cũng không đánh dấu hoàn thành toàn bộ tracking thực tế.
