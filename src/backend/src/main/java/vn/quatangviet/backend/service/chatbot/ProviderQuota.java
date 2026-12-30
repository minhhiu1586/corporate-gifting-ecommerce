package vn.quatangviet.backend.service.chatbot;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;

final class ProviderQuota {
    private final Path file;

    ProviderQuota(Path file) {
        this.file = file.toAbsolutePath();
    }

    synchronized boolean reserve(Instant now, int limit) {
        if (limit <= 0) return false;
        try {
            Files.createDirectories(file.getParent());
            var times = new ArrayList<Instant>();
            if (!Files.notExists(file)) {
                for (String line : Files.readAllLines(file)) {
                    Instant time = Instant.parse(line);
                    if (time.isAfter(now.minusSeconds(86400))) times.add(time);
                }
            }
            if (times.size() >= limit || times.stream()
                    .filter(time -> time.isAfter(now.minusSeconds(60))).count() >= 30) return false;
            times.add(now);
            Path temp = Files.createTempFile(file.getParent(), "quota", ".tmp");
            try {
                Files.write(temp, times.stream().map(Instant::toString).toList());
                Files.move(temp, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } finally {
                Files.deleteIfExists(temp);
            }
            return true;
        } catch (IOException | DateTimeParseException | SecurityException ex) {
            return false;
        }
    }
}
