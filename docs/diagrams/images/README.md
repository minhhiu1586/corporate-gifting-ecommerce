# Ảnh sơ đồ

Năm tệp nguồn trong [thư mục sơ đồ](../) có tổng cộng bảy trang. Mỗi trang có một ảnh PNG để chèn vào báo cáo hoặc slide bảo vệ.

## Danh sách ảnh hiện có

| Sơ đồ | Trang 1 | Trang 2 |
|---|---|---|
| Use Case | [Use Case tổng quát](use-case-diagram.png) | |
| Kiến trúc | [Kiến trúc hệ thống 3 tầng](so-do-kien-truc-3-tang.png) | |
| Luồng dữ liệu | [DFD Mức 0](dfd-muc-0.png) | [DFD Mức 1](dfd-muc-1.png) |
| Cơ sở dữ liệu | [ERD 25 bảng](erd.png) | |
| Class Diagram | [Lớp thực thể](class-diagram-entity.png) | [Lớp xử lý nghiệp vụ](class-diagram-service.png) |

## UC-21

Trong DFD mức 1, tiến trình 7.0 ghi nhận và kiểm duyệt đánh giá. D9 lưu đánh giá và ảnh. Các khối có chữ “lặp” đại diện cho cùng tác nhân hoặc kho dữ liệu đã xuất hiện ở phần trên của sơ đồ.

ERD dùng tên thuộc tính theo Java. Ví dụ, `maDanhGia` tương ứng với `ma_danh_gia` trong MySQL. Mỗi đánh giá có tối đa 5 ảnh hiển thị. Bảng ảnh còn chứa các bản ghi chờ tải hoặc chờ xóa.

## UC-22 và UC-23

Hộp quà có thể mang nhiều nhãn người nhận. ERD thể hiện bảng hop_qua_doi_tuong và sơ đồ lớp thể hiện DoiTuongNhan. Trong DFD mức 1, tiến trình 8.0 lấy giá và tồn kho từ D2. ModelAPI.vn chỉ nhận câu hỏi sau khi lọc và trả ý định cùng tiêu chí. Phiên tư vấn lưu tạm trong bộ nhớ Backend.
