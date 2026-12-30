package vn.quatangviet.backend.model.dto.order;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ShipmentQuoteItemRequest(
        @NotBlank(message = "Vui lòng nhập tỉnh hoặc thành phố")
        @Size(max = 80, message = "Tỉnh thành không vượt quá 80 ký tự")
        String tinhThanh,

        @NotNull(message = "Vui lòng chọn vị trí trên bản đồ")
        @DecimalMin(value = "-90.0", message = "Vui lòng chọn lại vị trí trên bản đồ")
        @DecimalMax(value = "90.0", message = "Vui lòng chọn lại vị trí trên bản đồ")
        BigDecimal viDo,

        @NotNull(message = "Vui lòng chọn vị trí trên bản đồ")
        @DecimalMin(value = "-180.0", message = "Vui lòng chọn lại vị trí trên bản đồ")
        @DecimalMax(value = "180.0", message = "Vui lòng chọn lại vị trí trên bản đồ")
        BigDecimal kinhDo,

        @JsonDeserialize(converter = ShipmentQuantityConverter.class)
        @NotNull(message = "Số hộp giao phải là số nguyên dương")
        @Min(value = 1, message = "Số hộp giao phải từ 1 trở lên")
        Integer soHopGiao) {

    public ShipmentQuoteItemRequest {
        tinhThanh = tinhThanh == null ? null : tinhThanh.strip();
    }
}
