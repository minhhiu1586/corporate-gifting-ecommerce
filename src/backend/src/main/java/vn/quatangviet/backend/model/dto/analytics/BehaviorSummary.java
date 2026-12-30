package vn.quatangviet.backend.model.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/** Internal M5.3 result; not a new dashboard endpoint or an accounting revenue statement. */
public record BehaviorSummary(LocalDateTime from, LocalDateTime to, long eventCount,
        long sessionCount, Map<String, Long> eventCounts, List<FunnelStep> funnel,
        long editorSessions, long invalidPurchaseEvents, long duplicatePurchaseEvents,
        List<Attribution> attribution) {
    public record FunnelStep(String eventType, long sessions) { }
    public record Attribution(String source, String medium, String campaign, long sessions,
            long convertingSessions, long orders, BigDecimal paymentValue, BigDecimal conversionRate) { }
}
