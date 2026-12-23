# Phân công nhiệm vụ theo khung môn Thương mại điện tử

Môn học: Thương mại điện tử (`ECOM430984`), mã lớp `261ECOM430984_01`.
Giảng viên hướng dẫn: ThS. Đoàn Minh Trí.
Đề tài: Quà Tặng Việt (Hệ thống TMĐT Quà tặng doanh nghiệp và Cá nhân hóa thiệp, chữ ký điện tử).

## 1. Phân công tổng thể theo khung 3 vai trò của giảng viên

| Thành viên | MSSV | Vai trò | Phụ trách chính |
| --- | :---: | :---: | --- |
| Nguyễn Minh Hiếu | `24110211` | SV1 (Backend, Services và Security) | Thiết kế CSDL MySQL 8.0, REST API cốt lõi, đặt hàng nhiều địa chỉ, tích hợp dịch vụ TMĐT (PayOS/VNPay Sandbox, bản đồ tính ship, QR động, lưu thiết kế/chữ ký điện tử, hóa đơn PDF), bảo mật, phân quyền RBAC và deploy Backend/DB |
| Đặng Nhật Phúc | `24110304` | SV2 (Frontend và Digital Marketing) | Giao diện Next.js Storefront, Seasonal Theme động theo dịp lễ, trình thiết kế hộp quà và thiệp Canvas Studio, trang xem thiệp QR, giao diện giỏ hàng/nhiều địa chỉ/bản đồ Leaflet, Technical và On-page SEO, Landing Page UTM, Event Tracking phía client, Voucher/Email tự động và deploy Frontend |
| Trần Đặng Thị Kim Cương | `24110173` | SV3 (Data và Interactive Dashboard) | Kịch bản và script sinh dữ liệu chuẩn mực (60 đến 80 sản phẩm, hơn 400 đơn hàng 12 tháng, hơn 4.000 event logs và lượt quét QR), pipeline/truy vấn phân tích MySQL, Admin BI Dashboard tương tác (Apache ECharts từ 5 biểu đồ trở lên), phân tích phễu chuyển đổi và KPI TMĐT, giám sát an toàn hệ thống, kiểm thử và tổng hợp báo cáo |

## 2. Phân công chi tiết theo 8 module

### SV1: Nguyễn Minh Hiếu (Backend, Services và Security)

SV1 cần hoàn thành sớm ERD/API Spec ở Module 0 và Schema MySQL/Auth ở Module 1 để SV2 và SV3 triển khai song song Frontend, Seed Data và BI Dashboard.

| Mã | Module | Công việc | Sản phẩm |
| :---: | :---: | --- | --- |
| `M0.1` | Module 0 | Thiết kế sơ đồ ERD MySQL 8.0, Class Diagram và hợp đồng REST API | `docs/specs/03-erd-api-spec.md`, `docs/diagrams/` |
| `M1.1` | Module 1 | Cài đặt Prisma schema MySQL, xác thực (bcrypt, JWT HttpOnly Cookie), phân quyền RBAC, chống SQLi/XSS/CSRF, rate-limit và ghi `security_audit_logs` | `src/backend/prisma/schema.prisma`, `src/backend/src/middlewares/` |
| `M2.1` | Module 2 | API sản phẩm, danh mục, tìm kiếm lọc đa tiêu chí và quản lý chiến dịch mùa vụ (`seasonal_campaigns`) | `src/backend/src/modules/products/`, `campaigns/` |
| `M3.1` | Module 3 | API lưu thiết kế Canvas (JSON và upload logo/preview lên Cloudinary), sinh mã QR động và API ghi nhận `qr_scans` có chống spam | `src/backend/src/modules/designs/`, `greetings/` |
| `M4.1` | Module 4 | API giỏ hàng, đặt hàng nhiều địa chỉ, tính chiết khấu bậc B2B, tính phí ship theo khu vực/khoảng cách, thanh toán Sandbox (PayOS/VNPay) có kiểm tra chữ ký HMAC và xuất hóa đơn PDF có mã xác thực | `src/backend/src/modules/orders/`, `payments/`, `invoices/` |
| `M5.1` | Module 5 | API mã giảm giá Voucher, lịch sự kiện khách lưu và cron job gửi email tự động (nhắc sự kiện và nhắc giỏ hàng bỏ quên qua Nodemailer) | `src/backend/src/modules/vouchers/`, `events-reminder/` |
| `M7.1` | Module 7 | Deploy Backend và MySQL (Render/Railway và Aiven/TiDB Cloud), kiểm thử bảo mật Backend, đo độ trễ API và viết phần Kiến trúc, CSDL, Dịch vụ TMĐT và Bảo mật trong báo cáo | `tests/api/`, `results/benchmarks/`, `reports/chapters/` |

### SV2: Đặng Nhật Phúc (Frontend và Digital Marketing)

| Mã | Module | Công việc | Sản phẩm |
| :---: | :---: | --- | --- |
| `M0.2` | Module 0 | Thiết kế wireframe, sitemap, bảng màu 5 dịp lễ và danh mục ảnh, sticker, font tiếng Việt | `docs/specs/04-ui-ux-wireframe.md`, `data/assets/` |
| `M2.2` | Module 2 | Xây dựng Storefront Next.js (trang chủ, danh mục, lọc đa tiêu chí, chi tiết sản phẩm), Seasonal Theme Engine (đổi màu và hiệu ứng động tải chậm) và tối ưu Technical/On-page SEO (Meta/OG, `robots.txt`, `sitemap.xml`, JSON-LD) | `src/frontend/src/app/(store)/`, `sitemap.ts`, `robots.ts` |
| `M3.2` | Module 3 | Xây dựng trình thiết kế hộp quà và thiệp Canvas Studio (chữ, font, logo, sticker, chữ ký điện tử, gói Premium Add-on, QR động) và trang người nhận `/greeting/[code]` | `src/frontend/src/components/studio/`, `src/frontend/src/app/greeting/` |
| `M4.2` | Module 4 | Xây dựng giao diện giỏ hàng, form nhập hoặc tải CSV nhiều địa chỉ, bản đồ Leaflet chọn điểm giao, trang thanh toán Sandbox và theo dõi đơn hàng | `src/frontend/src/app/cart/`, `src/frontend/src/app/checkout/` |
| `M5.2` | Module 5 | Xây dựng Landing Page chiến dịch sự kiện gắn UTM, giao diện áp Voucher, quản lý lịch sự kiện khách lưu và Event Tracking SDK phía client (`page_view`, `product_view`, `open_editor`, `add_to_cart`, `begin_checkout`, `purchase`, `utm_*`, `device_type`) | `src/frontend/src/app/campaigns/`, `src/frontend/src/lib/tracker.ts` |
| `M7.2` | Module 7 | Deploy Frontend lên Vercel, tối ưu Google Lighthouse (SEO >= 90, Performance >= 85), viết Chương 4 (Giao diện/Canvas) và Chương 5 (Tiếp thị số/SEO) trong báo cáo, phối hợp quay video demo | `results/lighthouse/`, `reports/chapters/`, `results/demo/` |

### SV3: Trần Đặng Thị Kim Cương (Data và Interactive Dashboard)

| Mã | Module | Công việc | Sản phẩm |
| :---: | :---: | --- | --- |
| `M0.3` | Module 0 | Hoàn thiện tài liệu BRD, lý thuyết TMĐT, bảng tính yêu cầu, Use Case, đặc tả 12 trường và kế hoạch dữ liệu | `docs/specs/01-overview-brd-stories.md`, `02-usecase-srs.md`, `danh-sach-yeu-cau.xlsx`, `data/README.md` |
| `M1.3` | Module 1 | Viết script Seed Data chuẩn mực: 60 đến 80 hộp quà, 35 mẫu thiệp, hơn 400 đơn hàng theo mùa vụ 12 tháng, hơn 4.000 `event_logs` (UTM, funnel), `qr_scans` và `security_audit_logs`; xuất bảng thống kê mô tả dữ liệu | `data/seeds/`, `data/exports/`, `src/backend/prisma/seed.ts` |
| `M5.3` | Module 5 | Xây dựng API tiếp nhận và tổng hợp sự kiện hành vi (`event_logs`), kiểm tra độ chính xác dữ liệu phễu chuyển đổi và phân bổ nguồn UTM | `src/backend/src/modules/analytics/` |
| `M6.3` | Module 6 | Thiết kế pipeline/truy vấn phân tích MySQL và xây dựng Admin BI Dashboard tương tác (Apache ECharts) gồm 5 biểu đồ (Time-series mùa vụ, tỷ lệ quét QR, cơ cấu combo và Add-on, Geo-map Việt Nam, phễu UTM), thẻ KPI TMĐT (AOV, CR, tỷ lệ bỏ giỏ) và khu vực giám sát an toàn vận hành (lọc động, lọc chéo, xem chi tiết) | `src/backend/src/modules/dashboard/`, `src/frontend/src/app/admin/dashboard/` |
| `M7.3` | Module 7 | Chạy bộ kiểm thử bảo mật và kịch bản đầu cuối E2E, tổng hợp báo cáo khoa học 8 chương (tối thiểu 40 trang), chuẩn hóa tài liệu tham khảo IEEE và rà soát `reports/doi-chieu.md` | `tests/security/`, `tests/e2e/`, `results/security/`, `reports/doi-chieu.md`, `reports/references.md` |

## 3. Các điểm bàn giao giữa 3 thành viên

| Nội dung bàn giao | Người cung cấp | Người sử dụng | Đường dẫn |
| --- | :---: | :---: | --- |
| ERD MySQL và hợp đồng REST API | Minh Hiếu (SV1) | Nhật Phúc (SV2), Kim Cương (SV3) | `docs/specs/03-erd-api-spec.md` |
| Dữ liệu seed 12 tháng và thống kê mô tả | Kim Cương (SV3) | Minh Hiếu (SV1), Nhật Phúc (SV2) | `data/seeds/`, `prisma/seed.ts` |
| Cấu trúc JSON thiết kế Canvas và QR | Nhật Phúc (SV2) | Minh Hiếu (SV1) | `docs/specs/03-erd-api-spec.md` |
| Event Tracking SDK và định dạng log UTM | Nhật Phúc (SV2) | Kim Cương (SV3) | `src/frontend/src/lib/tracker.ts` |
| Bảng `security_audit_logs` và trạng thái thanh toán | Minh Hiếu (SV1) | Kim Cương (SV3) | `src/backend/src/modules/dashboard/` |
| Bảng đối chiếu yêu cầu môn học | Kim Cương (SV3) | Cả nhóm | `reports/doi-chieu.md` |

Xem điều kiện nghiệm thu từng mốc tại [docs/ban-giao.md](ban-giao.md) và theo dõi tiến độ tại [docs/tien-do.csv](tien-do.csv).
