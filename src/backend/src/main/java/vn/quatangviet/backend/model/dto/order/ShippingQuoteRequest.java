package vn.quatangviet.backend.model.dto.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record ShippingQuoteRequest(
        @NotEmpty(message = "Vui lòng nhập ít nhất một điểm giao hàng")
        @Valid
        List<ShipmentQuoteItemRequest> shipments) {
}
