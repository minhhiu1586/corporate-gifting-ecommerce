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
        Integer limit,
        Boolean onSale) {

    public ProductFilterCriteria(
            String q,
            String category,
            String dipLe,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean customizable,
            String sort,
            Integer page,
            Integer limit) {
        this(q, category, dipLe, minPrice, maxPrice, customizable, sort, page, limit, null);
    }
}
