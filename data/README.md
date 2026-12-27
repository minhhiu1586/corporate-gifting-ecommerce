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
