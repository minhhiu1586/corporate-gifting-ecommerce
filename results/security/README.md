# Kiểm tra xác thực và quyền truy cập

Ngày 31/12/2026, mã nguồn 7149873. Xem [môi trường kiểm thử](../README.md) và [kết quả từng ca](kiem-thu.csv).

## Các ca đã chạy

Cả 40 ca dưới đây đều đạt. Các ca này nằm trong tổng số 535 ca JUnit. Một số ca kiểm tra cả cách API trả lỗi và cấu trúc phản hồi.

| Lớp kiểm thử | Số ca | Nội dung tiêu biểu |
|---|---:|---|
| AuthApiContractTest | 15 | Từ chối đăng ký với vai trò quản trị viên, xử lý cookie làm mới phiên bị thiếu hoặc sai định dạng. |
| JwtServiceTest | 8 | Từ chối làm mới phiên khi mã hết hạn, ký bằng khóa khác hoặc dùng sai loại mã. |
| AuthCookieServiceTest | 5 | Kiểm tra thuộc tính bảo mật theo cấu hình và xóa cookie đúng đường dẫn khi đăng xuất. |
| LoginAttemptServiceTest | 6 | Khóa tài khoản và ghi cảnh báo ở lần đăng nhập sai thứ năm. Xóa bộ đếm sau khi đăng nhập thành công. |
| OrderAccessServiceTest | 6 | Cho phép chủ đơn đọc đơn. Từ chối yêu cầu đọc hoặc khóa đơn của khách khác. |

## Kiểm tra qua HTTP với MySQL riêng

| Tình huống | HTTP thực tế |
|---|---:|
| Chưa đăng nhập, xem giỏ hàng | 401 |
| Khách hàng gọi API kiểm tra quyền quản trị | 403 |
| Quản trị viên gọi cùng API khi còn quyền | 200 |
| Dùng lại mã truy cập cũ sau khi bị hạ quyền | 401 |
| Dùng lại mã đó sau khi tài khoản bị vô hiệu hóa | 403 |

Hai dòng đầu do LocalEvidenceTest kiểm tra trước khi đo độ trễ. Ba dòng sau thuộc ca `oldAccessTokenCannotRetainAdminOrDisabledAccess` trong RecommendationIntegrationTest. Xem [tổng hợp MySQL](../mysql.csv).

## Phạm vi nghiệm thu I.3.3

Kết quả trên xác nhận hành vi trong các tình huống đã thử. Bộ JUnit còn có PayOsVietQrGatewayTest kiểm tra đối soát bằng phản hồi giả lập. Đợt này chưa kiểm tra PayOS thật, cookie trên trình duyệt qua HTTPS hoặc đánh giá đầy đủ các yêu cầu SQLi, XSS và CSRF. Giữ trạng thái đang thực hiện cho đến khi nhóm đối chiếu đủ minh chứng.
