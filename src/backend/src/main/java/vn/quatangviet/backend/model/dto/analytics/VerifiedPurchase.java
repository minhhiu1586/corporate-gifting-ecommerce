package vn.quatangviet.backend.model.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record VerifiedPurchase(Long orderId, Long userId, BigDecimal amount, LocalDateTime paidAt) {
}
