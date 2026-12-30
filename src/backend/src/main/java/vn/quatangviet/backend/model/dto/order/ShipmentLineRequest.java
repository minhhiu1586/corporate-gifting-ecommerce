package vn.quatangviet.backend.model.dto.order;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record ShipmentLineRequest(
        @JsonDeserialize(converter = CartLineIdConverter.class)
        @NotNull(message = "Vui lòng chọn dòng quà trong giỏ")
        @Positive(message = "Vui lòng chọn dòng quà trong giỏ")
        Long maMucGioHang,

        @JsonDeserialize(converter = ShipmentQuantityConverter.class)
        @NotNull(message = "Số hộp phải là số nguyên dương")
        @Positive(message = "Mỗi dòng cần ít nhất một hộp")
        Integer soLuong) {
}
