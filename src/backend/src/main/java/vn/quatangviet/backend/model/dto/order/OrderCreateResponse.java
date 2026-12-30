package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;

public record OrderCreateResponse(
        Long maDonHang,
        String soDonHang,
        String trangThai,
        BigDecimal tongThanhToan) {
}
