package vn.quatangviet.backend.model.dto.design;

import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;

public record DesignCreateResponse(
        Long maThietKe,
        BigDecimal phuPhiPremium,
        @Schema(types = {"string", "null"}) String maQrDuyNhat,
        @Schema(types = {"string", "null"}) String urlQr,
        @Schema(types = {"string", "null"}) String qrImageBase64) {
}
