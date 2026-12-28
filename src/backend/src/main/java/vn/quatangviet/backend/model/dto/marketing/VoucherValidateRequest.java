package vn.quatangviet.backend.model.dto.marketing;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record VoucherValidateRequest(
        @NotBlank(message = "Vui lòng nhập mã giảm giá")
        @Size(max = 30, message = "Mã giảm giá không vượt quá 30 ký tự")
        String maCode,

        @NotNull(message = "Vui lòng cung cấp giá trị tạm tính")
        @DecimalMin(value = "0.00", message = "Giá trị tạm tính không hợp lệ")
        BigDecimal tamTinh) {
}
