package vn.quatangviet.backend.model.dto.design;

import java.math.BigDecimal;

public record DesignCreateResponse(
        Long maThietKe,
        BigDecimal phuPhiPremium,
        String maQrDuyNhat,
        String urlQr,
        String qrImageBase64) {
}
