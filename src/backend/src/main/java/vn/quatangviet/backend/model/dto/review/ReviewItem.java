package vn.quatangviet.backend.model.dto.review;

import java.time.LocalDateTime;

public record ReviewItem(Long maDanhGia, Long maHopQua, int soSao, String nhanXet,
                         LocalDateTime ngayTao, LocalDateTime ngayCapNhat, java.util.List<ReviewPhoto> anh) {}
