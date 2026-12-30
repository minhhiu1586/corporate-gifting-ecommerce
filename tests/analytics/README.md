# Kiểm chứng M5.3

Hợp đồng và bàn giao: [05-event-tracking.md](../../docs/specs/05-event-tracking.md).

## Kiểm thử backend

Trong `src/backend`, chạy `mvn test` bằng JDK 21. Số test hiện tại và nền develop được ghi
trong `results/analytics/m5-3/unit_verification.json`. Không cần MySQL cho bộ test này.

## HTTP và MySQL thật

Từ thư mục gốc:

```powershell
python tests/analytics/verify_mysql.py --java-home "C:/duong-dan/jdk-21" --maven "C:/duong-dan/mvn.cmd"
```

Runner dùng MySQL cài sẵn, tạo lại schema thử `corporate_gifting_m53_24110173` trên instance
loopback riêng cổng 3308 rồi dừng server khi kết thúc. Có thể truyền `--mysql-home` nếu cần.
Từ chối dùng server đang chiếm cổng; không kết nối database nhóm, không gọi dịch vụ ngoài.

Năm test tích hợp được gọi riêng qua runner, kiểm tra HTTP/JWT/JPA/MySQL thật, request đồng thời,
thanh toán không hợp lệ, ranh giới thời gian và 6.000 log M1.3. Không chạy ngầm trong `mvn test`.

Minh chứng JSON: [results/analytics/m5-3](../../results/analytics/m5-3/).
Phạm vi, giới hạn, quy ước tính và điều kiện nghiệm thu frontend nằm trong tài liệu bàn giao ở đầu trang.
