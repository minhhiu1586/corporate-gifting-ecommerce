# Không gian làm việc của Trần Đặng Thị Kim Cương (`24110173`)

Vai trò: SV3 (Data và Interactive Dashboard).
Các mã công việc: `M0.3`, `M1.3`, `M5.3`, `M6.3`, `M7.3`.

## Danh sách đầu việc chính
1. Hoàn thiện tài liệu BRD, lý thuyết TMĐT, file Excel yêu cầu, Use Case, đặc tả 12 trường và kế hoạch dữ liệu tại `data/README.md`.
2. Viết script Seed Data chuẩn mực: 60 đến 80 hộp quà, 35 mẫu thiệp, hơn 400 đơn hàng theo mùa vụ 12 tháng, hơn 4.000 `event_logs` (UTM, funnel), `qr_scans` và `security_audit_logs`; xuất bảng thống kê mô tả dữ liệu.
3. Xây dựng API tiếp nhận và tổng hợp sự kiện hành vi (`event_logs`), kiểm tra độ chính xác phễu chuyển đổi và UTM Attribution.
4. Thiết kế pipeline truy vấn phân tích trên MySQL và xây dựng Admin BI Dashboard tương tác (Apache ECharts) gồm 5 biểu đồ trở lên (lọc động, lọc chéo, xem chi tiết), thẻ KPI TMĐT (AOV, CR, tỷ lệ bỏ giỏ) và khu vực giám sát an toàn hệ thống.
5. Chạy kiểm thử bảo mật, kịch bản E2E, tổng hợp báo cáo Word 8 chương (tối thiểu 40 trang), tài liệu tham khảo IEEE và rà soát `docs/doi-chieu-yeu-cau.md`.

## Tiến độ đối chiếu ngày 02/01/2027

Nền develop `5a0643c`, nhánh làm việc `feature/UC-20-bi-dashboard`, 25 bảng/76 mã API.
M5.3 đã merge qua PR #22; các thay đổi M6.3 và sửa lọc nguồn hiện còn trên nhánh làm việc.

Có **5 task chính** ở danh sách trên và **5 mục con** đã có trong
[phân công](../../docs/phan-cong.md) / [bảng tiến độ](../../docs/tien-do.csv).
Tính cả mục con: **2 hoàn thành, 5 đang thực hiện, 3 chưa bắt đầu**; 7 mục đã có sản phẩm.
Riêng 5 task chính: M0.3 hoàn thành; M1.3, M5.3, M6.3 đã có sản phẩm nhưng còn điều kiện nghiệm thu;
M7.3 chưa bắt đầu. M7.3 được phân công riêng trong tài liệu phân công, còn CSV theo dõi chung ở M7.ALL.

| Mã | Phần đã có | Còn lại / phụ thuộc |
|---|---|---|
| M0.3 | Hoàn thành hồ sơ BRD, Excel yêu cầu và Use Case theo tiến độ nhóm; commit `471f42d` | Đồng bộ tài liệu khi yêu cầu thay đổi |
| M1.3 | Script, dữ liệu và thống kê: 70 hộp, 35 mẫu, 450 đơn, 6.000 hành vi, 1.000 lượt quét, 100 log; schema 25 bảng/261 cột đã kiểm chứng | 105 ảnh/thumbnail phụ thuộc tài nguyên của Phúc; cần nghiệm thu nội dung/hiển thị 35 thiệp với Studio |
| M1.3.1 | Hoàn thành 1.789 phân bổ; tổng từng dòng/điểm và SQL chống cộng lặp đạt | Không có phụ thuộc chặn phần dữ liệu đã bàn giao |
| M5.3 | API-31, tổng hợp phễu/UTM, chống purchase trùng và giữ first-touch; backend/HTTP/MySQL đã kiểm chứng | Tích hợp SDK M5.2 của Phúc và đối chiếu một phiên thật từ UTM đến thanh toán; SDK có ở nhánh riêng, chưa merge vào nền này |
| M5.3.1 | Chưa bắt đầu phân tích hiệu quả gợi ý chatbot | Phối hợp M5.2.1 về tên sự kiện/mẫu số; cần tích hợp chatbot M2.2.2 để nghiệm thu đầu cuối |
| M6.3 | API-34/35/36 và 8 biểu đồ trong tab Phân tích BI; MySQL, KPI, lọc/chi tiết, sản phẩm/Add-on và giám sát an toàn; TypeScript/lint/build đạt | Nghiệm thu đầy đủ tương tác, tooltip, 8 PNG, responsive và hiệu năng là việc còn lại của Cương; luồng web → log → BI phối hợp M5.2 |
| M6.3.1 | Đã tách hủy tự động/khách hủy và loại chờ hoàn; kiểm thử chống cộng lặp đạt | Nghiệm thu hiển thị/tương tác; phối hợp Hiếu khi trạng thái thanh toán thay đổi |
| M6.3.2 | Chưa tạo bộ đánh giá mẫu và phân tích đánh giá | Có thể bắt đầu: API/schema M2.1.1 đã có. Cần đếm đúng cặp đơn đã giao/sản phẩm, chỉ dùng đánh giá công khai khi tính điểm, tách dữ liệu mô phỏng |
| M6.3.3 | Đã tách tiền gói Premium, lượt gia hạn và thành viên còn hạn khỏi đơn quà/AOV; backend có test | Nghiệm thu hiển thị theo khoảng ngày; phối hợp Hiếu nếu hợp đồng Premium thay đổi |
| M7.3 | Chưa bắt đầu bộ kiểm thử bảo mật/E2E và báo cáo Word 8 chương, tối thiểu 40 trang, IEEE | Có thể soạn phần đã có bằng chứng; nghiệm thu E2E/deploy cần frontend, backend, tracking và dịch vụ tích hợp của cả nhóm |

Minh chứng: [M1.3](../../data/seeds/REVIEW.md),
[M5.3](../../docs/specs/05-event-tracking.md),
[M6.3 và bảng nghiệm thu](../../results/dashboard/m6-3/README.md).
Giữ trạng thái đang thực hiện cho phần chưa được kiểm chứng đầy đủ, kể cả khi code đã commit.

Thay đổi đợt BI được tách thành 4 commit local: sửa analytics; API Dashboard và kiểm thử;
giao diện BI; hợp đồng API, tiến độ và minh chứng. Chưa push hoặc merge.

Việc tiếp theo: hoàn tất checklist nghiệm thu BI; làm M6.3.2 trên nhánh riêng;
tiếp tục tích hợp tracking và chuẩn bị M7.3.
