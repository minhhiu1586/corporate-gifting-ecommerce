# 03. Cơ sở dữ liệu và hợp đồng API

## 1. Nguồn đối chiếu

| Nội dung | Nguồn chính |
|---|---|
| Bảng, cột và quan hệ trong MySQL 8 | [ERD 25 bảng, 261 cột, 31 khóa ngoại](../diagrams/erd.drawio), [SQL liên kết PayOS](../../data/migrations/UC-14-checkout-url.sql), [SQL bổ sung Premium](../../data/migrations/UC-07-goi-premium.sql), [SQL phân bổ quà](../../data/migrations/UC-08-phan-bo-giao-hang.sql), [SQL đánh giá](../../data/migrations/UC-21-danh-gia-hop-qua.sql), [SQL ảnh](../../data/migrations/UC-21-anh-danh-gia.sql), [SQL nhóm người nhận](../../data/migrations/UC-22-doi-tuong-nhan-qua.sql) và [24 entity JPA](../../src/backend/src/main/java/vn/quatangviet/backend/model/entity/) |
| Lớp thực thể và lớp xử lý nghiệp vụ | [Class Diagram](../diagrams/class-diagram.drawio) |
| Luồng dữ liệu mức 0, mức 1 và các hệ thống tích hợp | [DFD](../diagrams/dfd.drawio) và [kiến trúc](../diagrams/architecture.drawio) |
| Đường dẫn, quyền, dữ liệu gửi nhận và trạng thái tích hợp | [Danh sách API](danh-sach-api.xlsx), trang Danh sách API |
| Phản hồi JSON và mã lỗi | [Quy ước kỹ thuật](../quy-uoc-ky-thuat.md) |

Hồ sơ doanh nghiệp dùng chung bảng `nguoi_dung` với tài khoản cá nhân. `TrangThaiDon` là enum. Trang “Lớp xử lý nghiệp vụ” mô tả thiết kế dự kiến và chưa phản ánh đầy đủ mã nguồn hiện tại.

## 2. Mô hình lưu trữ

| Nhóm | Bảng |
|---|---|
| Tài khoản và an toàn | `nguoi_dung`, `dia_chi_giao_hang`, `nhat_ky_an_toan` |
| Sản phẩm và chiến dịch | `danh_muc`, `hop_qua`, `hop_qua_doi_tuong`, `chiet_khau_so_luong`, `chien_dich_mua` |
| Đánh giá | `danh_gia_hop_qua`, `anh_danh_gia` |
| Thiệp và lời chúc | `mau_thiep`, `thiet_ke_ca_nhan`, `ma_qr_loi_chuc`, `luot_quet_qr` |
| Thành viên Premium | `giao_dich_premium` liên kết nhiều giao dịch với một `nguoi_dung`. Cờ `yeu_thich` nằm trên thiết kế của chủ tài khoản. |
| Giỏ hàng và giao dịch | `muc_gio_hang`, `ban_nhap_dat_hang`, `ma_giam_gia`, `don_hang`, `chi_tiet_don`, `diem_giao_hang`, `phan_bo_giao_hang`, `thanh_toan` |
| Nhắc lịch và đo lường | `su_kien_da_luu`, `nhat_ky_hanh_vi` |

Lọc sản phẩm theo dịp qua danh mục. Hộp quà không có khóa ngoại trực tiếp tới chiến dịch. Khi nâng cấp từ schema cũ, làm theo [hướng dẫn chuyển đổi UC-10](../../data/README.md). Không chạy lại SQL trên schema đã chuyển đổi.

## 3. Quy tắc tích hợp

Dùng tiền tố `/api/v1`. Excel có 76 mã API. Trên nhánh M6.3, backend đã triển khai 76 mã với 77 thao tác vì API-39 gồm cả POST và PATCH; trạng thái gồm 4 DONE và 72 BE_DONE. API-31 thuộc M5.3 của Kim Cương đã kiểm chứng backend, chờ tích hợp M5.2; xem [quy ước và minh chứng M5.3](05-event-tracking.md). API-34 đến API-36 đã có truy vấn MySQL và kiểm thử HTTP/JWT; giao diện ECharts chờ nghiệm thu tương tác, xem [hợp đồng Dashboard](06-bi-dashboard.md). Các thay đổi này chưa đồng nghĩa đã merge hoặc nghiệm thu chung. [Swagger UI](http://localhost:8080/swagger-ui.html) phản ánh phiên bản Backend đang chạy.

### Tra cứu và vận hành

| Mã | Thao tác sau tiền tố | Quyền và kết quả |
|---|---|---|
| API-57 | GET `/health` | Công khai. Trả `status`, `service` và `timestamp`. Chỉ xác nhận Backend phản hồi, chưa kiểm tra MySQL hay PayOS. |
| API-58 | GET `/designs` | Đăng nhập. Trả mảng thiết kế của tài khoản, xếp theo `ngayCapNhat` giảm dần. Đối chiếu `maThietKe` với API-53 để nhận biết mẫu yêu thích. |
| API-59 | GET `/uploads/files/{folder}/{filename}` | Công khai. Chỉ đọc ảnh PNG hoặc JPEG cũ trong `app.upload.local-dir`. Thư mục khác `logo`, `signature`, `preview` trả 400. Thiếu cấu hình hoặc tệp trả 404. Ảnh mới dùng URL từ API-12. |
| API-60 | POST `/admin/reminders/run` | ADMIN, không gửi body. Chạy cả hai tác vụ nhắc lịch và giỏ hàng bỏ quên. Trả số email đã gửi trong `eventEmailsSent` và `cartEmailsSent`. Có thể gửi email thật. |
| API-61 | GET `/admin/campaigns` | ADMIN. Trả mảng chiến dịch theo `maChienDich` giảm dần. Dùng API-06 để xác định chiến dịch đang bật. |

API-09, API-23 và API-38 trả danh sách ở `data.items`. Đọc `meta` cùng cấp với `data`, gồm `page`, `limit`, `total` và `totalPages`. API-38 trả thêm thông tin khách hàng cho quản trị viên gồm `khachHang` và `emailKhachHang`.

### Tài khoản và phân quyền

- API-01 tạo tài khoản và trả HTTP 201. Frontend kiểm tra xác nhận mật khẩu trước khi gửi. Sau khi tạo thành công, Frontend cần gọi API-02 để đăng nhập theo [UC-01](02-usecase-srs.md). Nếu bước đăng nhập lỗi, tài khoản vẫn đã được tạo.
- API-02 trả `data.accessToken`, `data.user` và đặt cookie `refreshToken`. API-03 nhận cookie để cấp Access Token mới. API-05 và API-42 yêu cầu Bearer Token.
- API-02 và API-03 trả HTTP 423 (`ACCOUNT_LOCKED`) với số phút còn chờ, làm tròn lên. Lần nhập sai thứ năm khóa 15 phút. Thử lại trong thời gian này không gia hạn khóa.
- API-04 xóa cookie. Frontend xóa Access Token đã lưu. Access Token đã cấp có thể còn hiệu lực đến khi hết hạn.
- API-42 kiểm tra RBAC trên Swagger. Chưa xác thực trả 401, khách hàng trả 403, quản trị viên nhận `data.status = ADMIN_OK`.

### Quyền truy cập giỏ hàng, đơn hàng và quản trị

- API-16 đến API-20, API-29, API-30 và API-37 cần đăng nhập. API-18 và API-19 trả 403 nếu dòng giỏ thuộc tài khoản khác, 404 nếu không tìm thấy dòng đó.
- API-24, API-25, API-26 và API-28 chỉ dành cho chủ đơn. Chưa đăng nhập trả 401, đơn thuộc tài khoản khác trả 403, không tìm thấy đơn trả 404. API-26 nhận `soDonHang` trong body. Ba API còn lại dùng số đơn trong đường dẫn.
- Các API dưới `/admin` yêu cầu quyền ADMIN. Chưa đăng nhập trả 401, đăng nhập bằng tài khoản khách trả 403.

### API-39. Chiết khấu của từng hộp quà

Quản trị viên gửi `chietKhauSoLuong` trong thông tin sản phẩm. Các mốc và cách tính nằm ở [UC-10](02-usecase-srs.md#uc-10-chiết-khấu-theo-số-lượng-và-miễn-premium).

| Giá trị gửi | POST `/api/v1/admin/products` | PATCH `/api/v1/admin/products/{id}` |
|---|---|---|
| Bỏ qua trường hoặc gửi `null` | Lưu ba bậc mặc định | Giữ cấu hình hiện tại |
| `[]` | Tạo sản phẩm không chiết khấu | Xóa các bậc của mã này |
| `[{"minQty":12,"percent":7.5}]` | Chỉ giảm 7,5% từ 12 hộp | Thay toàn bộ cấu hình bằng bậc này |

Khi tạo, cần gửi `maSku`, `tenHopQua`, `maDanhMuc`, `giaCoBan` và `tonKho`. Mỗi mốc số lượng chỉ xuất hiện một lần. Nếu trùng, API trả 400 với mã `INVALID_DISCOUNT_TIERS` và giữ cấu hình cũ. API-10 trả danh sách các bậc đang bật theo số lượng tăng dần cho sản phẩm đang bán.

### Dịch vụ bên ngoài

- API-12 trả HTTP 503 với mã `UPLOAD_UNAVAILABLE` khi chưa cấu hình Cloudinary. Ảnh mới chỉ lưu qua Cloudinary.
- API-26 trả HTTP 503 với mã `PAYMENT_UNAVAILABLE` nếu PayOS chưa được cấu hình, không phản hồi hoặc không trả đủ thông tin thanh toán. Frontend giữ đơn chờ thanh toán và cho phép thử lại khi còn hạn.
- API-27 trên `prod` chỉ nhận thông báo PayOS v2 có đối tượng `data`. Dữ liệu sai định dạng trả HTTP 400. Khi thiếu cấu hình PayOS ở `dev`, không xử lý giao dịch và trả HTTP 503.
- Khi Brevo chưa được cấu hình, tác vụ nhắc lịch giữ nguyên trạng thái chưa gửi.

### Thành viên Premium

API-53 đến API-56 dùng `/api/v1/premium`, chỉ dành cho `KHACH_HANG` và `DOANH_NGHIEP`. Backend lấy tài khoản từ phiên đăng nhập. Các mốc thời gian dùng giờ Việt Nam. Xem [quy tắc UC-07](02-usecase-srs.md#uc-07-cá-nhân-hóa-và-thành-viên-premium).

| API | Yêu cầu | Kết quả |
|---|---|---|
| API-53 | GET | 200. `conHieuLuc`, `hetHanLuc`, `giaGoi`, `soNgay`, `phiMoiHop`, `gioiHanYeuThich`, `maThietKeYeuThich`. Chưa từng mua thì hạn là null. |
| API-54 | POST `/checkout`, không gửi nội dung | 200. `maGiaoDich`, `soTien`, `checkoutUrl`, `qrCode`, `hanThanhToan`. Khi PayOS chưa sẵn sàng, trả 503. |
| API-55 | PUT `/favorites/{id}` | 200. Trả thông tin như API-53. Thêm lại cùng mã không chiếm thêm chỗ. Khi đầy trả 409 `FAVORITE_LIMIT_REACHED`. |
| API-56 | DELETE `/favorites/{id}` | 200. Trả thông tin như API-53, giữ thiết kế và QR. Cả hai thao tác trả 404 với thiết kế không thuộc tài khoản. |

API-11 trả giá lẻ. API-13 và danh sách thiết kế trả phí mỗi hộp theo quyền thành viên hiện tại. API-16, API-22 và API-50 xét thêm ngưỡng 10 triệu. API-24 dùng giá đã chốt trên đơn. Cờ Premium trong thiết kế và phí gốc được giữ khi thành viên tạo thiệp.

API-27 dùng PayOS v2 cho Premium. Mã thanh toán bằng 80.000.000.000.000 cộng `ma_dang_ky`. Phản hồi có `soDonHang` dạng `PREMIUM-<ma_dang_ky>` và `trangThai` là `pending` hoặc `paid`. Chỉ cập nhật giao dịch gói. Không tạo đơn quà, xuất kho, dùng voucher, kích hoạt QR lời chúc hay gửi hóa đơn quà.

### QR lời chúc

API-13 yêu cầu `maHopQua`, `maMauThiep` và `duLieuCanvas`. Có thể gửi `tenThietKe`, `urlLogo`, `urlChuKy`, `anhXemTruocUrl`, `dungGoiPremium`, `tenNguoiGui`, `tenNguoiNhan`, `loiChuc`, `duongDanVideo` và `nhacNenUrl`. Dùng `maQrDuyNhat` từ API-13 làm `{code}` khi gọi API-14. Trong kết quả của API-14, mã này nằm ở `data.maDuyNhat`.

API-13 chỉ tạo QR khi có lời chúc sau khi bỏ thẻ HTML hoặc có liên kết video HTTPS hợp lệ. Nếu thiếu cả hai, vẫn lưu thiết kế và tính phụ phí như thường lệ. Ba trường `maQrDuyNhat`, `urlQr` và `qrImageBase64` đều là `null`. Nếu nhập sai liên kết, API trả HTTP 400 tại `error.fields.duongDanVideo` trước khi lưu. Backend chỉ kiểm tra định dạng liên kết.

API-22 gắn mã gốc vào đơn đầu tiên. Khi đặt lại, Backend tạo một dòng mới trong `ma_qr_loi_chuc` cho mỗi thiết kế có mã và nội dung. Chỉ sao chép tên người gửi, người nhận, lời chúc, đường dẫn video và nhạc nền. Mã mới chưa kích hoạt và chưa có lượt quét. Nếu tạo đơn thất bại, giao dịch cũng hoàn tác việc cấp mã.

API-24 trả `data.items[].qrLoiChuc` theo đúng đơn và thiết kế. Trường này chứa `maQrDuyNhat`, `urlQr` và `qrImageBase64` (ảnh PNG dạng data URL), hoặc `null` nếu dòng hàng không có mã. Đây là QR lời chúc, tách biệt với VietQR thanh toán của API-26.

API-14 và API-15 dùng chung điều kiện. Mã phải có `da_kich_hoat = true` và thuộc đơn `paid`, `preparing`, `shipping` hoặc `delivered`. Không tự đặt hạn khi thanh toán. Nếu mã đã có `ngay_het_han`, chỉ cho mở trước thời điểm đó.

Mã không tồn tại hoặc không đủ điều kiện đều trả HTTP 404 với `NOT_FOUND` và “Thiệp này hiện chưa khả dụng”. API-14 không trả nội dung thiệp. API-15 không ghi lượt quét.

API-14 chỉ tải thiệp. API-15 đếm riêng từng cặp `ma_qr` và `ip_bam`. Mỗi lần gọi, Backend tính từ thời điểm hiện tại trở về trước, gồm cả lượt nghi ngờ. Lượt đã đủ 1 hoặc 5 phút nằm ngoài khoảng tương ứng.

| Lượt đã lưu trước yêu cầu mới | Phản hồi API-15 | Xử lý |
|---|---|---|
| Đủ 30 lượt trong 1 phút | 429, `RATE_LIMIT_EXCEEDED` | Không lưu thêm lượt quét hay cảnh báo. API-14 vẫn hoạt động. |
| Dưới 30 lượt trong 1 phút và có ít nhất 10 lượt trong 5 phút | 201, `recorded: true`, `nghiNgoSpam: true` | Lưu lượt quét và cảnh báo `SUSPICIOUS_QR_SCAN` trong cùng giao dịch. |
| Dưới 10 lượt trong 5 phút | 201, `recorded: true`, `nghiNgoSpam: false` | Lưu và tính vào lượt hợp lệ. |

API-15 dùng địa chỉ từ `getRemoteAddr()`. Khi triển khai sau proxy, cấu hình máy chủ chỉ nhận IP chuyển tiếp từ proxy tin cậy và kiểm tra hai máy khách có IP khác nhau. Tránh để mọi lượt quét dùng chung IP của proxy.

### Tra cứu đơn vị hành chính

Hai API công khai trả danh sách trong `data`, sắp xếp theo mã. Giữ mã ở dạng chuỗi để không mất số 0 đầu.

| API | Đường dẫn | Dữ liệu trả về |
| --- | --- | --- |
| API-43 | `GET /api/v1/locations/provinces` | `maTinh`, `tenTinh` cho từng tỉnh, thành phố |
| API-44 | `GET /api/v1/locations/provinces/{code}/wards` | `maPhuongXa`, `tenPhuongXa` cho từng phường, xã, đặc khu thuộc tỉnh |

API-44 nhận `code` là `maTinh` từ API-43. Mã không đủ hai chữ số như `1` trả 400 (`VALIDATION_ERROR`). Mã đúng định dạng nhưng không có trong danh mục như `99` trả 404 (`NOT_FOUND`). Cả hai trả lý do tại `error.fields.code`.

Nguồn là [danh mục của Cục Thống kê](https://danhmuchanhchinh.nso.gov.vn/) ngày 29/12/2026, gồm 34 tỉnh, thành phố và 3.321 đơn vị cấp xã. Backend đọc [provinces.json](../../src/backend/src/main/resources/data/provinces.json) và [wards.json](../../src/backend/src/main/resources/data/wards.json) khi khởi động.

Khi địa giới thay đổi, lấy [DanhMucPhuongXa](https://danhmuchanhchinh.nso.gov.vn/DMDVHC.asmx?op=DanhMucPhuongXa) theo ngày hiệu lực, để trống các bộ lọc địa phương. Lấy danh sách tỉnh theo `MaTinh`, nhóm cấp xã theo mã tỉnh và sắp xếp theo mã. Cập nhật cả hai tệp, đối chiếu số lượng với [bảng thống kê](https://danhmuchanhchinh.nso.gov.vn/Tinh_tk_new.aspx), cập nhật mốc kiểm thử trong `LocationServiceTest` rồi triển khai lại Backend.

### Sổ địa chỉ

API-45 đến API-49 dùng `/api/v1/addresses` và yêu cầu đăng nhập bằng tài khoản cá nhân hoặc doanh nghiệp. Backend lấy chủ sở hữu từ phiên đăng nhập. Địa chỉ không tồn tại hoặc thuộc người khác đều trả 404. Xem [hướng dẫn tích hợp](../ban-giao.md#sổ-địa-chỉ) và [SQL UC-09](../../data/migrations/UC-09-so-dia-chi-giao-hang.sql).

- Mỗi dòng `dia_chi_giao_hang` thuộc một `nguoi_dung`. Lưu mã tỉnh và mã cấp xã dưới dạng chuỗi. Tra tên theo danh mục của API-43 và API-44. Sai tỉnh hoặc cấp xã trả 400 tại `error.fields.maTinh` hoặc `error.fields.maPhuongXa`.
- Mỗi thao tác ghi khóa dòng tài khoản trong giao dịch trước khi đọc sổ. Khóa duy nhất trên `(ma_nguoi_dung, mac_dinh)` cho phép nhiều dòng NULL và tối đa một dòng có giá trị 1. API luôn trả `macDinh` dạng đúng hoặc sai. Khi xóa mặc định, chọn dòng còn lại có `ma_dia_chi` lớn nhất.
- Đạt giới hạn trả 409 (`ADDRESS_LIMIT_REACHED`). Khách vẫn có thể sửa địa chỉ, đặt hàng hoặc giao đến nơi khác mà không lưu.
- `diem_giao_hang` giữ thông tin lúc đặt và không tham chiếu đến sổ địa chỉ. Số hộp, phí và mã vận đơn thuộc đơn hàng.

### Bản nháp đặt hàng

API-50 đến API-52 dùng `/api/v1/checkout/draft`. Chỉ tài khoản cá nhân và doanh nghiệp được truy cập. Backend xác định chủ sở hữu từ thông tin đăng nhập. Không nhận mã người dùng trong yêu cầu.

| API | Yêu cầu | Kết quả |
|---|---|---|
| API-50 | GET | 200. `data.coBanNhap` là false khi chưa lưu hoặc đã hết hạn. Nếu còn hạn, trả thêm nội dung, thời điểm, phiên bản và `kiemTra` |
| API-51 | PUT với `duLieu` và `phienBan` khi sửa | 200. Trả bản nháp đã lưu cùng `phienBan`, `ngayCapNhat`, `hetHanLuc`. Tạo lần đầu cần giỏ có hàng |
| API-52 | DELETE với tham số `phienBan` | 200. Xóa bản nháp của tài khoản hiện tại, giữ giỏ. Nếu không còn bản nháp, vẫn trả 200 |

Mỗi dòng `ban_nhap_dat_hang` lấy `ma_nguoi_dung` làm khóa chính và khóa ngoại. Cột JSON chứa các trường biểu mẫu và thông tin giỏ do Backend ghi khi lưu (mã dòng, số lượng, đơn giá). Dùng giá hiện tại khi tính tiền. Giới hạn kỹ thuật là 1.000 điểm giao mỗi bản nháp, tách biệt với giới hạn sổ địa chỉ.

Khi ghi, khóa tài khoản theo cùng thứ tự với API-22, sau đó kiểm tra phiên bản. Mỗi lần thay đổi sinh mã mới. Trả 409 (`DRAFT_CONFLICT`) nếu ghi đè sai phiên bản, kể cả gửi bản cũ sau khi hết hạn hoặc tạo đơn. Khi đặt hàng, API-22 vẫn kiểm tra toàn bộ yêu cầu và xóa nháp trong cùng giao dịch. Không dùng bản nháp để tự tạo đơn.

Xem [ví dụ tích hợp](../ban-giao.md#bản-nháp-đặt-hàng) và [hướng dẫn MySQL](../../data/README.md#uc-08-bản-nháp-đặt-hàng).

### Giỏ hàng, đặt hàng và thanh toán

- API-10 trả các bậc `chietKhauSoLuong` của một mã hộp quà. Chọn ngưỡng đang bật lớn nhất không vượt quá tổng số hộp cùng mã trong đơn. Không có bậc phù hợp thì giảm 0%.
- API-16 trả tổng tiền giảm trong `giamTheoSoLuong`. Tính theo [UC-10](02-usecase-srs.md). Khi tạo đơn qua API-22, Backend cần tính lại giá và lưu tỷ lệ của từng dòng vào `chi_tiet_don.phan_tram_giam`, tổng tiền giảm vào `don_hang.giam_theo_so_luong`. Đơn cũ dùng số tiền đã lưu.
- API-16 và API-24 trả `thanhTien` từng dòng đã trừ chiết khấu và cộng phụ phí thực thu. Khi miễn Premium, `phuPhiPremium` của từng dòng bằng 0. Với cùng mã quà, Backend tính phần giảm mỗi dòng bằng chênh lệch tiền giảm lũy kế đã làm tròn theo thứ tự `maMucGioHang` tăng dần. Giao diện dùng trực tiếp `thanhTien`. Tổng các dòng ở API-16 bằng `tongTamTinhThanhToan` trước voucher và phí giao hàng.
- API-26 chỉ gửi số tiền nguyên đồng lớn hơn 0 sang PayOS. Đơn có số tiền lẻ dưới một đồng hoặc tổng tiền không dương trả HTTP 400 (`ORDER_NOT_PAYABLE`). Giữ nguyên số tiền đã lưu trên đơn cũ.
- API-20 tính phí theo tổng `soHopGiao` từng điểm. API-22 lưu tổng này ở `diem_giao_hang` và số lượng mỗi dòng ở `phan_bo_giao_hang`. Hai khóa ngoại trỏ tới `diem_giao_hang` và `chi_tiet_don`. Cặp khóa phải duy nhất, số lượng phải dương. Backend kiểm tra hai bản ghi thuộc cùng đơn và ghi trong cùng giao dịch.
- API-22 nhận `{shipments, maVoucher?, xuatHoaDonVat?, tenCongTyVat?, maSoThueVat?, nguonUtm?}`. Mỗi `shipments[].phanBo` là danh sách `{maMucGioHang, soLuong}` dùng số nguyên dương. Khi có nhiều dòng giỏ và nhiều điểm giao, mỗi điểm phải có danh sách. Nếu chỉ có một dòng giỏ hoặc một điểm giao, Backend tự chia khi thiếu danh sách, nhận `null` hoặc `[]`. Danh sách đã nhập luôn được kiểm tra.
- Sai tổng cả giỏ trả số hộp thiếu hoặc thừa tại `error.message` với HTTP 400 `SHIPMENT_QTY_MISMATCH`. Khi tổng đúng nhưng chia sai, trả HTTP 400 `INVALID_SHIPMENT_ALLOCATION` với vị trí ở `error.fields`. Sai kiểu hoặc số lượng không dương trả `VALIDATION_ERROR`. Kiểm tra trước khi trừ kho hoặc ghi nhận voucher.
- API-51 nhận cùng cấu trúc tại `duLieu.shipments[].phanBo`. Có thể lưu khi chưa chia đủ. API-50 giữ dữ liệu, trả `kiemTra.canPhanBoLai = true` và `kiemTra.phiGiaoHang = null` nếu cách chia không còn khớp giỏ.
- API-24 trả `data.shipments[].phanBo` gồm `{maDongDon, soLuong}`. Ghép với `data.items[].maDongDon` để xem quà, thiết kế và QR. Đơn cũ chưa có phân bổ trả `[]` và giữ nguyên tổng mỗi điểm. Xem [ví dụ tích hợp](../ban-giao.md#chia-quà-theo-điểm-giao).
- API-20 và API-22 nhận `shipments` có ít nhất một điểm giao. Mỗi dòng cần `tinhThanh`, `viDo`, `kinhDo` và `soHopGiao` là số nguyên dương. Gửi số như `3`, tránh chuỗi `"3"` và số thập phân. Các dòng cùng địa chỉ vẫn tính phí riêng.
- API-22 yêu cầu thêm `tenNguoiNhan`, `sdtNguoiNhan` và `diaChiChiTiet` theo [UC-08](02-usecase-srs.md#uc-08-giao-nhiều-địa-chỉ). Backend bỏ khoảng trắng trong số điện thoại trước khi kiểm tra và lưu.
- Khi dữ liệu điểm giao sai, hai API trả HTTP 400 (`VALIDATION_ERROR`). Frontend đọc `error.fields` theo chỉ số từ 0. Ví dụ `shipments[1]` là điểm giao thứ hai bị bỏ trống, `shipments[1].sdtNguoiNhan` là lỗi số điện thoại tại điểm đó. Giữ lại các ô khách đã nhập đúng.
- API-20 không đối chiếu số hộp với giỏ. Khi đặt hàng, API-22 kiểm tra lại toàn bộ cách chia và tính lại phí.
- API-21 nhận `{"maCode":"TET"}`. Backend tự đọc giỏ của tài khoản đang đăng nhập và bỏ qua `tamTinh` nếu ứng dụng cũ vẫn gửi. Giỏ trống trả HTTP 400 (`CART_EMPTY`).
- API-21, bản nháp API-50 và API-22 cùng xét mã theo `tamTinh - giamTheoSoLuong` của giỏ hiện tại, theo [UC-11](02-usecase-srs.md#uc-11-áp-dụng-mã-giảm-giá). API-22 nhận `maVoucher` và kiểm tra lại trước khi ghi nhận lượt dùng. Mã không hợp lệ trả HTTP 400 (`INVALID_VOUCHER`) với lý do tại `error.message` và `error.fields.maCode` (API-21) hoặc `error.fields.maVoucher` (API-22). API-50 vẫn trả bản nháp và lý do tại `kiemTra.voucher.thongBao`.
- Khi xuất hóa đơn, API-22 trả lỗi tại `tenCongTyVat` và `maSoThueVat`. Mã số thuế dùng quy tắc đăng ký. Dãy 13 chữ số được lưu với dấu gạch nối trước ba số cuối.
- Khi có `maThietKe`, API-17 và API-22 kiểm tra chủ sở hữu, hộp quà và quyền cá nhân hóa. Thiết kế không tồn tại hoặc thuộc tài khoản khác trả 404 (`NOT_FOUND`). Thiết kế sai hộp trả 400 (`DESIGN_PRODUCT_MISMATCH`). Hộp đã tắt cá nhân hóa trả 400 (`PRODUCT_NOT_CUSTOMIZABLE`) và vẫn cho mua không kèm thiết kế.
- API-17 cộng số lượng mới với tất cả các dòng cùng mã hộp quà, kể cả khi khác thiệp. API-18 thay số lượng của dòng đang sửa, giữ nguyên các dòng khác. Ví dụ kho còn 10 hộp, thiệp A đã có 7 hộp thì thiệp B được chọn tối đa 3 hộp.
- Thêm vào giỏ chưa giữ hàng. API-22 chỉ trừ kho khi hộp quà còn bán và đủ số lượng. Nếu voucher hết lượt, không trừ kho.
- API-17, API-18 và API-22 trả HTTP 409 khi không đủ hàng (`OUT_OF_STOCK`) hoặc hộp quà đã ngừng bán (`PRODUCT_UNAVAILABLE`). Giỏ hàng giữ nguyên. Frontend hiển thị `error.message`, giữ thông tin khách đã nhập và cho phép sửa số lượng hoặc xóa sản phẩm. Không tách số lượng từ nội dung thông báo.
- API-22 bắt buộc có `tongThanhToanDaXem` ở cấp ngoài cùng. Gửi số VND không âm mà khách vừa xác nhận, đã tính chiết khấu, Premium, voucher và phí giao hàng. Thiếu hoặc không hợp lệ trả 400 `VALIDATION_ERROR`. Backend tự tính tổng và trả 409 `ORDER_TOTAL_CHANGED` nếu lệch, kể cả chỉ 1đ. Giữ giỏ, bản nháp, tồn kho và lượt voucher. Tính lại bằng API-16, API-20 và API-21 nếu dùng mã, chờ khách xác nhận trước khi gửi lại.
- Với cùng một tài khoản, thao tác sửa giỏ và đặt hàng được xử lý lần lượt. Chỉ xóa các dòng đã đặt. Khi giỏ đã trống, yêu cầu đặt lần nữa trả HTTP 400 (`CART_EMPTY`). Nếu mất kết nối lúc đặt, kiểm tra lịch sử đơn qua `GET /api/v1/orders` trước khi gửi lại.
- API-26 chỉ cho tạo QR khi đơn còn chờ và chưa đủ 15 phút từ `ngayTao`. Quá hạn trả HTTP 400 với mã `ORDER_NOT_PAYABLE`. Frontend dùng `ngayTao` từ API-24 để đếm ngược theo múi giờ Backend. Khi hết giờ, tải lại đơn để biết trạng thái thực tế. Nếu đơn vẫn chờ, hiển thị đang xác minh thanh toán.
- Tác vụ hủy đơn gọi PayOS cho từng giao dịch đã lưu. Chỉ chấp nhận phản hồi hợp lệ, khớp mã và tiền, trạng thái `EXPIRED` hoặc `CANCELLED`, số đã thu bằng 0 và không có giao dịch chuyển tiền. Khi chưa đủ căn cứ, thử lại ở lượt sau. Nếu thiếu webhook khi đơn quá hạn, Backend ghi nhận PAID qua luồng thanh toán hiện có khi chữ ký, mã, tiền và các giao dịch khớp, không còn dư nợ. Nếu chưa đủ bằng chứng thì giữ đơn chờ đối soát.
- API-24 giữ thông tin đơn đã hủy. Khi khách chọn Đặt lại, Frontend đọc `items` và dùng `POST /api/v1/cart/items` với `maHopQua`, `maThietKe`, `soLuong` sau khi xác nhận. Thông báo riêng dòng không thêm được, không tự áp dụng voucher cũ.
- API-26 tạo giao dịch PayOS. API-27 kiểm tra chữ ký, mã giao dịch và số tiền của cả giao dịch lẫn đơn. Mã phải khớp bản ghi đã tạo. Với thông báo thử nghiệm, số đơn cũng phải khớp. Gửi lại thông báo thành công cho cùng mã không tạo thêm hóa đơn, lượt kích hoạt QR hay cảnh báo.
- Đơn hàng dùng chữ hoa trong Java và MySQL, chữ thường trong JSON. Chỉ đơn `pending` được chuyển sang `paid` khi nhận tiền. Sau khi lưu thành công mới gửi email hóa đơn. API-28 lấy chứng từ của giao dịch đã trả tiền.
- API-25 và API-27 cùng khóa đơn trước khi đổi trạng thái. Nếu khách hủy sau khi trả tiền hoặc tiền đến sau khi hủy, đơn vẫn là `cancelled`. Kho và lượt voucher chỉ được hoàn lúc hủy. Thông báo đến muộn không kích hoạt QR và không gửi hóa đơn.
- API-25 trả HTTP 400 (`ORDER_CANCEL_LOCKED`) khi đơn đang chuẩn bị, đang giao, đã giao hoặc đã hủy. API-26 dùng `ORDER_NOT_PAYABLE` cho đơn đã trả tiền, hết hạn hoặc đã hủy. Xem API-24 để cập nhật trạng thái thay vì suy đoán từ câu thông báo.
- API-28 trả PDF khi thành công. Đơn chờ thanh toán hoặc đã hủy trả HTTP 400 (`INVOICE_NOT_AVAILABLE`) dưới dạng JSON.
- Khi cần hoàn tiền, API-24 trả `thanhToan.trangThai` là `REFUND_PENDING` cho đơn đã hủy. Giao dịch giữ số tiền và thời điểm ghi nhận. Quản trị viên đối chiếu cảnh báo `PAYMENT_REFUND_REQUIRED` mức `HIGH` theo mã đơn và mã giao dịch trước khi hoàn thủ công. Trạng thái này chưa xác nhận đã hoàn tiền.
- Nếu hai mã giao dịch khác nhau của cùng đơn đều nhận tiền, giữ nguyên giao dịch đã thanh toán cho đơn. Đánh dấu khoản thu thêm để hoàn riêng. Không cộng khoản này vào doanh thu. Sai số tiền ghi `PAYMENT_AMOUNT_MISMATCH`, sai chữ ký ghi `INVALID_PAYMENT_SIGNATURE`.

## UC-21. Đánh giá hộp quà

Dùng tiền tố `/api/v1`. Bảng `danh_gia_hop_qua` có khóa duy nhất gồm `ma_don_hang` và `ma_hop_qua`. Hai cột tham chiếu đơn và hộp quà. Xác định chủ đánh giá qua đơn hàng.

| API | Phương thức và đường dẫn | Quyền và dữ liệu |
| --- | --- | --- |
| 62 | GET `/products/{slug}/reviews` | Công khai với sản phẩm đang bán. Trả `items` kiểu ReviewItem[], `diemTrungBinh` một chữ số thập phân hoặc null khi chưa có lượt, `soDanhGia` và `soDanhGiaThap` (1 hoặc 2 sao) trên toàn bộ đánh giá hiện. |
| 63 | GET `/orders/{code}/reviews` | Chủ đơn. Trả mảng ManagedReview kể cả đánh giá bị ẩn. |
| 64 | POST `/orders/{code}/reviews/{productId}` | Chủ đơn đã giao. Nhận `{soSao, nhanXet?}`, trả 201 và ManagedReview. |
| 65 | PUT `/orders/{code}/reviews/{productId}` | Chủ đơn thay điểm và nhận xét, bỏ nhận xét để xóa nội dung cũ. Trả ManagedReview. |
| 66 | GET `/admin/reviews` | Quản trị viên lọc theo `biAn` nếu cần. Trả mảng ManagedReview. |
| 67 | PATCH `/admin/reviews/{id}/visibility` | Quản trị viên gửi `{biAn, lyDo}`, lý do bắt buộc, tối đa 300 ký tự. Trả ManagedReview. |

ReviewItem gồm `maDanhGia, maHopQua, soSao, nhanXet, ngayTao, ngayCapNhat, anh`. ManagedReview gồm `danhGia` kiểu ReviewItem, `biAn` và `lyDoKiemDuyet`. API-62 và 66 dùng `page` từ 1, `limit` mặc định 12, tối đa 50 và trả `meta`. Dùng `soDonHang` cho code, `maHopQua` cho productId và `maDanhGia` cho id.

Điểm là số nguyên 1 đến 5, nhận xét tối đa 1.000 ký tự. API-64 trả 400 nếu quà ngoài đơn, 409 nếu chưa giao hoặc đã đánh giá. Khi gặp REVIEW_DUPLICATE, tải lại API-63 để mở bản đã lưu.

### Ảnh đánh giá

API-62 đến 67 bổ sung `anh` trong ReviewItem. Mỗi phần tử có `maAnh` và `url`. Không có ảnh thì trả mảng rỗng. Đường dẫn chung là `/api/v1/orders/{code}/reviews/{productId}/photos`. Chỉ chủ đơn đã giao và đã đánh giá được thao tác.

| API | Thao tác | Kết quả |
| --- | --- | --- |
| 68 | POST vào đường dẫn chung | 201 và `{maAnh, url}` |
| 69 | PUT thêm `/{photoId}` | 200 và `{maAnh, url}` mới. Dùng mã mới cho lần sửa sau. |
| 70 | DELETE thêm `/{photoId}` | 200 và `data: true` |

POST và PUT dùng multipart/form-data với một trường `file` PNG hoặc JPEG, tối đa 5 MiB và 25 triệu điểm ảnh. Mỗi đánh giá có tối đa 5 ảnh. Trả 400 khi tệp sai, 403 khi sai chủ đơn, 404 khi thiếu đánh giá hoặc ảnh, 409 khi đủ ảnh hoặc chưa giao. Nếu tải thất bại, giữ nhận xét và ảnh cũ.

[Bảng ảnh](../../data/migrations/UC-21-anh-danh-gia.sql) liên kết với đánh giá qua ma_danh_gia. Chỉ hiển thị dòng có xoa_luc bằng NULL. Ảnh đang tải có hạn 30 phút. Ảnh bị thay hoặc gỡ được đánh dấu để xóa ngay ở lần quét tiếp theo. Tác vụ quét tối đa 50 ảnh mỗi 5 phút, giữ bản ghi để thử lại nếu Cloudinary lỗi. URL Cloudinary là công khai, việc ẩn đánh giá chỉ loại nó khỏi danh sách công khai của website.

## UC-22. Gợi ý hộp quà

API-71 công khai, nhận Bearer nếu khách đã đăng nhập. Ví dụ cho tổng ngân sách 10 triệu đồng mua 50 hộp có logo.

```http
GET /api/v1/products/recommendations?soLuong=50&nganSach=10000000&canLogo=true
```

- Bắt buộc `soLuong` và `nganSach` là số nguyên dương, ngân sách tính bằng VND cho tất cả hộp. Sai hoặc thiếu trả 400. `dipLe` tùy chọn, tối đa 50 ký tự, so khớp tên dịp của danh mục như API-09. `canLogo` mặc định false.
- Lọc danh mục đang bật và quà ACTIVE đủ tồn. Logo yêu cầu hỗ trợ cá nhân hóa. Lấy bậc chiết khấu đang bật có ngưỡng cao nhất không vượt số lượng. Tính phụ phí thiết kế số 20.000 đồng mỗi hộp nếu cần logo, miễn khi có gói còn hạn hoặc tiền hàng sau chiết khấu từ 10 triệu đồng. Không cộng giỏ hiện có.
- Trả 200 với `data` là mảng tối đa 3 phần tử, rỗng nếu không khớp. Xếp giảm dần theo số hộp thuộc đơn delivered từ trước đến nay, điểm trung bình chưa làm tròn và số đánh giá hiện. Quà chưa có điểm đứng sau quà có điểm khi cùng số hộp. Nếu vẫn bằng nhau, lấy mã quà tăng dần.
- Mỗi phần tử gồm `maHopQua, tenHopQua, duongDanSlug, anhDaiDienUrl, soLuong, donGia, phanTramGiam, giamTheoSoLuong, tongPhuPhiPremium, tongDuKien, diemTrungBinh, soDanhGia, lyDo`. Điểm trả null nếu chưa có đánh giá. Tổng dự kiến bằng đơn giá nhân số hộp, trừ giảm số lượng và cộng phụ phí. Chưa áp dụng voucher, phí giao hoặc in đặc biệt.
- Trước khi triển khai trên dữ liệu cũ, kiểm tra `SELECT ma_hop_qua FROM hop_qua WHERE duong_dan_slug = 'recommendations'`. Nếu có, đổi đường dẫn sản phẩm và cập nhật liên kết trước khi bật API-71. API quản trị từ chối tạo hoặc đổi sang tên này.

### Danh sách khám phá sản phẩm

Bốn API GET dưới `/api/v1` trả 200 với `data.items` gồm tối đa 8 ProductSummaryResponse như API-09, không phân trang. Chỉ lấy quà ACTIVE còn hàng thuộc danh mục đang bật. Không có kết quả thì trả mảng rỗng.

| Mã | Đường dẫn | Cách chọn |
| --- | --- | --- |
| API-72 | `/products/{slug}/similar` | Cùng danh mục, bỏ quà gốc, ưu tiên chênh lệch giá cơ bản nhỏ nhất rồi mã tăng dần. Trả 404 khi quà gốc không tồn tại, ngừng bán hoặc danh mục tắt. Quà gốc hết hàng vẫn xem được lựa chọn thay thế. |
| API-73 | `/products/recommendations/best-sellers` | Tổng số hộp đã giao từ trước đến nay, chỉ lấy quà có đơn delivered. Khi bằng nhau ưu tiên quà mới, rồi mã lớn hơn. |
| API-74 | `/me/recommendations` | Gộp tối đa 8 danh mục theo ngày đặt gần nhất của đơn đã giao với danh mục từ API-75. Ưu tiên quà trong nhóm này ngoài danh sách vừa xem, xếp theo số hộp đã giao. Bổ sung từ toàn cửa hàng nếu thiếu, có thể gồm quà đã xem hoặc chưa bán. |
| API-75 | `/me/recently-viewed` | Mỗi quà xuất hiện một lần, theo lượt product_view gần nhất trong 30 ngày, cùng thời điểm thì mã lớn hơn đứng trước. Không ghép lượt ẩn danh theo IP hay phiên. |

API-72 và 73 công khai. API-74 và 75 lấy chủ tài khoản từ Bearer, trả 401 nếu chưa xác thực và 403 nếu sai vai trò hoặc tài khoản bị khóa. Phản hồi riêng dùng Cache-Control no-store. Cửa sổ 30 ngày chỉ giới hạn truy vấn, không thay đổi việc lưu nhật ký.

### Nhóm người nhận quà

Các mã hỗ trợ gồm `NHAN_VIEN` (nhân viên), `DOI_TAC` (đối tác), `KHACH_HANG` (khách hàng), `CAP_TREN` (cấp trên), `GIA_DINH` (gia đình), `BAN_BE` (bạn bè), `NGUOI_YEU` (người yêu) và `THAY_CO` (thầy cô).

- API-39 nhận `"doiTuongNhan": ["DOI_TAC", "CAP_TREN"]`. Nếu bỏ qua trường doiTuongNhan hoặc gửi null, POST tạo hộp quà chưa phân nhóm, còn PATCH giữ nguyên các nhóm hiện có.
- Khi cập nhật bằng PATCH, mảng mới thay thế toàn bộ danh sách nhóm người nhận. Gửi mảng rỗng để bỏ tất cả các nhóm của hộp quà. API trả 400 nếu mảng có mã không hợp lệ, mã trùng, chuỗi rỗng hoặc phần tử null.
- API-10 và API-39 trả `data.doiTuongNhan` dưới dạng danh sách mã nhóm người nhận. Hộp quà chưa phân nhóm có danh sách rỗng. Mỗi cặp mã hộp quà và mã nhóm chỉ xuất hiện một lần trong bảng hop_qua_doi_tuong. Backend dùng ElementCollection để ánh xạ danh sách này mà không cần tạo lớp thực thể riêng.
- API-71 nhận một tham số tùy chọn, ví dụ `GET /api/v1/products/recommendations?soLuong=50&nganSach=10000000&doiTuongNhan=DOI_TAC`. Trong ví dụ này, API chỉ trả về quà dành cho đối tác đáp ứng cả yêu cầu về số lượng và ngân sách. Nếu mã nhóm không hợp lệ hoặc là chuỗi rỗng, API trả 400. Nếu không tìm thấy quà phù hợp, API trả 200 với mảng rỗng. Bỏ tham số doiTuongNhan để xem cả quà chưa phân nhóm.


## API-76

`POST /api/v1/chatbot` cho khách hoặc người dùng có Bearer. Gửi JSON, không đưa câu hỏi vào URL.

```json
{"cauHoi":"Tư vấn 50 hộp quà cho đối tác, có logo"}
```

Gửi lượt sau với `cauHoi` là “Tổng 10 triệu” và `maPhien` lấy từ lượt trước. Câu hỏi tối đa 500 ký tự với khách và 1.000 khi đăng nhập. Chỉ câu hiện tại qua bộ lọc được gửi ra ngoài. Backend ghép tiêu chí tại chỗ, ưu tiên giá trị mới, kể cả canLogo=false. Bỏ maPhien để bắt đầu lại.

| Trường trong data | Ý nghĩa |
|---|---|
| maPhien | UUID hoặc null. Mỗi lượt GIFT cấp mã mới, lưu tiêu chí 30 phút theo tài khoản hoặc IP khách. |
| tieuChi | intent và các trường tùy chọn soLuong, nganSach (tổng VND), canLogo, dipLe, doiTuongNhan theo API-71. |
| traLoi | Câu trả lời do Backend chọn. Thiếu số lượng hoặc ngân sách thì hỏi lại. |
| goiY | Tối đa 3 GiftRecommendation như API-71. Mảng rỗng nếu chưa tìm hoặc không có quà phù hợp. |

GIFT tìm quà. DESIGN, SHIPPING, PAYMENT và ORDER_GUIDE trả hướng dẫn cố định. OUT_OF_SCOPE từ chối. UNAVAILABLE chuyển sang bộ lọc. Các trường hợp này dùng HTTP 200 và Cache-Control no-store. Không tạo đơn, giữ kho, tra đơn riêng hoặc tự suy ra giá từ AI.

HTTP 400 khi câu hỏi trống, quá dài, phiên sai chủ hoặc hết hạn. HTTP 429 khi hết lượt. Cửa sổ trượt 1 phút và 24 giờ lần lượt là 5 và 20 cho khách theo IP, 10 và 50 mỗi tài khoản, 20 và 100 cho tổng mỗi IP, 30 và AI_DAILY_LIMIT cho cả tiến trình. Tính cả câu bị từ chối sau khi qua bước kiểm tra hạn mức. Thời gian chờ kết nối 2 giây, đọc 12 giây, tối đa 500 token đầu ra.

Bước 14.7.7 giữ nguyên cấu trúc API-76. Sau kiểm tra nội dung, Backend tự xử lý một số câu về hủy đơn, hóa đơn, giao hàng, thanh toán và đặt hàng. Chỉ gửi câu chưa xử lý được và còn hạn mức AI_PROVIDER_DAILY_LIMIT. Khi hết hạn mức này, trả UNAVAILABLE cho câu cần AI. Câu thường gặp vẫn chịu hạn mức chung của API.

## Quy tắc bán hàng ngày 31/12/2026

API-39 nhận giaCoBan và giaNiemYet theo đồng nguyên từ 1 đến 9.999.999.999 khi có giá trị. Giá lẻ hoặc vượt giới hạn trả 400 theo trường. Quà thuộc danh mục đã tắt hoặc có giá bán cũ không hợp lệ sẽ bị ẩn trên danh mục, chiến dịch, gợi ý và chi tiết. Quản trị viên cần kiểm tra giá cũ trước khi mở bán lại. Không tự sửa dữ liệu hay đơn đã tạo.

Nếu danh mục ngừng hoạt động sau khi khách thêm quà, giỏ vẫn giữ dòng để khách xóa. Backend chặn thêm, đổi số lượng và đặt hàng, không trừ tồn. Chiết khấu được tính trên tiền gốc của tổng số hộp cùng mã, làm tròn nửa đồng lên, giới hạn sao cho còn ít nhất 1 đồng mỗi hộp tính theo nhóm. Xét miễn Premium trên tiền hàng sau chiết khấu, trước voucher, phí giao và phụ phí. Quyền lợi gói còn hạn được xét riêng.
