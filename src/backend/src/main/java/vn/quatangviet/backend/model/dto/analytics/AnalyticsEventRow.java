package vn.quatangviet.backend.model.dto.analytics;

import java.time.LocalDateTime;

/** Minimal projection: no raw IP, URL, company profile or other customer details. */
public record AnalyticsEventRow(Long id, String sessionId, String eventType, Long objectId,
        Long userId, String source, String medium, String campaign, LocalDateTime occurredAt) {
}
