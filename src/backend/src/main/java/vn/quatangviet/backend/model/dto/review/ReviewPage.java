package vn.quatangviet.backend.model.dto.review;

import vn.quatangviet.backend.model.dto.common.PaginationMeta;

public record ReviewPage(ProductReviews data, PaginationMeta meta) {}
