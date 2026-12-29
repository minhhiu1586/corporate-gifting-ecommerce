package vn.quatangviet.backend.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProductionConfigTest {

    @Test
    void missingPayOsKey_blocksStartup() {
        var env = configuredEnvironment().withProperty("app.payos.checksum-key", " ");

        var error = assertThrows(IllegalStateException.class, () -> new ProductionConfig(env));

        assertTrue(error.getMessage().contains("app.payos.checksum-key"));
    }

    @Test
    void httpOrigin_blocksStartup() {
        var env = configuredEnvironment().withProperty("app.cors.allowed-origins",
                "https://shop.example.com,http://admin.example.com");

        assertThrows(IllegalStateException.class, () -> new ProductionConfig(env));
    }

    @Test
    void completeConfiguration_allowsStartup() {
        assertDoesNotThrow(() -> new ProductionConfig(configuredEnvironment()));
    }

    private MockEnvironment configuredEnvironment() {
        var env = new MockEnvironment();
        for (String key : new String[]{
                "spring.datasource.url", "spring.datasource.username", "spring.datasource.password",
                "app.jwt.secret", "app.cloudinary.cloud-name", "app.cloudinary.api-key", "app.cloudinary.api-secret",
                "app.payos.client-id", "app.payos.api-key", "app.payos.checksum-key",
                "app.brevo.api-key", "app.brevo.sender-email"
        }) {
            env.setProperty(key, "test");
        }
        return env.withProperty("app.frontend.base-url", "https://shop.example.com")
                .withProperty("app.cors.allowed-origins", "https://shop.example.com")
                .withProperty("app.payos.return-url", "https://shop.example.com/success")
                .withProperty("app.payos.cancel-url", "https://shop.example.com/cancel");
    }
}
