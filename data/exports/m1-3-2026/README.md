# M1.3 — Thống kê dữ liệu giả lập

Năm 2026; chốt 2026-12-31T23:59:59. TẤT CẢ là dữ liệu giả lập.
Ngày 29–31/12 được mô phỏng; không diễn giải là dữ liệu quan sát thực tế.

| Bảng | Bản ghi |
|---|---:|
| chien_dich_mua | 6 |
| chiet_khau_so_luong | 210 |
| chi_tiet_don | 630 |
| danh_muc | 6 |
| diem_giao_hang | 1600 |
| don_hang | 450 |
| hop_qua | 70 |
| luot_quet_qr | 1000 |
| ma_giam_gia | 6 |
| ma_qr_loi_chuc | 462 |
| mau_thiep | 35 |
| muc_gio_hang | 0 |
| nguoi_dung | 150 |
| nhat_ky_an_toan | 100 |
| nhat_ky_hanh_vi | 6000 |
| su_kien_da_luu | 0 |
| thanh_toan | 450 |
| thiet_ke_ca_nhan | 462 |

Giá trị 415 đơn đã thanh toán (gồm ship/Premium, đã trừ giảm giá): 4,896,353,225.00 VND.
Đây là giá trị đơn mẫu, không phải doanh thu ghi nhận kế toán.

Trạng thái M1.3: ĐANG THỰC HIỆN, chưa nghiệm thu toàn bộ.
Kiểm tra Python và đối chiếu CSV đã đạt. Xem mysql_verification.json và backend_verification.json sau khi chạy kiểm chứng.
35 JSON mẫu thiệp là bản nháp chữ/hình khối, chưa đối chiếu bộ thiết kế/định dạng Studio được bàn giao.
Ảnh/thumbnail là phụ thuộc còn thiếu, xem asset_dependencies.csv; không coi giao diện là đã nghiệm thu.

Các CSV thống kê: monthly, customers, order_status, order_occasion, funnel, utm, shipments, products, qr_summary, security_summary, table_counts.
order_timeline.csv lưu các mốc mô phỏng ngoài schema để kiểm toán thời gian; không thêm cột backend.
