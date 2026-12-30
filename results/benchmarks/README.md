# Độ trễ API trên máy phát triển

Ngày 31/12/2026, cả 150 yêu cầu đo đều trả HTTP 200 và success bằng true. Đơn vị trong bảng là mili giây. [Dữ liệu gốc](ket-qua-do-luong.csv) lưu thời gian theo micro giây.

| Mã trong CSV | API GET | Trung bình | Trung vị | P95 | Lâu nhất |
|---|---|---:|---:|---:|---:|
| detail | `/api/v1/products/{slug}` | 20.83 | 13.96 | 17.19 | 346.18 |
| recommendations | `/api/v1/products/recommendations` | 12.45 | 11.85 | 15.64 | 19.72 |
| cart | `/api/v1/cart` | 14.83 | 14.67 | 17.42 | 20.91 |

P95 là giá trị thứ 48 sau khi sắp xếp 50 mẫu từ thấp đến cao. Một lượt xem chi tiết quà mất 346,18 ms, cao hơn nhiều so với trung vị 13,96 ms. Báo cáo giữ nguyên mẫu này. Chưa đủ dữ liệu để kết luận nguyên nhân.

## Cách đo

- Java HttpClient và Spring Boot chạy trong cùng JVM, kết nối HTTP qua 127.0.0.1. MySQL 9.6 chạy trên cùng máy. JVM dùng SerialGC, tối đa 256 MB heap, giới hạn 2 bộ xử lý và TieredStopAtLevel=1.
- Tạo 20 hộp quà trong một danh mục thử. Khách chưa đăng nhập xem chi tiết và tìm 50 hộp theo dịp lễ với ngân sách 10 triệu đồng. Tài khoản thử đã đăng nhập xem giỏ trống.
- Mỗi vòng gọi lần lượt ba API, chờ phản hồi trước khi gửi yêu cầu tiếp theo. Bỏ 10 vòng làm nóng, ghi lại 50 vòng sau. Đo từ lúc gửi đến khi nhận đủ nội dung, trước khi phân tích JSON.
- Đây là phép đo tuần tự với dữ liệu nhỏ. Cần đo lại sau triển khai với dữ liệu và lưu lượng thực tế trước khi kết luận về khả năng chịu tải.

## Cách chạy lại trên cơ sở dữ liệu thử riêng

Trong bản sao làm việc, sao chép RecommendationIntegrationTest.java thành LocalEvidenceTest.java cùng thư mục. Đổi tên lớp thành LocalEvidenceTest rồi thêm phương thức dưới đây. Giữ nguyên các hàm hỗ trợ và cấu hình kiểm thử. Chạy riêng `mvn test "-Dtest=LocalEvidenceTest#localLatency"` từ src/backend với cấu hình MySQL thử đã nêu trong [báo cáo chung](../README.md). Nếu không cấu hình MySQL, hồ sơ test dùng H2. Sau khi lưu target/latency.csv, bỏ bản sao lớp thử để tránh chạy lặp.

```java
    @Test
    void localLatency() throws Exception {
        var product = gift(120000, 100, true);
        for (int i = 0; i < 19; i++) gift(130000 + i, 100, true);
        get("/api/v1/cart", false, 401);
        get("/api/v1/admin/ping", true, 403);
        var paths = List.of("/api/v1/products/" + product.getDuongDanSlug(), query + "10000000", "/api/v1/cart");
        var names = List.of("detail", "recommendations", "cart");
        var rows = new java.util.ArrayList<String>();
        rows.add("endpoint,sample,http_status,elapsed_us");
        String bearer = "Bearer " + jwt.generateAccessToken(buyer);
        for (int round = -10; round < 50; round++) {
            for (int i = 0; i < paths.size(); i++) {
                var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + paths.get(i)))
                        .timeout(Duration.ofSeconds(20));
                if (i == 2) request.header("Authorization", bearer);
                var built = request.build();
                long start = System.nanoTime();
                var response = HTTP.send(built, HttpResponse.BodyHandlers.ofString());
                long micros = (System.nanoTime() - start) / 1000;
                assertThat(response.statusCode()).isEqualTo(200);
                var body = mapper.readTree(response.body());
                assertThat(body.path("success").asBoolean()).isTrue();
                if (i == 1) assertThat(body.path("data").size()).isPositive();
                if (round >= 0) rows.add(names.get(i) + "," + (round + 1) + "," + response.statusCode() + "," + micros);
            }
        }
        Files.write(Path.of("target/latency.csv"), rows);
    }
```
