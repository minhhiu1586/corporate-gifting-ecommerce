# 02. Use Case và đặc tả yêu cầu phần mềm (SRS)

Hệ thống: Quà Tặng Việt (Hệ thống TMĐT Quà tặng doanh nghiệp và Cá nhân hóa thiệp, chữ ký điện tử).

Danh sách 33 yêu cầu (23 Functional và 10 Non-Functional kèm Acceptance Criteria và MoSCoW), bảng 9 Actor, 23 mã Use Case (UC-15 ngoài phạm vi) và 11 bản đặc tả 12 trường Cockburn được lưu trong file trang tính [danh-sach-yeu-cau.xlsx](danh-sach-yeu-cau.xlsx) để nhóm tiện chỉnh sửa và bổ sung.

Sơ đồ Use Case chuẩn UML 2.5 (có đủ quan hệ `<<include>>`, `<<extend>>`, Generalization và đánh dấu viền đậm 8 Use Case ưu tiên) nằm tại [../diagrams/use-case-diagram.drawio](../diagrams/use-case-diagram.drawio).

## 1. Tóm tắt Actor và nhóm Use Case ưu tiên

Hệ thống gồm 4 Primary Actor (Khách hàng, Khách hàng doanh nghiệp kế thừa Khách hàng, Người nhận quà, Quản trị viên) và 5 Secondary Actor (Cổng thanh toán PayOS, Dịch vụ bản đồ Leaflet/OSM, Dịch vụ lưu trữ Cloudinary, Hệ thống Email Brevo, DeepSeek qua ModelAPI.vn).

Trang `Đặc tả Use Case` trong Excel có 11 bản đặc tả, mỗi bản gồm 12 trường. UC-02 và UC-05 có trong danh sách Use Case nhưng chưa có bản chi tiết riêng.
1. `UC-01`: Đăng ký và đăng nhập hệ thống (Access Token qua Bearer, Refresh Token qua cookie HttpOnly, phân quyền theo vai trò).
2. `UC-04`: Thiết kế hộp quà và thiệp trên Canvas/SVG. Khách có thể nâng cấp Premium (`UC-07`). Chỉ tạo QR (`UC-05`) khi khách nhập lời chúc hoặc liên kết video hợp lệ.
3. `UC-08`: Tạo đơn hàng 1 hoặc nhiều địa chỉ dành cho mọi Khách hàng (bao gồm `UC-09` tính phí ship qua bản đồ và `UC-10` tính chiết khấu theo số lượng; mở rộng bởi `UC-11` áp Voucher và `UC-12` nhập địa chỉ từ tệp CSV cho doanh nghiệp).
4. `UC-13`: Thanh toán qua PayOS VietQR động (`UC-14`) và xuất hóa đơn PDF có mã xác thực (`UC-16`). `UC-15` giữ mã cho VNPay Sandbox, ngoài phạm vi triển khai.
5. `UC-17`: Quét mã QR xem lời chúc cá nhân hóa (không cần đăng nhập, có chống spam/quét ảo).
6. `UC-18`: Lưu lịch sự kiện và nhận email nhắc tự động (kèm cơ chế nhắc giỏ hàng bỏ quên).
7. `UC-19`: Cấu hình chiến dịch và giao diện mùa vụ (Tết, Noel, 8/3, Trung thu, 20/11).
8. `UC-20`: Xem Admin BI Dashboard và giám sát an toàn vận hành (5 biểu đồ tương tác ECharts, KPI AOV, Conversion Rate, Cart Abandonment Rate, Marketing Attribution, Seasonality Trend, QR Brand Reach).

### UC-01. Đăng ký và đăng nhập

Khách nhập họ tên từ 2 đến 100 ký tự, email, số điện thoại và mật khẩu từ 8 đến 64 ký tự có chữ hoa, chữ thường và số. Số điện thoại di động Việt Nam gồm 10 số bắt đầu bằng 03, 05, 07, 08 hoặc 09. Số quốc tế bắt đầu bằng dấu + và có từ 7 đến 14 chữ số, chữ số đầu khác 0. Frontend kiểm tra xác nhận mật khẩu. Doanh nghiệp cần tên công ty từ 2 đến 150 ký tự và mã số thuế 10 số, 13 số liền hoặc dạng 10 số, dấu gạch ngang và 3 số. Backend chuẩn hóa mã 13 số thành dạng có dấu gạch ngang. Khách cá nhân không cần thông tin công ty. Không cho tự đăng ký ADMIN.

Frontend cần gọi API-02 sau khi API-01 trả 201. Email trùng trả 409, dữ liệu không hợp lệ trả 400 kèm lỗi từng trường. Khi đăng nhập sai mật khẩu với tài khoản đang hoạt động, lần 1 đến 4 trả 401 và ghi LOGIN_FAILED. Lần thứ 5 trả 423, khóa 15 phút và ghi LOGIN_BRUTE_FORCE.

### UC-07. Cá nhân hóa và thành viên Premium

Khách cá nhân và doanh nghiệp có ba lựa chọn. Dùng mẫu cơ bản và QR lời chúc văn bản miễn phí, dùng tính năng Premium với giá 20.000đ/hộp hoặc mua gói 99.000đ trong 30 ngày. Mỗi hộp chỉ tính phụ phí một lần dù dùng nhiều tính năng.

Premium gồm mẫu Luxury, font nghệ thuật, logo, chữ ký trang trí, video và nhạc nền. Gói còn hạn miễn phụ phí thiết kế số cho mọi hộp, không bao gồm dịch vụ in đặc biệt. Đơn đủ ngưỡng UC-10 vẫn được miễn khi khách chưa đăng ký. Mua đơn lớn không tặng ngày thành viên.

1. Khách đăng nhập, xem hạn hiện tại rồi chọn đăng ký hoặc gia hạn. Mã thanh toán PayOS dùng trong 15 phút. Bấm lại trong lúc chờ trả cùng mã.
2. Chỉ khi nhận xác nhận thành công có chữ ký hợp lệ, đúng mã, số tiền và đơn vị VND, Backend mới cộng 30 ngày. Nếu gói còn hạn, cộng từ ngày hết hạn. Nếu chưa mua hoặc đã hết hạn, tính từ lúc xác nhận. Một mã chỉ được cộng một lần, kể cả khi xác nhận đến trễ.
3. Lúc 9 giờ sáng theo giờ Việt Nam, gửi email nhắc trước ngày hết hạn 3 ngày. Nếu chưa gửi được, thử lại vào lần chạy sau khi gói còn hạn. Khách chủ động gia hạn, không tự trừ tiền.
4. Tài khoản thường được đánh dấu 5 thiết kế yêu thích, thành viên được 50. Hết hạn vẫn xem và bỏ yêu thích được. Chỉ thêm khi số lượng đang lưu thấp hơn giới hạn. Giới hạn này không áp dụng cho toàn bộ thiết kế.
5. Quyền miễn phí được kiểm tra lại khi mở giỏ, khôi phục bản nháp và đặt đơn. Khi gói hết hạn, đơn đã đặt giữ nguyên số tiền. Mã QR của đơn đã thanh toán tiếp tục theo điều kiện UC-17.

### UC-08. Giao nhiều địa chỉ

Khách xác nhận tổng tiền cuối cùng trước khi đặt. Nếu tổng tiền tăng hoặc giảm, khách xem lại các khoản thay đổi rồi quyết định có đặt tiếp hay không. Lần gửi bị từ chối không tạo đơn, không trừ kho hay lượt voucher và giữ nguyên giỏ hàng, bản nháp.

Cá nhân và doanh nghiệp đều có thể nhập tay nhiều địa chỉ. UC-12 cho phép doanh nghiệp nhập danh sách từ tệp CSV. Mỗi điểm giao nhận số hộp nguyên dương, tổng phân bổ phải bằng số hộp trong đơn.

Mỗi điểm giao cần tên người nhận từ 2 đến 100 ký tự, số điện thoại theo quy tắc đăng ký, địa chỉ chi tiết từ 2 đến 255 ký tự, tỉnh hoặc thành phố và vị trí trên bản đồ. Khách có thể nhập khoảng trắng trong số điện thoại. Phường, xã và quận, huyện chưa bắt buộc.

Hai người nhận có thể cùng địa chỉ. Mỗi dòng tính phí riêng. Nếu giỏ có 50 hộp mà khách mới chia 45 hộp, trang đặt hàng báo còn 5 hộp chưa phân bổ và giữ thông tin đã nhập.

**Chia quà theo điểm giao.** Khi có nhiều dòng trong giỏ và nhiều điểm giao, khách chọn số hộp của từng dòng cho mỗi nơi. Hai mẫu thiệp trên cùng một loại quà là hai dòng riêng. Có thể chia một dòng cho nhiều nơi. Mỗi cặp dòng và điểm giao chỉ xuất hiện một lần. Tổng mỗi dòng phải khớp giỏ, tổng mỗi nơi phải khớp số hộp giao. Nếu chỉ có một dòng hoặc một nơi, Backend có thể tự chia.

Ví dụ, giỏ có 7 hộp thiệp A và 3 hộp thiệp B. An nhận 6 A, Bình nhận 1 A và 3 B. Nếu Bình chọn 2 A và 2 B, tổng vẫn là 10 nhưng thiếu 1 B và thừa 1 A. Khách cần chỉnh lại trước khi đặt. Với UC-12, sau khi nhập CSV, khách kiểm tra cách chia trên cùng biểu mẫu. Việc chia quà không thay đổi bậc chiết khấu theo sản phẩm.

#### Lưu thông tin đặt hàng đang nhập

Mỗi tài khoản có một bản nháp dùng chung giữa các thiết bị. Khi khách tạm dừng nhập khoảng hai giây, giao diện lưu các điểm giao, số hộp, ghim bản đồ, mã giảm giá và thông tin hóa đơn. Cho phép lưu khi còn thiếu thông tin. Với doanh nghiệp, chỉ lưu các dòng người nhận đã đọc từ CSV. Không lưu tệp gốc hay tự thêm người nhận vào sổ địa chỉ.

Khi quay lại, khách chọn **Tiếp tục** hoặc **Bắt đầu lại**. Bắt đầu lại xóa nháp và giữ giỏ. Đăng xuất chỉ xóa dữ liệu trên giao diện. Bản nháp hết hạn sau 12 giờ kể từ lần lưu thay đổi gần nhất. Xem lại hoặc gửi lại nội dung cũ không gia hạn.

Bản nháp không tạo đơn, giữ hàng hay trừ lượt voucher. Khi tiếp tục, giữ thông tin người nhận và kiểm tra lại giỏ, giá, tồn kho, phân bổ số hộp, voucher và phí giao hàng. Nếu tạo đơn thất bại, giữ nháp. Nếu đã tạo đơn, xóa nháp ngay cả khi đơn còn chờ thanh toán. Khách theo dõi đơn đó trong lịch sử.

### UC-09. Chọn vị trí và tính phí giao hàng

Khách chọn tỉnh hoặc thành phố, sau đó chọn phường, xã hoặc đặc khu trực thuộc. Khách nhập số nhà, tên đường và xác nhận vị trí giao trên bản đồ. Nếu không muốn chia sẻ vị trí hiện tại, khách có thể tự đặt ghim.

Khi đổi tỉnh, bỏ lựa chọn cấp xã cũ. Khi đổi địa chỉ, yêu cầu xác nhận lại ghim trước khi tính lại phí. Danh mục hành chính không cung cấp tọa độ số nhà. Đơn đã đặt giữ nguyên địa chỉ tại thời điểm mua.

#### Sổ địa chỉ

Khách chủ động lưu địa chỉ để dùng lại. Cá nhân lưu tối đa 20 địa chỉ, doanh nghiệp 100. Có thể đặt tên như Nhà riêng hoặc Công ty. Cho phép lưu nhiều người nhận ở cùng một nơi. Giới hạn này chỉ áp dụng cho sổ địa chỉ. Khi nhập CSV, không tự lưu người nhận.

Địa chỉ đầu tiên là mặc định. Khách có thể đổi mặc định bất cứ lúc nào. Nếu xóa địa chỉ mặc định, chọn địa chỉ được thêm gần nhất còn lại. Sửa địa chỉ cũ không làm thay đổi thứ tự thêm. Khi sổ trống, khách nhập mới.

Khi lưu, bắt buộc chọn đúng phường, xã hoặc đặc khu thuộc tỉnh đã chọn và xác nhận ghim. Khi dùng lại, chỉ điền thông tin cho điểm giao đang chọn. Khách nhập số hộp và xem phí mới trước khi đặt. Thay đổi trong sổ không làm đổi đơn đã đặt.

### UC-10. Chiết khấu theo số lượng và miễn Premium

Khách cá nhân và doanh nghiệp hưởng cùng mức giảm. Trong một đơn, cộng số hộp cùng mã kể cả khi khác thiệp, lời chúc hoặc địa chỉ nhận. Mỗi mã hưởng một mức giảm trên toàn bộ tiền hàng của mã đó. Không cộng khác mã hoặc khác đơn.

Khi quản trị viên tạo hộp quà qua API-39 và không chỉ định mức giảm, hệ thống lưu ba bậc mặc định dưới đây cho riêng mã đó. Quản trị viên có thể thay các bậc hoặc tắt chiết khấu theo từng mã. Sản phẩm cũ giữ nguyên cấu hình. Mã không có bậc đang bật được bán theo giá gốc.

| Số hộp cùng mã | Mức giảm mặc định |
|---|---|
| 1 đến 9 | 0% |
| 10 đến 29 | 5% |
| 30 đến 99 | 10% |
| Từ 100 | 15% |

Cộng tiền giảm của từng mã để ra chiết khấu toàn đơn. Phí vận chuyển và phụ phí cá nhân hóa không được giảm theo số lượng. Khi khách đổi số lượng, tính lại bậc của mã đó trước khi áp voucher.

Làm tròn đơn giá, phụ phí mỗi hộp, tiền giảm của từng mã quà và tiền giảm voucher đến đồng gần nhất. Từ 0,5 đồng làm tròn lên. Nếu cùng mã quà có nhiều mẫu thiệp, chia tiền giảm cho các dòng sao cho tổng không đổi. Ví dụ, với mức riêng 10% từ 10 hộp, 10 hộp giá 200.001đ được giảm tổng cộng 200.001đ, kể cả khi tách thành hai dòng 5 hộp.

Cả hai loại tài khoản được miễn Premium khi gói thành viên còn hạn hoặc tiền sản phẩm sau chiết khấu đạt ít nhất 10.000.000đ. Xét trước voucher và không cộng phí vận chuyển hoặc Premium vào ngưỡng. Nếu không được miễn, tính 20.000đ cho mỗi hộp dùng Premium. Quyền miễn phí không phụ thuộc việc nhập CSV.

Ví dụ, 30 hộp cùng mã giá 400.000đ mỗi hộp được giảm 10%, còn 10.800.000đ. Cả hai loại tài khoản được miễn Premium, kể cả khi dùng thêm voucher 1.000.000đ.

### UC-11. Áp dụng mã giảm giá

Mã dùng được từ thời điểm bắt đầu đến trước thời điểm hết hạn, khi còn bật, còn lượt và đơn đạt mức tối thiểu. Đơn vừa đủ mức tối thiểu vẫn được giảm. Trang chiến dịch chỉ liệt kê mã đang trong thời gian sử dụng và còn lượt.

Xét mức tối thiểu và tính phần trăm giảm trên tiền hàng sau chiết khấu số lượng. Áp dụng trần giảm của mã phần trăm nếu có. Với cả mã phần trăm và mã giảm số tiền cố định, chỉ giảm tối đa bằng tiền hàng còn lại. Premium và phí giao hàng không tính vào ngưỡng và không được giảm.

Ví dụ, 10 hộp giá 200.000đ được chiết khấu 5% còn 1.900.000đ. Mã 10% giảm 190.000đ. Mã yêu cầu đơn từ 2.000.000đ không áp dụng được, kể cả khi cộng phí giao hàng và Premium thì tổng vượt mức này.

Kiểm tra mã và xem bản nháp chưa giữ lượt. Khi đặt đơn, Backend kiểm tra lại giỏ và mã. Nếu mã không còn hợp lệ hoặc khách khác đã dùng lượt cuối, giữ nguyên giỏ, bản nháp và tồn kho. Khách có thể đổi hoặc bỏ mã rồi xác nhận lại.

### UC-17. Xem lời chúc qua mã QR

Mỗi thiết kế có QR dùng một mã cho mỗi đơn hàng. Ví dụ, 100 hộp dùng cùng thiết kế và lời chúc trong một đơn sẽ in cùng một mã. Nếu khách đặt lại thiết kế này, đơn mới có mã riêng. Hủy một đơn không làm mất lời chúc trên các thiệp thuộc đơn khác.

Người nhận có thể mở thiệp mà không cần đăng nhập sau khi đơn được thanh toán và mã được kích hoạt. Thiệp vẫn mở được sau khi giao quà, không có thời hạn mặc định. Khi đơn bị hủy, người nhận không còn xem được thiệp.

Nếu không thể mở thiệp, trang chỉ hiện “Thiệp này hiện chưa khả dụng”. Không hiển thị thông tin người gửi, người nhận hay nội dung thiệp và không tính lượt quét.

Mỗi lần người nhận mở thiệp thành công, trang gửi một lượt quét. Với cùng địa chỉ IP và cùng mã QR, chỉ 10 lượt đầu trong 5 phút được tính vào báo cáo. Từ lượt thứ 11, các lượt được lưu đều có cờ nghi ngờ và cảnh báo an toàn. Nếu đã ghi 30 lượt trong phút vừa qua, tạm ngừng ghi thêm cho cặp IP và mã đó. Người nhận vẫn xem được thiệp.

### UC-18. Nhắc lịch qua Brevo

Lúc 08:00 giờ Việt Nam mỗi ngày, Backend xét kỳ gần nhất chưa qua của sự kiện đang bật. Sự kiện lặp hằng năm từ ngày đã lưu. Ngày 29/2 được nhắc vào 28/2 ở năm thường. Từ ngày bắt đầu nhắc đến hết ngày diễn ra, chỉ gửi một lần. Sau khi Brevo nhận thư, lưu năm diễn ra vào `nam_nhac_gan_nhat`. Ví dụ thư tháng 12 cho sự kiện tháng 1 ghi năm sau, không gửi lại khi sang năm.

Mỗi đầu giờ, xét toàn bộ giỏ sau ít nhất 24 giờ kể từ lần thêm, sửa số lượng hoặc xóa sản phẩm gần nhất. Mỗi giỏ được nhắc một lần đến khi thay đổi. Không gửi nếu khách đã đặt hết giỏ. API-60 dùng cùng quy tắc. Nếu Brevo báo lỗi, lần sau thử lại khi vẫn đủ điều kiện. Thư dùng `utm_source=email`, `utm_medium=reminder` và mã chiến dịch `event_reminder`, `abandoned_cart` hoặc `premium_renewal`.

## 2. Quy tắc trạng thái đơn hàng

Đơn mới ở trạng thái `pending`. Khi PayOS xác nhận thu tiền thành công, giao dịch và đơn hàng lưu `PAID` trong MySQL. API-24 trả `data.trangThai` là `paid` và `data.thanhToan.trangThai` là `PAID`. Quản trị viên dùng API-33 để chuyển lần lượt sang `preparing`, `shipping` rồi `delivered`. Bỏ qua bước chuẩn bị trả HTTP 400 với mã `INVALID_ORDER_STATUS`.

Chủ đơn chỉ được hủy khi đơn còn `pending` hoặc `paid`. Đơn chuyển sang `cancelled`. Từ lúc chuẩn bị quà hoặc khi đơn đã hủy, API-25 trả HTTP 400 với mã `ORDER_CANCEL_LOCKED`. Đơn đã thu tiền cần vô hiệu hóa QR và ghi `REFUND_PENDING` để đối soát. Nếu tiền đến sau khi hủy, đơn vẫn giữ `cancelled`. Trạng thái chờ hoàn tiền chưa xác nhận khách đã nhận lại tiền.

API-33 hiện cập nhật trạng thái chung của đơn. Phần theo dõi tiến độ riêng từng điểm giao theo REQ-016 còn chờ triển khai.

Đơn chờ thanh toán được giữ hàng 15 phút từ lúc tạo. Tạo lại mã QR không gia hạn. Mỗi phút, Backend kiểm tra các đơn quá hạn. Đơn chưa tạo giao dịch có thể hủy ngay trong lượt kiểm tra. Nếu đã có giao dịch, chỉ hủy khi PayOS xác nhận tất cả đã đóng và chưa thu tiền. Nếu chưa rõ kết quả, giữ nguyên đơn để đối soát.

Khi hủy do hết hạn, hoàn kho và lượt voucher một lần, giữ lịch sử đơn và giữ nguyên giỏ hiện tại. Khách có thể chọn đặt lại từ lịch sử. Trước khi đặt lại, cần kiểm tra giá, tồn kho, thiết kế và ưu đãi hiện hành.

### Xác nhận thanh toán và ghi nhận doanh thu

Với đơn quà, API-27 trả HTTP 400 và ghi cảnh báo `INVALID_PAYMENT_SIGNATURE` nếu chữ ký sai. Nếu chữ ký hợp lệ nhưng số tiền khác giao dịch hoặc đơn, mã cảnh báo là `PAYMENT_AMOUNT_MISMATCH`. Cả hai trường hợp đều giữ nguyên trạng thái đơn.

Thông báo thành công lặp lại cho cùng giao dịch chỉ ghi nhận tiền một lần. Phần đo lường theo REQ-019 cần ghi `begin_checkout` khi khách bắt đầu đặt hàng và `purchase` khi đơn lần đầu chuyển sang `paid`. Hai sự kiện còn chờ tích hợp. Xem [quy tắc đối soát](03-erd-api-spec.md) và [kế hoạch kiểm thử](../../tests/ke-hoach-kiem-thu.md).

## 3. Yêu cầu phi chức năng cốt lõi

- Hiệu năng và SEO: điểm Google Lighthouse trên trang chủ và trang sản phẩm đạt SEO từ 90 trở lên, Performance từ 85 trở lên, Best Practices từ 90 trở lên; API lọc sản phẩm trung bình dưới 300ms; lọc chéo Dashboard dưới 2 giây.
- An toàn và niềm tin TMĐT: đáp ứng đủ 6 yếu tố (Toàn vẹn HMAC, Chống chối bỏ bằng hóa đơn PDF và audit log, Xác thực JWT/RBAC, Bảo mật bcrypt/HTTPS, Quyền riêng tư theo chủ đơn, Sẵn sàng bằng rate-limit chống spam).
- Tương thích thiết bị: giao diện Responsive trên Mobile (`375px`), Tablet (`768px`) và Desktop (`1440px`), trang lời chúc QR tải dưới 3 giây trên điện thoại.

## UC-21. Đánh giá hộp quà

Cá nhân hoặc doanh nghiệp mở đơn đã giao, chọn sản phẩm, chấm từ 1 đến 5 sao và có thể viết nhận xét. Mỗi cặp đơn và sản phẩm chỉ nhận một đánh giá dù có nhiều thiệp hoặc điểm giao. Khách mua lại trong đơn khác được đánh giá lần nữa.

Chủ đơn có thể sửa đánh giá. Nếu quản trị viên đã ẩn, bản sửa vẫn bị ẩn đến khi được khôi phục. Cả hai thao tác kiểm duyệt đều phải có lý do. Điểm và số lượt công khai chỉ tính các đánh giá đang hiển thị.

Chủ đánh giá có thể thêm, thay hoặc gỡ tối đa 5 ảnh PNG/JPEG, mỗi ảnh tối đa 5 MiB và 25 triệu điểm ảnh. Khi thay ảnh thất bại, giữ ảnh trước đó. Việc sửa ảnh giữ nguyên trạng thái kiểm duyệt.

## UC-22. Gợi ý hộp quà theo ngân sách

Khách nhập số hộp và ngân sách cho cả đơn. Nếu chọn dịp hoặc logo, chỉ hiển thị quà khớp điều kiện. Mỗi phương án giả định khách mua toàn bộ số lượng của một sản phẩm. Không tự tăng ngân sách hoặc giảm số lượng. Khi không có kết quả, cho khách tự sửa bộ lọc.

Ưu tiên số hộp đã giao, sau đó đến điểm trung bình và số lượt đánh giá công khai. Không giữ hàng khi xem gợi ý. Giỏ hàng và đơn hàng kiểm tra lại giá và tồn kho.

### Khám phá quà ngoài bộ lọc ngân sách

API-72 đến 75 trả tối đa 8 quà còn hàng mỗi danh sách. Khách có thể xem quà tương tự hoặc bán chạy. Chỉ người mua đăng nhập được xem lịch sử của mình trong 30 ngày và danh sách dành cho mình. Khi chưa có lịch sử, ưu tiên quà bán chạy rồi quà mới. Các danh sách này dùng giá cơ bản, không thay báo giá API-71.

### Chọn người nhận

Quản trị viên có thể chọn nhiều nhóm người nhận cho mỗi hộp quà. Ví dụ, một hộp quà có thể phù hợp với cả đối tác và khách hàng. Khi khách chọn “Đối tác”, chỉ gợi ý những hộp quà thuộc nhóm này. Nếu không tìm thấy quà phù hợp, khách có thể bỏ bộ lọc để xem thêm lựa chọn. Không suy đoán nhóm người nhận từ dữ liệu cá nhân.

### UC-23. Tư vấn chọn quà

Khách hỏi về quà hoặc cách mua hàng. DeepSeek phân loại và trích tiêu chí. Backend hỏi thêm số lượng, tổng ngân sách nếu thiếu và đối chiếu giá, tồn kho bằng UC-22. Khách có thể chuyển sang bộ lọc khi AI bận. Xem [API-76](03-erd-api-spec.md#api-76).
