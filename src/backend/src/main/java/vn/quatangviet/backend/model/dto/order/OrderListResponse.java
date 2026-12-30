package vn.quatangviet.backend.model.dto.order;

import java.util.List;

public record OrderListResponse(List<OrderSummaryResponse> items) {
}
