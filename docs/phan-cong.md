# Phân công nhiệm vụ theo khung môn Thương mại điện tử

Môn học: Thương mại điện tử (`ECOM430984`), mã lớp `261ECOM430984_01`.
Giảng viên hướng dẫn: ThS. Đoàn Minh Trí.
Đề tài: Quà Tặng Việt (Hệ thống TMĐT Quà tặng doanh nghiệp và Cá nhân hóa thiệp, chữ ký điện tử).

## 1. Phân công tổng thể theo khung 3 vai trò của giảng viên

| Thành viên | MSSV | Vai trò | Phụ trách chính |
| --- | :---: | :---: | --- |
| Nguyễn Minh Hiếu | `24110211` | SV1 (Backend, Services và Security) | Thiết kế CSDL MySQL 8.0, REST API cốt lõi, đặt hàng nhiều địa chỉ, tích hợp dịch vụ TMĐT (PayOS VietQR, bản đồ tính ship, QR động, lưu thiết kế/chữ ký điện tử, hóa đơn PDF), bảo mật, phân quyền RBAC và deploy Backend/DB |
| Đặng Nhật Phúc | `24110304` | SV2 (Frontend và Digital Marketing) | Giao diện Next.js Storefront, Seasonal Theme động theo dịp lễ, trình thiết kế hộp quà và thiệp Canvas Studio, trang xem thiệp QR, giao diện giỏ hàng/nhiều địa chỉ/bản đồ Leaflet, Technical và On-page SEO, Landing Page UTM, Event Tracking phía client, Voucher/Email tự động và deploy Frontend |
| Trần Đặng Thị Kim Cương | `24110173` | SV3 (Data và Interactive Dashboard) | Kịch bản và script sinh dữ liệu chuẩn mực (60 đến 80 sản phẩm, hơn 400 đơn hàng 12 tháng, hơn 4.000 event logs và lượt quét QR), pipeline/truy vấn phân tích MySQL, Admin BI Dashboard tương tác (Apache ECharts từ 5 biểu đồ trở lên), phân tích phễu chuyển đổi và KPI TMĐT, giám sát an toàn hệ thống, kiểm thử và tổng hợp báo cáo |

## 2. Phân công chi tiết theo 8 module

### SV1: Nguyễn Minh Hiếu (Backend, Services và Security)

SV1 cần hoàn thành sớm ERD/API Spec ở Module 0 và Schema MySQL/Auth ở Module 1 để SV2 và SV3 triển khai song song Frontend, Seed Data và BI Dashboard.

| Mã | Module | Công việc | Sản phẩm |
| :---: | :---: | --- | --- |
| `M0.1` | Module 0 | Thiết kế sơ đồ ERD MySQL 8.0, Class Diagram và hợp đồng 76 mã API | `docs/specs/03-erd-api-spec.md`, `docs/diagrams/` |
| `M1.1` | Module 1 | Cài đặt Spring Boot 3, JPA Entity MySQL, Spring Security (BCrypt, JWT Bearer và cookie HttpOnly cho Refresh Token), phân quyền RBAC, chống SQLi/XSS/CSRF, rate-limit và ghi `nhat_ky_an_toan` | `src/backend/src/main/java/.../model/entity/`, `security/` |
| `M2.1` | Module 2 | API sản phẩm, danh mục, tìm kiếm lọc đa tiêu chí và quản lý chiến dịch mùa vụ (`chien_dich_mua`) | `src/backend/src/main/java/.../catalog/`, `campaign/` |
| `M3.1` | Module 3 | API lưu thiết kế Canvas (JSON và upload logo/preview lên Cloudinary), sinh mã QR động và API ghi nhận `luot_quet_qr` có chống spam | `src/backend/src/main/java/.../design/` |
| `M3.1.5` | Module 3 | Đăng ký và gia hạn Premium, nhắc hết hạn, xét miễn phí thiết kế và giới hạn yêu thích | `src/backend/src/main/java/.../premium/`, API-53 đến API-56, API-27 và `giao_dich_premium` |
| `M4.1` | Module 4 | API giỏ hàng, đặt hàng nhiều địa chỉ, tính chiết khấu theo số lượng, tính phí ship theo Haversine và khu vực, thanh toán PayOS (VietQR động, HMAC-SHA256) và xuất hóa đơn PDF (OpenPDF + ZXing) | `src/backend/src/main/java/.../order/`, `payment/` |
| `M4.1.1` | Module 4 | Cung cấp danh sách tỉnh, thành phố và các phường, xã, đặc khu trực thuộc để Phúc tích hợp biểu mẫu giao hàng | `src/backend/src/main/java/.../location/`, API-43, API-44, `src/backend/src/main/resources/data/` |
| `M4.1.2` | Module 4 | Quản lý sổ địa chỉ riêng cho từng tài khoản, kiểm tra địa giới và chọn địa chỉ mặc định | `src/backend/src/main/java/.../address/`, API-45 đến API-49, `dia_chi_giao_hang` |
| `M4.1.3` | Module 4 | Lưu một bản nháp đặt hàng mỗi tài khoản trong 12 giờ. Kiểm tra lại giỏ khi khôi phục và xóa nháp khi tạo đơn thành công | API-50 đến API-52, `ban_nhap_dat_hang` |
| `M4.1.4` | Module 4 | Thống nhất cách làm tròn tiền và miễn phí Premium | Giỏ hàng, đơn hàng, thanh toán và hóa đơn |
| `M4.1.5` | Module 4 | Kiểm tra và lưu số hộp từng dòng theo điểm giao, kể cả khi khôi phục bản nháp | API-22, API-24, API-50, API-51 và `phan_bo_giao_hang` |
| `M4.1.6` | Module 4 | Tách phần tra cứu đơn của khách hàng và kiểm tra quyền xem đơn, phân trang, bộ lọc | `OrderQueryService`, API-23 và API-24 |
| `M4.1.7` | Module 4 | Tách nghiệp vụ hủy đơn và kiểm tra hoàn kho, trả lượt voucher khi khách tự hủy cùng lúc với tác vụ hết hạn | `OrderCancellationService`, `OrderExpiryScheduler`, API-25 |
| `M4.1.8` | Module 4 | Dùng chung kiểm tra chủ đơn khi xem chi tiết, tải hóa đơn, hủy và thanh toán. Khóa bản ghi khi hủy hoặc tạo giao dịch | `OrderAccessService`, API-24, API-25, API-26 và API-28 |
| `M5.1` | Module 5 | API mã giảm giá Voucher, lịch sự kiện khách lưu và `@Scheduled` gửi email tự động qua Brevo REST API (nhắc sự kiện và nhắc giỏ hàng bỏ quên) | `src/backend/src/main/java/.../marketing/` |
| `M7.1` | Module 7 | Deploy Backend và MySQL (Render/Railway và Aiven/TiDB Cloud), kiểm thử bảo mật Backend, đo độ trễ API và viết phần Kiến trúc, CSDL, Dịch vụ TMĐT và Bảo mật trong báo cáo Word | `tests/api/`, `results/benchmarks/` |

### SV2: Đặng Nhật Phúc (Frontend và Digital Marketing)

| Mã | Module | Công việc | Sản phẩm |
| :---: | :---: | --- | --- |
| `M0.2` | Module 0 | Thiết kế wireframe, sitemap, bảng màu 5 dịp lễ và danh mục ảnh, sticker, font tiếng Việt | `docs/specs/04-ui-ux-wireframe.md`, `data/assets/` |
| `M2.2` | Module 2 | Xây dựng Storefront Next.js (trang chủ, danh mục, lọc đa tiêu chí, chi tiết sản phẩm), Seasonal Theme Engine (đổi màu và hiệu ứng động tải chậm) và tối ưu Technical/On-page SEO (Meta/OG, `robots.txt`, `sitemap.xml`, JSON-LD) | `src/frontend/src/app/(store)/`, `sitemap.ts`, `robots.ts` |
| `M3.2` | Module 3 | Xây dựng trình thiết kế hộp quà và thiệp Canvas Studio (chữ, font, logo, sticker, chữ ký điện tử, gói Premium Add-on, QR động) và trang người nhận `/greeting/[code]` | `src/frontend/src/components/studio/`, `src/frontend/src/app/greeting/` |
| `M3.2.1` | Module 3 | Hiển thị gói, thanh toán đăng ký và gia hạn, quản lý thiết kế yêu thích | [Hướng dẫn Premium](ban-giao.md#thành-viên-premium) |
| `M4.2` | Module 4 | Xây dựng giao diện giỏ hàng, sổ địa chỉ, form nhập hoặc tải CSV nhiều địa chỉ, bản đồ Leaflet chọn điểm giao, trang thanh toán Sandbox và theo dõi đơn hàng | `src/frontend/src/app/cart/`, `src/frontend/src/app/checkout/` |
| `M4.2.5` | Module 4 | Tự lưu biểu mẫu đặt hàng, hỏi khách trước khi khôi phục, hiển thị thay đổi trong giỏ và xử lý khi mất mạng | Trang đặt hàng, API-50 đến API-52 |
| `M4.2.6` | Module 4 | Cho khách chia từng mẫu quà theo nơi nhận sau khi nhập tay hoặc CSV. Hiển thị cách chia trong chi tiết đơn | [Hướng dẫn tích hợp](ban-giao.md#chia-quà-theo-điểm-giao) |
| `M5.2` | Module 5 | Xây dựng Landing Page chiến dịch sự kiện gắn UTM, giao diện áp Voucher, quản lý lịch sự kiện khách lưu và Event Tracking SDK phía client (`page_view`, `product_view`, `open_editor`, `add_to_cart`, `begin_checkout`, `purchase`, `utm_*`, `device_type`) | `src/frontend/src/app/campaigns/`, `src/frontend/src/lib/tracker.ts` |
| `M7.2` | Module 7 | Deploy Frontend lên Vercel, tối ưu Google Lighthouse (SEO >= 90, Performance >= 85), viết Chương 4 (Giao diện/Canvas) và Chương 5 (Tiếp thị số/SEO) trong báo cáo Word, phối hợp quay video demo | `results/lighthouse/`, `results/demo/` |

### SV3: Trần Đặng Thị Kim Cương (Data và Interactive Dashboard)

| Mã | Module | Công việc | Sản phẩm |
| :---: | :---: | --- | --- |
| `M0.3` | Module 0 | Hoàn thiện tài liệu BRD, lý thuyết TMĐT, bảng tính yêu cầu, Use Case, đặc tả 12 trường và kế hoạch dữ liệu | `docs/specs/01-overview-brd-stories.md`, `02-usecase-srs.md`, `danh-sach-yeu-cau.xlsx`, `data/README.md` |
| `M1.3` | Module 1 | Viết script Seed Data chuẩn mực: 60 đến 80 hộp quà, 35 mẫu thiệp, hơn 400 đơn hàng theo mùa vụ 12 tháng, hơn 4.000 `nhat_ky_hanh_vi` (UTM, funnel), `luot_quet_qr` và `nhat_ky_an_toan`; xuất bảng thống kê mô tả dữ liệu | `data/seeds/`, `data/exports/` |
| `M1.3.1` | Module 1 | Tạo dữ liệu phân bổ cho đơn mẫu và kiểm tra báo cáo không cộng trùng doanh thu | [Hướng dẫn dữ liệu](../data/README.md#uc-08-phân-bổ-quà-theo-điểm-giao) |
| `M5.3` | Module 5 | Xây dựng API tiếp nhận và tổng hợp sự kiện hành vi (`nhat_ky_hanh_vi`), kiểm tra độ chính xác dữ liệu phễu chuyển đổi và phân bổ nguồn UTM | `src/backend/src/main/java/.../analytics/` |
| `M6.3` | Module 6 | Thiết kế pipeline/truy vấn phân tích MySQL và xây dựng Admin BI Dashboard tương tác (Apache ECharts) gồm 8 biểu đồ thuộc 5 nhóm (Time-series mùa vụ, tỷ lệ quét QR, cơ cấu combo và Add-on, Geo-map Việt Nam, phễu UTM), thẻ KPI TMĐT (AOV, CR, tỷ lệ bỏ giỏ) và khu vực giám sát an toàn vận hành (lọc động, lọc chéo, xem chi tiết) | `src/backend/src/main/java/.../dashboard/`, `src/frontend/src/components/dashboard/` |
| `M6.3.3` | Module 6 | Thống kê tiền đăng ký, gia hạn và số thành viên còn hạn. Tách doanh thu gói khỏi đơn quà | [Dữ liệu Premium](ban-giao.md#thành-viên-premium) |
| `M7.3` | Module 7 | Chạy bộ kiểm thử bảo mật và kịch bản đầu cuối E2E, tổng hợp báo cáo Word 8 chương (tối thiểu 40 trang), chuẩn hóa tài liệu tham khảo IEEE và rà soát `docs/doi-chieu-yeu-cau.md` | `tests/security/`, `tests/e2e/`, `results/security/`, `docs/doi-chieu-yeu-cau.md` |

## 3. Các điểm bàn giao giữa 3 thành viên

Xem [thứ tự tích hợp và kịch bản nghiệm thu](ban-giao.md#việc-còn-lại-cần-phúc-và-kim-cương-tích-hợp). API-31 đã có ở Backend. Phúc có thể nối M5.2 ngay trong khi Kim Cương làm M1.3.1 và M6.3.

Phúc và Kim Cương dùng [API-62 đến 70](ban-giao.md#uc-21) cho M2.2.1 và M6.3.2. Phúc có thể nối [API-71 đến 75](ban-giao.md#uc-22) cho bộ lọc và các danh sách quà M2.2.2. Phúc nối [API-76](ban-giao.md#uc-23) sau khi kiểm tra quyền riêng tư. Kim Cương và Phúc thống nhất sự kiện đo lường trước khi nối API-31.

| Nội dung bàn giao | Người cung cấp | Người sử dụng | Đường dẫn |
| --- | :---: | :---: | --- |
| ERD MySQL và hợp đồng REST API | Minh Hiếu (SV1) | Nhật Phúc (SV2), Kim Cương (SV3) | `docs/specs/03-erd-api-spec.md` |
| Dữ liệu seed 12 tháng và thống kê mô tả | Kim Cương (SV3) | Minh Hiếu (SV1), Nhật Phúc (SV2) | `data/seeds/`, `data/exports/` |
| Cấu trúc JSON thiết kế Canvas và QR | Nhật Phúc (SV2) | Minh Hiếu (SV1) | `docs/specs/03-erd-api-spec.md` |
| Event Tracking SDK và định dạng log UTM | Nhật Phúc (SV2) | Kim Cương (SV3) | [Hợp đồng API-31](specs/05-event-tracking.md), dự kiến triển khai tại `src/frontend/src/lib/tracker.ts` |
| Bảng `nhat_ky_an_toan` và trạng thái thanh toán | Minh Hiếu (SV1) | Kim Cương (SV3) | [Quy tắc tính số liệu](ban-giao.md#2-công-thức-số-liệu-thanh-toán-và-vận-hành-cho-bi), [ERD](diagrams/erd.drawio) |
| Bảng đối chiếu yêu cầu môn học | Kim Cương (SV3) | Cả nhóm | `docs/doi-chieu-yeu-cau.md` |

Xem điều kiện nghiệm thu từng mốc tại [docs/ban-giao.md](ban-giao.md) và theo dõi tiến độ tại [docs/tien-do.csv](tien-do.csv).
