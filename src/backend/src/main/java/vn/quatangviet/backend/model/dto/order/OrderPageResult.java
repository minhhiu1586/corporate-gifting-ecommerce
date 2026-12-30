package vn.quatangviet.backend.model.dto.order;

import vn.quatangviet.backend.model.dto.common.PaginationMeta;

public record OrderPageResult(OrderListResponse data, PaginationMeta meta) {
}
