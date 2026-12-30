package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;
import java.util.List;

public record ShippingQuoteResponse(
        List<ShipmentFeeDetail> chiTietPhi,
        BigDecimal tongPhiShip) {
}
