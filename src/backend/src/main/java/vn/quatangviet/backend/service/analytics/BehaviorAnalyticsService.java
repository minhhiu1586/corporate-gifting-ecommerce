package vn.quatangviet.backend.service.analytics;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.analytics.AnalyticsEventRow;
import vn.quatangviet.backend.model.dto.analytics.BehaviorSummary;
import vn.quatangviet.backend.model.dto.analytics.VerifiedPurchase;
import vn.quatangviet.backend.repository.analytics.NhatKyHanhViRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/** Internal aggregation for M5.3; API-34..36 and the dashboard remain M6.3. */
@Service
public class BehaviorAnalyticsService {
    public static final List<String> EVENT_TYPES = List.of("page_view", "product_view", "open_editor",
            "add_to_cart", "begin_checkout", "purchase");
    private static final List<String> FUNNEL = List.of("page_view", "product_view", "add_to_cart",
            "begin_checkout", "purchase");
    private final NhatKyHanhViRepository events;

    public BehaviorAnalyticsService(NhatKyHanhViRepository events) { this.events = events; }

    @Transactional(readOnly = true)
    public BehaviorSummary summarize(LocalDateTime from, LocalDateTime to) {
        return summarize(from, to, null);
    }

    @Transactional(readOnly = true)
    public BehaviorSummary summarize(LocalDateTime from, LocalDateTime to, String source) {
        return summarize(from, to, source, List.of());
    }

    @Transactional(readOnly = true)
    public BehaviorSummary summarize(LocalDateTime from, LocalDateTime to, String source,
                                     List<VerifiedPurchase> demoPurchases) {
        if (from == null || to == null || !from.isBefore(to)) {
            throw new AppException(ErrorCode.INVALID_DATE_RANGE);
        }
        // The repository orders once by timestamp and ID, including deterministic timestamp ties.
        List<AnalyticsEventRow> rows = events.findAnalysisRows(from, to);
        String selectedSource = source == null || source.isBlank() ? null : normalizeSource(source);
        Map<String, List<AnalyticsEventRow>> sessions = new LinkedHashMap<>();
        for (AnalyticsEventRow row : rows) {
            sessions.computeIfAbsent(row.sessionId(), ignored -> new ArrayList<>()).add(row);
        }

        List<Long> orderIds = rows.stream().filter(e -> "purchase".equals(e.eventType()))
                .map(AnalyticsEventRow::objectId).filter(id -> id != null && id > 0).distinct().toList();
        Map<Long, VerifiedPurchase> paid = new HashMap<>();
        for (VerifiedPurchase demo : demoPurchases) {
            paid.put(demo.orderId(), demo);
        }
        if (!orderIds.isEmpty()) {
            for (VerifiedPurchase purchase : events.findVerifiedPurchases(orderIds)) {
                paid.merge(purchase.orderId(), purchase,
                        (a, b) -> a.paidAt().isBefore(b.paidAt()) ? a : b);
            }
        }

        Map<String, SourceKey> sessionSources = new HashMap<>();
        Map<SourceKey, SourceBucket> sources = new LinkedHashMap<>();
        sessions.forEach((id, sessionRows) -> {
            AnalyticsEventRow first = sessionRows.getFirst();
            SourceKey key = new SourceKey(normalizeSource(first.source()), clean(first.medium()), clean(first.campaign()));
            sessionSources.put(id, key);
            sources.computeIfAbsent(key, ignored -> new SourceBucket()).sessions.add(id);
        });

        Set<Long> countedOrders = new HashSet<>();
        Set<Long> validPurchaseLogs = new HashSet<>();
        long invalidPurchases = 0;
        long duplicatePurchases = 0;
        for (AnalyticsEventRow row : rows) {
            if (!"purchase".equals(row.eventType())) continue;
            boolean inSource = selectedSource == null || selectedSource.equals(sessionSources.get(row.sessionId()).source());
            VerifiedPurchase purchase = paid.get(row.objectId());
            if (purchase == null || row.userId() == null || !row.userId().equals(purchase.userId())
                    || row.occurredAt().isBefore(purchase.paidAt())) {
                if (inSource) invalidPurchases++;
            } else if (!countedOrders.add(purchase.orderId())) {
                if (inSource) duplicatePurchases++;
            } else {
                validPurchaseLogs.add(row.id());
                SourceBucket bucket = sources.get(sessionSources.get(row.sessionId()));
                bucket.converters.add(row.sessionId());
                bucket.orders++;
                bucket.amount = bucket.amount.add(purchase.amount());
            }
        }

        // Establish first-touch attribution and deduplicate orders across the whole date range first.
        // Filtering earlier would promote a duplicate purchase in another source to a new conversion.
        if (selectedSource != null) {
            rows = rows.stream().filter(row -> selectedSource.equals(sessionSources.get(row.sessionId()).source())).toList();
            sessions.entrySet().removeIf(entry -> !selectedSource.equals(sessionSources.get(entry.getKey()).source()));
            sources.entrySet().removeIf(entry -> !selectedSource.equals(entry.getKey().source()));
        }
        Map<String, Long> counts = new LinkedHashMap<>();
        EVENT_TYPES.forEach(type -> counts.put(type, 0L));
        for (AnalyticsEventRow row : rows) counts.merge(row.eventType(), 1L, Long::sum);

        long[] stages = new long[FUNNEL.size()];
        long editorSessions = 0;
        for (List<AnalyticsEventRow> sessionRows : sessions.values()) {
            int stage = -1;
            boolean editor = false;
            for (AnalyticsEventRow row : sessionRows) {
                if (stage >= 1 && "open_editor".equals(row.eventType())) editor = true;
                int next = stage + 1;
                if (next < FUNNEL.size() && FUNNEL.get(next).equals(row.eventType())
                        && (next != 4 || validPurchaseLogs.contains(row.id()))) {
                    stages[next]++;
                    stage = next;
                }
            }
            if (editor) editorSessions++;
        }
        List<BehaviorSummary.FunnelStep> funnel = new ArrayList<>();
        for (int i = 0; i < stages.length; i++) funnel.add(new BehaviorSummary.FunnelStep(FUNNEL.get(i), stages[i]));

        List<BehaviorSummary.Attribution> attribution = sources.entrySet().stream().map(entry -> {
            SourceKey key = entry.getKey();
            SourceBucket bucket = entry.getValue();
            BigDecimal rate = BigDecimal.valueOf(bucket.converters.size()).multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(bucket.sessions.size()), 2, RoundingMode.HALF_UP);
            return new BehaviorSummary.Attribution(key.source, key.medium, key.campaign, bucket.sessions.size(),
                    bucket.converters.size(), bucket.orders, bucket.amount, rate);
        }).sorted(Comparator.comparingLong(BehaviorSummary.Attribution::orders).reversed()
                .thenComparing(BehaviorSummary.Attribution::source)
                .thenComparing(a -> a.medium() == null ? "" : a.medium())
                .thenComparing(a -> a.campaign() == null ? "" : a.campaign())).toList();

        return new BehaviorSummary(from, to, rows.size(), sessions.size(), Collections.unmodifiableMap(counts),
                List.copyOf(funnel), editorSessions, invalidPurchases, duplicatePurchases, attribution);
    }

    private static String normalizeSource(String value) {
        String clean = clean(value);
        return clean == null ? "direct" : clean.toLowerCase(Locale.ROOT);
    }

    private static String clean(String value) { return value == null || value.isBlank() ? null : value.strip(); }

    private record SourceKey(String source, String medium, String campaign) { }
    private static final class SourceBucket {
        private final Set<String> sessions = new HashSet<>();
        private final Set<String> converters = new HashSet<>();
        private long orders;
        private BigDecimal amount = BigDecimal.ZERO;
    }
}
