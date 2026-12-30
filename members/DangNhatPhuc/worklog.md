# Nhật ký tiến độ của Đặng Nhật Phúc (SV2)

Cập nhật sau mỗi phiên làm việc hoặc sau khi merge Pull Request.

## Trạng thái hiện tại
- `M0.2` (UI/UX Wireframe và bảng màu 5 dịp lễ): hoàn thành
- `M2.2` (Storefront, Seasonal Theme và Technical SEO): Đang thực hiện
- `M3.2` (Canvas Studio và trang xem thiệp QR): Chưa bắt đầu
- `M4.2` (Giỏ hàng, form nhiều địa chỉ và bản đồ Leaflet): Chưa bắt đầu
- `M5.2` (Landing Page UTM, Voucher và Event Tracking SDK): Chưa bắt đầu
- `M7.2` (Deploy Vercel, Lighthouse, báo cáo và video demo): Chưa bắt đầu

## Nhật ký theo ngày

| Ngày       | Nhánh / Commit | Công việc đã làm | Tệp / Minh chứng | Vướng mắc và bước tiếp theo |
|------------| --- | --- | --- | --- |
| 2026-12-23 | `init` | Chốt phân vai SV2 (Frontend và Digital Marketing) | `members/DangNhatPhuc/README.md` | Rà soát `docs/specs/04-ui-ux-wireframe.md` và chuẩn bị bộ tài nguyên 5 dịp lễ |
| 2026-12-25 | `docs/m0-2-wireframe-assets` | Hoàn thiện `M0.2`: bổ sung route `/login`, `/register`, mở rộng CSS Variables 6 theme, vẽ wireframe 4 màn hình trọng tâm và lập danh mục tài nguyên 5 dịp lễ | `docs/specs/04-ui-ux-wireframe.md`, `data/assets/manifest.csv` | Không có vướng mắc; mở PR vào `develop` và chuyển sang dựng khung Next.js + `apiClient` + Auth (`API-01..05`) |
| 2026-12-26 | `feature/UC-01-khung-frontend-auth` | Khởi tạo khung Next.js App Router (TypeScript, Tailwind, `lucide-react`), cấu hình `.env.example`, xây dựng `apiClient`, `AuthContext` và giao diện `/login`, `/register`, `SessionDashboard` tích hợp Auth `API-01..05` (`#UC-01`); kiểm thử luồng đăng ký, đăng nhập, silent refresh và phân quyền | `src/frontend/.env.example`, `src/frontend/src/lib/api-client.ts`, `src/frontend/src/services/auth-service.ts`, `src/frontend/src/contexts/AuthContext.tsx`, `src/frontend/src/app/login/page.tsx`, `src/frontend/src/app/register/page.tsx`, `src/frontend/src/components/*` | Phát hiện 1 số bug( đã báo để fix) |
| 2026-12-27 | `feature/UC-02-storefront-theme-seo` | Xây dựng Seasonal Theme Engine (6 bảng màu WCAG AA, `ThemeContext`, `campaign-service` chuẩn API-06), lớp hiệu ứng động tải chậm (`SeasonalEffectLayer`, `DevThemeSwitcher`) và bố cục Storefront Route Group `(store)` (`SiteHeader`, `SiteFooter`, trang chủ preview) | `src/frontend/src/app/globals.css`, `src/frontend/src/types/campaign.ts`, `src/frontend/src/services/campaign-service.ts`, `src/frontend/src/contexts/ThemeContext.tsx`, `src/frontend/src/components/seasonal/*`, `src/frontend/src/components/layout/SiteHeader.tsx`, `src/frontend/src/components/layout/SiteFooter.tsx`, `src/frontend/src/app/(store)/layout.tsx`, `src/frontend/src/app/(store)/page.tsx` | Pull code mới từ `develop`, tích hợp `shadcn/ui` và đồng bộ lại biến màu CSS |
| 2026-12-27 | `feature/UC-02-storefront-theme-seo` | Pull code mới từ `develop`, cài đặt `shadcn/ui` (preset Nova), đồng bộ CSS Variables trong `globals.css`, cập nhật `text-muted-foreground` và tạo Route Group `(store)` | `src/frontend/src/app/(store)/layout.tsx`, `src/frontend/src/app/globals.css`, `src/frontend/components.json` | Tách ảnh nền/minh họa mùa vụ (`bg-<theme>.webp`, `panel-<theme>.webp`) và hoàn thiện bố cục 4 phần Storefront |
| 2026-12-30  | `feature/UC-02-storefront-ui` | Hoàn thiện giao diện trang Đăng nhập theo 6 chủ đề mùa vụ (`AuthShell`, `auth-themes.ts`, `login/page.tsx`), đồng bộ ảnh nền/panel minh họa, nút gradient, viền focus và tinh chỉnh lớp hiệu ứng động `SeasonalEffectLayer` | `src/frontend/src/config/auth-themes.ts`, `src/frontend/src/components/auth/AuthShell.tsx`, `src/frontend/src/app/login/page.tsx`, `src/frontend/src/components/seasonal/SeasonalEffectLayer.tsx`, `members/DangNhatPhuc/worklog.md` | Đồng bộ giao diện mùa vụ cho trang Đăng ký (`/register`) và hoàn thiện 4 phần bố cục trang chủ Storefront |