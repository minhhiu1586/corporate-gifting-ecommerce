# Quản lý dữ liệu nghiệp vụ và dữ liệu hành vi (`data/`)

Trước khi nâng cấp đơn hàng, đối chiếu các cột email với [SQL hóa đơn và thiệp](migrations/UC-08-email-hoa-don-va-thiep.sql). Sao lưu trước khi bổ sung cột còn thiếu. Xem [bản tích hợp ngày 02/01/2027](../docs/ban-giao.md).


## Kết quả M1.3 — dữ liệu giả lập năm 2026

**Đang thực hiện, chưa nghiệm thu toàn bộ.** Xem [bảng rà soát](seeds/REVIEW.md).

Đã có [script và hướng dẫn chạy](seeds/README.md), [cấu hình](seeds/config.json) và
[bộ dữ liệu/thống kê xuất sẵn](exports/m1-3-2026/README.md).

| Dữ liệu | Số lượng |
| --- | ---: |
| Hộp quà/combo (Tết 20, năm nhóm còn lại mỗi nhóm 10) | 70 |
| Bản ghi thiệp và JSON cấu trúc Studio v1 | 35 |
| Khách mẫu: 100 cá nhân, 50 doanh nghiệp | 150 |
| Đơn năm 2026 | 450 |
| Đơn đã thanh toán / sự kiện purchase | 415 |
| Nhật ký hành vi UTM/phễu | 6.000 |
| Lượt quét QR (950 bình thường, 50 nghi spam) | 1.000 |
| Nhật ký an toàn | 100 |

450 đơn gồm 405 đã giao, 4 đang giao, 3 chuẩn bị, 3 đã trả tiền chưa chuẩn bị,
5 chờ thanh toán và 30 hủy trước thanh toán. Chốt trạng thái **31/12/2026 23:59:59**,
giờ Việt Nam. **Tất cả là dữ liệu mô phỏng; ngày 29–31/12 được giả lập theo yêu cầu.**
Đơn đặt trong năm không bắt buộc giao hết trong năm; các đơn cuối năm còn xử lý có lịch nhận đầu 2027.

Đã kiểm tra bằng Python và nạp/đọc lại mọi trường trên MySQL 8.0.45 trong instance
tạm riêng, không sửa database đang dùng. Xem [bằng chứng MySQL](exports/m1-3-2026/mysql_verification.json).
Đã tạo/validate schema bằng Hibernate thật và đối chiếu bộ tính giá, ship, voucher, BCrypt
của backend; xem [bằng chứng Java/Hibernate](exports/m1-3-2026/backend_verification.json).
Không đồng nghĩa đã kiểm thử khởi động toàn bộ Spring Boot, HTTP hoặc E2E.

Ảnh sản phẩm/thumbnail chưa được bàn giao nên để NULL và liệt kê trong
[asset_dependencies.csv](exports/m1-3-2026/asset_dependencies.csv).
35 JSON thiệp đã đối chiếu parser/serializer Studio hiện tại bằng
[check_studio.mjs](seeds/check_studio.mjs); chưa nghiệm thu nội dung và hiển thị trình duyệt.
Seed đã cập nhật schema 25 bảng/261 cột: thêm địa chỉ, bản nháp/giỏ, Premium,
phân bổ từng dòng tới điểm giao và nhóm người nhận. Hai bảng đánh giá/ảnh còn trống,
thuộc task M6.3.2. Xem [thống kê phân bổ](exports/m1-3-2026/allocation_summary.csv).
Tài khoản dùng mật khẩu demo công khai lưu BCrypt, không dùng thông tin đăng nhập thật.
Thanh toán và địa chỉ đều giả lập, không gọi dịch vụ ngoài. Cờ chữ ký của giao dịch thành công
là kết quả kịch bản mô phỏng, không phải bằng chứng PayOS thật.
Dữ liệu và báo cáo giữ mã `vai_tro` hiện hành
`KHACH_HANG`/`DOANH_NGHIEP`; tên diễn giải giúp phân biệt cá nhân và doanh nghiệp.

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

## Kiểm tra trước khi chạy Backend

### Database mới

Trên máy cá nhân, trỏ `DB_URL` tới database trống riêng. Chạy Backend một lần với profile `dev` và `JPA_DDL_AUTO=update` để Hibernate tạo bảng, sau đó dừng Backend và kiểm tra cấu trúc trước khi nạp dữ liệu mẫu. Không chạy lần lượt các migration cũ trên database mới. Với `prod`, chuẩn bị schema trên máy thử, kiểm tra rồi chuyển cấu trúc đã duyệt sang máy chủ. Profile `prod` chỉ chạy `validate`.

### Database đã có dữ liệu

1. Dừng Backend trước khi mở bản mới. Xác nhận đúng máy chủ và database. Sao lưu cả cấu trúc lẫn dữ liệu, thử khôi phục sang database riêng. Không dùng Hibernate `update` để đổi tên bảng hay cột cũ.
2. Trong MySQL Workbench, chọn database mặc định rồi chạy toàn bộ [kiem-tra-cau-truc.sql](kiem-tra-cau-truc.sql) bằng tài khoản nhìn thấy đủ bảng. Với MySQL CLI mở từ thư mục gốc dự án, chọn database khi kết nối rồi nhập `source data/kiem-tra-cau-truc.sql`. Dùng MySQL 8.0.16 trở lên.
3. Kết quả đầu cho biết database, phiên bản và trạng thái kiểm tra khóa ngoại. Nếu tên sai, chưa chọn database hoặc kiểm tra khóa ngoại đang tắt, dừng lại. Kết quả thứ hai liệt kê từng sai lệch và cấu trúc mong đợi. Khi thiếu cả bảng, script chỉ báo tên bảng.
4. Trên bản sao, chọn đúng các bước cần chạy theo bảng dưới. Sau mỗi bước chạy lại SQL kiểm tra. Chỉ áp dụng lên database đích sau khi bản sao đạt và nhóm đã thống nhất thời điểm dừng ghi.
5. Kiểm tra [đơn chờ cũ](#uc-08-hủy-đơn-quá-hạn) và [giao dịch PayOS](#uc-14-liên-kết-thanh-toán) trước khi khởi động. Với `dev`, đặt `JPA_DDL_AUTO=validate` cho lần chạy xác nhận. Kiểm tra đăng nhập, giỏ hàng và đơn cũ trước khi mở lại cho nhóm.

SQL chỉ đọc metadata của database đang chọn. Mốc đối chiếu là 25 bảng, 261 cột, khóa chính, khóa duy nhất, chỉ mục theo thứ tự cột, 31 khóa ngoại, 7 CHECK và mặc định `da_nhac`. Danh sách trống nghĩa là không phát hiện sai lệch trong phạm vi này. Sáu CHECK địa chỉ, đánh giá và Premium được đối chiếu theo tên và trạng thái bật. Nếu đã sửa thủ công, kiểm tra biểu thức bằng `SHOW CREATE TABLE`. Script không xác nhận dữ liệu nghiệp vụ và không liệt kê mọi đối tượng dư. Cập nhật mốc đối chiếu khi đổi Entity.

### Thứ tự nâng cấp có điều kiện

| Bước | Chỉ chạy khi | Tệp |
|---|---|---|
| 1 | Còn cấu trúc B2B cũ, chưa có cấu trúc mới và ba bảng đã xác nhận trống theo [điều kiện UC-10](#chuyển-dữ-liệu-uc-10-trên-mysql-8) | [Đổi chiết khấu](migrations/UC-10-chiet-khau-so-luong.sql) |
| 2 | Thiếu `don_hang.thoi_diem_huy` | [Thời điểm hủy](migrations/UC-08-thoi-diem-huy-don.sql) |
| 3 | Thiếu `don_hang.huy_tu_dong` | [Hủy tự động](migrations/UC-08-huy-tu-dong.sql) |
| 4 | Thiếu bảng địa chỉ, đã có người dùng | [Sổ địa chỉ](migrations/UC-09-so-dia-chi-giao-hang.sql) |
| 5 | Thiếu bảng nháp, đã có người dùng | [Bản nháp](migrations/UC-08-ban-nhap-dat-hang.sql) |
| 6 | Thiếu cả bảng giao dịch Premium và cột `thiet_ke_ca_nhan.yeu_thich` | [Gói Premium](migrations/UC-07-goi-premium.sql) |
| 7 | Thiếu bảng phân bổ, đã có điểm giao và dòng đơn | [Phân bổ quà](migrations/UC-08-phan-bo-giao-hang.sql) |
| 8 | Đã có bảng thanh toán, thiếu `thanh_toan.checkout_url` | [Liên kết PayOS](migrations/UC-14-checkout-url.sql) |
| 9 | Đã có cả hai bảng địa chỉ và Premium, thiếu CHECK hoặc mặc định `da_nhac` | [Ràng buộc địa chỉ và Premium](migrations/UC-07-kiem-tra-dia-chi-premium.sql) |
| 10 | Khóa ngoại của bản nháp đang dùng NO ACTION hoặc RESTRICT | [Xóa nháp theo tài khoản](migrations/UC-08-khoa-ngoai-ban-nhap.sql) |
| 11 | Có don_hang và hop_qua, chưa có danh_gia_hop_qua | [Đánh giá hộp quà](migrations/UC-21-danh-gia-hop-qua.sql). Nếu bảng đã có, bỏ qua và kiểm tra cấu trúc. |
| 12 | Có danh_gia_hop_qua, chưa có anh_danh_gia | [Ảnh đánh giá](migrations/UC-21-anh-danh-gia.sql). Kiểm tra lại trước khi chạy Backend. |
| 13 | Đã có bảng hop_qua nhưng chưa có bảng hop_qua_doi_tuong | [Tạo bảng phân loại hộp quà theo đối tượng nhận](migrations/UC-22-doi-tuong-nhan-qua.sql). Chạy tệp SQL và kiểm tra cấu trúc trước khi khởi động Backend. Tệp này không tự phân loại các hộp quà đã có. |

**Nếu có lỗi**, dừng tại lệnh đầu tiên thất bại. Ghi lại tên tệp, mã lỗi và lệnh đã chạy. Dùng `SHOW CREATE TABLE` và chạy lại SQL kiểm tra để xác định phần đã áp dụng. MySQL có thể đã xác nhận từng lệnh DDL. Không chạy lại toàn bộ tệp, tắt khóa ngoại hay xóa bảng để vượt lỗi. Nếu chỉ có một phần cấu trúc hoặc tồn tại song song bảng cũ và mới, gửi kết quả kiểm tra cho Hiếu để lập phương án riêng. Khi cần khôi phục, kiểm tra bản sao lưu trong database riêng trước khi chuyển kết nối.

### UC-14. Liên kết thanh toán

Kiểm tra `SHOW COLUMNS FROM thanh_toan LIKE 'checkout_url';`. Nếu chưa có cột, chạy [SQL UC-14](migrations/UC-14-checkout-url.sql) một lần trước khi bật Backend. Kiểm tra lại cột có kiểu `VARCHAR(1024)` và cho phép NULL. Cột cùng tên trong `giao_dich_premium` không thay thế được cột này.

```sql
SELECT ma_thanh_toan, ma_don_hang, ma_giao_dich
FROM thanh_toan
WHERE cong_thanh_toan = 'PAYOS' AND trang_thai = 'PENDING'
  AND thoi_diem_thanh_toan IS NULL AND (checkout_url IS NULL OR checkout_url = '');
```

Migration giữ nguyên giao dịch cũ và không tạo liên kết mới. Đối chiếu các mã trên với PayOS, nhất là khi liên kết trước còn mở. Không tự điền URL, đổi trạng thái hoặc tạo giao dịch thay thế khi chưa xác nhận khoản tiền.

### UC-07. Thành viên Premium

Trên MySQL có sẵn dữ liệu, sao lưu và kiểm tra đúng cơ sở dữ liệu trước khi nâng cấp. Dừng Backend, kiểm tra bảng `nguoi_dung`, `thiet_ke_ca_nhan` đã có. Nếu chưa có bảng `giao_dich_premium` và cột `thiet_ke_ca_nhan.yeu_thich`, chạy [SQL UC-07](migrations/UC-07-goi-premium.sql) một lần trước khi khởi động. Nếu Hibernate đã tạo một phần, đối chiếu `SHOW CREATE TABLE` rồi chỉ bổ sung phần thiếu. Thiết kế cũ mặc định chưa được đánh dấu yêu thích.

Mỗi lần mua hoặc gia hạn có một dòng. `thanh_toan_luc` trống nghĩa là chưa ghi nhận tiền. Sau `han_thanh_toan` khách có thể lấy mã mới. Hạn thành viên là `MAX(het_han_luc)` của tài khoản. Không xóa các dòng cũ vì cần đối chiếu giao dịch và nhận biết thông báo lặp.

### UC-08. Hủy đơn quá hạn

Với MySQL đã có dữ liệu, dừng Backend, sao lưu và kiểm tra đúng database trước khi chạy phiên bản mới.

```sql
SELECT DATABASE();
SHOW COLUMNS FROM don_hang WHERE Field IN ('thoi_diem_huy', 'huy_tu_dong');
SELECT so_don_hang, ngay_tao FROM don_hang
WHERE trang_thai = 'PENDING' AND ngay_tao <= NOW() - INTERVAL 15 MINUTE;
```

- Chỉ chạy [SQL thời điểm hủy](migrations/UC-08-thoi-diem-huy-don.sql) nếu còn thiếu `thoi_diem_huy`. Chỉ chạy [SQL hủy tự động](migrations/UC-08-huy-tu-dong.sql) nếu còn thiếu `huy_tu_dong`. Kiểm tra lại hai cột trước khi khởi động. Cột mới mặc định bằng 0 cho dữ liệu cũ.
- Với database dev mới, Hibernate có thể tạo bảng theo entity. Trên prod, chuẩn bị schema trước vì Hibernate chỉ kiểm tra.
- Rà soát các đơn chờ cũ, đặc biệt là đơn mẫu chưa từng trừ kho. Khi khởi động, tác vụ có thể hủy các đơn đủ điều kiện và hoàn kho, lượt voucher. Dùng database thử riêng để kiểm tra.
- Khi hủy tự động, Backend ghi `huy_tu_dong = 1` và thời điểm hủy. Loại các đơn này khỏi thống kê khách chủ động hủy trong 24 giờ.

### UC-08. Bản nháp đặt hàng

Trên MySQL đang có dữ liệu, sao lưu trước khi nâng cấp. Kiểm tra `SELECT DATABASE();` và `SHOW TABLES LIKE 'ban_nhap_dat_hang';`. Nếu có bảng `nguoi_dung` và chưa có bảng nháp, chạy [SQL tạo bảng](migrations/UC-08-ban-nhap-dat-hang.sql) trước khi bật Backend mới. Kiểm tra bằng `SHOW CREATE TABLE ban_nhap_dat_hang;`. API-22 cần bảng này ngay cả khi khách chưa lưu nháp.

Nếu bảng đã có, kiểm tra khóa ngoại từ `ban_nhap_dat_hang.ma_nguoi_dung` tới `nguoi_dung.ma_nguoi_dung`. Nếu đã có `ON DELETE CASCADE`, bỏ qua bước này. Với `NO ACTION` hoặc `RESTRICT`, dừng Backend, sao lưu rồi chạy [SQL đổi khóa ngoại](migrations/UC-08-khoa-ngoai-ban-nhap.sql) bằng MySQL CLI hoặc Workbench. Cần quyền sửa bảng, tạo, gọi và xóa thủ tục. Tên `qtv_uc08_draft_owner_fk` dành riêng cho tệp này. Giữ kiểm tra khóa ngoại bật và kiểm tra lại bằng `SHOW CREATE TABLE ban_nhap_dat_hang;`.

Chỉ khi xóa thành công bản ghi người dùng thì MySQL mới xóa bản nháp của tài khoản đó. Khóa tài khoản không xóa bản nháp. Thời hạn 12 giờ vẫn áp dụng. Giữ nguyên các khóa bảo vệ đơn hàng và thanh toán.

Bản nháp hết hạn sau 12 giờ. API ngừng trả dữ liệu ngay khi hết hạn. Tác vụ dọn dữ liệu chạy mỗi 15 phút khi Backend hoạt động ngoài môi trường test. Không dùng thông tin cá nhân trong bản nháp để làm dữ liệu mẫu hoặc báo cáo.

### UC-08. Phân bổ quà theo điểm giao

Dừng Backend và sao lưu trước khi nâng cấp. Kiểm tra `SELECT DATABASE();`, hai bảng `diem_giao_hang`, `chi_tiet_don` và `SHOW TABLES LIKE 'phan_bo_giao_hang';`. Nếu đã có hai bảng cha và thiếu bảng phân bổ, chạy [SQL UC-08](migrations/UC-08-phan-bo-giao-hang.sql) một lần trước khi bật Backend mới. Kiểm tra `SHOW CREATE TABLE phan_bo_giao_hang;` có hai khóa ngoại, cặp điểm và dòng duy nhất, số lượng dương. Dùng MySQL 8.0.16 trở lên để thực thi CHECK. Rà soát đơn chờ thanh toán trước khi khởi động lại.

Script chỉ tạo bảng, không tự chia đơn cũ. Nếu cần quay lại Backend cũ, giữ bảng cùng dữ liệu đã ghi. Đơn tạo bằng phiên bản cũ sẽ thiếu phân bổ chi tiết.

### UC-09. Sổ địa chỉ

Trước khi chạy bản mới trên MySQL có dữ liệu, sao lưu và kiểm tra đúng database bằng `SELECT DATABASE();` và `SHOW TABLES LIKE 'dia_chi_giao_hang';`. Nếu đã có `nguoi_dung` và còn thiếu bảng địa chỉ, chạy [SQL tạo sổ địa chỉ](migrations/UC-09-so-dia-chi-giao-hang.sql) một lần. Đối chiếu bằng `SHOW CREATE TABLE dia_chi_giao_hang;`. Không sao chép người nhận từ đơn cũ.

Môi trường dev mặc định có thể tự tạo bảng qua Hibernate. Dùng SQL trước nếu cần đủ ràng buộc CHECK. Môi trường prod chỉ kiểm tra cấu trúc. Nếu quay về Backend cũ, giữ nguyên bảng để bảo toàn địa chỉ đã lưu.

Giới hạn mặc định là 20 cho cá nhân (`ADDRESS_PERSONAL_LIMIT`) và 100 cho doanh nghiệp (`ADDRESS_BUSINESS_LIMIT`). Nếu giảm giới hạn, các địa chỉ cũ vẫn còn. Chỉ cho thêm khi số lượng đã lưu thấp hơn giới hạn.

### UC-07 và UC-09. Ràng buộc địa chỉ và Premium

Với MySQL 8.0.16 trở lên, dừng Backend, sao lưu và kiểm tra `SELECT DATABASE();`. Chỉ dùng [SQL bổ sung ràng buộc](migrations/UC-07-kiem-tra-dia-chi-premium.sql) khi đã có đủ hai bảng. Đối chiếu `SHOW CREATE TABLE dia_chi_giao_hang;` và `SHOW CREATE TABLE giao_dich_premium;` với SQL UC-09 và UC-07. Nếu đã có đủ năm CHECK đang bật và `da_nhac` mặc định 0 thì bỏ qua.

Chạy cả tệp bằng MySQL CLI hoặc Workbench với quyền tạo, gọi và xóa thủ tục, cùng quyền sửa bảng. Tên thủ tục `qtv_uc07_uc09_add_checks` dành riêng cho tệp này. Tệp bỏ qua CHECK theo tên, nên cần đối chiếu biểu thức nếu từng chỉnh bảng thủ công.

Nếu có dữ liệu sai, thủ tục dừng trước khi đổi bảng. Truy vấn sau giúp xác định bản ghi cần đối chiếu với dữ liệu gốc. Không tự thay tọa độ, số tiền hoặc ngày thanh toán.

```sql
SELECT ma_dia_chi FROM dia_chi_giao_hang
WHERE mac_dinh = 0 OR vi_do NOT BETWEEN -90 AND 90 OR kinh_do NOT BETWEEN -180 AND 180;

SELECT ma_dang_ky FROM giao_dich_premium
WHERE so_tien <= 0 OR NOT (
    (thanh_toan_luc IS NULL AND bat_dau_luc IS NULL AND het_han_luc IS NULL)
    OR (thanh_toan_luc IS NOT NULL AND bat_dau_luc IS NOT NULL AND het_han_luc IS NOT NULL
        AND bat_dau_luc >= thanh_toan_luc AND het_han_luc > bat_dau_luc)
);
```

MySQL xác nhận riêng từng lệnh ALTER TABLE. Nếu gặp lỗi, kiểm tra lại hai bảng trước khi chạy lại tệp. Khi hoàn tất, kiểm tra ba CHECK cho địa chỉ, hai CHECK cho Premium và mặc định 0 của `da_nhac`.

### Dữ liệu chiết khấu UC-10

Tính riêng từng cặp mã đơn và mã hộp quà theo [UC-10](../docs/specs/02-usecase-srs.md). Cá nhân và doanh nghiệp dùng chung cấu hình của từng mã. Khi tạo qua API-39, mặc định giảm 5%, 10%, 15% từ 10, 30, 100 hộp. Quản trị viên có thể thay hoặc tắt các bậc. Nhập trực tiếp bằng SQL cần ghi riêng các bậc vào `chiet_khau_so_luong`. Mã chưa có bậc được giảm 0%. Không nhân số lượng theo số điểm giao. Khi tổng hợp doanh thu, chỉ trừ tiền giảm của đơn một lần.

Nếu gói thành viên còn hạn hoặc tiền hàng sau chiết khấu đạt 10.000.000đ thì miễn Premium cho cả hai loại tài khoản. Trường hợp còn lại tính 20.000đ mỗi hộp dùng Premium. Xét ngưỡng trước voucher và phí giao hàng. Khi tạo đơn mẫu mới, ghi `phan_bo_giao_hang` sau dòng đơn và điểm giao. Hai mã phải thuộc cùng đơn. Kiểm tra tổng `so_luong` theo từng dòng đơn và theo từng điểm giao, kể cả đơn chỉ có một người nhận.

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
