package vn.quatangviet.backend.model.dto.order;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ShipmentQuoteItemRequest(
        @NotBlank(message = "Vui lòng nhập tỉnh hoặc thành phố")
        @Size(max = 80, message = "Tên tỉnh thành không vượt quá 80 ký tự")
        String tinhThanh,

        @NotNull(message = "Vui lòng cung cấp vĩ độ giao hàng")
        @DecimalMin(value = "-90.0", message = "Vĩ độ chưa hợp lệ")
        @DecimalMax(value = "90.0", message = "Vĩ độ chưa hợp lệ")
        BigDecimal viDo,

        @NotNull(message = "Vui lòng cung cấp kinh độ giao hàng")
        @DecimalMin(value = "-180.0", message = "Kinh độ chưa hợp lệ")
        @DecimalMax(value = "180.0", message = "Kinh độ chưa hợp lệ")
        BigDecimal kinhDo,

        @NotNull(message = "Vui lòng nhập số hộp giao")
        @Min(value = 1, message = "Số hộp giao phải từ 1 trở lên")
        Integer soHopGiao) {
}
