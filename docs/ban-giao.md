# Bảng bàn giao và nghiệm thu giữa các module

## Bản tích hợp ngày 02/01/2027

API-77 là danh sách đánh giá toàn cửa hàng. API-78 kiểm tra trạng thái PayOS. Sau khi gọi API-78, tải lại đơn bằng API-24 để phân biệt đã trả tiền với đã hủy.

- Đơn hàng dùng `emailHoaDon` cho hóa đơn và `shipments[].emailNhanThiep` cho từng điểm giao. Kiểm tra cả khi tải lại bản nháp.
- Nút kiểm tra thanh toán gọi `/api/v1/payments/payos/check`. Mở trang PayOS thành công chưa chứng minh đã nhận tiền.
- `GET /api/v1/reviews` hỗ trợ `page`, `limit` và `stars`. Đối chiếu tổng số nhận xét với thống kê theo sao trước khi lọc.
- Azure có 74 hộp quà và 474 nhận xét tại lần đối chiếu. Bộ M1.3 có 70 sản phẩm riêng. Báo cáo mặc định hiển thị năm 2026 với 450 đơn mô phỏng. PayOS có thể thu tiền thật.


| Mốc | Chiều bàn giao | Điều kiện nghiệm thu |
| --- | :---: | --- |
| BG-01: Khóa đặc tả Module 0 | Cả nhóm | Hoàn thiện `01-overview-brd-stories.md`, `danh-sach-yeu-cau.xlsx`, `use-case-diagram.drawio`, sau đó chốt `03-erd-api-spec.md`, ERD và Class Diagram. |
| BG-02: Schema MySQL và Auth | SV1 sang SV2, SV3 | Chạy `docker compose up -d mysql` và khởi chạy Spring Boot JPA không lỗi; các API đăng ký, đăng nhập, phân quyền RBAC trả đúng cấu trúc JSON. |
| BG-03: Bộ dữ liệu Seed | SV3 sang SV1, SV2 | Lệnh seed tạo đủ 60 đến 80 sản phẩm, 35 mẫu thiệp, trên 400 đơn hàng (12 tháng có đỉnh mùa vụ), trên 4.000 sự kiện trong `nhat_ky_hanh_vi` và có dữ liệu `luot_quet_qr`; có bảng thống kê mô tả tại `data/README.md`. |
| BG-04: Storefront, Seasonal Theme và SEO | SV2, SV1 sang cả nhóm | Chuyển được ít nhất 3 dịp lễ từ trang Admin; kiểm tra `sitemap.xml`, `robots.txt`, JSON-LD, điểm Lighthouse SEO >= 90 và giao diện mobile hiển thị bình thường. |
| BG-05: Canvas Studio và QR lời chúc | SV2, SV1 sang cả nhóm | Tạo được thiệp có chữ, logo, sticker, chữ ký điện tử và mã QR. Sau thanh toán, quét mã trên điện thoại mở đúng `/greeting/[code]`. Thiệp chưa kích hoạt hoặc đã hủy không hiện nội dung và không ghi lượt quét. |
| BG-06: Đặt nhiều địa chỉ, Sandbox và PDF | SV1, SV2 sang cả nhóm | Đặt một dòng hàng giao từ hai địa chỉ trở lên, kiểm tra chiết khấu theo mã và ngưỡng miễn Premium trước voucher, hiển thị bản đồ tính ship, thanh toán PayOS Sandbox xác thực chữ ký thành công và tải được hóa đơn PDF có mã xác thực. |
| BG-07: Tiếp thị số và BI Dashboard | SV2, SV3 sang cả nhóm | Truy cập link có UTM, đặt hàng và kiểm tra log cập nhật trên Dashboard; Dashboard có từ 5 biểu đồ trở lên hỗ trợ lọc động, lọc chéo hoặc xem chi tiết, hiển thị KPI TMĐT và khu vực giám sát an toàn vận hành. |
| BG-08: Deploy, minh chứng và báo cáo | Cả nhóm | Deploy HTTPS chạy ổn định; lưu đủ minh chứng trong `results/` (Lighthouse, bảo mật, độ trễ, video demo HD); hoàn thành báo cáo Word 8 chương (tối thiểu 40 trang) khớp bảng `docs/doi-chieu-yeu-cau.md`. |

## Tích hợp các API đã bổ sung vào Excel

Các mã API-57 đến API-61 ghi nhận đường dẫn đã có trong Backend. Nhóm giữ nguyên đường dẫn, tên trường và mã API-01 đến API-56. Xem [quyền truy cập và kết quả](specs/03-erd-api-spec.md#tra-cứu-và-vận-hành).

- **Phúc** dùng API-58 để lấy thiết kế đã lưu. Ảnh tải lên từ API-12 dùng trực tiếp `data.url`. API-59 chỉ phục vụ ảnh cũ trên máy phát triển.
- **Phúc** lấy danh sách chiến dịch bằng API-61. So sánh `maChienDich` với API-06 vì danh sách không có `dangKichHoat`. Nếu API-06 trả `maChienDich` bằng `null`, hiển thị giao diện mặc định.
- **Phúc và Kim Cương** lấy danh sách tại `data.items` và thông tin phân trang tại `meta` cùng cấp với `data` trên API-09, API-23 và API-38. Chỉ chủ đơn được xem, hủy, tạo thanh toán hoặc tải hóa đơn qua API-24, API-25, API-26 và API-28.
- **Hiếu** kiểm tra Backend bằng API-57. Chỉ gọi API-60 khi chủ động gửi nhắc lịch và nhắc giỏ hàng. Khi kiểm thử, dùng danh sách người nhận thử nghiệm.

## Mở lại VietQR cho đơn quà (UC-14)

- **Hiếu** kiểm tra [cột liên kết PayOS](../data/README.md#uc-14-liên-kết-thanh-toán) và chỉ chạy migration UC-14 khi bảng thanh toán chưa có cột này. Cột `thanh_toan.checkout_url` cho phép NULL. Nên chuyển phiên bản sau khi các đơn đang chờ thanh toán đã được xử lý, vì giao dịch cũ không lưu liên kết.
- **Phúc** gọi lại API-26 khi khách mở lại đơn chờ thanh toán. Giữ nguyên cách gửi `soDonHang` và đọc `checkoutUrl`, `qrCode`, `maGiaoDich`, `soTien`. HTTP 201 có thể trả lại mã cũ. Không đặt lại đồng hồ 15 phút. Nếu nhận HTTP 503, hiển thị thông báo, tải lại trạng thái đơn và cho khách thử lại sau.
- Backend chỉ cấp mã thay thế khi PayOS xác nhận các liên kết trước đã hủy hoặc hết hạn và chưa nhận tiền. Nếu liên kết đang mở nhưng thiếu URL cũ, giữ nguyên giao dịch và không cấp mã thứ hai.
- **Kim Cương** dùng mã giao dịch như chuỗi định danh. Mã mới của đơn quà gồm 14 chữ số bắt đầu bằng 7, mã Premium bắt đầu bằng 8. Dùng thời gian lưu trong bảng để phân tích, không suy ra thời điểm từ mã. Không đưa liên kết thanh toán vào báo cáo.

## Xử lý lỗi trên giao diện

Phúc phụ trách phần này. Các API giữ nguyên đường dẫn và tên trường. Khi nối xong từng API, cập nhật trạng thái trong [danh sách API](specs/danh-sach-api.xlsx).

1. Trong [types/api.ts](../src/frontend/src/types/api.ts), thêm `fields?: Record<string, string>` vào `ApiErrorDetail`. Trong [lib/api-client.ts](../src/frontend/src/lib/api-client.ts), truyền `payload.error.fields` vào `ApiClientError` khi tạo lỗi. Trên biểu mẫu, hiện lỗi cạnh từng ô, giữ giá trị đã nhập và đưa con trỏ tới ô sai đầu tiên. Nếu không tìm thấy ô tương ứng, hiện `error.message` ở đầu biểu mẫu.
2. Với lỗi mạng, nhắc khách kiểm tra kết nối. Với HTTP 500, dùng thông báo chung. Với HTTP 503, giữ thông báo của API tải ảnh hoặc thanh toán. Không hiển thị mã HTTP, nội dung ngoại lệ hoặc phản hồi HTML cho khách.
3. Dùng mã lỗi để chọn hành động. Không tách số tiền, số lượng hay thời gian chờ từ câu thông báo.

| Màn hình | Việc cần làm |
| --- | --- |
| Đăng ký | Bắt buộc điện thoại, họ tên 2 đến 100 ký tự, mật khẩu 8 đến 64 ký tự có chữ hoa, chữ thường và số. Kiểm tra xác nhận mật khẩu. Sau khi API-01 trả 201, gọi API-02. Nếu đăng nhập lỗi, báo đã tạo tài khoản và cho đăng nhập lại. |
| Đăng nhập | Hiển thị số phút còn khóa khi nhận 423. Không tự gửi lại mật khẩu hoặc gọi làm mới phiên khi sai mật khẩu. Không lưu mật khẩu vào bộ nhớ trình duyệt. |
| Giỏ hàng | Khi gặp `OUT_OF_STOCK` hoặc `PRODUCT_UNAVAILABLE`, tải lại giỏ, giữ thông tin giao hàng. Cho sửa số lượng hoặc xóa sản phẩm. |
| Giao hàng | Gửi `soHopGiao` dạng số nguyên, kể cả khi nhập CSV. `shipments[1].sdtNguoiNhan` là ô điện thoại của người thứ hai. Hiện lỗi tổng cạnh số hộp và lỗi từng mẫu cạnh ô tương ứng. |
| Mã giảm giá | API-21 chỉ gửi `{"maCode":"TET"}`. Khi giỏ thay đổi, kiểm tra lại mã và dùng `soTienGiam` Backend trả về. Nếu gặp `CART_EMPTY`, tải lại giỏ và bỏ mức giảm cũ. Lỗi mã nằm ở `maCode` trên API-21 hoặc `maVoucher` trên API-22. Cho khách sửa hoặc bỏ mã rồi xác nhận lại. |
| Hủy và thanh toán | Khi bị từ chối, gọi API-24 để cập nhật trạng thái. Dùng `choPhepTuHuy` để bật nút hủy. Nếu đã hết giờ mà đơn vẫn chờ, báo đang xác minh. Chỉ tạo lại QR cho đơn cũ còn hạn. |
| Tải hóa đơn | Kiểm tra trạng thái HTTP và loại nội dung trước khi lưu PDF. Đọc JSON nếu có lỗi. |
| Quản trị | Hiện lỗi tại đúng ô như `duongDanSlug`, `maSku`, `chietKhauSoLuong[1].minQty`, `ngayHetHan` hoặc `trangThai`. Chỉ cho chuyển từng bước sau khi đã thanh toán. |

### Mở thiệp bằng mã QR

Khi lưu thiệp chỉ có phần trang trí, API-13 trả `maThietKe` và phụ phí, còn `maQrDuyNhat`, `urlQr` và `qrImageBase64` đều là `null`. Phúc bỏ lớp QR trên Canvas và vẫn cho thêm thiết kế vào giỏ. Nếu liên kết video sai, hiện `error.fields.duongDanVideo` dưới ô nhập và giữ nguyên thiết kế.

Chỉ cho chọn thiết kế của đúng hộp quà. Nếu API-17 hoặc API-22 báo `DESIGN_PRODUCT_MISMATCH` hay `PRODUCT_NOT_CUSTOMIZABLE`, giữ thông tin giao hàng và cho khách chọn lại. Chỉ bỏ thiết kế khi khách đồng ý mua hộp thường. Kim Cương dùng dữ liệu đơn hàng để đếm hộp cá nhân hóa vì có thiết kế không kèm QR.

Khi khách đặt lại, Phúc gửi `maThietKe` như cũ. Để lấy ảnh in, gọi API-24 bằng `soDonHang` của đơn cần in. Đặt `data.items[].qrLoiChuc.qrImageBase64` vào lớp QR riêng trên Canvas, thay ảnh xem trước của API-13. Nếu `qrLoiChuc` là `null`, bỏ lớp QR. Không lưu ảnh chỉ theo `maThietKe` vì hai đơn dùng cùng thiết kế có mã khác nhau.

Phúc gọi API-14 khi người nhận mở trang. Hiển thị thiệp ngay khi tải thành công, sau đó gọi API-15 đúng một lần. Giữ thiệp trên màn hình nếu API-15 trả 201 với `nghiNgoSpam: true` hoặc 429. Không tự gửi lại và không yêu cầu đăng nhập. Nếu một trong hai API trả 404, ẩn nội dung và báo “Thiệp này hiện chưa khả dụng”. Không ghi lượt quét khi xem trước trong Canvas.

Kim Cương lọc `luot_quet_qr.nghi_ngo_spam = 0` khi tính lượt hợp lệ cho API-34 và API-35. Nối với `ma_qr_loi_chuc` theo `ma_qr`, rồi lấy `ma_don_hang` để tránh đếm trùng khi khách đặt lại thiết kế. API-36 dùng cảnh báo `SUSPICIOUS_QR_SCAN`. Một IP có thể đại diện cho nhiều người cùng dùng Wi-Fi.

Khi thử 11 lượt cùng IP và mã trong 5 phút, cần thấy 11 dòng quét, 10 lượt hợp lệ và 1 cảnh báo. Phản hồi 404 và 429 không tạo dòng quét.

### Chọn địa chỉ giao hàng

1. Phúc gọi API-43 để lấy danh sách tỉnh, thành phố. Khi khách chọn tỉnh, dùng nguyên chuỗi `maTinh` để gọi API-44. Ví dụ, Hà Nội dùng `GET /api/v1/locations/provinces/01/wards`. Cả hai API đều trả mảng trong `data`, không yêu cầu đăng nhập.
2. Lọc tên không dấu trên giao diện, kể cả chữ đ. Giữ tên có dấu khi hiển thị và gửi đơn. Nếu khách đổi tỉnh, xóa lựa chọn cấp xã cũ và bỏ qua phản hồi đến muộn của tỉnh trước.
3. Khách nhập địa chỉ cụ thể và xác nhận ghim trên Leaflet. Chỉ xin vị trí hiện tại khi khách chọn. Sau khi đổi địa chỉ, xác nhận lại ghim và gọi API-20 để tính lại phí.
4. API-20 và API-22 giữ nguyên dữ liệu đầu vào. Gửi `tenTinh` trong `tinhThanh`, cùng `viDo`, `kinhDo` và `soHopGiao`. API-22 nhận thêm `tenPhuongXa` trong `phuongXa` và thông tin người nhận. Không yêu cầu nhập quận, huyện mới. Vẫn hiển thị `quanHuyen` nếu có trong đơn cũ.

### Sổ địa chỉ

Phúc dùng Bearer của khách cho cả 5 API. Đường dẫn gốc là `/api/v1/addresses`. Không gửi mã người dùng. Xóa dữ liệu sổ đang hiển thị khi đổi tài khoản.

| API | Thao tác | Kết quả |
|---|---|---|
| API-45 | GET | Mảng `data`, mặc định đứng đầu, các địa chỉ khác xếp từ mới đến cũ |
| API-46 | POST | 201 và địa chỉ vừa lưu. Địa chỉ đầu tiên tự làm mặc định |
| API-47 | PUT `/{id}` | 200 và địa chỉ sau khi sửa, giữ trạng thái mặc định |
| API-48 | PATCH `/{id}/default` | Không gửi body. Trả địa chỉ được chọn làm mặc định |
| API-49 | DELETE `/{id}` | 200 và thông báo. Tải lại sổ để thấy mặc định mới |

Dùng `maDiaChi` làm `id`. POST và PUT nhận cùng các trường. Chỉ `tenDiaChi` được bỏ trống, tối đa 40 ký tự.

```json
{
  "tenDiaChi": "Nhà riêng",
  "tenNguoiNhan": "Nguyễn An",
  "sdtNguoiNhan": "0901234567",
  "diaChiChiTiet": "12 Lê Lợi",
  "maTinh": "79",
  "maPhuongXa": "26740",
  "viDo": 10.7735,
  "kinhDo": 106.7025
}
```

Mỗi địa chỉ trả thêm `maDiaChi`, `tenTinh`, `tenPhuongXa` và `macDinh`. Nếu danh mục thay đổi và thiếu tên, yêu cầu chọn lại trước khi giao. Giữ số 0 đầu mã. Tọa độ lấy từ ghim khách xác nhận. Backend kiểm tra khoảng giá trị, chưa đối chiếu ghim với số nhà.

Chỉ gọi POST khi khách chọn lưu. Không lưu tự động từ CSV. Nếu gặp 409 (`ADDRESS_LIMIT_REACHED`), giữ nội dung đang nhập và cho phép đặt mà không lưu. Khi dùng lại địa chỉ, điền tên tỉnh và tên cấp xã theo hướng dẫn trên, giữ các điểm giao khác và gọi lại API-20. API-22 vẫn nhận đầy đủ thông tin, không gửi riêng `maDiaChi`.

### Thành viên Premium

**Phúc** dùng các API [UC-07](specs/03-erd-api-spec.md#thành-viên-premium) dưới `/api/v1/premium` cho cả hai loại tài khoản.

1. GET thông tin gói khi mở Studio và trang tài khoản. Hiển thị giá, thời hạn, giới hạn yêu thích và phí lẻ. Nêu rõ gói không tự gia hạn, không bao gồm in đặc biệt. Dùng giờ Việt Nam.
2. Khi khách chọn đăng ký hoặc gia hạn, POST `/checkout` không có body. Vô hiệu hóa nút trong khi gửi. Dùng `checkoutUrl` hoặc `qrCode` đến `hanThanhToan`. Sau khi quay về, gọi lại GET và so sánh `hetHanLuc` với hạn cũ. Nếu chưa đổi, hiển thị trạng thái chờ và cho kiểm tra lại. Không gọi API tạo đơn quà hoặc tự kích hoạt theo URL.
3. Khi lưu thiệp, gửi `dungGoiPremium` khi khách chọn Premium, kể cả thành viên. Giữ `fontFamily` trong Canvas, gửi logo, chữ ký, video và nhạc qua các trường riêng. Nhạc nền cần liên kết HTTPS và lời chúc hoặc video. API-13 đã xét quyền thành viên. Dùng phí thực thu ở API-16 khi vào giỏ. Nếu gói vừa hết hạn, tải lại giỏ và cho khách xác nhận số tiền mới trước khi đặt.
4. Đối chiếu `maThietKeYeuThich` với GET `/api/v1/designs`. Dùng PUT hoặc DELETE `/favorites/{id}` để thay đổi. Khi nhận 409, cho bỏ bớt hoặc gia hạn. Không xóa thiết kế cũ khi hết hạn.

**Kim Cương** tính doanh thu gói theo `SUM(so_tien)` trên `giao_dich_premium` có `thanh_toan_luc` trong kỳ báo cáo. Tách giao dịch đầu và các lần gia hạn theo thứ tự thời điểm thanh toán của mỗi tài khoản. Đếm thành viên còn hạn theo `MAX(het_han_luc)` của từng người. Không cộng số lần mua gói vào số đơn quà, AOV hoặc doanh thu phụ phí từng hộp.

### Cấu hình chiết khấu khi quản lý hộp quà

Phúc dùng [API-39](specs/03-erd-api-spec.md#api-39-chiết-khấu-của-từng-hộp-quà) cho ba lựa chọn khi thêm sản phẩm. Nếu chọn mặc định, bỏ qua `chietKhauSoLuong`. Nếu tắt chiết khấu, gửi `[]`. Nếu tự đặt mức giảm, gửi đủ các bậc muốn giữ. Khi chỉ sửa giá hoặc tồn kho, bỏ qua trường này để tránh xóa cấu hình cũ.

Trang chi tiết dùng danh sách từ API-10. Khi danh sách trống, ẩn bảng giảm giá. Không tự điền mức mặc định cho mã cũ. Hiển thị tổng tiền mới từ giỏ khi khách đổi số lượng. Chẳng hạn, 29 hộp giá 200.000đ có giá sau giảm là 5.510.000đ, còn 30 hộp là 5.400.000đ vì mức 10% áp dụng cho cả 30 hộp.

Kim Cương dùng mức giảm đã lưu trên từng dòng đơn khi tổng hợp giao dịch cũ. Với dữ liệu mẫu nhập thẳng bằng SQL, cần tạo các bậc cho từng mã nếu muốn áp dụng chiết khấu.

### Áp dụng voucher khi thanh toán

Phúc dùng `tongTamTinhThanhToan` từ API-16, trừ `soTienGiam` của API-21 nếu có voucher rồi cộng `tongPhiShip` của API-20. Tiền giỏ đã gồm chiết khấu số lượng và phụ phí Premium thực thu. Khi khách bấm đặt hàng, gửi đúng số tiền vừa hiển thị trong trường bắt buộc `tongThanhToanDaXem` của API-22, dạng số VND ở cấp ngoài cùng, cùng cấp với `shipments`. Sau khi tạo đơn, hiển thị `tongThanhToan` của API-22.

Nếu thiếu tổng tiền, API-22 trả 400. Khi nhận 409 `ORDER_TOTAL_CHANGED`, giữ nguyên địa chỉ và thông tin đã nhập. Tải lại giỏ, kiểm tra phân bổ rồi tính lại phí giao hàng và voucher. Hiển thị tổng cũ và mới, chờ khách bấm xác nhận lại kể cả khi giá giảm. Không tự gửi lại lệnh đặt đơn. Chỉ chuyển sang thanh toán khi nhận 201.

### Chia quà theo điểm giao

**Phúc** lấy `maMucGioHang` từ API-16. Dùng cùng bảng chia cho cả nhập tay và CSV. Với nhiều dòng và nhiều nơi, yêu cầu khách xác nhận số lượng từng mẫu sau khi nhập địa chỉ. Chỉ gửi các dòng có số lượng dương. Không gộp theo `maHopQua` vì có thể khác thiệp. Khi chỉ có một nơi hoặc một dòng giỏ, có thể bỏ `phanBo`.

Ví dụ phần số lượng trong hai điểm giao của API-22, dòng 4 có 7 thiệp A và dòng 5 có 3 thiệp B. Khi gửi, bổ sung thông tin người nhận, địa chỉ và tọa độ của từng điểm.

```json
[
  {"soHopGiao": 6, "phanBo": [{"maMucGioHang": 4, "soLuong": 6}]},
  {"soHopGiao": 4, "phanBo": [{"maMucGioHang": 4, "soLuong": 1}, {"maMucGioHang": 5, "soLuong": 3}]}
]
```

- API-20 vẫn tính phí theo số hộp mỗi nơi. API-51 lưu cách chia trong `duLieu.shipments`. Nếu API-50 trả `canPhanBoLai = true`, giữ người nhận, đối chiếu lại giỏ và chờ khách sửa trước khi tính phí.
- API-22 trả `SHIPMENT_QTY_MISMATCH` khi lệch tổng. Với `INVALID_SHIPMENT_ALLOCATION`, đọc `error.fields`. Ví dụ `shipments[1].phanBo[0].soLuong` là số hộp dòng đầu đã gửi ở nơi thứ hai. Nếu mã giỏ không còn, tải lại API-16 và cho khách chọn lại.
- API-24 trả mã dòng đơn thay cho mã dòng giỏ. Ghép `shipments[].phanBo[].maDongDon` với `items[].maDongDon`. Nếu `phanBo` rỗng, chỉ hiện tổng số hộp tại điểm giao, không đoán mẫu thiệp.

**Kim Cương** dùng `phan_bo_giao_hang.so_luong` để đếm hộp theo mẫu và nơi giao. Đơn cũ chỉ có tổng tại `diem_giao_hang`. Tính doanh thu theo đơn hoặc dòng đơn trước khi nối với các điểm giao để tránh cộng lặp. Khi tạo dữ liệu mẫu, xem [hướng dẫn UC-08](../data/README.md#uc-08-phân-bổ-quà-theo-điểm-giao).

### Bản nháp đặt hàng

Phúc dùng Bearer của khách và đường dẫn `/api/v1/checkout/draft`. Khi vào trang, gọi GET trước khi bật tự lưu. Nếu `data.coBanNhap` là true, hiển thị thời điểm lưu và hai lựa chọn **Tiếp tục** hoặc **Bắt đầu lại**. Không gửi biểu mẫu rỗng khi đang chờ khách chọn.

Ví dụ PUT lần đầu khi khách chưa nhập xong số điện thoại.

```json
{
  "duLieu": {
    "shipments": [{
      "tenNguoiNhan": "Nguyễn An",
      "sdtNguoiNhan": "090",
      "diaChiChiTiet": "12 Lê Lợi",
      "maTinh": "79",
      "maPhuongXa": "26740",
      "tinhThanh": "Thành phố Hồ Chí Minh",
      "phuongXa": "Phường Sài Gòn",
      "viDo": 10.7735,
      "kinhDo": 106.7025,
      "soHopGiao": 1
    }],
    "maVoucher": "NHAP10",
    "xuatHoaDonVat": false
  }
}
```

- Gửi cả biểu mẫu sau khoảng hai giây ngừng nhập. Mỗi lần chỉ gửi một PUT. Khi sửa, gửi thêm `phienBan` cùng cấp với `duLieu`, lấy từ phản hồi gần nhất. Ghi nhận lần sửa trong lúc chờ và gửi tiếp với phiên bản mới. Chỉ báo “Đã lưu” khi Backend xác nhận.
- Mỗi dòng nhập tay hoặc từ CSV dùng cùng cấu trúc. Có thể bỏ các ô chưa nhập, kể cả ghim và số hộp. Nếu gửi số hộp, dùng số nguyên dương. Giữ mã địa giới dạng chuỗi. Có thể gửi `quanHuyen`, `tenCongTyVat` và `maSoThueVat` ở đúng cấp như API-22. Tối đa 1.000 điểm giao. Chỉ mở nhập CSV cho doanh nghiệp. Không gửi tệp gốc, thông tin thanh toán hay dữ liệu đăng nhập.
- GET trả `data.kiemTra.gioHang` đã tính lại. Nếu `gioHangThayDoi` là true, báo khách kiểm tra lại số lượng và giá. Hiển thị `loiTonKho` và kiểm tra `canPhanBoLai`. Khi `phiGiaoHang` trống, yêu cầu hoàn thiện điểm giao rồi gọi API-20. Nếu `voucher.hopLe` là false, hiển thị `thongBao` và bỏ mã khi gửi đơn. Voucher chưa kiểm tra có thể là null.
- Bắt đầu lại gọi DELETE với `?phienBan=...`. Chỉ xóa biểu mẫu sau khi thành công. Gặp 409, giữ nội dung đang nhập, tải lại GET và hỏi khách trước khi thay thế. Khi mất mạng, giữ nội dung trên trang và thử lại khi có mạng. Nếu đóng trang trước khi lưu thành công, các thay đổi cuối có thể mất.
- Khi đăng xuất, hủy lịch lưu, bỏ qua phản hồi cũ và xóa dữ liệu trên giao diện. Không gọi DELETE. Khi đặt hàng, chờ lần lưu đang gửi hoàn tất, dừng tự lưu rồi gọi API-22 như cũ. Nếu tạo đơn thất bại, giữ nội dung. Nếu mất phản hồi tạo đơn, kiểm tra lịch sử trước khi gửi lại.

### Lịch sử và chi tiết đơn hàng

- **API-23** `GET /api/v1/orders` trả danh sách tại `data.items`. Mỗi đơn có `maDonHang`, `soDonHang`, `tongThanhToan`, `trangThai` và `ngayTao`. Đọc `meta` cùng cấp với `data`. Bổ sung `totalPages: number` vào `ApiPaginationMeta` bên cạnh `page`, `limit` và `total`.
- **API-24** `GET /api/v1/orders/{code}` dùng `soDonHang` từ danh sách làm `code`. Đọc trực tiếp `data.soDonHang`, `data.trangThai`, `data.items`, `data.shipments` và `data.choPhepTuHuy`. Khi `data.thanhToan` là `null`, chưa có thông tin giao dịch để hiển thị.

Khi kiểm tra giao diện, thử lọc theo trạng thái chưa có đơn. Nếu API trả 200 với `data.items` rỗng và `meta.total = 0`, hiện “Chưa có đơn hàng phù hợp” và ẩn phân trang. Nếu API trả 400 với `INVALID_ORDER_STATUS`, hiện `error.fields.status` cạnh bộ lọc và cho khách chọn lại.

## Việc còn lại cần Phúc và Kim Cương tích hợp

Đối chiếu Swagger ngày 02/01/2027. [Excel](specs/danh-sach-api.xlsx) có 78 mã gồm 4 DONE và 74 BE_DONE. API-34/35/36 đã kiểm chứng backend, chờ nghiệm thu UI; thay đổi chưa đồng nghĩa đã merge. API-39 gồm hai thao tác. Trước khi chạy Backend trên dữ liệu cũ, cả nhóm xem [hướng dẫn kiểm tra database](../data/README.md#kiểm-tra-trước-khi-chạy-backend). Hiếu hỗ trợ khi cấu trúc chỉ được nâng cấp một phần.

### Đặng Nhật Phúc (SV2 - Frontend và Digital Marketing)

Đã có giao diện đăng nhập, đăng ký, cửa hàng, chi tiết sản phẩm và chiến dịch theo slug. Đối chiếu [các dịch vụ Frontend](../src/frontend/src/services/) với API-01, 02, 07 đến 10 và 42 trước khi cập nhật Excel. Các mã này còn BE_DONE dù đã có lời gọi trong mã nguồn. API-61 là danh sách chiến dịch dành cho quản trị viên.

| Thứ tự | Công việc | Điều kiện kiểm tra |
|---|---|---|
| 1 | M4.2, giỏ hàng. API-17 dùng `POST /api/v1/cart/items`. API-16 đọc giỏ, API-18 và 19 sửa hoặc xóa từng dòng. | Thêm cùng một hộp với hai thiệp. Tổng số lượng không vượt tồn kho. Khi nhận 409, giữ lựa chọn còn hợp lệ và hiển thị lỗi tại dòng. |
| 2 | M3.2, Studio. Nối API-11 đến 15 và 58. Có thể làm song song với giỏ hàng cơ bản. | Thiệp trang trí có thể không có QR. Thử mở [thiệp QR](#mở-thiệp-bằng-mã-qr) trước và sau thanh toán, rồi sau khi hủy. In lại từ API-24 theo dòng đơn. |
| 3 | M4.2.3 đến M4.2.6, API-43 đến 52. Chọn tỉnh và phường, ghim vị trí, lưu [sổ địa chỉ](#sổ-địa-chỉ) và [bản nháp](#bản-nháp-đặt-hàng). | Thoát khi đang nhập số điện thoại, mở lại trong 12 giờ và đổi số lượng giỏ. Giữ dữ liệu đã nhập, yêu cầu [phân bổ lại](#chia-quà-theo-điểm-giao) nếu số hộp lệch. |
| 4 | M4.2, API-20 đến 25. Tính phí, [áp voucher](#áp-dụng-voucher-khi-thanh-toán), đặt đơn rồi kiểm tra lịch sử. | Gửi `shipments` và `tongThanhToanDaXem`. Khi tổng thay đổi, tải lại giá và chờ khách xác nhận. Không tự gửi lại đơn. |
| 5 | M4.2.2, API-26 và 28. [Mở lại VietQR](#mở-lại-vietqr-cho-đơn-quà-uc-14), tải hóa đơn và hiển thị trạng thái hoàn tiền. | API-27 do PayOS gọi. Trang quay về đọc lại đơn qua API-24. Thử mở lại cùng đơn, kiểm tra thời hạn cũ, nút hủy theo `choPhepTuHuy` và `REFUND_PENDING`. |
| 6 | M3.2.1, [Premium](#thành-viên-premium) qua API-53 đến 56. M5.2, lịch sự kiện qua API-29, 30 và 37. | Kiểm tra mua, gia hạn, hết hạn, giữ thiết kế yêu thích và lưu hoặc xóa sự kiện. |

**M5.2 có thể bắt đầu ngay.** API-31 đã sẵn sàng. Tạo `src/frontend/src/lib/tracker.ts` theo [hợp đồng sự kiện](specs/05-event-tracking.md). Gắn lượt xem trang và sản phẩm trước, bổ sung các sự kiện còn lại khi từng màn hình hoạt động. Gửi tracking thất bại không được làm gián đoạn mua hàng.

### Trần Đặng Thị Kim Cương (SV3 - Data và Interactive Dashboard)

| Mốc | Làm được ngay | Khi phối hợp với Phúc |
|---|---|---|
| M1.3 và M1.3.1 | Nhánh `data/m1-3-m5-3-sync-schema` đã đồng bộ [seed 25 bảng](../data/seeds/REVIEW.md): 450 đơn, 1.789 dòng phân bổ, 78 đơn vừa nhiều dòng vừa nhiều điểm; có địa chỉ, giỏ/nháp và Premium. MySQL/Hibernate, bộ tính Java và SQL chống cộng lặp đã kiểm chứng; còn nghiệm thu nội dung/hiển thị thiệp và tài nguyên ảnh. | Kiểm tra một đơn tạo từ giao diện. Tổng phân bổ phải khớp từng dòng và từng điểm. Chỉ ghép dòng và điểm cùng đơn. Không suy diễn cách chia đơn cũ từ tổng số hộp. |
| M5.3 | API-31 đã có [Controller](../src/backend/src/main/java/vn/quatangviet/backend/controller/analytics/EventTrackingController.java) và kiểm thử. Tiếp tục đối chiếu dữ liệu phễu, thiết bị và UTM. | Dùng một phiên đi từ chiến dịch đến thanh toán. So sánh sự kiện gửi từ trình duyệt với log theo `maPhien`. |
| M6.3 | API-34/35/36 và 8 biểu đồ ECharts trong tab **Báo cáo** tại `/admin/store?tab=analytics`, dùng khung Admin và nút làm mới chung. Đã bổ sung sản phẩm/Add-on, sửa chống purchase trùng khi lọc nguồn, phân biệt hai công thức CR. Đạt 547 test backend (10 Dashboard), 5 test HTTP/MySQL Dashboard và TypeScript/lint/build. [Công thức và giới hạn](specs/06-bi-dashboard.md), [bảng nghiệm thu](../results/dashboard/m6-3/README.md). | Chrome đã mở được trang thật nhưng chưa có phiên Admin; tương tác biểu đồ vẫn chưa nghiệm thu. Cần bấm tháng/danh mục/tỉnh/nguồn, mở chi tiết đơn, tooltip, PNG, responsive và luồng web thật sau khi tích hợp M5.2. |
| M6.3.1 và M6.3.3 | Đã có phần hủy tự động/khách hủy, loại chờ hoàn, tách thu/gia hạn Premium và QR nghi spam. Tổng đơn dùng EXISTS tránh cộng lặp; Premium không vào AOV. | Backend đã kiểm chứng; giữ Đang thực hiện đến khi nghiệm thu hiển thị/tương tác. Không bao gồm phân tích đánh giá M6.3.2. |

Điểm phối hợp ngoài BI: `AdminOverviewTab` đang gọi `/admin/orders?status=refund_pending`
và nhận `400 INVALID_ORDER_STATUS` vì backend chỉ nhận trạng thái đơn ở bộ lọc này.
Giữ nguyên mã nghiệp vụ của Phúc/Hiếu; cần nhóm thống nhất cách tra cứu giao dịch chờ hoàn.
SDK M5.2 có ở nhánh riêng `feature/UC-22-tracking-ai-premium`, chưa được merge vào develop này.

### Kịch bản nghiệm thu chung

1. Phúc mở chiến dịch có UTM, chọn sản phẩm, mở Studio, thêm giỏ thành công và bắt đầu đặt hàng. Kim Cương đối chiếu năm sự kiện đầu cùng `maPhien`. Với `begin_checkout`, bỏ `maDoiTuong` hoặc gửi null.
2. Phúc tạo đơn có hai dòng và hai điểm giao. Hiếu kiểm tra phân bổ và tổng tiền. Trước khi Backend xác nhận đã thanh toán, chưa ghi `purchase`.
3. Sau khi xác nhận thanh toán đơn quà trên môi trường thử, Phúc gửi `purchase` kèm Bearer và `maDoiTuong = maDonHang`. Tải lại trang. Kim Cương kiểm tra số đơn và doanh thu không tăng thêm. Không ghi mua gói Premium thành đơn quà.
4. Lưu mã đơn thử, thời điểm, kết quả HTTP và số liệu đối chiếu. Che thông tin cá nhân, cookie, token và liên kết thanh toán. Cập nhật [tiến độ](tien-do.csv) và trạng thái Excel cho các API đã kiểm chứng.

## Quy chuẩn ghi nhận hành vi và thanh toán phục vụ BI

Phần này thống nhất giữa Backend (Hiếu), Frontend Tracker (Phúc) và BI Dashboard (Kim Cương) cho `API-31`, `API-34`, `API-35` và `API-36`.

### 1. Chuẩn sự kiện hành vi (`nhat_ky_hanh_vi`)

| `loai_su_kien` | Thời điểm ghi nhận | Giá trị `ma_doi_tuong` |
| --- | --- | --- |
| `page_view` | Khách mở trang cửa hàng hoặc trang chiến dịch | `null` |
| `product_view` | Khách mở trang chi tiết hộp quà | `ma_hop_qua` |
| `open_editor` | Khách mở Canvas Studio cho một hộp quà | `ma_hop_qua` |
| `add_to_cart` | Khách thêm hộp quà vào giỏ thành công | `ma_hop_qua` |
| `begin_checkout` | Khách vào màn hình đặt hàng từ giỏ có sản phẩm | `null` |
| `purchase` | Đơn hàng được xác nhận thanh toán thành công | `ma_don_hang` |

- `ma_phien` giữ xuyên suốt phiên trình duyệt để tính phễu theo `COUNT(DISTINCT ma_phien)`.
- `loai_thiet_bi` dùng 3 giá trị chữ thường: `desktop`, `mobile`, `tablet`.
- `ip_bam` luôn được băm SHA-256 ở Backend, không lưu IP thô hay dữ liệu cá nhân trong log hành vi.
- Tham số UTM lấy từ URL vào đầu phiên và gắn theo toàn bộ sự kiện trong phiên; nếu không có `utm_source` thì lưu mặc định `direct`. Email nhắc lịch từ Brevo dùng chuẩn `utm_source=email`, `utm_medium=reminder` cùng 3 mã `utm_campaign`: `event_reminder`, `abandoned_cart` và `premium_renewal`.
- Chống đếm trùng `purchase`: không dựa vào việc tải lại trang kết quả thanh toán để cộng doanh thu; chỉ ghi một sự kiện `purchase` cho mỗi `ma_don_hang` và khi tổng hợp phễu luôn đếm theo `DISTINCT ma_doi_tuong` hoặc `DISTINCT ma_phien`.

### 2. Công thức số liệu thanh toán và vận hành cho BI

- **Doanh thu và số đơn quà:** Chỉ tính `don_hang` có `trang_thai IN ('PAID', 'PREPARING', 'SHIPPING', 'DELIVERED')`. Không tính đơn `PENDING`, `CANCELLED` và không cộng giao dịch `thanh_toan.trang_thai = 'REFUND_PENDING'` vào doanh thu.
- **Tách lý do hủy đơn:** Dùng `don_hang.thoi_diem_huy` làm mốc thời gian; tách `huy_tu_dong = 0` (khách tự hủy) khỏi `huy_tu_dong = 1` (hệ thống tự hủy sau 15 phút quá hạn thanh toán).
- **Doanh thu gói Premium:** Tính riêng từ `giao_dich_premium` có `thanh_toan_luc IS NOT NULL`, không cộng gộp vào số đơn quà hoặc AOV đơn quà.
- **Lượt quét QR hợp lệ:** Chỉ đếm `luot_quet_qr` có `nghi_ngo_spam = 0`, nối `ma_qr_loi_chuc` theo `ma_qr` và nhóm theo `ma_don_hang` để không đếm trùng khi khách đặt lại thiết kế.
- **Tránh cộng lặp khi nối điểm giao:** Luôn tính doanh thu trên `don_hang` hoặc `chi_tiet_don` trước khi nối `diem_giao_hang` và `phan_bo_giao_hang`.

## UC-21

Đã có [API-62 đến 70](specs/03-erd-api-spec.md#uc-21-đánh-giá-hộp-quà) cho sao, nhận xét và kiểm duyệt. Xem [quy cách ảnh](specs/03-erd-api-spec.md#ảnh-đánh-giá).

- Phúc (M2.2.1) dùng API-62 trên trang sản phẩm. Với đơn delivered, nhóm theo maHopQua, gọi API-63 để chọn tạo hoặc sửa qua API-64 và 65. Hiển thị nhận xét dạng văn bản thuần. Admin dùng API-66 và 67, ghi lý do có thể cho chủ đơn đọc. Lưu sao trước, rồi gửi từng ảnh qua API-68. Khi thay hoặc gỡ dùng API-69 hoặc 70. Nếu lỗi, chỉ thử lại ảnh bị lỗi. Khi thay thành công dùng maAnh mới.
- Kim Cương (M6.3.2) bổ sung dữ liệu mẫu riêng. Đếm từng cặp đơn đã giao và sản phẩm đúng một lần khi tính tỷ lệ có đánh giá. Chỉ tính điểm trung bình và tỷ lệ 1 đến 2 sao từ đánh giá công khai. Tránh nhân số lượt khi nối với ảnh, thiệp và điểm giao. Chỉ đếm ảnh có xoa_luc IS NULL.

## UC-22

Phúc dùng [API-71](specs/03-erd-api-spec.md#uc-22-gợi-ý-hộp-quà) cho M2.2.2. Hỏi số hộp và tổng ngân sách trước. Gửi Bearer khi có phiên để tính quyền lợi Premium. Hiển thị từng phương án riêng, kèm lý do và các khoản chưa tính. Khi khách đổi số lượng, logo hoặc tài khoản, gọi lại API. Không dùng lại kết quả giữa các khách.

Kim Cương và Phúc thống nhất cách ghi nhận hiển thị, nhấp và thêm giỏ trước khi nối M5.2.1 và M5.3.1. Không ghi nội dung trò chuyện. API-71 không tự phát sự kiện và không cần AI.

### Bàn giao 14.6.2

Phúc dùng [API-72 đến 75](specs/03-erd-api-spec.md#danh-sách-khám-phá-sản-phẩm) cho chi tiết quà và trang chủ. Ẩn khối rỗng, chỉ gọi hai API riêng sau đăng nhập và xóa dữ liệu riêng khi đổi tài khoản. Khi mở thành công trang chi tiết, gửi API-31 với product_view, maDoiTuong bằng maHopQua và Bearer nếu đã đăng nhập. Không tính lần hiển thị thẻ gợi ý là lượt xem chi tiết. Kim Cương kiểm tra sự kiện theo hợp đồng M5.3 hiện có. Xem [nhóm người nhận](specs/03-erd-api-spec.md#nhóm-người-nhận-quà) cho 14.6.3.

### Bàn giao 14.6.3

1. Hiếu kiểm tra bản sao và áp dụng [bước 13](../data/README.md) trước khi triển khai Backend mới. API-10 cần bảng hop_qua_doi_tuong để hiển thị các nhóm người nhận phù hợp với từng hộp quà.
2. Kim Cương chọn các nhóm người nhận phù hợp cho từng hộp quà mẫu. Nếu một hộp quà thuộc hai nhóm, hãy kiểm tra để doanh thu của cùng một dòng đơn hàng chỉ được tính một lần.
3. Phúc cho phép quản trị viên chọn nhiều nhóm cho một hộp quà. Lưu lựa chọn qua API-39 và dùng API-10 để kiểm tra lại.

Khi khách chọn một nhóm, Phúc chỉ gửi mã của nhóm đó qua API-71. Nếu khách chọn “Tất cả”, bỏ tham số doiTuongNhan. Trước khi mở bộ lọc cho khách, hãy thử với quà chưa phân nhóm, quà thuộc nhiều nhóm và trường hợp không tìm thấy quà phù hợp.


## UC-23

[API-76](specs/03-erd-api-spec.md#api-76) đã sẵn sàng cho tích hợp thử. Xem [đánh giá DeepSeek](../tests/uc23-results.md).

**Hiếu** cấu hình AI_PROVIDER=modelapi, AI_BASE_URL=https://modelapi.vn/v1, AI_MODEL=deepseek-v4.1-flash và AI_API_KEY riêng trên Backend. Giới hạn AI_DAILY_LIMIT mặc định 200 khi phát triển và 0 ở prod. Khi bằng 0, API trả 429 trước khi gọi AI. Cần xác minh điều khoản, chi phí và quyền riêng tư trước khi bật cho khách. Chỉ thử với dữ liệu giả lập. Bộ lọc phát hiện một số mẫu thông tin liên hệ, chưa thể nhận diện mọi tên và địa chỉ trong văn bản tự do.

**Phúc** phụ trách tích hợp chatbot ở M2.2.2. Trước khi khách gửi câu hỏi, hãy cho khách biết câu hỏi có thể được chuyển đến ModelAPI.vn và nhắc khách tránh nhập thông tin cá nhân.

Chỉ giữ mã phiên mới nhất trong bộ nhớ trang. Xóa mã khi đổi tài khoản hoặc chọn tư vấn mới. Nếu hỏi tiếp thì chờ lượt trước hoàn thành. Hiển thị traLoi dưới dạng văn bản thuần, dùng goiY để tạo thẻ sản phẩm và hiển thị tieuChi để khách kiểm tra lại tiêu chí chọn quà. Khi AI chậm, lỗi hoặc hết lượt, cho dùng bộ lọc API-71 ngay, không tự gửi lại.

**Phúc và Kim Cương** thống nhất cách đo lượt xem, chọn quà và thêm vào giỏ ở M5.2.1 và M5.3.1. API-31 chưa bổ sung loại sự kiện mới. Không lưu câu hỏi, mã phiên hay thông tin liên hệ vào dữ liệu phân tích.

Phiên 30 phút và hạn mức chung của API nằm trong bộ nhớ, mất khi khởi động lại. Trước khi chạy nhiều máy cần kho dùng chung và kiểm tra IP thực qua proxy tin cậy. Giới hạn lượt chỉ giúp kiểm soát chi phí, chưa phải trần tiền do nhà cung cấp áp dụng.

### Hạn mức nhà cung cấp ở bước 14.7.7

Mặc định, mỗi tiến trình Backend được gọi DeepSeek tối đa 100 lần trong 24 giờ gần nhất (AI_PROVIDER_DAILY_LIMIT). Đặt bằng 0 để tắt riêng DeepSeek mà vẫn dùng câu trả lời thường gặp nếu AI_DAILY_LIMIT còn lượt. Mỗi lần gọi đều tính vào hạn mức, kể cả khi yêu cầu bị lỗi. Khi hết lượt nhà cung cấp, Phúc xử lý UNAVAILABLE như trước. Khi hết lượt chatbot, API trả 429. Backend lưu thời điểm gọi DeepSeek vào AI_PROVIDER_QUOTA_FILE (mặc định .chatbot-runtime/provider.calls), không ghi nội dung hay khóa. Chạy một tiến trình Backend và đặt tệp ở vị trí cố định trên ổ đĩa để giữ hạn mức sau khi khởi động lại. Lỗi đọc hoặc ghi sẽ chặn lượt gọi AI. Kiểm tra thêm hạn mức tiền trên tài khoản nhà cung cấp.

## Bước 15. Kiểm tra trang sản phẩm

Phúc dùng calculateTierPricing trong catalog-utils.ts. Đơn giá hiển thị là giá tham khảo. Không nhân lại đơn giá đã làm tròn để tính tổng. Với 50 hộp giá 222.222đ và mức giảm 10%, tiền hàng là 9.999.990đ. Nếu khách chưa có gói và dùng thiết kế Premium, cộng 1.000.000đ. Khi đặt đơn phải lấy số liệu của giỏ, tính thêm giao hàng và voucher rồi xác nhận tổng đã xem. Chạy node --test tests/catalog-pricing.test.mjs từ src/frontend bằng Node 24.

Khi nghiệm thu, kiểm tra liên kết từ cửa hàng tới Studio, giỏ hàng và lịch nhắc.

### Kiểm tra sau khi cập nhật Backend bước 16

Khi quyền thay đổi, phiên cũ trả 401. Tài khoản bị vô hiệu hóa trả 403. Giỏ và đơn phải có giá trị dưới 10 tỷ đồng ở từng trường tiền. Nếu vượt giới hạn, khách cần chia đơn.

Backend dùng giờ Việt Nam. Khi thiếu webhook, tác vụ kiểm tra đơn quá hạn có thể ghi nhận giao dịch PayOS đã thu đủ. Với Premium, cảnh báo PREMIUM_LATE_CONFIRMATION cho biết xác nhận đến sau hạn. Kiểm tra thời điểm chuyển khoản trước khi kết luận khách trả muộn. Không cộng thêm ngày bằng tay.
