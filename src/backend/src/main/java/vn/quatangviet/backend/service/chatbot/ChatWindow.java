package vn.quatangviet.backend.service.chatbot;

import java.time.Instant;
import java.util.ArrayDeque;

final class ChatWindow {
    private final ArrayDeque<Instant> calls = new ArrayDeque<>();

    boolean empty(Instant now) {
        while (!calls.isEmpty() && !calls.peekFirst().isAfter(now.minusSeconds(86400))) calls.removeFirst();
        return calls.isEmpty();
    }

    boolean permits(Instant now, int minute, int day) {
        empty(now);
        if (calls.size() >= day) return false;
        return calls.stream().skip(Math.max(0, calls.size() - minute))
                    .filter(time -> time.isAfter(now.minusSeconds(60))).count() < minute;
    }

    void add(Instant now) {
        calls.addLast(now);
    }
}
