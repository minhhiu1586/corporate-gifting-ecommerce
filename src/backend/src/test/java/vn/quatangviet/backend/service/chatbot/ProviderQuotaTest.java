package vn.quatangviet.backend.service.chatbot;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;

class ProviderQuotaTest {
    @TempDir Path directory;

    @Test
    void survivesRestartAndExpiresAfterOneDay() {
        Path file = directory.resolve("provider.calls");
        Instant start = Instant.now();
        assertTrue(new ProviderQuota(file).reserve(start, 1));
        var restarted = new ProviderQuota(file);
        assertFalse(restarted.reserve(start.plusSeconds(86399), 1));
        assertTrue(restarted.reserve(start.plusSeconds(86400), 1));
    }

    @Test
    void refusesCorruptedOrInaccessibleStorage() throws IOException {
        Path file = Files.writeString(directory.resolve("provider.calls"), "invalid");
        assertFalse(new ProviderQuota(file).reserve(Instant.now(), 100));
        assertFalse(new ProviderQuota(file.resolve("other")).reserve(Instant.now(), 100));
    }
}
