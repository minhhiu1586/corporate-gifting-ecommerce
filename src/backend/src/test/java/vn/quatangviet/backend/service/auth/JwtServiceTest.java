package vn.quatangviet.backend.service.auth;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.NguoiDung;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class JwtServiceTest {

    private final String secret = UUID.randomUUID().toString();
    private final JwtService jwt = new JwtService(secret, 60_000, 600_000);

    @Test
    void shouldIncludeIdentityAndRoleInAccessToken() {
        Claims claims = jwt.parseAndValidate(jwt.generateAccessToken(customer()));

        assertEquals("ACCESS", claims.get("type"));
        assertEquals("42", claims.getSubject());
        assertEquals("KHACH_HANG", claims.get("role"));
        assertEquals("an@example.com", claims.get("email"));
        assertEquals(60_000L, claims.getExpiration().getTime() - claims.getIssuedAt().getTime());
    }

    @Test
    void shouldReadUserIdFromRefreshToken() {
        String token = jwt.generateRefreshToken(customer());

        assertEquals(42L, jwt.refreshUserId(token));
        assertEquals(600L, jwt.getRefreshExpirationSeconds());
    }

    @Test
    void shouldRejectAccessTokenDuringRefresh() {
        assertRejected(jwt.generateAccessToken(customer()), ErrorCode.INVALID_TOKEN);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = "  ")
    void shouldRejectMissingRefreshToken(String token) {
        assertRejected(token, ErrorCode.MISSING_REFRESH_TOKEN);
    }

    @Test
    void shouldRejectExpiredRefreshToken() {
        var expired = new JwtService(secret, 60_000, -60_000);
        assertRejected(expired.generateRefreshToken(customer()), ErrorCode.TOKEN_EXPIRED);
    }

    @Test
    void shouldRejectRefreshTokenSignedWithAnotherKey() {
        var other = new JwtService(UUID.randomUUID().toString(), 60_000, 600_000);
        assertRejected(other.generateRefreshToken(customer()), ErrorCode.TOKEN_EXPIRED);
    }

    private void assertRejected(String token, ErrorCode expected) {
        AppException error = assertThrows(AppException.class, () -> jwt.refreshUserId(token));
        assertEquals(expected, error.getErrorCode());
    }

    private NguoiDung customer() {
        var user = new NguoiDung();
        user.setMaNguoiDung(42L);
        user.setEmail("an@example.com");
        user.setVaiTro("KHACH_HANG");
        return user;
    }
}
