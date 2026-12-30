package vn.quatangviet.backend.model.dto.catalog;

import java.util.List;

public record ProductListResponse(List<ProductSummaryResponse> items) {
}
