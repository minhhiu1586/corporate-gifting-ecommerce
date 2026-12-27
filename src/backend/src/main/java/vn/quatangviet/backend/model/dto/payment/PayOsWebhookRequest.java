package vn.quatangviet.backend.model.dto.payment;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record PayOsWebhookRequest(
        @NotBlank(message = "Thiếu mã đơn hàng")
        String soDonHang,

        @NotBlank(message = "Thiếu mã giao dịch")
        String maGiaoDich,

        @NotNull(message = "Thiếu số tiền giao dịch")
        BigDecimal amount,

        @NotBlank(message = "Thiếu trạng thái giao dịch")
        String status,

        @NotBlank(message = "Thiếu chữ ký xác thực")
        String signature) {
}
