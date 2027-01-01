package vn.quatangviet.backend.model.dto.review;

import java.time.LocalDateTime;
import java.util.List;

public record ReviewItem(
        Long maDanhGia,
        Long maHopQua,
        String tenNguoiDanhGia,
        int soSao,
        String nhanXet,
        LocalDateTime ngayTao,
        LocalDateTime ngayCapNhat,
        List<ReviewPhoto> anh
) {}
