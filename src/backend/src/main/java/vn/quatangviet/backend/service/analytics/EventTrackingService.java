package vn.quatangviet.backend.service.analytics;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.analytics.EventTrackRequest;
import vn.quatangviet.backend.model.dto.analytics.EventTrackResponse;
import vn.quatangviet.backend.security.IpHasher;

import java.time.Clock;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.locks.ReentrantLock;
import java.util.stream.IntStream;

@Service
public class EventTrackingService {
    private final EventTrackingWriter writer;
    private final Clock clock;
    private final ReentrantLock[] sessionLocks = IntStream.range(0, 64)
            .mapToObj(i -> new ReentrantLock()).toArray(ReentrantLock[]::new);
    private final Map<String, Window> limits = new HashMap<>();

    public EventTrackingService(EventTrackingWriter writer, @Qualifier("analyticsClock") Clock clock) {
        this.writer = writer;
        this.clock = clock;
    }

    public EventTrackResponse track(EventTrackRequest request, Long userId, String remoteIp, String userAgent) {
        String ipHash = IpHasher.hash(remoteIp);
        consume("ip:" + ipHash, 300);
        consume("session:" + request.maPhien(), 60);
        ReentrantLock lock = sessionLocks[Math.floorMod(request.maPhien().hashCode(), sessionLocks.length)];
        lock.lock();
        try {
            return writer.write(request, userId, ipHash, userAgent);
        } finally {
            lock.unlock();
        }
    }

    // Bounded, single-instance protection for this public endpoint. No raw IP retained.
    private synchronized void consume(String key, int limit) {
        long now = clock.instant().getEpochSecond();
        Window window = limits.get(key);
        if (window == null || now - window.started >= 60) {
            if (window == null && limits.size() >= 10_000) {
                limits.entrySet().removeIf(e -> now - e.getValue().started >= 60);
                if (limits.size() >= 10_000) throw new AppException(ErrorCode.RATE_LIMIT_EXCEEDED);
            }
            limits.put(key, new Window(now));
        } else {
            if (window.count >= limit) throw new AppException(ErrorCode.RATE_LIMIT_EXCEEDED);
            window.count++;
        }
    }

    private static final class Window {
        private final long started;
        private int count = 1;
        private Window(long started) { this.started = started; }
    }
}
