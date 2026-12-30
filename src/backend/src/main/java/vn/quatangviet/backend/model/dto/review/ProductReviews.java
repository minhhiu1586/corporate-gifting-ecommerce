package vn.quatangviet.backend.model.dto.review;

import java.math.BigDecimal;
import java.util.List;

public record ProductReviews(List<ReviewItem> items, BigDecimal diemTrungBinh, long soDanhGia, long soDanhGiaThap) {}
