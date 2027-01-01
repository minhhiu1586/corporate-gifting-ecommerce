# Bảng đối chiếu yêu cầu đồ án cuối kỳ (`ECOM430984`)

| Mục PDF | Yêu cầu bắt buộc | Chủ trì | Vị trí trong báo cáo | Đường dẫn minh chứng | Trạng thái |
| :---: | --- | :---: | --- | --- | :---: |
| I.1 | Xác định mô hình TMĐT (B2B2C Corporate Gifting và Mass Customization), chuỗi giá trị và bảng định nghĩa hệ thống | Kim Cương (SV3) | Chương 1, Chương 3 | `docs/specs/01-overview-brd-stories.md` | Đã duyệt |
| I.2.1 | Dữ liệu nghiệp vụ (50 đến 100 sản phẩm, 200 đến 500 giao dịch theo chuỗi thời gian 3 đến 6 tháng trở lên) | Kim Cương (SV3) | Chương 3, Chương 6 | `data/seeds/REVIEW.md`, `data/exports/m1-3-2026/` | Đã kiểm chứng dữ liệu mô phỏng 70 sản phẩm, 450 đơn/12 tháng trên schema 25 bảng; còn nghiệm thu nội dung/hiển thị và ảnh |
| I.2.2 | Dữ liệu hành vi và tiếp thị số thực tế kết hợp mô phỏng (`page_view`, `product_view`, `add_to_cart`, `begin_checkout`, `purchase`, `utm_*`, `device_type`) | Nhật Phúc (SV2), Kim Cương (SV3) | Chương 5, Chương 6 | `docs/specs/05-event-tracking.md`, `results/analytics/m5-3/`, SDK `src/frontend/src/lib/tracker.ts` chờ M5.2 | Backend đã kiểm chứng, chờ tích hợp thao tác trên web |
| I.2.3 | Mô tả dữ liệu trong báo cáo: sơ đồ ERD MySQL, nguồn dữ liệu và thống kê mô tả | Minh Hiếu (SV1), Kim Cương (SV3) | Chương 3 | `docs/specs/03-erd-api-spec.md`, `data/exports/m1-3-2026/` | Đã có nguồn dữ liệu mô phỏng và CSV đối chiếu; còn tổng hợp vào báo cáo Word |
| I.3.1 | Nghiệp vụ TMĐT đầy đủ (Auth, tìm kiếm/lọc đa tiêu chí, giỏ hàng, thanh toán nhiều địa chỉ, quản lý đơn/kho, Responsive) | Minh Hiếu (SV1), Nhật Phúc (SV2) | Chương 4 | `src/frontend/`, `src/backend/` | Đang thực hiện |
| I.3.2 | Tích hợp từ 3 đến 4 dịch vụ TMĐT: thanh toán Sandbox PayOS, QR lời chúc và hóa đơn PDF có mã xác thực, bản đồ Leaflet tính ship, Canvas/SVG Studio và chữ ký điện tử | Minh Hiếu (SV1), Nhật Phúc (SV2) | Chương 4 | `src/backend/src/main/java/`, `src/frontend/src/components/studio/` | Chưa bắt đầu |
| I.3.3 | An toàn và bảo mật thực tế theo 6 yếu tố TMĐT (bcrypt, JWT/Cookie, RBAC, chống SQLi/XSS/CSRF, kiểm tra chữ ký thanh toán, audit logs) | Minh Hiếu (SV1) | Chương 4, Chương 7 | `tests/security/`, `results/security/` | Đang thực hiện |
| I.4.1 | Technical SEO và On-page SEO (URL thân thiện, Meta/OG, `robots.txt`, `sitemap.xml`, JSON-LD, ảnh chụp Google Lighthouse) | Nhật Phúc (SV2) | Chương 5, Chương 7 | `results/lighthouse/` | Chưa bắt đầu |
| I.4.2 | Tối thiểu 2 công cụ tiếp thị số thực tế: Landing Page sự kiện năm gắn UTM và đổi theme, voucher/chiết khấu theo số lượng, email nhắc sự kiện khách đã lưu và giỏ hàng bỏ quên | Nhật Phúc (SV2), Minh Hiếu (SV1) | Chương 5 | `src/frontend/src/app/campaigns/`, `events-reminder/` | Chưa bắt đầu |
| I.4.3 | Đo lường và tracking nguồn traffic tạo nhiều đơn hàng nhất | Nhật Phúc (SV2), Kim Cương (SV3) | Chương 5, Chương 6 | `src/backend/src/main/java/.../analytics/`, `results/analytics/m5-3/` | Đang thực hiện — backend phễu/UTM đã kiểm chứng, chờ M5.2 và Dashboard M6.3 |
| I.5 | Admin BI Dashboard tương tác (Apache ECharts, từ 4 đến 5 biểu đồ trở lên, bộ lọc động, lọc chéo hoặc xem chi tiết, tooltip đa chiều, KPI TMĐT, giám sát an toàn vận hành) | Kim Cương (SV3) | Chương 6 | `src/frontend/src/app/admin/dashboard/` | Chưa bắt đầu |
| I.6 | Báo cáo chuẩn khoa học 8 chương (tối thiểu 40 trang), sơ đồ rõ nét, mô tả thuật toán cốt lõi, trích dẫn chuẩn IEEE, không đạo văn | Cả nhóm (SV3 tổng hợp) | Toàn bộ báo cáo | File Word báo cáo riêng + `docs/diagrams/images/` | Chưa bắt đầu |
| I.7 | Demo trực tiếp đầu cuối, video demo HD dự phòng và bảng đánh giá thực nghiệm (Lighthouse, bảo mật, độ trễ, nhận xét kinh doanh) | Cả nhóm | Chương 7 | `results/demo/`, `results/benchmarks/` | Chưa bắt đầu |

## Minh chứng Backend cho I.3.3 và I.7

Ngày 31/12/2026, Hiếu đã [kiểm tra xác thực và phân quyền](../results/security/README.md) và [đo độ trễ ba API trên máy phát triển](../results/benchmarks/README.md). Xem [kết quả JUnit và MySQL](../results/README.md). Nhóm cần đo lại sau khi triển khai và bổ sung các phần còn thiếu trước khi nghiệm thu.
