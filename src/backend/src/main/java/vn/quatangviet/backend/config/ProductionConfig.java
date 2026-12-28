package vn.quatangviet.backend.config;

import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.net.URI;

@Component
@Profile("prod")
public class ProductionConfig {

    public ProductionConfig(Environment env) {
        for (String key : new String[]{
                "spring.datasource.url", "spring.datasource.username", "spring.datasource.password",
                "app.jwt.secret", "app.cloudinary.cloud-name", "app.cloudinary.api-key", "app.cloudinary.api-secret",
                "app.payos.client-id", "app.payos.api-key", "app.payos.checksum-key",
                "app.brevo.api-key", "app.brevo.sender-email"
        }) {
            if (!StringUtils.hasText(env.getProperty(key))) {
                throw new IllegalStateException("Thiếu cấu hình " + key);
            }
        }
        for (String key : new String[]{"app.frontend.base-url", "app.cors.allowed-origins",
                "app.payos.return-url", "app.payos.cancel-url"}) {
            for (String url : env.getRequiredProperty(key).split(",", -1)) {
                URI uri = URI.create(url.trim());
                if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null) {
                    throw new IllegalStateException("Cần dùng HTTPS cho " + key);
                }
            }
        }
    }
}
