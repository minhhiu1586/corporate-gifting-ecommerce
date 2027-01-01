# Minh chứng và nghiệm thu M6.3

Ngày cập nhật kiểm chứng: 02/01/2027. Nhánh `feature/UC-20-bi-dashboard`, nền develop `5a0643c`.
**Đang thực hiện**: backend đã kiểm chứng, frontend build đạt; chưa nghiệm thu tương tác
trình duyệt. Chưa merge, chưa triển khai production. Không dùng ảnh dựng để thay minh chứng UI.

Đã bổ sung drill-down sản phẩm/Add-on, chống trùng trước khi lọc nguồn, và nhãn/công thức riêng
cho CR hoàn tất phễu và CR có purchase. Đã có test hồi quy, gồm cả Premium được miễn phụ phí.
BI được gắn thành tab **Phân tích BI** trong khung Admin hiện có; route độc lập bị trùng đã bỏ.

## Phần đã kiểm chứng

| Hạng mục | Kết quả | Minh chứng |
|---|---|---|
| Bộ backend mặc định | 547 test đạt, 0 lỗi/bỏ qua; gồm 10 test Dashboard | `verification.json`, `DashboardIntegrationTest.java` |
| HTTP/MySQL thật | 5 nhóm kiểm tra đạt trên MySQL 8.0.45, 25 bảng | `mysql_verification.json`, `DashboardMySqlIT.java` |
| API-34 overview | Tổng đơn/tiền, AOV, CR, bỏ giỏ, QR; Premium và hủy/chờ hoàn riêng | Đối chiếu seed độc lập, tình huống nhân dòng và chờ hoàn trong H2 |
| API-35 charts | 12 tháng, 6 danh mục, sản phẩm/Add-on, địa lý, QR, phễu, UTM, trạng thái, chi tiết | Đối chiếu từng sản phẩm/số hộp Premium/giá trị dòng với fixture; lọc danh mục/tháng/tỉnh và phân trang |
| API-36 security-monitor | Đếm cảnh báo, lọc mức độ, nhật ký tối đa 30; không lộ IP/chi tiết thô | Kiểm thử HTTP và H2; endpoint đã bỏ query/mã động |
| Quyền | Không đăng nhập 401, tài khoản khách 403, ADMIN 200 | JWT thật và kiểm thử hợp đồng |
| Dữ liệu rỗng/đầu vào sai | Không có mẫu số trả null; ngày/trang không hợp lệ trả 400 | HTTP và H2 |
| Frontend | TypeScript, ESLint riêng Dashboard, production build đạt | `verification.json`; route `/admin/dashboard` được build |
| Hồi quy M5.3 | 36 test trong bộ mặc định và 5 test HTTP/MySQL M5.3 đạt; có kiểm tra source filter giữ first-touch/chống trùng | `../../analytics/m5-3/unit_verification.json`, `../../analytics/m5-3/mysql_verification.json` |
| Excel API | API-34/35/36 BE_DONE; 4 DONE, 72 BE_DONE, 0 TODO | G37/G38, H38, I37:I39, L37:L39 và cache công thức B6/B7; giữ style, cột, merge, freeze/filter |
| Tích hợp Admin | Một route `/admin/dashboard`, thêm tab Phân tích BI, dùng nút làm mới chung | TypeScript/lint/build đạt; các tab nghiệp vụ và AdminGuard giữ nguyên theo develop |

PayOS/email/media được mock trong test; auth, JWT, Dashboard và MySQL là thành phần thật.
Năm test MySQL không thay thế nghiệm thu trình duyệt. Hướng dẫn chạy lại:
[tests/dashboard/README.md](../../../tests/dashboard/README.md).

## Mốc đối chiếu bộ seed 2026

Các giá trị sau được tính độc lập từ `data/exports/m1-3-2026/fixture/dataset.json`;
test HTTP kiểm tra các tổng chính và bộ lọc, test H2 kiểm tra các trường hợp biên.
Chỉ dùng các mốc này khi database chứa đúng bộ seed, không trộn thêm giao dịch demo.

| Chỉ số, khoảng 01/01–31/12/2026, không lọc thêm | Mốc đối chiếu |
|---|---:|
| Tất cả đơn | 450 |
| Đơn đủ điều kiện đã thu | 415 |
| Giá trị toàn đơn đã thu, gồm ship/phí thiết kế | 5.143.531.450đ |
| AOV, làm tròn đồng | 12.394.052đ |
| Phễu phiên | 2.000 → 1.600 → 650 → 535 → 415 |
| CR hoàn tất phễu | 20,75% |
| Bỏ giỏ | 36,15% |
| QR hợp lệ / nghi spam | 950 / 50 lượt |
| Đơn có scan hợp lệ / đơn kích hoạt QR | 228 / 304 = 75% |
| Hủy tự động / khách hủy | 15 / 15 đơn |
| Cảnh báo an toàn | 100 |
| Giao dịch Premium đã thu / gia hạn | 43 / 20 |
| Tiền gói thành viên, tách khỏi AOV đơn quà | 4.257.000đ |
| Thành viên còn hạn đến cuối kỳ | 3 |
| Hộp thuộc đơn đã thu / hộp dùng Premium (gồm miễn phí) | 10.260 / 1.579 |

`doanhThu` là tên trường hợp đồng API; giao diện gọi **Giá trị đơn đã thu**, không dùng số này
như doanh thu kế toán. Đơn nhiều điểm chỉ tính tiền một lần. Các điểm địa lý có thể cùng chứa một đơn,
không cộng chúng thành tổng đơn toàn hệ thống. Phễu chỉ theo ngày/nguồn, không theo tỉnh/danh mục.
HMAC có số cảnh báo nhưng tỷ lệ là null vì chưa có tổng số lần kiểm tra chữ ký.

## Bảng thao tác còn phải nghiệm thu trên web

Các dòng dưới đây **chưa được đánh dấu đạt** vì chưa có bộ kết quả nghiệm thu đầy đủ
cho từng thao tác. Việc mở được biểu đồ, API trả đúng hoặc frontend build đạt không thay thế
checklist tương tác, ảnh PNG, responsive và hiệu năng.

| Bước | Thao tác | Kết quả cần quan sát |
|---|---|---|
| 1 | Đăng nhập ADMIN, mở `/admin/dashboard`, chọn tab Phân tích BI | KPI và 8 biểu đồ tải từ API; đối chiếu các mốc trên |
| 2 | Đổi ngày, nguồn, danh mục, tỉnh rồi Áp dụng | Số liệu/chi tiết thay đổi, nhãn bộ lọc khớp; không hiện kết quả cũ dưới nhãn mới |
| 3 | Bấm cột hoặc điểm tháng | Đổi khoảng ngày sang tháng đó, bảng đơn và KPI cùng cập nhật |
| 4 | Bấm cột danh mục | Lọc danh mục; bảng sản phẩm hiện giá trị dòng, hộp Premium/tổng và tỷ lệ, bao gồm hộp miễn phụ phí; tiền toàn đơn vẫn tính một lần |
| 5 | Bấm điểm tỉnh, kéo/phóng bản đồ | Lọc tỉnh có dấu chính xác, bản đồ thao tác được; không lộ địa chỉ |
| 6 | Bấm nguồn hoặc nguồn trong bảng chiến dịch | Nguồn đang xem và phễu/CR/bỏ giỏ cùng đổi; không quy mọi lượt truy cập thành mua |
| 7 | Mở dòng quà, bấm Trang sau/Trang trước | Đúng chi tiết đơn, không lặp trang; không hiện thông tin người nhận |
| 8 | Rê chuột và bấm biểu tượng Lưu PNG ở từng biểu đồ | Tooltip đọc được, PNG tải được cho đủ 8 biểu đồ |
| 9 | Lọc mức độ cảnh báo | Nhật ký/cảnh báo đổi theo mức độ; thống kê giao dịch và hủy không đổi vì bộ lọc mức độ |
| 10 | Chọn năm 2025, Xóa lọc, Làm mới | Khoảng rỗng có hướng dẫn/“—”, không giả tỷ lệ; khôi phục đúng 2026 |
| 11 | Thu nhỏ màn hình, kiểm tra desktop/mobile | Bộ lọc, biểu đồ, nút và bảng không bị che; bảng rộng cuộn ngang được |
| 12 | Đăng xuất hoặc đổi sang tài khoản khách, thử API lỗi | Không còn thấy dữ liệu quản trị cũ; lỗi có thông báo/thử lại |

Sau khi M5.2 tích hợp: thực hiện một phiên vào từ UTM → xem quà → giỏ → checkout → thanh toán sandbox,
đối chiếu log theo phiên và Dashboard. Đây là nghiệm thu đầu cuối riêng, hiện chưa đạt.
M6.3.2 phân tích đánh giá và M5.3.1 chatbot chưa triển khai trong nhánh này.

Điểm phối hợp ngoài BI: tab tổng quan vận hành của Phúc gọi bộ lọc `refund_pending` qua
API danh sách đơn và nhận `400 INVALID_ORDER_STATUS`. Đã ghi trong `verification.json` và
giữ nguyên phần nghiệp vụ đó. Không coi toàn bộ khung Admin đã nghiệm thu chỉ vì BI/API build đạt.
