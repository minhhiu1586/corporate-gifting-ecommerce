# Bảng bàn giao và nghiệm thu giữa các module

| Mốc | Chiều bàn giao | Điều kiện nghiệm thu |
| --- | :---: | --- |
| BG-01: Khóa đặc tả Module 0 | Cả nhóm | Hoàn thiện `01-overview-brd-stories.md`, `danh-sach-yeu-cau.xlsx`, `use-case-diagram.drawio`, sau đó chốt `03-erd-api-spec.md`, ERD và Class Diagram. |
| BG-02: Schema MySQL và Auth | SV1 sang SV2, SV3 | Chạy `docker compose up -d mysql` và khởi chạy Spring Boot JPA không lỗi; các API đăng ký, đăng nhập, phân quyền RBAC trả đúng cấu trúc JSON. |
| BG-03: Bộ dữ liệu Seed | SV3 sang SV1, SV2 | Lệnh seed tạo đủ 60 đến 80 sản phẩm, 35 mẫu thiệp, trên 400 đơn hàng (12 tháng có đỉnh mùa vụ), trên 4.000 `nhat_ky_hanh_vi` và `luot_quet_qr`; có bảng thống kê mô tả tại `data/README.md`. |
| BG-04: Storefront, Seasonal Theme và SEO | SV2, SV1 sang cả nhóm | Chuyển được ít nhất 3 dịp lễ từ trang Admin; kiểm tra `sitemap.xml`, `robots.txt`, JSON-LD, điểm Lighthouse SEO >= 90 và giao diện mobile hiển thị bình thường. |
| BG-05: Canvas Studio và QR lời chúc | SV2, SV1 sang cả nhóm | Tạo được thiệp có chữ, logo, sticker, chữ ký điện tử và mã QR; quét QR trên điện thoại mở đúng `/greeting/[code]` và tăng lượt quét trong MySQL. |
| BG-06: Đặt nhiều địa chỉ, Sandbox và PDF | SV1, SV2 sang cả nhóm | Đặt một dòng hàng giao từ hai địa chỉ trở lên, kiểm tra chiết khấu theo mã và ngưỡng miễn Premium trước voucher, hiển thị bản đồ tính ship, thanh toán PayOS Sandbox xác thực chữ ký thành công và tải được hóa đơn PDF có mã xác thực. |
| BG-07: Tiếp thị số và BI Dashboard | SV2, SV3 sang cả nhóm | Truy cập link có UTM, đặt hàng và kiểm tra log cập nhật trên Dashboard; Dashboard có từ 5 biểu đồ trở lên hỗ trợ lọc động, lọc chéo hoặc xem chi tiết, hiển thị KPI TMĐT và khu vực giám sát an toàn vận hành. |
| BG-08: Deploy, minh chứng và báo cáo | Cả nhóm | Deploy HTTPS chạy ổn định; lưu đủ minh chứng trong `results/` (Lighthouse, bảo mật, độ trễ, video demo HD); hoàn thành báo cáo Word 8 chương (tối thiểu 40 trang) khớp bảng `docs/doi-chieu-yeu-cau.md`. |
