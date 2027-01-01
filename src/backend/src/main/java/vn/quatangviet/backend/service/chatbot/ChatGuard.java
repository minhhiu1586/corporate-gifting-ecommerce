package vn.quatangviet.backend.service.chatbot;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Component
public class ChatGuard {
    private final Map<String, ChatWindow> windows = new HashMap<>();
    private final Map<UUID, ChatSession> sessions = new HashMap<>();
    private final ChatWindow global = new ChatWindow();
    private final int dailyLimit;

    public ChatGuard(@Value("${app.chatbot.daily-limit:200}") int dailyLimit) {
        this.dailyLimit = dailyLimit;
    }

    synchronized ChatRequest begin(String ip, Long user, UUID id, Instant now) {
        String owner = owner(ip, user);
        ChatWindow network = windows.getOrDefault("ip:" + ip, new ChatWindow());
        ChatWindow personal = windows.getOrDefault(owner, new ChatWindow());
        if (!global.permits(now, 30, dailyLimit) || !network.permits(now, 20, 100)
                || !personal.permits(now, user == null ? 5 : 10, user == null ? 20 : 50))
            throw new AppException(ErrorCode.RATE_LIMIT_EXCEEDED, "Đã hết lượt, bạn thử lại sau nhé");
        network.add(now);
        personal.add(now);
        global.add(now);
        windows.put("ip:" + ip, network);
        windows.put(owner, personal);
        if (id == null) return null;
        ChatSession session = sessions.get(id);
        if (session == null || !owner.equals(session.owner()) || !now.isBefore(session.expires()))
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Vui lòng bắt đầu cuộc trò chuyện mới");
        return session.criteria();
    }

    synchronized UUID save(String ip, Long user, ChatRequest criteria) {
        return save(ip, user, criteria, java.util.List.of());
    }

    synchronized java.util.List<ChatRequest> history(UUID id) {
        var session = sessions.get(id);
        return session == null ? java.util.List.of() : session.history();
    }

    synchronized boolean reserveAi(String ip, Long user, Instant now) {
        String key = "ai:" + owner(ip, user);
        var window = windows.computeIfAbsent(key, unused -> new ChatWindow());
        if (!window.permits(now, 30, user == null ? 10 : 30)) return false;
        window.add(now);
        return true;
    }

    synchronized UUID save(String ip, Long user, ChatRequest criteria, java.util.List<ChatRequest> previous) {
        var recent = new java.util.ArrayList<>(previous);
        recent.add(criteria);
        if (recent.size() > 6) recent.remove(0);
        UUID id = UUID.randomUUID();
        sessions.put(id, new ChatSession(owner(ip, user), Instant.now().plusSeconds(1800), criteria, java.util.List.copyOf(recent)));
        return id;
    }

    private String owner(String ip, Long user) {
        return user == null ? "guest:" + ip : "user:" + user;
    }

    @Scheduled(fixedDelay = 60000)
    synchronized void cleanup() {
        Instant now = Instant.now();
        sessions.values().removeIf(session -> !now.isBefore(session.expires()));
        windows.values().removeIf(window -> window.empty(now));
    }
}
