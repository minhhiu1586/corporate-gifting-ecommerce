package vn.quatangviet.backend.service.analytics;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springdoc.core.customizers.OpenApiCustomizer;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import java.util.List;
import java.time.Clock;
import java.time.ZoneId;

@Configuration
public class AnalyticsConfiguration {
    @Bean("analyticsClock")
    Clock analyticsClock() {
        return Clock.system(ZoneId.of("Asia/Ho_Chi_Minh"));
    }

    @Bean
    OpenApiCustomizer analyticsOptionalBearer() {
        return api -> {
            if (api.getPaths() != null && api.getPaths().get("/api/v1/events/track") != null) {
                // OR with {} keeps ordinary events public, while Swagger can send the owner's
                // token for purchase. No changes to the shared security configuration.
                api.getPaths().get("/api/v1/events/track").getPost().setSecurity(List.of(
                        new SecurityRequirement().addList("BearerAuth"), new SecurityRequirement()));
            }
        };
    }
}
