# Kiểm chứng M6.3

Hợp đồng và công thức: [06-bi-dashboard.md](../../docs/specs/06-bi-dashboard.md).
Kết quả và danh sách nghiệm thu: [results/dashboard/m6-3](../../results/dashboard/m6-3/README.md).

## Backend

Trong `src/backend`, dùng JDK 21 có sẵn và chạy `mvn test`. Bộ mặc định gồm
`DashboardIntegrationTest`: nhiều dòng hàng/điểm giao/thanh toán không làm tăng tổng đơn,
lọc danh mục/tỉnh, QR, Premium, chờ hoàn, khoảng rỗng, đầu vào sai và phân quyền.
Không cần MySQL cho bộ mặc định.

Chạy riêng kiểm thử HTTP/MySQL từ thư mục gốc:

```powershell
python tests/dashboard/verify_mysql.py --java-home "C:/duong-dan/jdk-21"
```

Có thể truyền `--maven` và `--mysql-home`. Runner chỉ dùng instance loopback riêng cổng
3310, schema `corporate_gifting_m63_24110173`; từ chối dùng server đang chiếm cổng.
Nạp bộ seed M1.3 vào 25 bảng do Hibernate tạo, thêm một quản trị viên giả lập, kiểm tra
5 nhóm qua HTTP thật và JWT thật. Ba nhà cung cấp PayOS, email và media được mock;
không gọi dịch vụ ngoài, không kết nối database nhóm. Runner dừng MySQL của nó khi xong.
Backend thử nghiệm dùng cổng 8090; cần để cổng này trống.

## Mở giao diện để nghiệm thu

Chạy MySQL, backend và frontend theo cấu hình local của dự án. Dùng tài khoản ADMIN
của môi trường đó để mở `http://localhost:3000/admin/store?tab=analytics`, chọn tab **Báo cáo**
và thực hiện bảng nghiệm thu tại tài liệu kết quả. Các mốc đối chiếu năm 2026 chỉ áp dụng
khi database chứa đúng bộ seed M1.3, chưa trộn thêm giao dịch demo.

Bộ HTTP/MySQL phía trên tự kết thúc sau kiểm thử; không dùng nó làm server demo.
Kiểm thử API hoặc frontend build thành công không chứng minh lọc chéo, tooltip,
PNG hoặc responsive đã đạt trên trình duyệt.

## Frontend

Trong `src/frontend`:

```powershell
npm ci
npx tsc --noEmit
npx eslint src/components/dashboard src/components/admin/AdminDashboardWorkspace.tsx src/services/dashboard-service.ts src/types/dashboard.ts
npm run build
```

Build cần tải Google Fonts của layout hiện có. Máy dùng CA doanh nghiệp có thể cần
`NODE_USE_SYSTEM_CA=1` và `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` trong terminal.
Không tắt kiểm tra TLS, không sửa layout hoặc nâng phiên bản Java/Spring để chạy Dashboard.
