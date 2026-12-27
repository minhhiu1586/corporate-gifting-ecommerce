package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;

public record OrderItemDetailDto(
        Long maDongDon,
        Long maHopQua,
        Long maThietKe,
        String tenHopQuaLucDat,
        Integer soLuong,
        BigDecimal donGia,
        BigDecimal phanTramGiam,
        BigDecimal phuPhiPremium,
        BigDecimal thanhTien) {
}
