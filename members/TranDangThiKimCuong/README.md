# Không gian làm việc của Trần Đặng Thị Kim Cương (`24110173`)

Vai trò: SV3 (Data và Interactive Dashboard).
Các mã công việc: `M0.3`, `M1.3`, `M5.3`, `M6.3`, `M7.3`.

## Danh sách đầu việc chính
1. Hoàn thiện tài liệu BRD, lý thuyết TMĐT, file Excel yêu cầu, Use Case, đặc tả 12 trường và kế hoạch dữ liệu tại `data/README.md`.
2. Viết script Seed Data chuẩn mực: 60 đến 80 hộp quà, 35 mẫu thiệp, hơn 400 đơn hàng theo mùa vụ 12 tháng, hơn 4.000 `event_logs` (UTM, funnel), `qr_scans` và `security_audit_logs`; xuất bảng thống kê mô tả dữ liệu.
3. Xây dựng API tiếp nhận và tổng hợp sự kiện hành vi (`event_logs`), kiểm tra độ chính xác phễu chuyển đổi và UTM Attribution.
4. Thiết kế pipeline truy vấn phân tích trên MySQL và xây dựng Admin BI Dashboard tương tác (Apache ECharts) gồm 5 biểu đồ trở lên (lọc động, lọc chéo, xem chi tiết), thẻ KPI TMĐT (AOV, CR, tỷ lệ bỏ giỏ) và khu vực giám sát an toàn hệ thống.
5. Chạy kiểm thử bảo mật, kịch bản E2E, tổng hợp báo cáo Word 8 chương (tối thiểu 40 trang), tài liệu tham khảo IEEE và rà soát `docs/doi-chieu-yeu-cau.md`.
