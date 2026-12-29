# Không gian làm việc của Đặng Nhật Phúc (`24110304`)

Vai trò: SV2 (Frontend và Digital Marketing).
Các mã công việc: `M0.2`, `M2.2`, `M3.2`, `M4.2`, `M5.2`, `M7.2`.

## Danh sách đầu việc chính
1. Thiết kế wireframe, bảng màu 5 dịp lễ và danh mục ảnh, sticker, font tiếng Việt tại `docs/specs/04-ui-ux-wireframe.md`.
2. Xây dựng Storefront Next.js (trang chủ, danh mục, lọc đa tiêu chí, chi tiết sản phẩm), Seasonal Theme Engine (hiệu ứng động tải chậm) và tối ưu Technical/On-page SEO (Meta/OG, `robots.txt`, `sitemap.xml`, JSON-LD).
3. Xây dựng trình thiết kế hộp quà và thiệp Canvas Studio (chữ, logo, sticker, chữ ký điện tử, gói Premium Add-on, QR động) và trang người nhận `/greeting/[code]`.
4. Xây dựng giao diện giỏ hàng, form nhập hoặc tải file CSV nhiều địa chỉ, bản đồ Leaflet, trang thanh toán Sandbox và theo dõi đơn hàng.
5. Xây dựng Landing Page chiến dịch sự kiện gắn UTM, giao diện áp Voucher, quản lý lịch sự kiện và Event Tracking SDK phía client (`src/frontend/src/lib/tracker.ts`).
6. Deploy Frontend lên Vercel, tối ưu Google Lighthouse (SEO >= 90, Performance >= 85), viết phần Giao diện/Canvas và Tiếp thị số/SEO trong báo cáo, phối hợp quay video demo.

## Cập nhật bàn giao từ Backend (SV1 - 30/12/2026)

Backend đã hoàn thiện và gộp vào nhánh `develop` (PR #19) với **22 bảng MySQL 8.0**, **58 thao tác API** hoạt động ổn định và **359/359 kiểm thử JUnit 5 đạt**. Sau khi chạy `git pull origin develop`, Phúc nối tiếp theo thứ tự sau:

1. **Cập nhật bộ gọi API (`src/frontend/src/types/api.ts`, `src/frontend/src/lib/api-client.ts`):**
   - Bổ sung `fields?: Record<string, string>` vào `ApiErrorDetail` để hiển thị lỗi theo từng ô nhập liệu.
   - Bổ sung `totalPages: number` vào `ApiPaginationMeta` (đọc từ `meta` cùng cấp với `data` trên `API-09`, `API-23`, `API-38`).
2. **Hoàn thiện `M2.2` (Storefront và lọc sản phẩm):**
   - Nối `API-06` đến `API-10` và `API-61` (danh sách chiến dịch); hiển thị bảng chiết khấu theo từng hộp quà từ `API-10`.
3. **Triển khai `M3.2` và `M3.2.1` (Canvas Studio, QR và gói Premium 30 ngày):**
   - Nối `API-11` đến `API-15`, `API-53` đến `API-56` và `API-58` (danh sách thiết kế đã lưu).
   - Xử lý thiệp chỉ trang trí không kèm QR (`maQrDuyNhat = null`), và dùng `data.items[].qrLoiChuc.qrImageBase64` từ `API-24` khi in lại đơn cũ.
4. **Triển khai `M4.2` đến `M4.2.6` (Giỏ hàng, sổ địa chỉ, bản nháp 12 giờ và đặt nhiều địa chỉ):**
   - Nối `API-16` đến `API-28`, tra cứu tỉnh/phường mới (`API-43`, `API-44`), sổ địa chỉ (`API-45` đến `API-49`) và bản nháp đặt hàng 12 giờ (`API-50` đến `API-52`).
   - Gửi `phanBo` theo từng `maMucGioHang` khi chia nhiều mẫu quà cho nhiều nơi nhận; xử lý trạng thái `REFUND_PENDING` khi hiển thị lịch sử đơn.
5. **Triển khai `M5.2` (Voucher, lịch sự kiện và tracking UTM):**
   - Nối `API-21` (chỉ gửi `{"maCode": "..."}`), `API-29`, `API-30`, `API-37` và chuẩn bị gửi 6 sự kiện hành vi theo quy chuẩn ở cuối [docs/ban-giao.md](../../docs/ban-giao.md).

Chi tiết ví dụ JSON, mã lỗi và quy tắc xử lý giao diện xem tại [docs/ban-giao.md](../../docs/ban-giao.md) và [docs/specs/danh-sach-api.xlsx](../../docs/specs/danh-sach-api.xlsx).
