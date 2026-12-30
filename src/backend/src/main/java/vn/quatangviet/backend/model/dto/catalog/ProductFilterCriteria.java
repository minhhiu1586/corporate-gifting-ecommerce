package vn.quatangviet.backend.model.dto.catalog;

import java.math.BigDecimal;

public record ProductFilterCriteria(
        String q,
        String category,
        String dipLe,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        Boolean customizable,
        String sort,
        Integer page,
        Integer limit) {
}
