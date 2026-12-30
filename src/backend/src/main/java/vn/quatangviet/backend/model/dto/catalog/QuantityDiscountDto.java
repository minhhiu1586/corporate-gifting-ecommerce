package vn.quatangviet.backend.model.dto.catalog;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record QuantityDiscountDto(
        @NotNull(message = "Vui lòng nhập số lượng tối thiểu")
        @Min(value = 1, message = "Số lượng tối thiểu phải từ 1 trở lên")
        Integer minQty,

        @NotNull(message = "Vui lòng nhập phần trăm giảm")
        @DecimalMin(value = "0.01", message = "Phần trăm giảm phải lớn hơn 0")
        @DecimalMax(value = "90.00", message = "Phần trăm giảm không vượt quá 90%")
        BigDecimal percent) {
}
