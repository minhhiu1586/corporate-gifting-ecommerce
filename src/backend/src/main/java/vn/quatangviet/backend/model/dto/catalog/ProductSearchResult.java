package vn.quatangviet.backend.model.dto.catalog;

import vn.quatangviet.backend.model.dto.common.PaginationMeta;

public record ProductSearchResult(
        ProductListResponse data,
        PaginationMeta meta) {
}
