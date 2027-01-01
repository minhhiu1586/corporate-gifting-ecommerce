# M6.3 — Admin BI Dashboard

Phạm vi: API-34/35/36 và tab **Phân tích BI** tại `/admin/dashboard`, Apache ECharts;
đã đồng bộ develop `5a0643c` ngày 02/01/2027.
Đã triển khai backend và giao diện; chưa nghiệm thu tương tác trình duyệt. Không sửa entity, tính tiền,
thanh toán, SDK của Phúc hoặc README tổng. M6.3.2 (đánh giá) và M5.3.1 (chatbot) là việc riêng.

Đã bổ sung Add-on theo sản phẩm (AC-20.2), loại purchase trùng trước khi lọc nguồn và đặt nhãn riêng
cho CR hoàn tất phễu/CR có purchase. Chỉ đánh dấu kiểm thử đạt sau khi có kết quả tương ứng;
nghiệm thu tương tác trình duyệt vẫn còn.

## Hợp đồng bộ lọc

- `from`, `to`: bắt buộc, ISO `yyyy-MM-dd`, gồm cả ngày cuối theo Asia/Ho_Chi_Minh.
  SQL chuyển thành `[from 00:00, ngày sau to 00:00)`. Tối đa 1.826 ngày.
- API-34/35 nhận `dipLe`, `utmSource`, `nhomCombo` (mã danh mục dương), `tinhThanh`.
  Mọi giá trị truyền qua tham số SQL; không nối dữ liệu người dùng vào câu truy vấn.
- Nhóm/dịp quà chọn **toàn bộ đơn có dòng phù hợp**; tỉnh chọn đơn có điểm giao tại tỉnh đó.
  Tính giá trị toàn đơn đúng một lần. Cơ cấu quà chỉ tính những dòng phù hợp nhóm/dịp.
- API-35 thêm `page` từ 1, `limit` từ 1 đến 50 (mặc định 10) cho bảng xem từng đơn.
- API-36 chỉ nhận ngày và `mucDo` LOW/MEDIUM/HIGH/CRITICAL. Không quy cảnh báo toàn hệ thống
  vào một danh mục hay nguồn khách không có quan hệ trong schema.
- Mẫu số phễu/CR/bỏ giỏ chỉ theo ngày và nguồn. Không lọc bằng tỉnh giao, vì những phiên bỏ
  giữa chừng chưa có địa chỉ/đơn. Giao diện và response phải ghi rõ phạm vi này.

## Công thức và thời điểm

| Số liệu | Quy tắc |
|---|---|
| Cohort đơn | Ngày tạo đơn trong kỳ; dùng trạng thái hiện tại, không tái dựng lịch sử trạng thái |
| Đơn đủ điều kiện | PAID/PREPARING/SHIPPING/DELIVERED; có giao dịch PAID, VND, cờ chữ ký hợp lệ, đúng tiền, thời điểm từ ngày tạo đến trước hết kỳ; không có REFUND_PENDING |
| `doanhThu` | Tổng tong_thanh_toan trên những đơn đủ điều kiện, gồm ship/phí thiết kế. UI gọi “Giá trị đơn đã thu”; không phải doanh thu kế toán |
| AOV | Giá trị đơn đã thu / số đơn đủ điều kiện |
| CR | Phiên hoàn tất phễu năm bước với purchase hợp lệ / tất cả phiên trong kỳ/nguồn |
| CR có purchase theo nguồn | Phiên có purchase hợp lệ sau chống trùng / tất cả phiên của nguồn; có thể thiếu chuỗi tracking giữa. Không đồng nhất với CR hoàn tất phễu |
| Add-on theo sản phẩm | Số hộp dùng thiết kế Premium / tổng hộp đã bán của sản phẩm, chỉ tính đơn đủ điều kiện. Nhận diện theo cờ/phụ phí/logo/chữ ký của thiết kế hoặc phụ phí dòng; gồm hộp được miễn phụ phí |
| Giá trị dòng theo sản phẩm | Tổng chi_tiet_don.thanh_tien (sau chiết khấu số lượng, gồm phụ phí thiết kế), trước voucher và ship. Phí Premium là một phần của giá trị dòng, không cộng lại. Không phân bổ voucher/ship tùy ý sang từng sản phẩm |
| Bỏ giỏ | (Phiên thêm giỏ trong phễu − phiên hoàn tất phễu) / phiên thêm giỏ |
| QR scan rate | Số đơn có ít nhất một scan không nghi spam trong kỳ / số đơn đã kích hoạt QR trong cohort; scan phải sau kích hoạt |
| Lượt quét | Tách lượt hợp lệ và nghi spam. Một đơn nhiều thiết kế/QR vẫn chỉ là một đơn có quét |
| Địa lý | DISTINCT đơn tại mỗi tỉnh và số hộp giao; đơn nhiều tỉnh xuất hiện ở nhiều điểm, không cộng các điểm thành tổng đơn |
| Premium thành viên | Chỉ giao dịch đã trả tiền trong kỳ; gia hạn là lần trả tiền sau lần đầu của khách, kể cả lần đầu trước kỳ. Số thành viên còn hạn xét đến hết ngày to. Độc lập bộ lọc sản phẩm/nguồn/tỉnh |
| Hủy | Dùng thoi_diem_huy trong kỳ, tách huy_tu_dong; khác cohort ngày tạo đơn |
| Lỗi giao dịch | FAILED / (PAID + FAILED + REFUND_PENDING) theo ngày tạo lần thanh toán; không coi PENDING là lỗi |
| Lỗi HMAC | Trả số cảnh báo INVALID_PAYMENT_SIGNATURE. tyLeLoiHmac=null vì chưa có tổng số lần kiểm tra webhook để làm mẫu số |
| Không có mẫu số | Trả null, UI hiển thị “—”; không báo 0% như một kết quả đã đo |

Truy vấn order dùng EXISTS thay vì JOIN trực tiếp nhiều dòng/điểm/giao dịch vào SUM tiền.
DashboardRepository chỉ chọn các cột cần, theo khoảng ngày. Luồng này được kiểm chứng trên
quy mô đồ án; chưa tuyên bố benchmark trên dữ liệu vận hành lớn.

## Giao diện và phân quyền

- Dùng route duy nhất `src/frontend/src/app/(store)/admin/dashboard/page.tsx` và khung
  `AdminDashboardWorkspace` của Phúc. Giữ các tab vận hành, thêm tab **Phân tích BI**;
  bỏ page/side bar BI độc lập để tránh trùng URL và chồng bố cục. Chỉ điểm gắn tab trong
  `AdminDashboardWorkspace.tsx` được thay đổi, không sửa nghiệp vụ các tab có sẵn.
- Nút **Làm mới dữ liệu** của khung Admin truyền `refreshKey` xuống BI, tải lại KPI/biểu đồ/log
  trong khi giữ bộ lọc và trang đang xem. Chuyển khỏi tab BI hủy nhận kết quả request cũ và dispose chart.
- Chỉ ADMIN; backend trả 401/403 trước khi gọi pipeline. Frontend tái sử dụng AuthContext,
  không tạo cơ chế đăng nhập riêng. Đổi tài khoản/bộ lọc không hiển thị kết quả cũ như dữ liệu mới.
- Tám biểu đồ: mùa vụ, cơ cấu hộp, cơ cấu sản phẩm/Add-on, địa lý, QR, phễu, nguồn khách, trạng thái đơn; khu vực an toàn và Premium thành viên riêng.
- API-35 thêm `productBreakdown`: mã/tên sản phẩm, danh mục, số hộp/đơn, giá trị dòng,
  phụ phí, số hộp Premium và tỷ lệ chọn. Tên là tên sản phẩm hiện tại; tiền lấy từ dòng lúc đặt.
  Biểu đồ hiển thị top 10 theo số hộp; bảng giữ tất cả sản phẩm phù hợp. Chọn danh mục lọc cả hai.
- Bấm tháng/danh mục/tỉnh/nguồn để lọc chéo; bảng đơn phân trang và mở từng dòng quà để xem chi tiết.
- Có mã tải PNG từng biểu đồ, resize/dispose instance và responsive; các thao tác này còn chờ nghiệm thu trình duyệt.
- Tooltip ECharts render bằng rich text, không diễn giải tên sản phẩm/nguồn như HTML.
- Không trả tên khách, địa chỉ cụ thể, IP hoặc chi_tiet audit; endpoint đã bỏ query và mã động.
- Khoảng mặc định 2026 là lựa chọn cho bộ seed mô phỏng, không giả mạo số liệu thời gian thực.

## Nguồn bản đồ

Natural Earth public domain, đường nét quốc gia 1:110m; vị trí điểm dùng tọa độ MySQL trung bình theo tỉnh.
Đây là biểu đồ điểm, không phải choropleth địa giới tỉnh/xã. Xem `src/frontend/src/data/dashboard/README.md`.

## Kiểm chứng và giới hạn nghiệm thu

- Kết quả backend và frontend mới nhất được ghi trong `results/dashboard/m6-3/verification.json`.
  Các test hồi quy bao gồm purchase trùng khác nguồn, first-touch, Premium miễn phí và phân bổ nhiều dòng.
  TypeScript, lint các file
  Dashboard và production build đạt; route `/admin/dashboard` được tạo.
- HTTP/MySQL được chạy riêng với 25 bảng và đăng nhập JWT thật. Số liệu, bộ lọc và phạm vi
  đối chiếu ghi tại [minh chứng](../../results/dashboard/m6-3/README.md);
  hướng dẫn chạy lại tại [tests/dashboard](../../tests/dashboard/README.md).
- Excel API-34/35/36 là **BE_DONE**. Chỉ sửa bộ lọc, trường `productBreakdown`, mã HTTP và trạng thái của ba API;
  công thức tổng hợp tự cập nhật, không sửa định dạng hoặc API khác.
- Chưa có bộ minh chứng nghiệm thu đầy đủ cho bấm biểu đồ, tooltip, tải PNG, responsive và
  hiệu năng trên trình duyệt. Thực hiện [bảng nghiệm thu](../../results/dashboard/m6-3/README.md).
  API/build đạt hoặc mở được trang không thay thế việc kiểm tra từng thao tác.
- SDK M5.2 đã xuất hiện ở nhánh riêng của Phúc `feature/UC-22-tracking-ai-premium`, chưa merge
  vào develop đang tích hợp. Dashboard đọc được seed/MySQL hiện có; luồng mua hàng → log → BI
  vẫn chưa nghiệm thu đầu cuối. Không tự kéo hoặc sửa SDK trong task M6.3.
- PayOS, email và media được mock trong bộ tích hợp; đây không phải chứng nhận kết nối nhà cung cấp
  hoặc triển khai production. M6.3, M6.3.1 và M6.3.3 giữ **Đang thực hiện** đến khi nghiệm thu UI.
- Điểm phối hợp có sẵn trong khung Admin: `AdminOverviewTab` gọi
  `GET /admin/orders?status=refund_pending`, trong khi backend chỉ nhận trạng thái đơn và trả
  `400 INVALID_ORDER_STATUS`. Đã ghi nhận qua API thật, chưa sửa phần nghiệp vụ đó.
  Các API BI trả 200 và tách chờ hoàn qua giao dịch thanh toán.
