package vn.quatangviet.backend.model.dto.premium;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PremiumCheckout(
        String maGiaoDich,
        BigDecimal soTien,
        String checkoutUrl,
        String qrCode,
        LocalDateTime hanThanhToan) {
}
