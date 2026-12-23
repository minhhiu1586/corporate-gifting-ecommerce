# Quy ước đóng góp và làm việc nhóm

## 1. Quy trình nhánh Git

- `main`: nhánh ổn định dùng để deploy và demo, không push trực tiếp.
- `develop`: nhánh tích hợp chung của 3 thành viên.
- Nhánh cá nhân đặt theo mẫu `<loai>/<ten-ngan>-<mo-ta>`, ví dụ `feat/cuong-canvas-studio`, `feat/hieu-multi-address-checkout`, `feat/phuc-bi-dashboard-echarts`, `docs/phuc-erd-api-spec`, `fix/hieu-vnpay-signature`.

## 2. Quy ước commit

Dùng định dạng `<type>(<scope>): <mô tả ngắn>` với các loại `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `data`.

Ví dụ:
- `feat(canvas): thêm chữ ký điện tử và gắn QR động lên thiệp`
- `feat(checkout): tích hợp tính phí ship nhiều địa chỉ và thanh toán PayOS`
- `data(seed): sinh 400 đơn hàng theo mùa vụ 12 tháng và 4000 event logs`

## 3. Quy tắc Pull Request và bàn giao

1. Chạy kiểm tra lint và test ở máy cá nhân trước khi mở PR vào `develop`, đồng thời cập nhật `members/<TenThanhVien>/worklog.md`.
2. Khi sửa schema MySQL (`prisma/schema.prisma`) hoặc hợp đồng API (`docs/specs/03-erd-api-spec.md`), cần gắn cả 2 thành viên còn lại vào danh sách review.
3. Cập nhật trạng thái đầu việc trong `docs/tien-do.csv` sau khi hoàn thành.
4. Không đưa file `.env`, khóa bí mật thanh toán, mật khẩu cơ sở dữ liệu hoặc API key lên Git.
