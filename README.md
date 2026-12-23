# Quà Tặng Việt: Hệ thống TMĐT Quà tặng doanh nghiệp và Cá nhân hóa thiệp, chữ ký điện tử

Môn học: Thương mại điện tử (`ECOM430984`), mã lớp `261ECOM430984_01`.
Giảng viên hướng dẫn: ThS. Đoàn Minh Trí.

Thành viên nhóm (phân vai theo khung 3 vai trò môn học):
- Nguyễn Minh Hiếu (`24110211`): SV1 (Backend, Services và Security).
- Đặng Nhật Phúc (`24110304`): SV2 (Frontend và Digital Marketing).
- Trần Đặng Thị Kim Cương (`24110173`): SV3 (Data và Interactive Dashboard).

## 1. Giới thiệu đề tài

Hệ thống phục vụ nhu cầu đặt quà tặng doanh nghiệp (B2B2C) kết hợp cá nhân hóa hộp quà và thiệp điện tử:

- Giao diện và hiệu ứng theo dịp lễ (Tết, Noel, 8/3, Trung thu, 20/11) cấu hình từ trang quản trị.
- Trình thiết kế hộp quà và thiệp trên Canvas/SVG: chọn mẫu theo dịp, sửa lời chúc, tải logo công ty, chèn sticker, ký chữ ký điện tử, chọn gói nâng cấp (mẫu Luxury, font thư pháp, QR video) và tự sinh mã QR dẫn tới trang lời chúc cho người nhận (`/greeting/:code`).
- Đặt hàng số lượng lớn giao nhiều địa chỉ: áp dụng chiết khấu bậc theo số lượng, nhập tay hoặc tải lên file CSV danh sách địa chỉ, chọn vị trí trên bản đồ Leaflet để tính phí vận chuyển, thanh toán Sandbox (PayOS VietQR hoặc VNPay Sandbox) và xuất hóa đơn PDF có mã xác thực.
- Tiếp thị số và đo lường: tối ưu SEO trên Next.js (SSR, Meta/OG, `sitemap.xml`, `robots.txt`, JSON-LD), trang chiến dịch gắn tham số UTM, mã giảm giá, email tự động nhắc sự kiện khách hàng đã lưu và ghi nhận sự kiện hành vi người dùng.
- Trang Admin BI Dashboard dùng Apache ECharts để vẽ biểu đồ xu hướng mùa vụ, tỷ lệ quét QR lời chúc, cơ cấu combo quà, bản đồ đơn hàng Việt Nam, phễu chuyển đổi UTM và theo dõi an toàn vận hành (có lọc động, lọc chéo và xem chi tiết).

## 2. Công nghệ sử dụng

| Thành phần | Công nghệ |
| --- | --- |
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Framer Motion |
| Canvas và QR | Fabric.js (hoặc React-Konva), `react-signature-canvas`, `qrcode` |
| BI Dashboard | Apache ECharts (`echarts-for-react`) |
| Backend | Java 17/21, Spring Boot 3, Spring Data JPA, Spring Security (JWT), OpenPDF, ZXing |
| Cơ sở dữ liệu | MySQL 8.0 |
| Dịch vụ tích hợp | PayOS (VietQR động), Brevo (Email REST API), Cloudinary, Leaflet (OpenStreetMap) và Haversine |
| Triển khai | Vercel (Frontend), Render hoặc Railway (Backend), Aiven hoặc TiDB Cloud (MySQL) |

## 3. Cấu trúc thư mục

```text
corporate-gifting-ecommerce/
├── docs/                  # Phân công, quy ước kỹ thuật, bàn giao, tiến độ và tài liệu đặc tả (specs/)
├── members/               # Thư mục làm việc, README và nhật ký tiến độ từng thành viên
├── data/                  # Script sinh dữ liệu mẫu (sản phẩm, đơn hàng, log hành vi) và danh mục tài nguyên
├── src/
│   ├── frontend/          # Mã nguồn Next.js (Storefront, Canvas Studio, Greeting QR, Admin BI)
│   └── backend/           # Mã nguồn REST API Java Spring Boot 3 + Spring Data JPA
├── tests/                 # Kiểm thử API, bảo mật, kịch bản E2E và bảng Test Case IEEE 829
└── results/               # Minh chứng Google Lighthouse, kết quả test bảo mật, độ trễ và kịch bản demo
```

## 4. Hướng dẫn chạy cục bộ

```bash
# 1. Khởi chạy MySQL 8.0 bằng Docker
docker compose up -d mysql

# 2. Cài đặt và chạy Backend Spring Boot (sau khi hoàn thành Module 1)
cd src/backend
./mvnw spring-boot:run

# 3. Cài đặt và chạy Frontend (sau khi hoàn thành Module 2)
cd src/frontend
npm install
npm run dev
```

## 5. Danh mục tài liệu

- Phân công nhiệm vụ theo module: [docs/phan-cong.md](docs/phan-cong.md)
- Quy ước kỹ thuật và bảo mật: [docs/quy-uoc-ky-thuat.md](docs/quy-uoc-ky-thuat.md)
- Bảng bàn giao giữa các module: [docs/ban-giao.md](docs/ban-giao.md)
- Theo dõi tiến độ: [docs/tien-do.csv](docs/tien-do.csv)
- Tài liệu phân tích và thiết kế (Module 0):
  - Bảng tính yêu cầu, Actor, Use Case và đặc tả 12 trường (dễ chỉnh sửa/bổ sung): [docs/specs/danh-sach-yeu-cau.xlsx](docs/specs/danh-sach-yeu-cau.xlsx)
  - Bảng tính hợp đồng 41 REST API kết nối FE và BE: [docs/specs/danh-sach-api.xlsx](docs/specs/danh-sach-api.xlsx)
  - Sơ đồ thiết kế đen trắng (mở trực tiếp bằng draw.io): [use-case-diagram.drawio](docs/diagrams/use-case-diagram.drawio), [class-diagram.drawio](docs/diagrams/class-diagram.drawio), [erd.drawio](docs/diagrams/erd.drawio), [dfd.drawio](docs/diagrams/dfd.drawio) và [architecture.drawio](docs/diagrams/architecture.drawio)
  - Ảnh sơ đồ đã xuất sẵn để chèn báo cáo: [docs/diagrams/images/README.md](docs/diagrams/images/README.md)
  - [docs/specs/01-overview-brd-stories.md](docs/specs/01-overview-brd-stories.md)
  - [docs/specs/02-usecase-srs.md](docs/specs/02-usecase-srs.md)
  - [docs/specs/03-erd-api-spec.md](docs/specs/03-erd-api-spec.md)
  - [docs/specs/04-ui-ux-wireframe.md](docs/specs/04-ui-ux-wireframe.md)
- Tài liệu và bảng tính kiểm thử (IEEE 829 và F12 DevTools):
  - Kế hoạch kiểm thử và hướng dẫn soi HTTP Request bằng F12: [tests/ke-hoach-kiem-thu.md](tests/ke-hoach-kiem-thu.md)
  - Bảng tính 24 Test Case (IEEE 829) và Checklist F12: [tests/danh-sach-test-case.xlsx](tests/danh-sach-test-case.xlsx)
- Bảng đối chiếu yêu cầu môn học: [docs/doi-chieu-yeu-cau.md](docs/doi-chieu-yeu-cau.md)
