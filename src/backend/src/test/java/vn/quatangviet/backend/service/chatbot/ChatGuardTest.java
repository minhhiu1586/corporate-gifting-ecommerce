package vn.quatangviet.backend.service.chatbot;

import org.junit.jupiter.api.Test;
import vn.quatangviet.backend.exception.AppException;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;

class ChatGuardTest {
    private final ChatGuard guard = new ChatGuard(200);
    private final Instant now = Instant.now();

    @Test
    void isolatesAccountsAndExpiresContext() {
        var criteria = ChatRequest.only(ChatIntent.GIFT);
        var id = guard.save("a", 1L, criteria);
        assertThrows(AppException.class, () -> guard.begin("a", 2L, id, now));
        assertThrows(AppException.class, () -> guard.begin("a", null, id, now));
        assertSame(criteria, guard.begin("b", 1L, id, now));
        assertThrows(AppException.class, () -> guard.begin("b", 1L, id, now.plusSeconds(1801)));
    }

    @Test
    void limitsRollingDayAndMinute() {
        for (int i = 0; i < 20; i++) guard.begin("a", null, null, now.plusSeconds(i / 5 * 60));
        assertThrows(AppException.class, () -> guard.begin("a", null, null, now.plusSeconds(300)));
        guard.begin("a", null, null, now.plusSeconds(86400));
        for (int i = 0; i < 10; i++) guard.begin("b", 1L, null, now);
        assertThrows(AppException.class, () -> guard.begin("c", 1L, null, now));
    }

    @Test
    void limitsAcrossClients() {
        var limited = new ChatGuard(1);
        limited.begin("a", null, null, now);
        assertThrows(AppException.class, () -> limited.begin("b", 1L, null, now));
    }
}
