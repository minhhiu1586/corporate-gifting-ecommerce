# 04. Giao diện, Seasonal Theme và nguồn tài nguyên

## 1. Sitemap và các màn hình chính (Next.js App Router)

| Route | Màn hình | Thành phần chính |
| --- | --- | --- |
| `/` | Trang chủ | Banner động theo dịp, lọc nhanh theo sự kiện, danh sách combo bán chạy, khu giới thiệu Canvas Studio và quy trình đặt quà B2B |
| `/products` | Danh sách hộp quà | Bộ lọc theo dịp lễ, khoảng giá mỗi hộp, tùy chọn cá nhân hóa, sắp xếp và phân trang |
| `/products/[slug]` | Chi tiết hộp quà | Ảnh sản phẩm, danh sách thành phần combo, bảng chiết khấu theo số lượng (10, 30, 100 hộp trở lên), bộ chọn số lượng tính tạm tính và nút mở trình thiết kế thiệp và hộp quà |
| `/studio` | Trình thiết kế hộp quà và thiệp | Cột trái: chọn mẫu (miễn phí và Premium), 7 font chữ tiếng Việt, sticker, tải logo, bảng ký chữ ký điện tử, cài đặt QR video. Cột giữa: vùng Canvas. Cột phải: tóm tắt giá, phụ phí Add-on và nút lưu vào giỏ |
| `/campaigns/[slug]` | Trang chiến dịch sự kiện năm | Nội dung riêng cho từng dịp (Tết, Noel, 8/3, Trung thu, 20/11), ghi nhận UTM và đồng hồ đếm ngược |
| `/cart`, `/checkout` | Giỏ hàng và thanh toán nhiều địa chỉ | Xem ảnh preview thiệp đã thiết kế, bật chế độ giao nhiều địa chỉ (nhập tay, doanh nghiệp có thể tải CSV), bản đồ Leaflet, áp voucher, thanh toán PayOS Sandbox và tải PDF hóa đơn |
| `/greeting/[code]` | Trang người nhận quét QR | Mở trực tiếp không cần đăng nhập; hiệu ứng mở phong bì, hiển thị thiệp, logo công ty và lời chúc hoặc video |
| `/login` | Đăng nhập | Đăng nhập bằng email và mật khẩu. Dùng API-03 để duy trì phiên. Chức năng quên mật khẩu chưa có trong hợp đồng API. |
| `/register` | Đăng ký tài khoản | Cả hai loại tài khoản cần họ tên, email, số điện thoại, mật khẩu và xác nhận. Doanh nghiệp nhập thêm tên công ty và mã số thuế. Sau khi tạo tài khoản, gọi API-02 theo [UC-01](02-usecase-srs.md). |
| `/account/events` | Lịch sự kiện đã lưu | Quản lý ngày kỷ niệm, sinh nhật đối tác để hệ thống gửi email nhắc tự động |
| `/admin/store?tab=analytics` | Admin BI Dashboard | Bộ lọc động và 8 biểu đồ tương tác Apache ECharts (lọc chéo, xem chi tiết) kèm khu vực giám sát an toàn vận hành |
| `/admin/campaigns` | Quản lý chiến dịch mùa vụ | Nút bật/tắt chiến dịch để chuyển đổi giao diện mùa lễ trực tiếp khi demo |

## 2. Hệ thống Seasonal Theme & Design Tokens (CSS Variables)

Giao diện toàn trang đổi bảng màu thông qua thuộc tính `data-theme` trên thẻ `<html>`, lấy dữ liệu từ endpoint `GET /api/v1/campaigns/active`. Tất cả cặp màu chữ và nền (`--text-primary` / `--text-muted` trên `--bg-page` và `--bg-surface`, cũng như `--primary` trên nền sáng hoặc với chữ trắng `#FFFFFF`) đều đạt độ tương phản **>= 7.0:1** (vượt chuẩn **WCAG AA >= 4.5:1** cho văn bản thường).

### 2.1. Bảng ánh xạ Design Tokens cho 6 `theme_key`

| `theme_key` | Dịp lễ | `--primary` | `--accent` | `--bg-page` | `--bg-surface` | `--text-primary` | `--text-muted` | `--border` | Hiệu ứng (`effect_type`) |
| --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| `default` | Tiêu chuẩn doanh nghiệp | `#1E293B` (Slate Navy) | `#C8A253` (Champagne Gold) | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#475569` | `#CBD5E1` | `none` |
| `tet` | Tết Nguyên Đán | `#991B1B` (Đỏ son) | `#F59E0B` (Vàng mai) | `#FFFBF5` | `#FFFFFF` | `#291212` | `#6B423E` | `#E7CFC8` | `blossom` (cánh hoa mai/đào) |
| `noel` | Giáng sinh (Noel) | `#14532D` (Xanh thông) | `#DC2626` (Đỏ Noel) | `#F6FAF7` | `#FFFFFF` | `#0F2417` | `#3F5949` | `#C9DDD0` | `snow` (tuyết rơi và cây thông) |
| `womens_day` | Quốc tế Phụ nữ 8/3 | `#9D174D` (Hồng trầm) | `#F472B6` (Hồng phấn) | `#FFF8FA` | `#FFFFFF` | `#2E1020` | `#6E3F57` | `#EBC9D8` | `blossom` (cánh hoa hồng) |
| `mid_autumn` | Tết Trung thu | `#7C2D12` (Nâu cam đậm) | `#FBBF24` (Vàng trăng) | `#FFFBF2` | `#FFFFFF` | `#2B1608` | `#664733` | `#E6D2BC` | `lantern` (đèn lồng) |
| `teachers_day` | Ngày Nhà giáo 20/11 | `#1E3A8A` (Xanh học thuật) | `#D97706` (Vàng đồng) | `#F8FAFF` | `#FFFFFF` | `#0F1E46` | `#44537A` | `#CBD5EC` | `confetti` (hạt sáng nhẹ) |

> **Quy tắc WCAG AA khi dùng `--accent`:** Không dùng trực tiếp `--accent` cho văn bản nhỏ trên nền trắng (`--bg-surface`). Dùng `--accent` cho viền nhấn, icon, huy hiệu nền tối hoặc nút phụ đi kèm chữ tối `--text-primary` (riêng `noel` có `#DC2626` đạt `4.83:1` với chữ trắng `#FFFFFF`).

### 2.2. Đoạn mẫu CSS chuẩn nhúng vào `app/globals.css`

```css
@import "tailwindcss";

:root,
[data-theme="default"] {
  --primary: #1E293B;
  --accent: #C8A253;
  --bg-page: #F8FAFC;
  --bg-surface: #FFFFFF;
  --text-primary: #0F172A;
  --text-muted: #475569;
  --border: #CBD5E1;
}

[data-theme="tet"] {
  --primary: #991B1B;
  --accent: #F59E0B;
  --bg-page: #FFFBF5;
  --bg-surface: #FFFFFF;
  --text-primary: #291212;
  --text-muted: #6B423E;
  --border: #E7CFC8;
}

[data-theme="noel"] {
  --primary: #14532D;
  --accent: #DC2626;
  --bg-page: #F6FAF7;
  --bg-surface: #FFFFFF;
  --text-primary: #0F2417;
  --text-muted: #3F5949;
  --border: #C9DDD0;
}

[data-theme="womens_day"] {
  --primary: #9D174D;
  --accent: #F472B6;
  --bg-page: #FFF8FA;
  --bg-surface: #FFFFFF;
  --text-primary: #2E1020;
  --text-muted: #6E3F57;
  --border: #EBC9D8;
}

[data-theme="mid_autumn"] {
  --primary: #7C2D12;
  --accent: #FBBF24;
  --bg-page: #FFFBF2;
  --bg-surface: #FFFFFF;
  --text-primary: #2B1608;
  --text-muted: #664733;
  --border: #E6D2BC;
}

[data-theme="teachers_day"] {
  --primary: #1E3A8A;
  --accent: #D97706;
  --bg-page: #F8FAFF;
  --bg-surface: #FFFFFF;
  --text-primary: #0F1E46;
  --text-muted: #44537A;
  --border: #CBD5EC;
}

@theme inline {
  --color-primary: var(--primary);
  --color-accent: var(--accent);
  --color-page: var(--bg-page);
  --color-surface: var(--bg-surface);
  --color-ink: var(--text-primary);
  --color-muted: var(--text-muted);
  --color-border: var(--border);
}

html,
body {
  background-color: var(--bg-page);
  color: var(--text-primary);
}

@media (prefers-reduced-motion: reduce) {
  .seasonal-effect-layer {
    display: none !important;
  }
}
```

## 3. Nguồn ảnh, sticker và font chữ

- Ảnh hộp quà doanh nghiệp: lấy từ Unsplash, Pexels (CC0) hoặc tạo bộ ảnh đồng bộ bằng công cụ sinh ảnh, ghi rõ nguồn trong `data/assets/manifest.csv`.
- Icon và sticker SVG: dùng Lucide Icons (ISC) và SVGRepo (CC0/MIT).
- Hiệu ứng động Lottie: dùng gói miễn phí trên LottieFiles, tải file JSON về lưu cục bộ để ổn định tốc độ tải.
- Font chữ tiếng Việt (Google Fonts):
    - Nhóm tiêu chuẩn (miễn phí): `Be Vietnam Pro`, `Inter`, `Merriweather`.
    - Nhóm Premium Add-on: `Playfair Display`, `Cormorant Garamond`, `Dancing Script`, `Great Vibes`.

## 4. Wireframe & Đặc tả giao diện 4 màn hình trọng tâm

### 4.1. Trang chủ (`/`)

```text
+--------------------------------------------------------------------------------------+
| [LOGO QUÀ TẶNG VIỆT]  Sản phẩm | Chiến dịch | Studio | B2B   [Hiệu ứng: ON/OFF]      |
|                       [Tìm kiếm combo...]              [Giỏ (0)] [Đăng nhập/Đăng ký] |
+--------------------------------------------------------------------------------------+
| [ HERO BANNER ĐỘNG - GET /api/v1/campaigns/active ]                                  |
|  * Theme: data-theme="tet" | Effect Canvas (Lottie, tôn trọng reduced-motion)        |
|  +--------------------------------------------------------------------------------+  |
|  |  TẾT ĐOÀN VIÊN 2026 - QUÀ TẶNG DOANH NGHIỆP CHUẨN GU                           |  |
|  |  Giảm đến 15% theo mã | In logo & Thiệp QR miễn phí | Còn 12d : 08h : 45m    |  |
|  |  [ Khám phá bộ sưu tập ]   [ Thiết kế thiệp ngay -> /studio ]                  |  |
|  +--------------------------------------------------------------------------------+  |
+--------------------------------------------------------------------------------------+
| LỌC NHANH THEO DỊP LỄ:                                                               |
| [ Tất cả ] [ Tết ] [ Noel ] [ 8/3 ] [ Trung thu ] [ 20/11 ] [ Doanh nghiệp ]         |
+--------------------------------------------------------------------------------------+
| COMBO BÁN CHẠY                                                    [ Xem tất cả -> ]  |
| +-----------------------+  +-----------------------+  +-----------------------+      |
| | [Ảnh next/image 4:3]  |  | [Ảnh next/image 4:3]  |  | [Ảnh next/image 4:3]  |      |
| | Tag: Cá nhân hóa      |  | Tag: B2B Best Seller  |  | Tag: Premium          |      |
| | Hộp Quà Tết An Khang  |  | Hộp Quà Trung Thu VIP |  | Set Tri Ân 20/11      |      |
| | Từ 450.000đ/hộp       |  | Từ 620.000đ/hộp       |  | Từ 380.000đ/hộp       |      |
| | [ Chi tiết ] [Studio] |  | [ Chi tiết ] [Studio] |  | [ Chi tiết ] [Studio] |      |
| +-----------------------+  +-----------------------+  +-----------------------+      |
+--------------------------------------------------------------------------------------+
| KHU GIỚI THIỆU CANVAS STUDIO & QUY TRÌNH ĐẶT QUÀ B2B                                 |
| +---------------------------------------+  +--------------------------------------+  |
| | [Preview Thiệp + Logo + Chữ ký + QR]  |  | 1. Chọn mẫu và số lượng hộp quà       |  |
| |  * 7 font Việt | Upload Logo <= 5MB   |  | 2. Cá nhân hóa thiệp tại /studio     |  |
| |  * Ký điện tử | Video QR cá nhân hóa  |  | 3. Upload CSV giao nhiều địa chỉ     |  |
| |                                       |  | [ Mở Canvas Studio -> /studio ]      |  |
| +---------------------------------------+  +--------------------------------------+  |
+--------------------------------------------------------------------------------------+
```

- **Responsive Mobile (`< 768px`):** Header thu gọn thành Logo + Giỏ hàng + Hamburger Drawer (chứa menu điều hướng, nút bật/tắt hiệu ứng mùa vụ và `/login`, `/register`); thanh lọc dịp lễ trượt ngang (`overflow-x-auto`); lưới combo chuyển thành `1 cột` (`sm:grid-cols-2`); khu giới thiệu Canvas Studio xếp chồng `1 cột` (Preview trên, 3 bước B2B dưới).
- **Mapping Component & API:**
    - `SiteHeader.tsx`, `SeasonalEffectToggle.tsx` (đọc/ghi `sessionStorage.getItem('qtv_effect_enabled')` kết hợp `window.matchMedia('(prefers-reduced-motion: reduce)')`), `SeasonalEffectLayer.tsx`
    - `CampaignHeroBanner.tsx` -> `GET /api/v1/campaigns/active`
    - `OccasionFilterBar.tsx`, `ProductGrid.tsx`, `ProductCard.tsx` -> `GET /api/v1/products?dipLe={dipLe}&limit=8`
    - `StudioShowcaseSection.tsx` (CTA chuyển hướng `/studio`)
- **Trạng thái biên (Loading / Empty / Error):**
    - **Loading:** Skeleton cho Hero Banner (`aspect-[16/7]`) và 6 thẻ `ProductCardSkeleton`; hiệu ứng Lottie chỉ lazy-load sau hydration để tránh chặn LCP.
    - **Empty:** Nếu dịp lễ đang lọc chưa có combo khả dụng, hiển thị thẻ thông báo "Chưa có combo cho dịp này" kèm nút reset về `Tất cả`.
    - **Error:** Nếu `GET /api/v1/campaigns/active` lỗi hoặc timeout, tự động fallback về `data-theme="default"`, ẩn hiệu ứng mùa vụ và hiển thị banner doanh nghiệp mặc định; nếu API sản phẩm lỗi, hiện khối thông báo kèm nút **Thử lại**.

---

### 4.2. Chi tiết sản phẩm (`/products/[slug]`)

```text
+--------------------------------------------------------------------------------------+
| Breadcrumb: Trang chủ > Sản phẩm > Hộp Quà Tết An Khang B2B                          |
+--------------------------------------------------------------------------------------+
| +-------------------------------------+  +----------------------------------------+  |
| | [ GALLERY ẢNH - next/image ]        |  | HỘP QUÀ TẾT AN KHANG B2B               |  |
| |                                     |  | Mã SP: QTV-TET-01 | Đánh giá: 4.9(128) |  |
| |        (Ảnh chính 1:1 / 4:3)        |  | Giá gốc: 500.000đ / hộp                |  |
| |        priority, sizes responsive   |  |                                        |  |
| |                                     |  | CHIẾT KHẤU THEO SỐ LƯỢNG:               |  |
| | +------+ +------+ +------+ +------+ |  | +----------+-----------+------------+  |  |
| | |Thumb1| |Thumb2| |Thumb3| |Thumb4| |  | | Số lượng | Chiết khấu| Giá/hộp    |  |  |
| | +------+ +------+ +------+ +------+ |  | +----------+-----------+------------+  |  |
| +-------------------------------------+  | | 1 - 9    | 0%        | 500.000đ   |  |  |
|                                          | | 10 - 29  | -5%       | 475.000đ   |  |  |
| +-------------------------------------+  | |*30 - 99  | -10%      | 450.000đ * |  |  |
| | THÀNH PHẦN COMBO (5 MÓN):           |  | | >= 100   | -15%      | 425.000đ   |  |  |
| | 1. Trà Ô Long Cao Cấp (100g)        |  | +----------+-----------+------------+  |  |
| | 2. Hạt Macca Đắk Lắk rang củi (250g)|  |                                        |  |
| | 3. Vang Đỏ Đà Lạt Reserve (750ml)   |  | Số lượng: [ - ] [  30  ] [ + ] hộp     |  |
| | 4. Mứt gừng & Xoài sấy dẻo (200g)   |  | -> Áp dụng bậc 30+: 450.000đ/hộp       |  |
| | 5. Hộp cứng ép kim + Túi giấy + QR  |  | Tạm tính: 13.500.000đ (Tiết kiệm 1.5M) |  |
| |                                     |  | (Đủ điều kiện MIỄN PHÍ Premium Studio) |  |
| | [Xuất hóa đơn VAT] [In logo doanh   |  |                                        |  |
| |  nghiệp] [CSV cho doanh nghiệp  ]   |  | [  Cá nhân hóa thiệp & hộp quà -> ]    |  |
| +-------------------------------------+  | [  Thêm nhanh vào giỏ hàng        ]    |  |
|                                          +----------------------------------------+  |
+--------------------------------------------------------------------------------------+
```

- **Responsive Mobile (`< 768px`):** Bố cục 2 cột xếp thành `1 cột`: Gallery ảnh (vuốt ngang thumbnails) -> Tên & Giá -> Bảng chiết khấu theo số lượng -> Bộ chọn số lượng -> Thành phần combo (Accordion mở rộng); ghim thanh CTA cố định dưới đáy màn hình (`sticky bottom-0`) gồm Tạm tính và nút **"Cá nhân hóa thiệp & hộp quà"**.
- **Mapping Component & API:**
    - `ProductGallery.tsx` (dùng `next/image` với `priority` cho ảnh chính, `sizes` tối ưu)
    - `ComboItemsList.tsx`, `QuantityPricingTable.tsx` (đánh dấu bậc `10 / 30 / 100` theo tổng số hộp cùng mã trong đơn)
    - `QuantityTierCalculator.tsx`, `ProductActionButtons.tsx` -> `GET /api/v1/products/{slug}` và `POST /api/v1/cart/items`
- **Trạng thái biên (Loading / Empty / Error):**
    - **Loading:** Skeleton 2 cột cho khung ảnh, bảng giá 4 dòng và danh sách 5 thành phần combo.
    - **Empty:** Nếu sản phẩm hết hàng hoặc ngừng kinh doanh (`stock === 0`), hiển thị badge "Tạm hết hàng", vô hiệu hóa nút Thêm vào giỏ/Studio và gợi ý 3 combo tương tự.
    - **Error:** Nếu `slug` không tồn tại (`404`), render trang `not-found.tsx` kèm nút về `/products`; nếu nhập số lượng `< 1` hoặc ký tự không phải số, tự chuẩn hóa về `1` và báo lỗi inline khi vượt tồn kho.

---

### 4.3. Canvas Studio (`/studio`)

```text
+--------------------------------------------------------------------------------------+
| STUDIO: Hộp Quà Tết An Khang (30 hộp)    [Trạng thái: Đã lưu nháp]   [Thoát Studio]  |
+------------------------+------------------------------------+------------------------+
| CỘT TRÁI: CÔNG CỤ      | CỘT GIỮA: VÙNG CANVAS              | CỘT PHẢI: TÓM TẮT GIÁ  |
|                        | +--------------------------------+ |                        |
| [Mẫu] [Chữ] [Sticker]  | | [Undo] [Redo] [- 100% +] [Xóa] | | Sản phẩm (30 hộp)      |
| [Logo] [Chữ ký] [QR]   | +--------------------------------+ | 450.000đ x 30          |
|                        |                                    | = 13.500.000đ          |
| 1. Mẫu thiệp:          |   +----------------------------+   |                        |
|  (o) Tiêu chuẩn (0đ)   |   |                            |   | Phụ phí Premium:       |
|  ( ) Premium (+20k/h)  |   |   [Logo Công Ty]           |   | +20.000đ x 30 hộp      |
|                        |   |                            |   | = +600.000đ            |
| 2. 7 Font tiếng Việt:  |   |    Chúc Mừng Năm Mới       |   |                        |
|  [v] Be Vietnam Pro    |   |    An Khang - Thịnh Vượng  |   | * MIỄN PHÍ phụ phí     |
|  - Inter, Merriweather |   |                            |   |   Premium sau giảm    |
|  - Premium: Playfair,  |   |   [Chữ ký]       [Mã QR]   |   |   >= 10.000.000đ!      |
|    Cormorant, Dancing, |   |   (PNG trong)    (Video)   |   |   -> Giảm: -600.000d   |
|    Great Vibes         |   +----------------------------+   |                        |
|                        |   [Mặt trước] [Mat sau] [Reset]    | ---------------------- |
| 3. Sticker SVG:        |                                    | TỔNG TẠM TÍNH:         |
|  [Mai] [Đào] [Đèn] [+] |                                    | 13.500.000đ            |
|                        |                                    |                        |
| 4. Upload Logo:        |                                    | [   Lưu thiết kế   ]   |
|  [Chọn PNG/JPG <= 5MB] |                                    | [  Thêm vào giỏ -> ]   |
|                        |                                    |                        |
| 5. Bảng ký điện tử:    |                                    | (i) Preview thiệp sẽ   |
|  [Khung ký nền trong]  |                                    | hiển thị tại /checkout |
|  [Xóa nét] [Chèn PNG]  |                                    |                        |
|                        |                                    |                        |
| 6. Lời chúc & QR Video:|                                    |                        |
|  [Nhập lời chúc...]    |                                    |                        |
|  [URL video -> Tạo QR] |                                    |                        |
+------------------------+------------------------------------+------------------------+
```

- **Responsive Mobile (`< 1024px`):** Vùng Canvas đặt cố định phía trên (`h-[45vh]`) cùng thanh Undo/Redo/Zoom/Xóa lớp; Cột trái chuyển thành Bottom Sheet có 6 tab công cụ (`Mẫu`, `Chữ`, `Sticker`, `Logo`, `Chữ ký`, `QR`); Cột phải rút gọn thành thanh tóm tắt giá có nút mở rộng chi tiết phụ phí Premium và CTA **Thêm vào giỏ**.
- **Mapping Component & API:**
    - `StudioWorkspace.tsx`, `StudioToolbarPanel.tsx` (chứa `TemplateSelector.tsx`, `FontPickerPanel.tsx`, `StickerPickerPanel.tsx`, `LogoUploader.tsx`, `SignaturePadModal.tsx`, `GreetingQrConfig.tsx`)
    - `CanvasStage.tsx`, `CanvasActionToolbar.tsx` (Undo/Redo stack, Zoom, Delete active layer)
    - `StudioPriceSummary.tsx` hiển thị phí lẻ 20.000đ/hộp, lựa chọn đăng ký 99.000đ/30 ngày và thời hạn gói. Miễn phụ phí khi còn hạn hoặc tiền hàng sau chiết khấu đạt 10.000.000đ trước voucher và phí giao hàng. Xem [hướng dẫn tích hợp](../ban-giao.md#thành-viên-premium).
    - API: `GET /api/v1/templates` (danh sách mẫu thiệp), `POST /api/v1/uploads/media` (tải logo PNG/JPG `<= 5MB`), `POST /api/v1/designs` (lưu thiết kế JSON + ảnh preview PNG), `POST /api/v1/cart/items` (gắn `maThietKe` vào giỏ hàng).
- **Trạng thái biên (Loading / Empty / Error):**
    - **Loading:** Spinner trong vùng Canvas khi đang nạp phôi mẫu/7 Google Fonts; disable nút Lưu thiết kế & Thêm vào giỏ trong lúc export ảnh preview và gọi API.
    - **Empty:** Khi mở trực tiếp `/studio` chưa chọn sản phẩm trước, hiển thị hộp thoại chọn nhanh combo mẫu (hoặc chế độ thiết kế thử nghiệm) trước khi thêm vào giỏ.
    - **Error:**
        - **Lỗi tải file logo (`> 5MB` hoặc sai định dạng):** Chặn ngay ở client trước khi upload, hiển thị cảnh báo đỏ inline: *"Tệp vượt quá 5MB hoặc không phải định dạng PNG/JPG. Vui lòng chọn ảnh khác."* và giữ nguyên logo cũ trên Canvas.
        - **Lỗi lưu nháp JSON vào trình duyệt:** Bắt ngoại lệ `QuotaExceededError` hoặc `SecurityError` khi ghi `localStorage` (bộ nhớ đầy / trình duyệt ẩn danh chặn lưu trữ); hiển thị banner cảnh báo vàng *"Không thể lưu nháp tự động trên trình duyệt — vui lòng bấm Lưu thiết kế lên hệ thống để tránh mất dữ liệu."* nhưng vẫn cho phép thao tác Canvas bình thường.
        - **Lỗi URL video QR không hợp lệ:** Báo lỗi dưới ô nhập nếu URL không đúng chuẩn `https://` và tạm ẩn lớp QR cho tới khi hợp lệ.

---

### 4.4. Thanh toán nhiều địa chỉ (`/checkout`)

```text
+--------------------------------------------------------------------------------------+
| THANH TOÁN & GIAO NHIỀU ĐỊA CHỈ                                   [Quay lại /cart]   |
+----------------------------------------------------+---------------------------------+
| 1. GIỎ HÀNG & PREVIEW THIỆP (Tổng: 30 hộp)         | 4. VOUCHER & TÓM TẮT THANH TOÁN |
| +------------------------------------------------+ |                                 |
| | [Thumb Thiệp] Hộp Quà Tết An Khang  SL: 30 hộp | | Mã giảm giá (POST /vouchers/    |
| |  Thiệp: Premium (Miễn phí >=10M)   13.500.000d | |  validate):                     |
| +------------------------------------------------+ | [ QTVB2B2026      ] [ Áp dụng ] |
|                                                    | -> Hợp lệ: -500.000đ            |
| 2. CHẾ ĐỘ GIAO HÀNG                                |                                 |
| ( ) Giao 1 địa chỉ    (o) Giao nhiều địa chỉ       | ------------------------------- |
| [ CSV mẫu (DN) ]  [ Nhập địa chỉ CSV (DN)      ]    | Tiền hàng:          15.000.000đ |
|                                                    | Giảm theo số lượng: -1.500.000đ |
|                                                    | Phụ phí Premium:             0đ |
| BẢNG PHÂN BỔ SỐ HỘP (Đã phân bổ: 30 / 30 hộp):     | Tổng phí vận chuyển:   185.000d |
| +----+--------------------+------+--------------+  | Giảm giá Voucher:     -500.000d |
| | #  | Người nhận/Địa chỉ | Hộp  | Phí ship     |  | ------------------------------- |
| +----+--------------------+------+--------------+  | TỔNG THANH TOÁN:    13.185.000d |
| | 1  | Q.1, TP.HCM        | [15] | 45.000đ      |  |                                 |
| | 2  | TP. Thủ Đức        | [10] | 60.000đ      |  | [x] Yêu cầu hóa đơn VAT (PDF)   |
| | 3  | Dĩ An, Bình Dương  | [ 5] | 80.000đ      |  |                                 |
| +----+--------------------+------+--------------+  | [ Thanh toán PayOS Sandbox -> ] |
| [! Báo lỗi & chặn thanh toán nếu Tổng != 30 hộp]   |                                 |
|                                                    | (Hỗ trợ QR VietQR Sandbox &     |
| 3. BẢN ĐỒ LEAFLET & TÍNH PHÍ SHIP                  |  tải hóa đơn PDF sau khi xong)  |
| +------------------------------------------------+ |                                 |
| | [Leaflet Map: Pin kho -> Pin 3 điểm nhận]      | |                                 |
| | Click bản đồ để chọn tọa độ (lat, lng)         | |                                 |
| | -> POST /api/v1/shipping/quote (theo từng điểm)| |                                 |
| +------------------------------------------------+ |                                 |
+----------------------------------------------------+---------------------------------+
```

- **Responsive Mobile (`< 1024px`):** Xếp dọc `1 cột` theo thứ tự: Giỏ hàng & Preview thiệp -> Toggle chế độ giao hàng & nhập CSV cho doanh nghiệp -> Danh sách điểm giao dạng Card (thay cho bảng ngang) -> Khung bản đồ Leaflet (`h-[280px]`) -> Ô Voucher & Tóm tắt thanh toán; nút **Thanh toán PayOS Sandbox** cố định ở chân trang.
- **Mapping Component & API:**
    - `CheckoutCartPreview.tsx` (hiển thị ảnh preview thiệp đã thiết kế từ `/studio`)
    - `DeliveryModeToggle.tsx`, `CsvAddressUploader.tsx` (chỉ dành cho doanh nghiệp, tải file mẫu CSV & parse/validate cột địa chỉ, SĐT, số hộp)
    - `AddressAllocationTable.tsx` (kiểm tra số hộp theo từng dòng giỏ và từng điểm giao. Gửi `phanBo` khi có nhiều dòng và nhiều nơi, xem [UC-08](02-usecase-srs.md))
    - `LeafletLocationPicker.tsx` (import động `ssr: false`, ghim tọa độ kho & các điểm giao) -> `POST /api/v1/shipping/quote`
    - `VoucherInputBox.tsx` -> `POST /api/v1/vouchers/validate`
    - `OrderPaymentSummary.tsx`, `PayosCheckoutButton.tsx` -> `POST /api/v1/orders` & `POST /api/v1/payments/payos/create`
- **Trạng thái biên (Loading / Empty / Error):**
    - **Loading:** Skeleton cho cột phí vận chuyển từng điểm khi đang gọi `POST /api/v1/shipping/quote`; spinner trên nút Áp dụng voucher và nút Thanh toán PayOS Sandbox (chống double-submit).
    - **Empty:** Nếu giỏ hàng trống, hiển thị trạng thái rỗng kèm nút quay về `/products`; ở chế độ "Giao nhiều địa chỉ" chưa có dòng nào, doanh nghiệp có thể tải CSV mẫu, mọi khách hàng có thể bấm **+ Thêm điểm giao**.
    - **Error:**
        - **Chia sai mẫu quà:** Hiện số còn lại cạnh từng mẫu và giữ các địa chỉ đã nhập. Chỉ cho đặt khi tất cả dòng và điểm giao đều khớp.
        - **Lệch tổng số hộp phân bổ:** Khi `tổng hộp đã phân bổ !== tổng hộp trong giỏ hàng` (thiếu hoặc dư), hiển thị khung cảnh báo đỏ rõ số hộp chênh lệch và **vô hiệu hóa (disable) nút Thanh toán PayOS Sandbox** cho đến khi khớp `100%`.
        - **File CSV lỗi định dạng/thiếu cột/số hộp <= 0:** Liệt kê cụ thể số dòng lỗi trong CSV để người dùng sửa lại.
        - **Lỗi Voucher / Shipping Quote / PayOS:** Hiển thị thông báo lỗi cụ thể từ API (hết hạn, không đạt giá trị tối thiểu, tọa độ ngoài vùng giao hoặc timeout cổng thanh toán) kèm nút thử lại.
