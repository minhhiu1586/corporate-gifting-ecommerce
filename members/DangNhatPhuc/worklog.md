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
