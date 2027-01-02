# Kiểm tra trang chủ trên Azure ngày 02/01/2027

Đo https://quatangviet.tech bằng Lighthouse 12.8.2 trên Chrome không giao diện, mô phỏng điện thoại. Điểm theo thang 100. Mỗi phiên bản đo một lần, chưa đủ để kết luận thay đổi giao diện làm tăng hay giảm tốc độ.

| Bản | UTC | Hiệu năng | Tiếp cận | Thực hành tốt | SEO | LCP (giây) | TBT (ms) | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hooks06 | 2027-01-02T01:42:56.645Z | 39 | 96 | 96 | 69 | 5.78 | 7934 | 0.084 |
| ecb88a3 | 2027-01-02T01:45:53.229Z | 35 | 96 | 96 | 69 | 6.55 | 12216 | 0.084 |

LCP đo thời gian hiển thị nội dung chính, TBT là tổng thời gian luồng chính bị chặn và CLS phản ánh độ dịch chuyển bố cục. Cần kiểm tra các tác vụ JavaScript dài, đo lại ít nhất ba lần riêng biệt và lấy trung vị. Lần đo sau trùng với kiểm thử trình duyệt nên có thể chịu ảnh hưởng tải máy.

Bản demo giữ noindex để hạn chế lập chỉ mục dữ liệu mẫu. Trang chủ có JSON-LD và Open Graph. Đã kiểm tra favicon khớp tệp gốc và đối chiếu từng đường dẫn sản phẩm trong sitemap với API. Trước sửa có 50 đường dẫn, sau sửa có đủ 74. Đây là bảng số liệu, còn thiếu ảnh chụp kết quả theo đề bài.
