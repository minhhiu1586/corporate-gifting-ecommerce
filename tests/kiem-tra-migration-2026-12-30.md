# Kiểm tra database ngày 30/12/2026

## Kết quả kiểm tra lại sau bước 14.2.3

Đã kiểm tra `832835d` trên MySQL 9.6 riêng. Hai database đều qua Hibernate `validate` và [SQL kiểm tra cấu trúc](../data/kiem-tra-cau-truc.sql) không báo sai lệch. Chưa kiểm tra trên bản sao MySQL 8.0 của nhóm.

| Nội dung | Tạo mới | Nâng cấp |
|---|---|---|
| Điểm bắt đầu | Database trống, Hibernate `update` với Entity hiện tại | 18 bảng trống từ Entity tại `ad0c063` |
| Migration | Không chạy | Chạy thành công 10 tệp theo [thứ tự hướng dẫn](../data/README.md#thứ-tự-nâng-cấp-có-điều-kiện) |
| Bảng và cột | 22 bảng, 245 cột | 22 bảng, 245 cột |
| Ràng buộc | 22 khóa chính, 27 khóa ngoại, 12 UNIQUE, 6 CHECK | 22 khóa chính, 27 khóa ngoại, 12 UNIQUE, 6 CHECK |
| [Dữ liệu thử QR](../src/backend/src/test/resources/qr-scans.sql) nạp sau khi kiểm tra | 4 đơn, 4 mã QR | 4 đơn, 4 mã QR |

Đối chiếu trực tiếp tên cột, kiểu, khả năng nhận NULL và giá trị mặc định cho kết quả giống nhau. Hai bản đều có `da_nhac` mặc định 0 và xóa bản nháp theo tài khoản. Khi so sánh các chỉ mục theo bảng, tính duy nhất và thứ tự cột, bản nâng cấp có thêm chỉ mục riêng trên `chiet_khau_so_luong.ma_hop_qua`. Giữ chỉ mục này để hỗ trợ hoàn tác UC-10.

Lần kiểm tra này bắt đầu với bảng trống, không chứng minh việc chuyển dữ liệu B2B cũ có giá riêng. Trước khi áp dụng thật, làm theo [hướng dẫn nâng cấp](../data/README.md#kiểm-tra-trước-khi-chạy-backend). Bước 14.3 đã bổ sung `thanh_toan.checkout_url` vào ERD. Bộ dữ liệu M1.3 còn thiếu phân bổ quà.

## Kết quả ban đầu trước khi sửa

Kiểm tra mã nguồn `550e236` trên MySQL 9.6 riêng ở máy cục bộ. Không kết nối database nhóm.

### Hai cách tạo database

1. Tạo mới từ Entity hiện tại bằng Hibernate `create-only`, sau đó chạy `validate`.
2. Tạo 18 bảng từ Entity tại `ad0c063`. Nạp dữ liệu giả có bốn đơn, một dòng đơn, một bậc chiết khấu và một giao dịch. Chạy tám tệp trong [data/migrations](../data/migrations/) theo thứ tự dưới đây, sau đó chạy `validate` với Entity hiện tại.

| Thứ tự thử | Tệp |
|---|---|
| 1 | UC-10-chiet-khau-so-luong.sql |
| 2 | UC-08-thoi-diem-huy-don.sql |
| 3 | UC-08-huy-tu-dong.sql |
| 4 | UC-09-so-dia-chi-giao-hang.sql |
| 5 | UC-08-ban-nhap-dat-hang.sql |
| 6 | UC-07-goi-premium.sql |
| 7 | UC-08-phan-bo-giao-hang.sql |
| 8 | UC-14-checkout-url.sql |

Đây là thử nghiệm trên dữ liệu có thể bỏ. Không chạy cả danh sách trên database đang sử dụng. Đặc biệt, UC-10 xóa `so_luong_toi_da` và `gia_uu_dai`. Hai cột này không chứa giá trị trong mẫu thử. Tuân thủ [điều kiện bảng trống và sao lưu](../data/README.md#chuyển-dữ-liệu-uc-10-trên-mysql-8) khi nâng cấp. Nếu đã có dữ liệu, cần phương án chuyển riêng.

Cả tám tệp chạy thành công. Bốn đơn còn đủ, tổng giảm theo số lượng là 10.000 đồng, mức giảm trên dòng đơn và bậc chiết khấu đều là 5%. Các đơn cũ không bị đánh dấu hủy tự động. Giao dịch DEMO còn nguyên mã và có `checkout_url` bằng NULL.

### Khác biệt tại phiên bản 550e236

Cả hai schema qua Hibernate `validate`. Đối chiếu information_schema cho thấy cùng 22 bảng, 245 cột, 22 khóa chính, 27 khóa ngoại và 12 ràng buộc duy nhất. Tên cột, kiểu dữ liệu và khả năng nhận NULL khớp nhau.

| Ưu tiên | Phát hiện | Đề xuất |
|---|---|---|
| High | Bản mới chỉ có CHECK số lượng phân bổ dương. Bản nâng cấp có thêm ba CHECK địa chỉ và hai CHECK Premium. | Đối chiếu [UC-09](../data/migrations/UC-09-so-dia-chi-giao-hang.sql) và [UC-07](../data/migrations/UC-07-goi-premium.sql). Bổ sung ràng buộc khi tạo mới và SQL cho database đã thiếu. Kiểm tra dữ liệu vi phạm trước khi thêm. |
| Medium | Khóa ngoại bản nháp tới người dùng là NO ACTION khi tạo mới và CASCADE khi nâng cấp. | Chốt chính sách xóa tài khoản với nhóm trước khi thay khóa. Kiểm tra cả trường hợp còn đơn hàng. |
| Medium | Bản tạo mới không đặt mặc định cho `giao_dich_premium.da_nhac`. Bản nâng cấp mặc định 0. | Đặt cùng giá trị mặc định và kiểm tra thao tác ghi trực tiếp từ SQL. |
| Medium | [ERD](../docs/diagrams/erd.drawio) có 244 tên cột. Thiếu `thanh_toan.checkout_url` VARCHAR(1024) cho phép NULL. [Hướng dẫn dữ liệu](../data/README.md) thiếu mục UC-14. | Bổ sung vào ERD, xuất PNG và liên kết [migration UC-14](../data/migrations/UC-14-checkout-url.sql). Kiểm tra cột trước khi chạy. |
| Low | Bản nâng cấp giữ chỉ mục riêng trên `chiet_khau_so_luong.ma_hop_qua` bên cạnh khóa duy nhất có cùng cột đầu. | Giữ nguyên trong đợt này. Đánh giá truy vấn và yêu cầu hoàn tác UC-10 trước khi bỏ. |

Đã thử ghi trực tiếp giao dịch Premium 0 đồng và địa chỉ có vĩ độ 99 trong giao dịch thử rồi hoàn tác. Database tạo mới nhận cả hai. Bản nâng cấp từ chối cả hai với lỗi MySQL 3819. Kết quả này chỉ xác nhận hành vi database, chưa chứng minh API nhận dữ liệu sai.

## Dữ liệu mẫu và bàn giao

[Seed M1.3](../data/exports/m1-3-2026/fixture/seed.sql) nạp thành công trên bản mới. Có 450 đơn, 630 dòng đơn, 1.600 điểm giao, 450 giao dịch, 6.000 sự kiện hành vi và 1.000 lượt quét QR. Tổng số hộp của từng đơn khớp tổng giao.

Bảng `phan_bo_giao_hang` có 0 dòng. Có 87 đơn vừa có nhiều dòng hàng vừa có nhiều điểm giao. Tổng số hộp không xác định được từng loại quà cho từng nơi. Kim Cương phụ trách M1.3.1 theo [phân công](../docs/phan-cong.md). Cần tạo phân bổ trong bộ sinh dữ liệu, kiểm tra tổng theo từng dòng và điểm, kiểm tra báo cáo không cộng lặp doanh thu. Giữ hỗ trợ đơn cũ thiếu phân bổ.
