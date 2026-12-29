# Không gian làm việc của Trần Đặng Thị Kim Cương (`24110173`)

Vai trò: SV3 (Data và Interactive Dashboard).
Các mã công việc: `M0.3`, `M1.3`, `M5.3`, `M6.3`, `M7.3`.

## Danh sách đầu việc chính
1. Hoàn thiện tài liệu BRD, lý thuyết TMĐT, file Excel yêu cầu, Use Case, đặc tả 12 trường và kế hoạch dữ liệu tại `data/README.md`.
2. Viết script Seed Data chuẩn mực: 60 đến 80 hộp quà, 35 mẫu thiệp, hơn 400 đơn hàng theo mùa vụ 12 tháng, hơn 4.000 `event_logs` (UTM, funnel), `qr_scans` và `security_audit_logs`; xuất bảng thống kê mô tả dữ liệu.
3. Xây dựng API tiếp nhận và tổng hợp sự kiện hành vi (`event_logs`), kiểm tra độ chính xác phễu chuyển đổi và UTM Attribution.
4. Thiết kế pipeline truy vấn phân tích trên MySQL và xây dựng Admin BI Dashboard tương tác (Apache ECharts) gồm 5 biểu đồ trở lên (lọc động, lọc chéo, xem chi tiết), thẻ KPI TMĐT (AOV, CR, tỷ lệ bỏ giỏ) và khu vực giám sát an toàn hệ thống.
5. Chạy kiểm thử bảo mật, kịch bản E2E, tổng hợp báo cáo Word 8 chương (tối thiểu 40 trang), tài liệu tham khảo IEEE và rà soát `docs/doi-chieu-yeu-cau.md`.

## Cập nhật bàn giao từ Backend (SV1 - 30/12/2026)

PR #18 (`M1.3`) của Kim Cương đã được gộp cùng toàn bộ Backend **22 bảng / 58 thao tác API** lên nhánh `develop` (PR #19). Sau khi chạy `git pull origin develop`, Kim Cương ưu tiên xử lý 2 nhóm việc sau:

1. **Nâng cấp script `M1.3` và `M1.3.1` từ 18 bảng lên 22 bảng:**
   - Tệp [data/seeds/schema.py](../../data/seeds/schema.py) hiện đang kiểm tra cứng `len(result) != 18`, nên khi chạy trên `develop` hiện tại (22 bảng) sẽ báo lỗi.
   - Cập nhật `schema.py`, `generate.py` và `seed.sql` để hỗ trợ đủ 4 bảng mới (`dia_chi_giao_hang`, `ban_nhap_dat_hang`, `giao_dich_premium`, `phan_bo_giao_hang`) và 2 cột mới của `don_hang` (`thoi_diem_huy`, `huy_tu_dong`). Xem hướng dẫn chi tiết tại [data/README.md](../../data/README.md).
   - Bổ sung dữ liệu phân bổ cho đơn mẫu (`M1.3.1`) và kiểm tra không cộng lặp doanh thu khi nối với điểm giao.
2. **Triển khai 4 API Analytics/BI (`M5.3`, `M6.3`) và Admin BI Dashboard ECharts:**
   - Cài đặt 4 endpoint còn lại: `API-31` (`POST /api/v1/events/track`), `API-34`, `API-35`, `API-36`.
   - Áp dụng đúng quy chuẩn 6 sự kiện hành vi (`nhat_ky_hanh_vi`), 3 mã UTM email nhắc lịch (`event_reminder`, `abandoned_cart`, `premium_renewal`) và công thức tách số liệu đã chốt ở cuối [docs/ban-giao.md](../../docs/ban-giao.md):
     - Doanh thu đơn quà chỉ tính `trang_thai IN ('PAID', 'PREPARING', 'SHIPPING', 'DELIVERED')`, không cộng `REFUND_PENDING`.
     - Tách doanh thu gói Premium (`giao_dich_premium`) khỏi AOV đơn quà.
     - Tách khách tự hủy (`huy_tu_dong = 0`) khỏi hủy quá hạn 15 phút (`huy_tu_dong = 1`) theo `thoi_diem_huy`.
     - Lượt quét QR hợp lệ chỉ lọc `luot_quet_qr.nghi_ngo_spam = 0` và nhóm theo `ma_don_hang`.

Chi tiết hợp đồng API và quy chuẩn số liệu BI xem tại [docs/ban-giao.md](../../docs/ban-giao.md) và [docs/specs/danh-sach-api.xlsx](../../docs/specs/danh-sach-api.xlsx).
