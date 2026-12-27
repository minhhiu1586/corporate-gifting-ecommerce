package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.Test;
import vn.quatangviet.backend.model.dto.order.ShipmentQuoteItemRequest;
import vn.quatangviet.backend.model.dto.order.ShippingQuoteResponse;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ShippingCalculatorTest {

    private final ShippingCalculator calculator = new ShippingCalculator(10.850632, 106.771913);

    @Test
    void haversineKm_sameCoordinates_isZero() {
        BigDecimal km = calculator.haversineKm(10.850632, 106.771913);
        assertEquals(0, BigDecimal.ZERO.compareTo(km));
    }

    @Test
    void quoteShipments_multipleAddresses_sumsDistanceAndExtraBoxFees() {
        List<ShipmentQuoteItemRequest> list = List.of(
                new ShipmentQuoteItemRequest("TP.HCM", new BigDecimal("10.7769"), new BigDecimal("106.7009"), 3),
                new ShipmentQuoteItemRequest("Hà Nội", new BigDecimal("21.0285"), new BigDecimal("105.8542"), 2)
        );

        ShippingQuoteResponse quote = calculator.quoteShipments(list);

        assertEquals(2, quote.chiTietPhi().size());
        assertTrue(quote.chiTietPhi().get(0).khoangCachKm().doubleValue() > 8.0);
        assertEquals(0, new BigDecimal("210000").compareTo(quote.chiTietPhi().get(1).phiVanChuyen()));
        assertEquals(
                0,
                quote.chiTietPhi().get(0).phiVanChuyen()
                        .add(quote.chiTietPhi().get(1).phiVanChuyen())
                        .compareTo(quote.tongPhiShip())
        );
    }
}
