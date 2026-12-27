package vn.quatangviet.backend.model.dto.payment;

import jakarta.validation.constraints.NotBlank;

public record PayOsCreateRequest(
        @NotBlank(message = "Vui lòng cung cấp mã đơn hàng")
        String soDonHang) {
}
