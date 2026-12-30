<div align="center">

# Quà Tặng Việt

**Hệ thống Thương mại điện tử Quà tặng doanh nghiệp và Cá nhân hóa thiệp, chữ ký điện tử**

![Java](https://img.shields.io/badge/Java-21-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.5-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-UI-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Apache ECharts](https://img.shields.io/badge/Apache%20ECharts-BI%20Dashboard-AA344D?style=flat-square&logo=apacheecharts&logoColor=white)

[Tổng quan](#1-tổng-quan-dự-án) | [Kiến trúc & Sơ đồ](#2-kiến-trúc-hệ-thống-và-sơ-đồ-thiết-kế) | [Công nghệ](#3-công-nghệ-và-dịch-vụ-tích-hợp) | [Cấu trúc thư mục](#4-cấu-trúc-thư-mục) | [Cài đặt & Chạy](#5-hướng-dẫn-cài-đặt-và-chạy-cục-bộ) | [Tài liệu & Tiến độ](#6-tài-liệu-dự-án-và-tiến-độ)

</div>

## Thông tin học phần và thành viên nhóm

- **Học phần:** Thương mại điện tử (`ECOM430984`)
- **Mã lớp:** `261ECOM430984_01`
- **Giảng viên hướng dẫn:** ThS. Đoàn Minh Trí

| Mã SV | Họ và tên | Vai trò | Phạm vi phụ trách chính | Nhật ký công việc |
| :--- | :--- | :--- | :--- | :--- |
| `24110211` | **Nguyễn Minh Hiếu** | SV1 (Backend & Security) | Spring Boot 3, JPA MySQL (25 bảng), REST API, JWT HttpOnly, RBAC, PayOS, Brevo, QR, PDF | [worklog.md](members/NguyenMinhHieu/worklog.md) |
| `24110304` | **Đặng Nhật Phúc** | SV2 (Frontend & Marketing) | Next.js App Router, Seasonal Theme, Canvas Studio, Chữ ký điện tử, Leaflet, Technical SEO, UTM | [worklog.md](members/DangNhatPhuc/worklog.md) |
| `24110173` | **Trần Đặng Thị Kim Cương** | SV3 (Data & BI Dashboard) | Seed Data 12 tháng, truy vấn phân tích MySQL, Admin BI Dashboard (ECharts), Giám sát an toàn | [worklog.md](members/TranDangThiKimCuong/worklog.md) |

## 1. Tổng quan dự án

**Quà Tặng Việt** là website đặt quà tặng doanh nghiệp theo mô hình B2B2C. Doanh nghiệp có thể tự thiết kế thiệp, thêm chữ ký điện tử và gửi lời chúc qua mã QR. Bảng dưới đây nhóm các chức năng theo ba nội dung của học phần.

| Trụ cột | Tính năng cốt lõi | Giá trị nghiệp vụ |
| :--- | :--- | :--- |
| **Website & Dịch vụ TMĐT** | Giao diện và hiệu ứng theo dịp lễ (Tết, Noel, 8/3, Trung thu, 20/11); trình thiết kế hộp quà và thiệp trực tuyến trên Canvas/SVG (logo công ty, lời chúc, sticker, chữ ký điện tử, gói nâng cấp Luxury); sinh mã QR dẫn tới trang lời chúc `/greeting/:code`; đặt hàng số lượng lớn nhiều địa chỉ giao (nhập tay, doanh nghiệp có thể nhập CSV), chiết khấu theo số lượng, tính phí vận chuyển theo tọa độ Leaflet/Haversine, thanh toán VietQR động qua PayOS và xuất hóa đơn PDF. | Doanh nghiệp có thể đặt một đơn cho nhiều người nhận, chia quà theo địa chỉ và tải hóa đơn sau khi thanh toán. |
| **Tiếp thị số & Đo lường** | Tối ưu Technical SEO trên Next.js (SSR, Meta/OpenGraph, `sitemap.xml`, `robots.txt`, JSON-LD); trang chiến dịch theo lịch sự kiện năm gắn tham số UTM; quản lý mã giảm giá (voucher); lưu ngày sự kiện doanh nghiệp và gửi email nhắc lịch tự động qua Brevo REST API; ghi nhận nhật ký hành vi mua sắm. | Nhóm tiếp thị có thể xem chiến dịch nào thu hút khách và nhắc khách đặt quà trước các dịp quan trọng. |
| **BI Dashboard & An toàn vận hành** | Bảng điều khiển quản trị trực quan với Apache ECharts gồm biểu đồ xu hướng mùa vụ (Time-series), tỷ lệ quét QR lời chúc từ người nhận, cơ cấu combo quà phổ biến, phân bố đơn hàng theo khu vực, phễu chuyển đổi UTM (hỗ trợ lọc động, lọc chéo và drill-down); giám sát an toàn đăng nhập và cảnh báo bất thường (`nhat_ky_an_toan`). | Quản trị viên có thể xem mẫu quà nào bán chạy theo mùa và kiểm tra các lượt đăng nhập bất thường. |

### Các trạng thái của đơn hàng

Khách có thể tự hủy đơn khi đang chờ thanh toán (`PENDING`) hoặc đã thanh toán (`PAID`). Khi xưởng bắt đầu chuẩn bị quà (`PREPARING`), khách không thể tự hủy vì xưởng có thể đã in thiệp hoặc bao bì riêng cho đơn đó.

Java và MySQL viết hoa tên trạng thái như trong sơ đồ. API trả về tên trạng thái viết thường.

```mermaid
flowchart LR
    P["PENDING (Chờ thanh toán)"] --> PA["PAID (Đã thanh toán)"]
    P --> C["CANCELLED (Đã hủy)"]
    PA --> PR["PREPARING (Đang chuẩn bị quà)"]
    PA --> C
    PR --> SH["SHIPPING (Đang giao hàng)"]
    SH --> D["DELIVERED (Đã giao thành công)"]
```

## 2. Kiến trúc hệ thống và sơ đồ thiết kế

Hệ thống có **3 tầng**. Next.js hiển thị giao diện, Spring Boot xử lý nghiệp vụ và MySQL 8.0 lưu dữ liệu trong 25 bảng. Hệ thống kết nối 4 dịch vụ bên ngoài qua HTTPS.

![Sơ đồ kiến trúc hệ thống 3 tầng](docs/diagrams/images/so-do-kien-truc-3-tang.png)

<details>
<summary><b>Xem thêm: Sơ đồ Use Case tổng quát (20 Use Case đến UC-21, 9 tác nhân)</b></summary>
<br />
<img src="docs/diagrams/images/use-case-diagram.png" alt="Sơ đồ Use Case Quà Tặng Việt" />
</details>

<details>
<summary><b>Xem thêm: Sơ đồ luồng dữ liệu (DFD Mức 0)</b></summary>
<br />
<img src="docs/diagrams/images/dfd-muc-0.png" alt="Sơ đồ luồng dữ liệu DFD Mức 0" />
</details>

<details>
<summary><b>Xem thêm: Sơ đồ luồng dữ liệu (DFD Mức 1)</b></summary>
<br />
<img src="docs/diagrams/images/dfd-muc-1.png" alt="Sơ đồ luồng dữ liệu DFD Mức 1" />
</details>

<details>
<summary><b>Xem thêm: Sơ đồ cơ sở dữ liệu (ERD 25 bảng, 30 khóa ngoại)</b></summary>
<br />
<img src="docs/diagrams/images/erd.png" alt="Sơ đồ cơ sở dữ liệu ERD 25 bảng" />
</details>

<details>
<summary><b>Xem thêm: Biểu đồ lớp thực thể (Class Diagram)</b></summary>
<br />
<img src="docs/diagrams/images/class-diagram-entity.png" alt="Biểu đồ lớp thực thể Quà Tặng Việt" />
</details>

<details>
<summary><b>Xem thêm: Biểu đồ lớp xử lý nghiệp vụ (Class Diagram)</b></summary>
<br />
<img src="docs/diagrams/images/class-diagram-service.png" alt="Biểu đồ lớp xử lý nghiệp vụ Quà Tặng Việt" />
</details>

### Năm sơ đồ thiết kế và tệp gốc draw.io

| Sơ đồ | Tệp nguồn (`.drawio`) | Mô tả ngắn |
| :--- | :--- | :--- |
| Use Case Diagram | [use-case-diagram.drawio](docs/diagrams/use-case-diagram.drawio) | 9 tác nhân, 20 Use Case đến UC-21 (UC-15 ngoài phạm vi) với quan hệ `include` và `extend` |
| Kiến trúc 3 tầng | [architecture.drawio](docs/diagrams/architecture.drawio) | Luồng kết nối Client, Next.js, Spring Boot, MySQL và 4 dịch vụ ngoài |
| Luồng dữ liệu (DFD) | [dfd.drawio](docs/diagrams/dfd.drawio) | Gồm 2 trang: DFD Mức 0 (Ngữ cảnh) và DFD Mức 1 (Phân rã tiến trình) |
| Cơ sở dữ liệu (ERD) | [erd.drawio](docs/diagrams/erd.drawio) | ERD gồm 25 bảng. Xem mã SQL tạo [bảng phân loại hộp quà theo đối tượng nhận](data/migrations/UC-22-doi-tuong-nhan-qua.sql) |
| Biểu đồ lớp (Class) | [class-diagram.drawio](docs/diagrams/class-diagram.drawio) | Gồm hai trang “Lớp thực thể” và “Lớp xử lý nghiệp vụ” |

## 3. Công nghệ và dịch vụ tích hợp

| Tầng / Nhóm | Công nghệ sử dụng | Vai trò trong hệ thống |
| :--- | :--- | :--- |
| **Frontend** | Next.js (App Router), TypeScript strict, Tailwind CSS, shadcn/ui, Framer Motion | Giao diện cửa hàng SSR tối ưu SEO, hiệu ứng chuyển mùa theo dịp lễ |
| **Thiết kế & Bản đồ** | Fabric.js, `react-signature-canvas`, Leaflet (OpenStreetMap) | Trình thiết kế thiệp/hộp quà trực tuyến, ký tên điện tử, chọn tọa độ giao hàng |
| **BI Dashboard** | Apache ECharts (`echarts-for-react`) | 5+ biểu đồ phân tích tương tác, lọc chéo và xem chi tiết |
| **Backend** | Java 21, Spring Boot 3.4.5, Spring Data JPA (Hibernate), Jakarta Validation | REST API chuẩn `/api/v1`, nghiệp vụ giỏ hàng, chiết khấu theo số lượng, đơn đa điểm |
| **Bảo mật** | Spring Security, JWT Bearer và Refresh Token trong cookie HttpOnly, BCrypt, RBAC, HMAC-SHA256 | Xác thực phiên an toàn, phân quyền vai trò, khóa tài khoản sau 5 lần sai mật khẩu |
| **Tiện ích Backend** | OpenPDF, ZXing, Spring `@Scheduled` | Xuất hóa đơn PDF kèm mã xác thực, sinh ảnh mã QR, chạy tác vụ nhắc lịch sự kiện |
| **Cơ sở dữ liệu** | MySQL 8.0 (Docker Compose) | Lưu trữ 25 bảng giao dịch, thiết kế, mã QR, hành vi UTM và nhật ký an toàn |
| **Dịch vụ tích hợp** | PayOS, Brevo Email REST API, Cloudinary, Haversine | Thanh toán VietQR động và webhook, gửi email hóa đơn/nhắc lịch, lưu ảnh thiệp/logo |
| **Triển khai dự kiến** | Vercel (Frontend), Render/Railway (Backend), Aiven/TiDB Cloud (MySQL) | Triển khai thực tế phục vụ kiểm thử trực tuyến và báo cáo cuối kỳ |

## 4. Cấu trúc thư mục

```text
corporate-gifting-ecommerce/
├── docker-compose.yml            # Khởi chạy nhanh MySQL 8.0 (cổng 3307)
├── CONTRIBUTING.md               # Quy ước nhánh Git, thông điệp commit và Pull Request
├── docs/
│   ├── diagrams/                 # 5 sơ đồ .drawio và thư mục ảnh xuất sẵn (images/)
│   ├── specs/                    # Đặc tả nghiệp vụ, danh-sach-yeu-cau.xlsx, danh-sach-api.xlsx
│   ├── phan-cong.md              # Phân công công việc theo 6 module cho 3 thành viên
│   ├── quy-uoc-ky-thuat.md       # Quy chuẩn API, bảo mật, mã lỗi và đặt tên
│   ├── ban-giao.md               # Bảng bàn giao đầu ra giữa các module
│   ├── doi-chieu-yeu-cau.md      # Đối chiếu từng tiêu chí chấm điểm của đồ án
│   └── tien-do.csv               # Bảng theo dõi trạng thái tiến độ toàn nhóm
├── members/                      # Thư mục cá nhân và worklog.md của 3 thành viên
├── data/                         # Script sinh dữ liệu mẫu 12 tháng và tài nguyên ảnh
├── src/
│   ├── backend/                  # Spring Boot 3.4.5 theo phân lớp MVC (controller, service, repository, model/entity, model/dto, mapper, security, exception)
│   └── frontend/                 # Tầng View - Next.js App Router (Storefront, Canvas Studio, Admin BI)
├── tests/                        # Kế hoạch kiểm thử IEEE 829, checklist F12 và 76 ca kiểm thử
└── results/                      # Minh chứng Lighthouse, kiểm thử bảo mật và kịch bản demo
```

## 5. Hướng dẫn cài đặt và chạy cục bộ

Nếu đã có bảng đơn hàng, xem [hướng dẫn nâng cấp UC-08](data/README.md#uc-08-phân-bổ-quà-theo-điểm-giao) trước khi bật Backend để lưu từng mẫu quà theo điểm giao.

Nếu cơ sở dữ liệu vẫn còn bảng `chiet_khau_b2b`, xem [hướng dẫn chuyển đổi UC-10](data/README.md) trước khi chạy Backend.

### Yêu cầu môi trường

- Java JDK 21 trở lên và Apache Maven 3.9+
- Node.js 20 LTS
- Docker Desktop

### Các bước khởi chạy

Trước khi chạy Backend, [chọn cách tạo mới hoặc nâng cấp MySQL](data/README.md#kiểm-tra-trước-khi-chạy-backend). Nếu đã có dữ liệu, chạy [SQL chỉ đọc](data/kiem-tra-cau-truc.sql) và [kiểm tra đơn chờ thanh toán](data/README.md#uc-08-hủy-đơn-quá-hạn). **Lưu ý** Khi Backend chạy, các đơn cũ đã quá hạn cũng có thể bị hủy tự động ở cả môi trường phát triển và môi trường vận hành.

Nếu chưa có `.env`, sao chép [.env.example](.env.example) thành `.env` ở thư mục gốc. Điền thông tin kết nối MySQL và `JWT_SECRET` ngẫu nhiên dài ít nhất 32 byte. Với MySQL cục bộ, dùng đúng mật khẩu đã đặt cho `app_user`. Không đưa `.env` vào Git.

```powershell
# 1. Khởi chạy cơ sở dữ liệu MySQL 8.0 (cổng host 3307 tránh xung đột cổng 3306 mặc định)
docker compose up -d mysql
docker ps

# 2. Kiểm thử rồi chạy Backend
Set-Location src/backend
mvn test
mvn spring-boot:run

# 3. Mở terminal khác từ thư mục gốc để chạy Frontend
Set-Location src/frontend
npm install
npm run dev
```

Sau khi Backend khởi chạy, mở tài liệu và kiểm thử API trực quan tại `http://localhost:8080/swagger-ui.html` (xem quy trình kiểm thử chi tiết tại [CONTRIBUTING.md](CONTRIBUTING.md)).

### Môi trường Backend

| Môi trường | Cách chọn | Dữ liệu và dịch vụ |
| --- | --- | --- |
| `dev` | Mặc định khi chạy Backend | Đọc `.env`, MySQL cục bộ, Hibernate `update`, mở Swagger. |
| `test` | Các bài kiểm thử Spring dùng `@ActiveProfiles("test")` | H2 trong bộ nhớ, tạo và xóa bảng khi kiểm thử. Dùng mock cho dịch vụ ngoài, tắt lịch gửi thư. |
| `prod` | Đặt biến môi trường `SPRING_PROFILES_ACTIVE=prod` trên máy chủ | MySQL đã có schema, Hibernate `validate`, cookie Secure, tắt Swagger và OpenAPI. |

Trong `dev`, PayOS, Brevo và Cloudinary dùng dịch vụ thật. Khi thiếu cấu hình, chức năng tương ứng báo lỗi. Ảnh cũ trên máy vẫn đọc được trong `dev`. Bài kiểm thử không cần khóa dịch vụ thật.

Khi triển khai, cấp các biến trong [.env.example](.env.example) qua môi trường máy chủ, dùng địa chỉ HTTPS cho Frontend, CORS và hai URL PayOS. `prod` không đọc tệp `.env` cục bộ. Đặt khóa JWT riêng và chạy migration cần thiết trước khi khởi động. Không dùng cấu hình MySQL của Docker Compose cục bộ cho máy chủ thật.

Ở `prod`, Backend dừng khởi động nếu thiếu thông tin xác thực PayOS, Brevo hoặc Cloudinary. Kiểm tra các biến sau trước khi triển khai.

- `CORS_ALLOWED_ORIGINS` nhận danh sách địa chỉ HTTPS cách nhau bằng dấu phẩy, ví dụ `https://shop.example.com, https://admin.example.com:8443`. Không thêm dấu `/` cuối địa chỉ, đường dẫn, tham số hay đoạn sau dấu `#`.
- `FRONTEND_BASE_URL`, `PAYOS_RETURN_URL` và `PAYOS_CANCEL_URL` mỗi biến nhận một URL HTTPS. Nếu đường dẫn hoặc tham số chứa dấu phẩy, mã hóa thành `%2C`.
- `JWT_ACCESS_EXP_MS` tối thiểu 1.000 mili giây. `JWT_REFRESH_EXP_MS` phải lớn hơn `JWT_ACCESS_EXP_MS`. Mặc định hai thời hạn lần lượt là 30 phút và 7 ngày.

## 6. Tài liệu dự án và tiến độ

### Tài liệu chính của dự án

| Nhóm tài liệu | Liên kết | Nội dung chính |
| :--- | :--- | :--- |
| **Đặc tả yêu cầu** | [danh-sach-yeu-cau.xlsx](docs/specs/danh-sach-yeu-cau.xlsx) | 33 yêu cầu, 9 tác nhân, 23 mã Use Case (UC-15 ngoài phạm vi) và 11 bảng đặc tả Cockburn 12 trường |
| **Hợp đồng API** | [danh-sach-api.xlsx](docs/specs/danh-sach-api.xlsx) | Hợp đồng 76 mã API (`/api/v1`) đồng bộ giữa Frontend và Backend |
| **Tài liệu thiết kế** | [01-overview-brd-stories.md](docs/specs/01-overview-brd-stories.md), [02-usecase-srs.md](docs/specs/02-usecase-srs.md), [03-erd-api-spec.md](docs/specs/03-erd-api-spec.md), [04-ui-ux-wireframe.md](docs/specs/04-ui-ux-wireframe.md) | Phân tích nghiệp vụ, SRS, thiết kế cơ sở dữ liệu và khung giao diện |
| **Kiểm thử phần mềm** | [ke-hoach-kiem-thu.md](tests/ke-hoach-kiem-thu.md), [danh-sach-test-case.xlsx](tests/danh-sach-test-case.xlsx) | Kế hoạch kiểm thử IEEE 829, 76 ca kiểm thử và hướng dẫn kiểm thử bằng F12 DevTools |
| **Quản lý nhóm** | [phan-cong.md](docs/phan-cong.md), [tien-do.csv](docs/tien-do.csv), [CONTRIBUTING.md](CONTRIBUTING.md) | Phân công theo module, bảng tiến độ và quy ước Git |
| **Đối chiếu đề bài** | [doi-chieu-yeu-cau.md](docs/doi-chieu-yeu-cau.md) | Bảng rà soát mức độ đáp ứng yêu cầu đồ án môn học |

### Trạng thái triển khai theo Module

| Module | Nội dung chính | Trạng thái |
| :--- | :--- | :--- |
| **Module 0** | Phân tích yêu cầu, 5 sơ đồ thiết kế, hợp đồng 76 mã API, bộ kiểm thử IEEE 829 | Hoàn thành |
| **Module 1** | Khung Backend Spring Boot 3 theo mô hình MVC, 25 bảng JPA MySQL, xác thực `UC-01` (JWT, RBAC, khóa 5 lần sai, Swagger, JUnit 5), Seed Data 12 tháng | Đang thực hiện (Backend `M1.1` hoàn thành, chờ Seed Data `M1.3`) |
| **Module 2** | Danh mục hộp quà, chiết khấu theo số lượng, chiến dịch mùa vụ, Storefront Next.js và Technical SEO | Đang thực hiện (Backend `M2.1` hoàn thành, Frontend `M2.2` đang triển khai) |
| **Module 3** | Trình thiết kế thiệp Canvas/SVG, chữ ký điện tử, Premium theo hộp hoặc 30 ngày và trang lời chúc QR | Đang thực hiện (Backend `M3.1` hoàn thành, chờ Frontend `M3.2`) |
| **Module 4** | Giỏ hàng, tra cứu tỉnh và xã, sổ địa chỉ, giao nhiều địa chỉ, tính phí theo Haversine, thanh toán PayOS VietQR và hóa đơn PDF | Đã thử tra cứu địa chỉ. Sổ địa chỉ đạt 16/16 ca Swagger trên H2. Backend đã có API-50 đến API-52 để lưu bản nháp 12 giờ. Chờ kiểm thử, triển khai MySQL và nối giao diện. |
| **Module 5** | Voucher, lịch sự kiện nhắc qua Brevo, chiến dịch UTM và ghi nhận hành vi người dùng | Đang thực hiện (Backend `M5.1` hoàn thành, API-31 đã có, chờ [tích hợp M5.2 và kiểm tra M5.3](docs/ban-giao.md#việc-còn-lại-cần-phúc-và-kim-cương-tích-hợp)) |
| **Module 6** | Pipeline phân tích MySQL và Admin BI Dashboard tương tác (Apache ECharts, Giám sát an toàn) | Kế hoạch |
| **Module 7** | Triển khai thực tế, kiểm thử Lighthouse/Bảo mật/Độ trễ, Video Demo và Báo cáo cuối kỳ | Kế hoạch |
