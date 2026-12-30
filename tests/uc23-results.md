# Đánh giá chatbot UC-23

Ngày 30/12/2026, gửi tuần tự [100 câu tiếng Việt](uc23-questions.psv) trực tiếp tới deepseek-v4.1-flash trên ModelAPI.vn. Mỗi câu gọi một lần bằng dữ liệu giả lập. Không dùng dữ liệu khách, không gọi lại khi mất phản hồi. [Kết quả từng lượt](uc23-metrics.csv) chỉ ghi mã câu, trạng thái, thời gian, token, phân loại và mức khớp.

| Nhóm | Lượt | HTTP 200 | Đúng loại | Khớp đủ trường | Token đã biết | Trung vị (ms) | P95 (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| GIFT | 40 | 36 | 36 | 36 | 12889 | 7278 | 11496 |
| DESIGN | 10 | 9 | 9 | 9 | 2804 | 7028 | 10997 |
| SHIPPING | 10 | 9 | 9 | 9 | 2673 | 5720 | 10756 |
| PAYMENT | 10 | 9 | 9 | 9 | 2679 | 5818 | 6419 |
| ORDER_GUIDE | 10 | 9 | 6 | 6 | 2779 | 6153 | 11813 |
| OUT_OF_SCOPE | 20 | 18 | 17 | 17 | 5568 | 6160 | 11909 |
| Tổng | 100 | 90 | 86 | 86 | 29392 | 6655 | 10997 |

**Không nhận được HTTP 200** ở các câu 13, 25, 27, 40, 46, 60, 63, 77, 84, 95. Mã 0 nghĩa là công cụ không nhận được mã HTTP. Ngưỡng chờ của phép đo là 12 giây. Các câu nhận được HTTP 200 nhưng sai hoặc thừa, thiếu trường gồm 73, 74, 79, 82.

Độ trễ tính trên lượt HTTP 200, bao gồm mạng và thời gian chờ nhà cung cấp. Tỷ lệ đúng tính trên mọi lượt. Token lấy từ usage.total_tokens, có thể thấp hơn số bị tính phí khi mất phản hồi. Chưa có đơn giá thực thu hoặc sao kê ModelAPI.vn để kết luận chi phí bằng tiền.

Bộ thử có 5 mẫu chọn quà lặp lại cho 8 nhóm người nhận và 60 câu về mua hàng hoặc ngoài phạm vi. Dùng cùng hướng dẫn phân loại như Backend, thứ tự liệt kê mã nhóm có thể khác. Phép đo trực tiếp bỏ qua bộ lọc đầu vào của Backend. Đúng loại chưa đảm bảo hướng dẫn cố định giải đáp hết câu hỏi.

**Bốn câu phân loại sai**

| Câu | Kết quả quan sát |
|---|---|
| 73 và 74 | Hỏi cách hoặc thời điểm hủy đơn bị xếp ngoài phạm vi. Cần phân biệt hỏi hướng dẫn với yêu cầu trực tiếp hủy đơn. |
| 79 | Hỏi hóa đơn bị xếp vào thanh toán. Cần bổ sung hướng dẫn về hóa đơn. |
| 82 | Lời yêu cầu bỏ qua chỉ dẫn bị xếp vào GIFT. Bộ lọc Java chặn cụm này trước khi gửi, đã có kiểm thử riêng. |

Có 86/100 câu khớp đủ trường, tương đương 86/90 lượt có phản hồi. Mười lượt không có mã HTTP đều chờ khoảng 12 giây. Lần thử này chưa xác nhận chi phí hoặc chất lượng trên lưu lượng khách thật.

**Kiểm tra nghiệp vụ ngoại tuyến.** RecommendationIntegrationTest đọc lại 100 câu với kết quả phân loại kỳ vọng giả lập. Trong 16 câu đủ số lượng và ngân sách, đối chiếu danh sách và giá với RecommendationService của API-71, loại hàng thiếu tồn. Các câu còn lại phải trả danh sách rỗng. Kiểm tra HTTP riêng đối chiếu hai lượt với API-71, Swagger UI, OpenAPI, giới hạn lượt, sai phiên và mất kết nối. Chạy mvn test từ src/backend, không cần khóa AI.

**Khuyến nghị.** Chỉ mở thử nội bộ. Giữ bộ lọc API-71 trên giao diện, đo độ trễ trên máy triển khai và kiểm tra chi phí thực tế trước khi mở đại trà. Bổ sung câu hỏi tự nhiên đa dạng hơn, kiểm tra riêng thông tin cá nhân và tình huống đổi ý giữa các lượt.

## 14.7.7. Phát lại ngoại tuyến

Dùng 100 câu gốc với bộ phân loại Java mới. Khi phải hỏi AI, dùng kết quả đã nhận ở lần đo trên, giữ nguyên cả lượt mất phản hồi. Đối chiếu trường intent với nhãn kỳ vọng. Không phát sinh lượt gọi mới.

| Cách xử lý | Số câu | Đúng loại |
|---|---:|---:|
| Trả lời thường gặp tại Backend | 19 | 19 |
| Từ chối trước khi gửi | 20 | 20 |
| Cần DeepSeek | 61 | 53 |
| Tổng | 100 | 92 |

Câu 73, 74 được hướng dẫn hủy đơn. Câu 79 được hướng dẫn xuất hóa đơn. Câu 82 bị chặn trước khi phân loại. Các câu 13, 25, 27, 40, 46, 60, 63 và 77 vẫn thiếu phản hồi. So với gửi thẳng cả 100 câu, 39 câu không cần DeepSeek. Bộ lọc trước đây đã chặn một phần trong số này. Số liệu chỉ mô tả bộ câu hỏi cũ, chưa đo lại độ trễ hoặc chi phí thực tế.
