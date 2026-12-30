# Minh chứng kiểm thử Backend ngày 31/12/2026

Bản kiểm tra dựa trên commit 7149873. Tất cả kết quả dưới đây được thu trên máy phát triển. Các tệp CSV chỉ lưu số liệu và tên ca kiểm thử.

| Nội dung | Kết quả | Minh chứng |
|---|---|---|
| Maven và JUnit | 535/535 ca đạt trong 65 lớp, không bỏ qua ca nào | [Kết quả từng lớp](junit.csv) |
| MySQL riêng | 61 ca chạy lại và 1 ca đo bổ sung đều đạt | [Kết quả 5 lớp](mysql.csv) |
| Xác thực và phân quyền | 40 ca chọn từ bộ JUnit cùng các kiểm tra qua HTTP | [Báo cáo bảo mật](security/README.md) |
| Độ trễ | 150 lượt đo trên 3 API | [Bảng số liệu và cách đo](benchmarks/README.md) |

Không cộng các hàng để tính số ca kiểm thử độc lập. Cột seconds trong hai bảng tổng hợp là thời gian thực thi từng lớp, có thể gồm cả thời gian khởi tạo ứng dụng.

## Môi trường và cách đối chiếu

Chạy `mvn -o test` trong src/backend bằng JDK 24.0.2 trên Windows. Dự án đặt mục tiêu Java 21. Bộ kiểm thử mặc định dùng H2 cho các ca cần cơ sở dữ liệu. Kết quả lấy từ XML của Maven Surefire trước khi chạy riêng các ca MySQL.

Lượt thứ hai dùng MySQL 9.6.0 trên 127.0.0.1, cổng 33219. Tạo cơ sở dữ liệu thử trống từ bản sao cấu trúc 24 bảng, áp dụng [SQL phân loại hộp quà](../data/migrations/UC-22-doi-tuong-nhan-qua.sql) và chạy [kiểm tra cấu trúc](../data/kiem-tra-cau-truc.sql). Chỉ dùng dữ liệu giả lập. Không trỏ bộ kiểm thử vào cơ sở dữ liệu chung vì các ca có ghi dữ liệu.

Đặt spring.datasource.url và tài khoản kết nối cho cơ sở dữ liệu thử, chọn com.mysql.cj.jdbc.Driver và đặt spring.jpa.hibernate.ddl-auto=validate. Dùng tối đa 4 kết nối Hikari cho mỗi nhóm, tối thiểu 1 kết nối rảnh. Maven chạy với forkCount=0. Trong lượt này LocalEvidenceTest#localLatency chạy trước bốn lớp sau.

- RecommendationIntegrationTest kiểm tra gợi ý, quyền truy cập, trang Swagger UI và tài liệu OpenAPI qua HTTP.
- OrderGreetingQrTest kiểm tra luồng đơn hàng và QR lời chúc.
- PaymentConcurrencyTest kiểm tra thanh toán đồng thời và đối soát khi thiếu webhook.
- PremiumIntegrationTest kiểm tra quyền lợi và gia hạn Premium.

## Việc còn lại của M7.1

Đối chiếu lại trên Java 21 và MySQL 8.0, triển khai Backend rồi đo lại qua HTTPS. Cần bổ sung minh chứng bảo mật trên môi trường triển khai và hoàn thành phần báo cáo Word. Đợt này chưa gọi dịch vụ trả phí hay xác nhận giao dịch thật. Trạng thái nghiệm thu chung của nhóm giữ nguyên.
