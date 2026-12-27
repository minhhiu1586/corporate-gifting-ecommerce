package vn.quatangviet.backend.model.dto.common;

import java.time.Instant;

public record HealthStatusResponse(
        String status,
        String service,
        Instant timestamp) {
}
