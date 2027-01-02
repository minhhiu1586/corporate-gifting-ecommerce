package vn.quatangviet.backend.service.chatbot;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import java.util.stream.IntStream;
import static org.junit.jupiter.api.Assertions.*;

class GiftDialogueTest {
    @org.junit.jupiter.api.Test
    void distinguishesLowerBoundAndMissingCurrency() {
        var c = new ChatClassifier(q -> { throw new AssertionError(); });
        var first = c.classify("nếu hơn 500k thì sao", null, true);
        assertTrue(first.above());
        assertEquals(500000L, first.nganSach());
        assertFalse(c.classify("dưới 500k", first, true).above());
        assertEquals(ChatIntent.GIFT, c.classify("nếu hơn 500 thì sao", first, true).intent());
    }

    static IntStream amounts() { return IntStream.rangeClosed(100, 199); }

    @ParameterizedTest
    @MethodSource("amounts")
    void distinguishesTotalAndUnitPrice(int k) {
        var c = new ChatClassifier(q -> { throw new AssertionError(); });
        var first = c.classify("Tặng bạn gái " + k + "k", null, true);
        assertEquals("NGUOI_YEU", first.doiTuongNhan().name());
        assertEquals(k * 1000L, first.nganSach());
        var next = c.classify("2 hộp " + k + "k mỗi hộp", first, true);
        assertEquals(k * 2000L, next.nganSach());
        assertEquals(2, next.soLuong());
    }
}
