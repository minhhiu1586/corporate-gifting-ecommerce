package vn.quatangviet.backend.model.dto.catalog;

import java.math.BigDecimal;

public record GiftCandidate(Long id, String name, String slug, String image, BigDecimal price,
                            BigDecimal discount, Long delivered, Double rating, Long reviews) {}
