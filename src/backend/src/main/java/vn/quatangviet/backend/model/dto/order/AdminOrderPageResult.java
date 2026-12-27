package vn.quatangviet.backend.model.dto.order;

import vn.quatangviet.backend.model.dto.common.PaginationMeta;

import java.util.List;

public record AdminOrderPageResult(
        List<AdminOrderSummaryResponse> items,
        PaginationMeta meta) {
}
