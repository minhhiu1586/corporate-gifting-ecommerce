package vn.quatangviet.backend.model.dto.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record ShippingQuoteRequest(
        @NotEmpty(message = "Vui lòng nhập ít nhất một điểm giao hàng")
        @Valid
        List<@NotNull(message = "Vui lòng bổ sung điểm giao hàng") ShipmentQuoteItemRequest> shipments) {
}
