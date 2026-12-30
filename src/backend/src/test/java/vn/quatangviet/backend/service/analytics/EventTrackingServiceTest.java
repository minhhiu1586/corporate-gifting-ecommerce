package vn.quatangviet.backend.service.analytics;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.model.dto.analytics.EventTrackRequest;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class EventTrackingServiceTest {
    private final EventTrackRequest request = new EventTrackRequest("session-123", "page_view", "/", null,
            null, null, null, null);

    @Test
    void hashesIpAndLimitsSessionThenAllowsANewMinute() {
        EventTrackingWriter writer = mock(EventTrackingWriter.class);
        Clock clock = mock(Clock.class);
        when(clock.instant()).thenReturn(Instant.parse("2026-12-29T10:00:00Z"));
        EventTrackingService service = new EventTrackingService(writer, clock);
        for (int i = 0; i < 60; i++) service.track(request, null, "192.0.2.1", "UA");
        assertThrows(AppException.class, () -> service.track(request, null, "192.0.2.1", "UA"));
        ArgumentCaptor<String> hash = ArgumentCaptor.forClass(String.class);
        verify(writer, times(60)).write(eq(request), isNull(), hash.capture(), eq("UA"));
        assertEquals(64, hash.getValue().length());
        assertFalse(hash.getValue().contains("192.0.2.1"));
        when(clock.instant()).thenReturn(Instant.parse("2026-12-29T10:01:00Z"));
        service.track(request, null, "192.0.2.1", "UA");
        verify(writer, times(61)).write(eq(request), isNull(), anyString(), eq("UA"));
    }

    @Test
    void rotatingSessionsDoesNotBypassIpLimit() {
        EventTrackingWriter writer = mock(EventTrackingWriter.class);
        Clock clock = Clock.fixed(Instant.parse("2026-12-29T10:00:00Z"), ZoneId.of("Asia/Ho_Chi_Minh"));
        EventTrackingService service = new EventTrackingService(writer, clock);
        for (int i = 0; i < 300; i++) {
            service.track(new EventTrackRequest("session-" + i, "page_view", "/", null,
                    null, null, null, null), null, "192.0.2.1", "UA");
        }
        assertThrows(AppException.class, () -> service.track(request, null, "192.0.2.1", "UA"));
        verify(writer, times(300)).write(any(), isNull(), anyString(), eq("UA"));
    }
}
