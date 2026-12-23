# 04. Giao diện, Seasonal Theme và nguồn tài nguyên

## 1. Sitemap và các màn hình chính (Next.js App Router)

| Route | Màn hình | Thành phần chính |
| --- | --- | --- |
| `/` | Trang chủ | Banner động theo dịp, lọc nhanh theo sự kiện, danh sách combo bán chạy, khu giới thiệu Canvas Studio và quy trình đặt quà B2B |
| `/products` | Danh sách hộp quà | Bộ lọc theo dịp lễ, khoảng giá mỗi hộp, tùy chọn cá nhân hóa, sắp xếp và phân trang |
| `/products/[slug]` | Chi tiết hộp quà | Ảnh sản phẩm, bảng chiết khấu bậc B2B (10, 30, 100 hộp trở lên), nút mở trình thiết kế thiệp và hộp quà |
| `/studio` | Trình thiết kế hộp quà và thiệp | Cột trái: chọn mẫu (miễn phí và Premium), font chữ, sticker, tải logo, bảng ký chữ ký điện tử, cài đặt QR video. Cột giữa: vùng Canvas. Cột phải: tóm tắt giá, phụ phí Add-on và nút lưu vào giỏ |
| `/campaigns/[slug]` | Trang chiến dịch sự kiện năm | Nội dung riêng cho từng dịp (Tết, Noel, 8/3, Trung thu, 20/11), ghi nhận UTM và đồng hồ đếm ngược |
| `/cart`, `/checkout` | Giỏ hàng và thanh toán nhiều địa chỉ | Xem ảnh preview thiệp đã thiết kế, bật chế độ giao nhiều địa chỉ (nhập tay hoặc tải CSV), bản đồ Leaflet, áp voucher, thanh toán Sandbox và tải PDF hóa đơn |
| `/greeting/[code]` | Trang người nhận quét QR | Mở trực tiếp không cần đăng nhập; hiệu ứng mở phong bì, hiển thị thiệp, logo công ty và lời chúc hoặc video |
| `/account/events` | Lịch sự kiện đã lưu | Quản lý ngày kỷ niệm, sinh nhật đối tác để hệ thống gửi email nhắc tự động |
| `/admin/dashboard` | Admin BI Dashboard | Bộ lọc động và 6 biểu đồ tương tác Apache ECharts (lọc chéo, xem chi tiết) kèm khu vực giám sát an toàn vận hành |
| `/admin/campaigns` | Quản lý chiến dịch mùa vụ | Nút bật/tắt chiến dịch để chuyển đổi giao diện mùa lễ trực tiếp khi demo |

## 2. Hệ thống Seasonal Theme bằng CSS Variables

Giao diện toàn trang đổi bảng màu thông qua thuộc tính `data-theme` trên thẻ `<html>`, lấy dữ liệu từ endpoint `/api/v1/campaigns/active`:

| `theme_key` | Dịp lễ | Màu chủ đạo (`--primary`) | Màu nhấn (`--accent`) | Hiệu ứng (`effect_type`) |
| --- | --- | :---: | :---: | --- |
| `default` | Tiêu chuẩn doanh nghiệp | `#1E293B` (Slate Navy) | `#C8A253` (Champagne Gold) | `none` |
| `tet` | Tết Nguyên Đán | `#991B1B` (Đỏ son) | `#F59E0B` (Vàng mai) | `blossom` (cánh hoa mai/đào) |
| `noel` | Giáng sinh (Noel) | `#14532D` (Xanh thông) | `#DC2626` (Đỏ Noel) | `snow` (tuyết rơi và cây thông) |
| `womens_day` | Quốc tế Phụ nữ 8/3 | `#9D174D` (Hồng trầm) | `#F472B6` (Hồng phấn) | `blossom` (cánh hoa hồng) |
| `mid_autumn` | Tết Trung thu | `#7C2D12` (Nâu cam đậm) | `#FBBF24` (Vàng trăng) | `lantern` (đèn lồng) |
| `teachers_day` | Ngày Nhà giáo 20/11 | `#1E3A8A` (Xanh học thuật) | `#D97706` (Vàng đồng) | `confetti` (hạt sáng nhẹ) |

## 3. Nguồn ảnh, sticker và font chữ

- Ảnh hộp quà doanh nghiệp: lấy từ Unsplash, Pexels (CC0) hoặc tạo bộ ảnh đồng bộ bằng công cụ sinh ảnh, ghi rõ nguồn trong `data/assets/manifest.csv`.
- Icon và sticker SVG: dùng Lucide Icons (ISC) và SVGRepo (CC0/MIT).
- Hiệu ứng động Lottie: dùng gói miễn phí trên LottieFiles, tải file JSON về lưu cục bộ để ổn định tốc độ tải.
- Font chữ tiếng Việt (Google Fonts):
  - Nhóm tiêu chuẩn (miễn phí): `Be Vietnam Pro`, `Inter`, `Merriweather`.
  - Nhóm Premium Add-on: `Playfair Display`, `Cormorant Garamond`, `Dancing Script`, `Great Vibes`.
