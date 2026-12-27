# Quản lý dữ liệu nghiệp vụ và dữ liệu hành vi (`data/`)

## 1. Quy mô dữ liệu theo yêu cầu Mục I.2

Hệ thống lưu dữ liệu trong MySQL 8.0 với quy mô đủ lớn để phục vụ cả Website TMĐT và Admin BI Dashboard:

- Danh mục và sản phẩm: 60 đến 80 hộp quà/combo phân bổ cho 6 nhóm dịp (Tết Nguyên Đán, Giáng sinh, Quốc tế Phụ nữ 8/3, Trung thu, Ngày Nhà giáo 20/11, quà Onboarding và tri ân đối tác) cùng 35 mẫu thiệp Canvas.
- Dữ liệu giao dịch: trên 400 đơn hàng mô phỏng theo chuỗi thời gian 12 tháng có quy luật mùa vụ rõ (tăng cao vào tháng 1 và 2 dịp Tết, tháng 3 dịp 8/3, tháng 8 và 9 dịp Trung thu, tháng 11 dịp 20/11, tháng 12 dịp Noel), kèm bảng giao nhiều địa chỉ (`diem_giao_hang`) trải rộng nhiều tỉnh thành Việt Nam.
- Dữ liệu hành vi và tiếp thị số (`nhat_ky_hanh_vi` và `luot_quet_qr`): trên 4.000 sự kiện (`page_view`, `product_view`, `open_editor`, `add_to_cart`, `begin_checkout`, `purchase`) có gắn `utm_source`, `utm_campaign`, `device_type`, kết hợp dữ liệu phát sinh trực tiếp khi người dùng thao tác trên web và quét mã QR lời chúc.
- Dữ liệu giám sát an toàn (`nhat_ky_an_toan`): log lỗi thanh toán, đăng nhập sai bất thường, hủy đơn bất thường và quét QR lặp lại quá ngưỡng để kiểm chứng khu vực giám sát an toàn trên Dashboard.

## 2. Cấu trúc thư mục

- `seeds/`: script tạo dữ liệu giả lập bằng hạt giống cố định (deterministic seed) và các file CSV/JSON trung gian.
- `assets/`: file `manifest.csv` ghi nguồn ảnh hộp quà, sticker SVG, font Google Fonts và thông tin bản quyền.
- `exports/`: bảng thống kê mô tả dữ liệu (số lượng bản ghi, khoảng thời gian, phân bố trạng thái và danh mục) dùng cho Chương 3 báo cáo.

### Dữ liệu chiết khấu UC-10

Tính riêng từng cặp mã đơn và mã hộp quà theo [UC-10](../docs/specs/02-usecase-srs.md). Dùng chung các mốc 10, 30, 100 hộp và mức giảm 5%, 10%, 15% cho cả cá nhân và doanh nghiệp. Không nhân số lượng theo số điểm giao. Khi tổng hợp doanh thu, chỉ trừ tiền giảm của đơn một lần.

Sau khi trừ chiết khấu theo từng mã, nếu tiền hàng đạt 10.000.000đ thì miễn Premium cho cả hai loại tài khoản. Nếu chưa đạt, tính 20.000đ mỗi hộp dùng Premium. Xét ngưỡng trước voucher và phí giao hàng. Với đơn mẫu giao nhiều nơi, dữ liệu hiện có chỉ xác định tổng số hộp từng điểm, chưa phân bổ từng dòng hàng cho từng người.

### Chuyển dữ liệu UC-10 trên MySQL 8

Với database mới, Hibernate tạo bảng theo entity hiện tại. Với database cũ, dừng Backend trước khi dùng phiên bản mới. Chế độ `ddl-auto=update` có thể tạo thêm bảng và cột thay vì đổi tên.

1. Sao lưu schema và dữ liệu. Xác nhận đúng database, còn bảng `chiet_khau_b2b`, chưa có `chiet_khau_so_luong` và hai cột giảm giá vẫn dùng tên cũ.
2. Chạy truy vấn bên dưới. Chỉ dùng [SQL chuyển đổi](migrations/UC-10-chiet-khau-so-luong.sql) khi cả ba bảng đều trống. Nếu đã có dữ liệu, cần đối chiếu ngưỡng và giá riêng trước khi bỏ hai cột.
3. Chạy từng lệnh theo thứ tự, dừng ngay khi có lỗi. Kiểm tra bảng mới, khóa ngoại tới `hop_qua`, cột `don_hang.giam_theo_so_luong` và `chi_tiet_don.phan_tram_giam` trước khi khởi động lại Backend.

```sql
SELECT DATABASE() AS ten_database,
       (SELECT COUNT(*) FROM chiet_khau_b2b) AS so_bac,
       (SELECT COUNT(*) FROM don_hang) AS so_don,
       (SELECT COUNT(*) FROM chi_tiet_don) AS so_dong_don;
```

MySQL xác nhận riêng từng lệnh ALTER TABLE. Nếu cần quay lại, dừng Backend và dùng [SQL hoàn tác](migrations/rollback/UC-10-chiet-khau-so-luong.sql) cho đúng những bảng đã đổi, theo thứ tự ngược. Chỉ dùng khi ba bảng vẫn trống và còn chỉ mục `idx_chiet_khau_hop_qua` trên bảng cũ đã đổi tên. Script khôi phục cấu trúc, không phục hồi giá trị cột đã xóa. Dùng bản sao lưu nếu cần phục hồi dữ liệu.
