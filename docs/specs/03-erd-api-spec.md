# 03. Cơ sở dữ liệu và hợp đồng API

## 1. Nguồn đối chiếu

| Nội dung | Nguồn chính |
|---|---|
| Bảng, cột và quan hệ trong MySQL 8 | [ERD](../diagrams/erd.drawio) và [18 entity JPA](../../src/backend/src/main/java/vn/quatangviet/backend/model/entity/) |
| Lớp thực thể và lớp xử lý nghiệp vụ | [Class Diagram](../diagrams/class-diagram.drawio) |
| Luồng dữ liệu mức 0, mức 1 và các hệ thống tích hợp | [DFD](../diagrams/dfd.drawio) và [kiến trúc](../diagrams/architecture.drawio) |
| Đường dẫn, quyền, dữ liệu gửi nhận và trạng thái tích hợp | [Danh sách API](danh-sach-api.xlsx), trang Danh sách API |
| Phản hồi JSON và mã lỗi | [Quy ước kỹ thuật](../quy-uoc-ky-thuat.md) |

Hồ sơ doanh nghiệp dùng chung bảng `nguoi_dung` với tài khoản cá nhân. `TrangThaiDon` là enum. Trang “Lớp xử lý nghiệp vụ” mô tả thiết kế dự kiến và chưa phản ánh đầy đủ mã nguồn hiện tại.

## 2. Mô hình lưu trữ

| Nhóm | Bảng |
|---|---|
| Tài khoản và an toàn | `nguoi_dung`, `nhat_ky_an_toan` |
| Sản phẩm và chiến dịch | `danh_muc`, `hop_qua`, `chiet_khau_so_luong`, `chien_dich_mua` |
| Thiệp và lời chúc | `mau_thiep`, `thiet_ke_ca_nhan`, `ma_qr_loi_chuc`, `luot_quet_qr` |
| Giỏ hàng và giao dịch | `muc_gio_hang`, `ma_giam_gia`, `don_hang`, `chi_tiet_don`, `diem_giao_hang`, `thanh_toan` |
| Nhắc lịch và đo lường | `su_kien_da_luu`, `nhat_ky_hanh_vi` |

Lọc sản phẩm theo dịp qua danh mục. Hộp quà không có khóa ngoại trực tiếp tới chiến dịch. Khi nâng cấp từ schema cũ, làm theo [hướng dẫn chuyển đổi UC-10](../../data/README.md). Không chạy lại SQL trên schema đã chuyển đổi.

## 3. Quy tắc tích hợp

Dùng tiền tố `/api/v1`. Hợp đồng Excel có 42 mã API, trong đó Backend đã cài đặt 38/42 mã thuộc phạm vi `M1.1` đến `M5.1` (còn 4 mã thống kê hành vi và BI Dashboard `API-31`, `API-34`, `API-35`, `API-36` thuộc phần SV3). Swagger UI tại [localhost](http://localhost:8080/swagger-ui.html) phản ánh phiên bản Backend đang chạy.

### Tài khoản và phân quyền

- API-01 tạo tài khoản và trả HTTP 201. Frontend kiểm tra xác nhận mật khẩu trước khi gửi. Sau khi tạo thành công, Frontend cần gọi API-02 để đăng nhập theo [UC-01](02-usecase-srs.md). Nếu bước đăng nhập lỗi, tài khoản vẫn đã được tạo.
- API-02 trả `data.accessToken`, `data.user` và đặt cookie `refreshToken`. API-03 nhận cookie để cấp Access Token mới. API-05 và API-42 yêu cầu Bearer Token.
- API-04 xóa cookie. Frontend xóa Access Token đã lưu. Access Token đã cấp có thể còn hiệu lực đến khi hết hạn.
- API-42 kiểm tra RBAC trên Swagger. Chưa xác thực trả 401, khách hàng trả 403, quản trị viên nhận `data.status = ADMIN_OK`.

### Giỏ hàng, đặt hàng và thanh toán

- API-10 trả các bậc `chietKhauSoLuong` của một mã hộp quà. Chọn ngưỡng đang bật lớn nhất không vượt quá tổng số hộp cùng mã trong đơn. Không có bậc phù hợp thì giảm 0%.
- API-16 trả tổng tiền giảm trong `giamTheoSoLuong`. Tính theo [UC-10](02-usecase-srs.md). Khi tạo đơn qua API-22, Backend cần tính lại giá và lưu tỷ lệ của từng dòng vào `chi_tiet_don.phan_tram_giam`, tổng tiền giảm vào `don_hang.giam_theo_so_luong`. Đơn cũ dùng số tiền đã lưu.
- API-20 tính phí theo điểm giao. Bảng `diem_giao_hang` chỉ lưu tổng số hộp mỗi nơi. Chưa có quan hệ phân bổ tới từng dòng `chi_tiet_don`. Không suy ra người nhận từng mẫu quà hoặc thiệp từ tổng số hộp.
- API-26 và API-27 dùng PayOS. Trước khi ghi nhận thanh toán, kiểm tra chữ ký, mã đơn và số tiền. Xử lý lặp webhook không được ghi nhận hai lần. API-28 trả hóa đơn sau thanh toán.
- Trạng thái trong Java và MySQL theo tên enum chữ hoa, hợp đồng JSON dùng chữ thường. Ví dụ `PREPARING` tương ứng `preparing`. Cần chuyển đổi tại biên API khi triển khai.
