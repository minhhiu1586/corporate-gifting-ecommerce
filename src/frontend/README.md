# Chạy Frontend với Backend Azure của nhóm

Quản trị viên mở Báo cáo tại `/admin/store?tab=analytics`. Bộ lọc mặc định dùng năm 2026. Xem [bản tích hợp ngày 02/01/2027](../../docs/ban-giao.md).


Phúc và Kim Cương chỉ cần Node.js và npm. Đã kiểm tra trên Node.js 24. Từ thư mục gốc dự án, chạy các lệnh sau. Nếu đã cài đúng thư viện, có thể bỏ qua bước npm ci.

```bash
cd src/frontend
npm ci --legacy-peer-deps
npm run dev:azure
```

Mở [http://localhost:3100](http://localhost:3100) kể cả khi Next.js in địa chỉ 127.0.0.1. Dùng đúng tên localhost để cookie và kiểm tra nguồn yêu cầu hoạt động. Dừng phiên Next.js cũ trong cùng thư mục trước khi chuyển chế độ. Không cần sửa .env.local, chạy Spring Boot, cài MySQL hay nhận khóa dịch vụ.

Chế độ này dùng dữ liệu chung trên quatangviet.tech. Chỉ dùng tài khoản thử. Không tạo thanh toán, tải ảnh cá nhân hoặc gửi thông tin khách hàng thật. Các thao tác gửi email, tải ảnh và gọi chatbot có thể dùng hạn mức dịch vụ. Liên kết bên ngoài như QR và thanh toán có thể đưa người dùng về website Azure.

Next.js chỉ chuyển yêu cầu /api/v1 từ localhost đến máy chủ đã cấu hình sẵn. Cookie làm mới phiên có tên riêng qtvAzureRefresh và giữ HttpOnly, Secure, SameSite=Lax. Dùng Chrome hoặc Edge hiện hành. Nếu trang báo lỗi 502, kiểm tra [Backend Azure](https://quatangviet.tech/api/v1/health) và kết nối mạng. Nếu gặp 403, kiểm tra lại địa chỉ trên trình duyệt.

Chạy `node tests/azure-local.mjs` trong terminal khác tại src/frontend để kiểm tra kết nối. Chỉ thêm `--create-test-user` khi muốn tạo một tài khoản thử mới trên Azure và kiểm tra đăng nhập, làm mới phiên, đọc giỏ hàng và đăng xuất.

Để dùng Backend trên máy cá nhân, dừng bằng Ctrl+C rồi chạy `npm run dev`. Nếu trước đó đã đặt NEXT_PUBLIC_API_URL, kiểm tra lại giá trị trong .env.local.

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Xem giao diện theo dịp

Ở cuối trang chủ khi chạy trên máy, chọn “Xem thử giao diện”. Có sáu lựa chọn gồm ngày thường, Tết, Giáng sinh, 8/3, Trung thu và 20/11. Chọn “Theo chiến dịch” để quay về bố cục đang áp dụng. Việc xem thử không cập nhật chiến dịch trên máy chủ. Bản phát hành tự chọn giao diện từ API.

Trước khi phát hành, kiểm tra ở chiều rộng 390, 768 và 1440 px. Thử tìm quà theo giá, đổi số lượng, thêm trực tiếp hoặc thêm qua Studio, rồi đổi địa chỉ ở bước đặt hàng. Kiểm tra số lượng giỏ sau mỗi lần thêm và đợi báo giá mới trước khi xác nhận. Không tạo thanh toán thật trên tài khoản thử.

Ảnh trong public/assets/shop được chuyển sang WebP theo [giấy phép Pexels](https://www.pexels.com/license/). Ảnh trà và bánh minh họa thành phần của ba hộp demo khi dữ liệu vẫn dùng ảnh nền đăng nhập. Cần thay bằng ảnh hộp thực tế trong danh mục trước khi bán hàng.

| Tệp | Ảnh gốc |
| --- | --- |
| gifts | [1666070](https://www.pexels.com/photo/1666070/) |
| festive | [1666065](https://www.pexels.com/photo/1666065/) |
| flowers | [931177](https://www.pexels.com/photo/931177/) |
| christmas | [264804](https://www.pexels.com/photo/264804/) |
| tea | [230477](https://www.pexels.com/photo/230477/) |
| thanks | [842876](https://www.pexels.com/photo/842876/) |
| oolong | [1793035](https://www.pexels.com/photo/1793035/) |
| cookies | [1775043](https://www.pexels.com/photo/1775043/) |
| lotus | [1417945](https://www.pexels.com/photo/1417945/) |
| card | [264771](https://www.pexels.com/photo/264771/) |
