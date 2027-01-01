package vn.quatangviet.backend.service.chatbot;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import vn.quatangviet.backend.model.dto.chatbot.ChatAnswer;
import vn.quatangviet.backend.model.dto.chatbot.ChatQuestion;
import vn.quatangviet.backend.service.catalog.RecommendationService;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GiftAdviceTest {
    @Test
    void safeQuestionAndFallback() {
        var base = new ChatAnswer(null, ChatRequest.only(ChatIntent.GIFT), "fallback", List.of());
        assertSame(base, GiftAdvice.render(base, null));
        assertSame(base, GiftAdvice.render(base, "Chọn {C} nhé?"));
        assertSame(base, GiftAdvice.render(base, "Bạn muốn giảm giá 90%?"));
        assertEquals("Bạn muốn tặng ai?", GiftAdvice.render(base, "Bạn muốn tặng ai?").traLoi());
    }

    @Test
    void limitsAndHistory() {
        var guard = new ChatGuard(200);
        var now = Instant.now();
        for (int i = 0; i < 10; i++) assertTrue(guard.reserveAi("a", null, now));
        assertFalse(guard.reserveAi("a", null, now));
        for (int i = 0; i < 30; i++) assertTrue(guard.reserveAi("a", 1L, now));
        assertFalse(guard.reserveAi("a", 1L, now));
        List<ChatRequest> history = List.of();
        for (int i = 1; i <= 8; i++) {
            var request = new ChatRequest(ChatIntent.GIFT, i, null, null, null, null);
            history = guard.history(guard.save("a", null, request, history));
        }
        assertEquals(6, history.size());
        assertEquals(3, history.get(0).soLuong());
    }

    @Test
    void asksForMissingDetailsAndRejectsOffTopic() {
        var ai = mock(IntentProvider.class);
        when(ai.advise(anyString())).thenReturn("Bạn định tặng bao nhiêu người?");
        var service = new ChatService(new ChatClassifier(ai), new ChatGuard(200), mock(RecommendationService.class));
        var result = service.ask(new ChatQuestion("Tặng bạn gái", null), null, "local");
        assertEquals("Bạn định tặng bao nhiêu người?", result.traLoi());
        service.ask(new ChatQuestion("Viết code", result.maPhien()), null, "local");
        verify(ai, times(1)).advise(anyString());
        verify(ai, never()).classify(anyString());
    }
}
