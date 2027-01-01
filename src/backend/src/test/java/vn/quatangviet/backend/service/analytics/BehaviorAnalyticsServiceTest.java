package vn.quatangviet.backend.service.analytics;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.model.dto.analytics.AnalyticsEventRow;
import vn.quatangviet.backend.model.dto.analytics.BehaviorSummary;
import vn.quatangviet.backend.model.dto.analytics.VerifiedPurchase;
import vn.quatangviet.backend.repository.analytics.NhatKyHanhViRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class BehaviorAnalyticsServiceTest {
    private static final LocalDateTime FROM = LocalDateTime.of(2026, 1, 1, 0, 0);
    private static final LocalDateTime TO = FROM.plusYears(1);
    private NhatKyHanhViRepository events;
    private BehaviorAnalyticsService service;

    @BeforeEach
    void setup() {
        events = mock(NhatKyHanhViRepository.class);
        service = new BehaviorAnalyticsService(events);
    }

    private AnalyticsEventRow event(long id, String session, String type, Long order, String source) {
        return new AnalyticsEventRow(id, session, type, order, 7L, source, null, null, FROM.plusSeconds(id));
    }

    @Test
    void editorIsOptionalRepeatedEventsDoNotInflateSessionsAndTwoOrdersAreNotTwoConverters() {
        List<AnalyticsEventRow> rows = new ArrayList<>();
        long id = 1;
        for (String type : List.of("page_view", "page_view", "product_view", "add_to_cart", "begin_checkout")) {
            rows.add(event(id++, "buy", type, null, "facebook"));
        }
        rows.add(event(id++, "buy", "purchase", 22L, "facebook"));
        rows.add(event(id++, "buy", "purchase", 23L, "facebook"));
        rows.add(event(id++, "browse", "page_view", null, null));
        rows.add(event(id, "browse", "product_view", null, null));
        when(events.findAnalysisRows(FROM, TO)).thenReturn(rows);
        when(events.findVerifiedPurchases(anyCollection())).thenReturn(List.of(
                new VerifiedPurchase(22L, 7L, new BigDecimal("100.00"), FROM),
                new VerifiedPurchase(23L, 7L, new BigDecimal("200.00"), FROM)));
        BehaviorSummary summary = service.summarize(FROM, TO);
        assertEquals(2, summary.sessionCount());
        assertEquals(List.of(2L, 2L, 1L, 1L, 1L), summary.funnel().stream().map(BehaviorSummary.FunnelStep::sessions).toList());
        assertEquals(0, summary.editorSessions());
        BehaviorSummary.Attribution facebook = summary.attribution().getFirst();
        assertEquals(2, facebook.orders());
        assertEquals(1, facebook.convertingSessions());
        assertEquals(new BigDecimal("100.00"), facebook.conversionRate());
        assertEquals(new BigDecimal("300.00"), facebook.paymentValue());
        assertEquals("direct", summary.attribution().get(1).source());
    }

    @Test
    void duplicateForeignUnpaidAndPrePaymentPurchasesAreExcluded() {
        when(events.findAnalysisRows(FROM, TO)).thenReturn(List.of(
                event(1, "first", "page_view", null, "facebook"),
                event(2, "first", "purchase", 22L, "facebook"),
                event(3, "retry", "purchase", 22L, "google"),
                event(4, "unpaid", "purchase", 404L, "google"),
                event(5, "wrong-owner", "purchase", 23L, "google"),
                event(6, "future-paid", "purchase", 24L, "google")));
        when(events.findVerifiedPurchases(anyCollection())).thenReturn(List.of(
                new VerifiedPurchase(22L, 7L, BigDecimal.TEN, FROM),
                new VerifiedPurchase(23L, 8L, BigDecimal.TEN, FROM),
                new VerifiedPurchase(24L, 7L, BigDecimal.TEN, FROM.plusMinutes(10))));
        BehaviorSummary summary = service.summarize(FROM, TO);
        assertEquals(3, summary.invalidPurchaseEvents());
        assertEquals(1, summary.duplicatePurchaseEvents());
        assertEquals(1, summary.attribution().stream().mapToLong(BehaviorSummary.Attribution::orders).sum());
        assertEquals(0, summary.funnel().getLast().sessions()); // no checkout chain
    }

    @Test
    void funnelRequiresChronologicalStepsAndCountsEditorSeparately() {
        when(events.findAnalysisRows(FROM, TO)).thenReturn(List.of(
                event(1, "s", "add_to_cart", null, null),
                event(2, "s", "page_view", null, null),
                event(3, "s", "product_view", null, null),
                event(4, "s", "open_editor", null, null),
                event(5, "s", "begin_checkout", null, null)));
        BehaviorSummary summary = service.summarize(FROM, TO);
        assertEquals(List.of(1L, 1L, 0L, 0L, 0L), summary.funnel().stream().map(BehaviorSummary.FunnelStep::sessions).toList());
        assertEquals(1, summary.editorSessions());
        verify(events, never()).findVerifiedPurchases(anyCollection());
    }

    @Test
    void emptyRangeReturnsZeroesAndInvalidRangeIsRejected() {
        BehaviorSummary summary = service.summarize(FROM, TO);
        assertEquals(0, summary.eventCount());
        assertEquals(0, summary.sessionCount());
        assertTrue(summary.attribution().isEmpty());
        assertEquals(6, summary.eventCounts().size());
        assertTrue(summary.funnel().stream().allMatch(s -> s.sessions() == 0));
        assertThrows(AppException.class, () -> service.summarize(TO, FROM));
        assertThrows(AppException.class, () -> service.summarize(FROM, FROM));
        assertThrows(AppException.class, () -> service.summarize(null, TO));
    }

    @Test
    void sourceFilterDoesNotReassignAnOrderToItsDuplicatePurchase() {
        when(events.findAnalysisRows(FROM, TO)).thenReturn(List.of(
                event(1, "original", "page_view", null, "facebook"),
                event(2, "original", "purchase", 22L, "facebook"),
                event(3, "retry", "page_view", null, "google"),
                event(4, "retry", "purchase", 22L, "google")));
        when(events.findVerifiedPurchases(anyCollection())).thenReturn(List.of(
                new VerifiedPurchase(22L, 7L, BigDecimal.TEN, FROM)));

        var all = service.summarize(FROM, TO);
        var google = service.summarize(FROM, TO, "GOOGLE");
        long originalGoogleOrders = all.attribution().stream().filter(a -> a.source().equals("google"))
                .mapToLong(BehaviorSummary.Attribution::orders).sum();
        assertEquals(0, originalGoogleOrders);
        assertEquals(originalGoogleOrders, google.attribution().stream().mapToLong(BehaviorSummary.Attribution::orders).sum());
        assertEquals(1, google.duplicatePurchaseEvents());
        assertEquals(1, google.sessionCount());
        assertEquals(2, google.eventCount());
    }

    @Test
    void sourceFilterKeepsTheWholeSessionUnderItsFirstTouchSource() {
        when(events.findAnalysisRows(FROM, TO)).thenReturn(List.of(
                event(1, "same", "page_view", null, "google"),
                event(2, "same", "purchase", 22L, "facebook")));
        when(events.findVerifiedPurchases(anyCollection())).thenReturn(List.of(
                new VerifiedPurchase(22L, 7L, BigDecimal.TEN, FROM)));

        var google = service.summarize(FROM, TO, "google");
        assertEquals(2, google.eventCount());
        assertEquals(1, google.attribution().getFirst().orders());
        assertEquals(0, google.funnel().getLast().sessions());
        assertEquals(new BigDecimal("100.00"), google.attribution().getFirst().conversionRate());
        assertEquals(0, service.summarize(FROM, TO, "facebook").sessionCount());
    }
}
