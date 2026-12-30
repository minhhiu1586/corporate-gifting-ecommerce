package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;

public record ShipmentFeeDetail(
        String tinhThanh,
        Integer soHopGiao,
        BigDecimal khoangCachKm,
        BigDecimal phiVanChuyen) {
}
