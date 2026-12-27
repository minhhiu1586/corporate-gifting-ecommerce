package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;

public record CartItemDto(
        Long maMucGioHang,
        Long maHopQua,
        String tenHopQua,
        String duongDanSlug,
        String anhDaiDienUrl,
        Long maThietKe,
        String tenThietKe,
        Integer soLuong,
        Integer tonKho,
        BigDecimal donGia,
        BigDecimal phanTramGiam,
        BigDecimal phuPhiPremium,
        BigDecimal thanhTien) {
}
