package vn.quatangviet.backend.service.order;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import vn.quatangviet.backend.model.dto.order.ShipmentFeeDetail;
import vn.quatangviet.backend.model.dto.order.ShipmentQuoteItemRequest;
import vn.quatangviet.backend.model.dto.order.ShippingQuoteResponse;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Component
public class ShippingCalculator {

    private static final double EARTH_RADIUS_KM = 6371.0;
    private static final BigDecimal BASE_FEE = new BigDecimal("25000");
    private static final BigDecimal PER_KM_RATE = new BigDecimal("2500");
    private static final BigDecimal MAX_DISTANCE_FEE = new BigDecimal("180000");
    private static final BigDecimal EXTRA_BOX_FEE = new BigDecimal("5000");

    private final double warehouseLat;
    private final double warehouseLng;

    public ShippingCalculator(
            @Value("${app.warehouse.latitude:10.850632}") double warehouseLat,
            @Value("${app.warehouse.longitude:106.771913}") double warehouseLng) {
        this.warehouseLat = warehouseLat;
        this.warehouseLng = warehouseLng;
    }

    public ShippingQuoteResponse quoteShipments(List<ShipmentQuoteItemRequest> shipments) {
        List<ShipmentFeeDetail> details = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (ShipmentQuoteItemRequest item : shipments) {
            BigDecimal distance = haversineKm(item.viDo().doubleValue(), item.kinhDo().doubleValue());
            BigDecimal fee = calculateFee(distance, item.soHopGiao());
            details.add(new ShipmentFeeDetail(item.tinhThanh().trim(), item.soHopGiao(), distance, fee));
            total = total.add(fee);
        }
        return new ShippingQuoteResponse(details, total);
    }

    public BigDecimal haversineKm(double targetLat, double targetLng) {
        double dLat = Math.toRadians(targetLat - warehouseLat);
        double dLng = Math.toRadians(targetLng - warehouseLng);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(warehouseLat)) * Math.cos(Math.toRadians(targetLat))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return BigDecimal.valueOf(EARTH_RADIUS_KM * c).setScale(2, RoundingMode.HALF_UP);
    }

    public BigDecimal calculateFee(BigDecimal distanceKm, int boxCount) {
        BigDecimal distancePart = distanceKm.multiply(PER_KM_RATE).setScale(0, RoundingMode.HALF_UP);
        BigDecimal cappedDistancePart = distancePart.min(MAX_DISTANCE_FEE);
        int extraBoxes = Math.max(0, boxCount - 1);
        BigDecimal boxPart = EXTRA_BOX_FEE.multiply(BigDecimal.valueOf(extraBoxes));
        return BASE_FEE.add(cappedDistancePart).add(boxPart).setScale(2, RoundingMode.HALF_UP);
    }
}
