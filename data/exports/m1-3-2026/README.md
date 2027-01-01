# M1.3 — Thống kê dữ liệu giả lập

Năm 2026; chốt 2026-12-31T23:59:59. TẤT CẢ là dữ liệu giả lập.
Ngày 29–31/12 được mô phỏng; không diễn giải là dữ liệu quan sát thực tế.

| Bảng | Bản ghi |
|---|---:|
| anh_danh_gia | 0 |
| ban_nhap_dat_hang | 6 |
| chien_dich_mua | 6 |
| chiet_khau_so_luong | 210 |
| chi_tiet_don | 606 |
| danh_gia_hop_qua | 0 |
| danh_muc | 6 |
| dia_chi_giao_hang | 300 |
| diem_giao_hang | 1675 |
| don_hang | 450 |
| giao_dich_premium | 48 |
| hop_qua | 70 |
| luot_quet_qr | 1000 |
| ma_giam_gia | 6 |
| ma_qr_loi_chuc | 443 |
| mau_thiep | 35 |
| muc_gio_hang | 6 |
| nguoi_dung | 150 |
| nhat_ky_an_toan | 100 |
| nhat_ky_hanh_vi | 6000 |
| phan_bo_giao_hang | 1789 |
| su_kien_da_luu | 0 |
| thanh_toan | 450 |
| thiet_ke_ca_nhan | 443 |
| hop_qua_doi_tuong | 140 |

Giá trị 415 đơn đã thanh toán (gồm ship/Premium, đã trừ giảm giá): 5,143,531,450.00 VND.
Đây là giá trị đơn mẫu, không phải doanh thu ghi nhận kế toán.

Trạng thái M1.3: ĐANG THỰC HIỆN, chưa nghiệm thu toàn bộ.
Kiểm tra Python và đối chiếu CSV đã đạt. Xem mysql_verification.json và backend_verification.json sau khi chạy kiểm chứng.
35 JSON mẫu thiệp dùng cấu trúc Studio v1; chạy check_studio.mjs để đối chiếu parser/serialize thực tế. Nội dung và hiển thị trình duyệt chưa nghiệm thu.
Ảnh/thumbnail là phụ thuộc còn thiếu, xem asset_dependencies.csv; không coi giao diện là đã nghiệm thu.

Các CSV thống kê: monthly, customers, order_status, order_occasion, funnel, utm, shipments, products, qr_summary, security_summary, table_counts.
order_timeline.csv lưu các mốc mô phỏng ngoài schema để kiểm toán thời gian; không thêm cột backend.
