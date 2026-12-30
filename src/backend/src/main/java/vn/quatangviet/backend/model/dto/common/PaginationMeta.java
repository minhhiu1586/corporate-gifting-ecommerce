package vn.quatangviet.backend.model.dto.common;

public record PaginationMeta(
        int page,
        int limit,
        long total,
        int totalPages) {
}
