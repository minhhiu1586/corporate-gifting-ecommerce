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
        long access = env.getRequiredProperty("app.jwt.access-expiration-ms", Long.class);
        long refresh = env.getRequiredProperty("app.jwt.refresh-expiration-ms", Long.class);
        if (access < 1000 || refresh <= access) {
            throw new IllegalStateException("JWT truy cập cần ít nhất một giây và ngắn hơn JWT làm mới");
        }
        for (String key : new String[]{"app.frontend.base-url", "app.payos.return-url", "app.payos.cancel-url"}) {
            requireHttps(key, env.getRequiredProperty(key));
        }
        String key = "app.cors.allowed-origins";
        for (String origin : env.getRequiredProperty(key).split(",", -1)) {
            URI uri = requireHttps(key, origin.trim());
            if (!uri.getRawPath().isEmpty() || uri.getRawQuery() != null || uri.getRawFragment() != null) {
                throw new IllegalStateException("CORS chỉ nhận giao thức, tên miền và cổng");
            }
        }
    }

    private URI requireHttps(String key, String value) {
        URI uri;
        try {
            uri = URI.create(value);
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException("URL không hợp lệ cho " + key);
        }
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || value.contains(",")
                || uri.getRawUserInfo() != null || uri.getPort() == 0 || uri.getPort() > 65535
                || uri.getRawAuthority().endsWith(":")) {
            throw new IllegalStateException("Cần một URL HTTPS hợp lệ cho " + key);
        }
        return uri;
    }
}
