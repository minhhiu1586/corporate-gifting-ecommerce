# Không gian làm việc của Trần Đặng Thị Kim Cương (`24110173`)

Vai trò: SV3 (Data và Interactive Dashboard).
Các mã công việc: `M0.3`, `M1.3`, `M5.3`, `M6.3`, `M7.3`.

## Danh sách đầu việc chính
1. Hoàn thiện tài liệu BRD, lý thuyết TMĐT, file Excel yêu cầu, Use Case, đặc tả 12 trường và kế hoạch dữ liệu tại `data/README.md`.
2. Viết script Seed Data chuẩn mực: 60 đến 80 hộp quà, 35 mẫu thiệp, hơn 400 đơn hàng theo mùa vụ 12 tháng, hơn 4.000 `event_logs` (UTM, funnel), `qr_scans` và `security_audit_logs`; xuất bảng thống kê mô tả dữ liệu.
3. Xây dựng API tiếp nhận và tổng hợp sự kiện hành vi (`event_logs`), kiểm tra độ chính xác phễu chuyển đổi và UTM Attribution.
4. Thiết kế pipeline truy vấn phân tích trên MySQL và xây dựng Admin BI Dashboard tương tác (Apache ECharts) gồm 5 biểu đồ trở lên (lọc động, lọc chéo, xem chi tiết), thẻ KPI TMĐT (AOV, CR, tỷ lệ bỏ giỏ) và khu vực giám sát an toàn hệ thống.
5. Chạy kiểm thử bảo mật, kịch bản E2E, tổng hợp báo cáo Word 8 chương (tối thiểu 40 trang), tài liệu tham khảo IEEE và rà soát `docs/doi-chieu-yeu-cau.md`.

## Đồng bộ theo develop aefe226 — 01/01/2027

Dự án hiện có **25 bảng / 76 mã API**. M5.3 đã merge qua PR #22; ba API Dashboard còn chờ M6.3.

1. **Đồng bộ `M1.3` và `M1.3.1` trên nhánh `data/m1-3-m5-3-sync-schema`:**
   - Đã cập nhật script/schema/helper lên 25 bảng, 261 cột; có địa chỉ, giỏ/bản nháp, Premium và phân bổ từng dòng/điểm.
   - Nạp/đọc lại MySQL 8.0.45, đối chiếu bộ tính Java và SQL không nhân giá trị đơn theo điểm giao.
   - 35 JSON theo cấu trúc Studio v1 đã đối chiếu parser thật, còn nghiệm thu nội dung/hiển thị và tài nguyên ảnh.
   - Xem [rà soát M1.3](../../data/seeds/REVIEW.md).
2. **M5.3 và bước tiếp theo M6.3:**
   - API-31 đã có. Bộ kiểm thử đã cập nhật AccountAccess và schema 25 bảng; đạt 535 test backend và 5 test HTTP/MySQL. Còn nghiệm thu cùng SDK M5.2 của Phúc.
   - API-34, API-35, API-36 và Admin BI Dashboard ECharts chưa triển khai.
   - Áp dụng đúng quy chuẩn 6 sự kiện hành vi (`nhat_ky_hanh_vi`), 3 mã UTM email nhắc lịch (`event_reminder`, `abandoned_cart`, `premium_renewal`) và công thức tách số liệu đã chốt ở cuối [docs/ban-giao.md](../../docs/ban-giao.md):
     - Doanh thu đơn quà chỉ tính `trang_thai IN ('PAID', 'PREPARING', 'SHIPPING', 'DELIVERED')`, không cộng `REFUND_PENDING`.
     - Tách doanh thu gói Premium (`giao_dich_premium`) khỏi AOV đơn quà.
     - Tách khách tự hủy (`huy_tu_dong = 0`) khỏi hủy quá hạn 15 phút (`huy_tu_dong = 1`) theo `thoi_diem_huy`.
     - Lượt quét QR hợp lệ chỉ lọc `luot_quet_qr.nghi_ngo_spam = 0` và nhóm theo `ma_don_hang`.

Chi tiết hợp đồng API và quy chuẩn số liệu BI xem tại [docs/ban-giao.md](../../docs/ban-giao.md) và [docs/specs/danh-sach-api.xlsx](../../docs/specs/danh-sach-api.xlsx).
