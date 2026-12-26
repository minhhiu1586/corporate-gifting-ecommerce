package vn.quatangviet.backend.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.quatangviet.backend.exception.ApiErrors;
import vn.quatangviet.backend.exception.ApiException;
import vn.quatangviet.backend.model.entity.NguoiDung;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey secretKey;
    private final long accessExpirationMs;
    private final long refreshExpirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.access-expiration-ms}") long accessExpirationMs,
            @Value("${app.jwt.refresh-expiration-ms}") long refreshExpirationMs) {
        this.secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessExpirationMs = accessExpirationMs;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    public String generateAccessToken(NguoiDung user) {
        return buildToken(user, accessExpirationMs, "ACCESS");
    }

    public String generateRefreshToken(NguoiDung user) {
        return buildToken(user, refreshExpirationMs, "REFRESH");
    }

    private String buildToken(NguoiDung user, long ttlMs, String tokenType) {
        Date now = new Date();
        Date exp = new Date(now.getTime() + ttlMs);
        return Jwts.builder()
                .subject(String.valueOf(user.getMaNguoiDung()))
                .claim("email", user.getEmail())
                .claim("role", user.getVaiTro())
                .claim("type", tokenType)
                .issuedAt(now)
                .expiration(exp)
                .signWith(secretKey)
                .compact();
    }

    public Long refreshUserId(String token) {
        if (token == null || token.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, ApiErrors.MISSING_REFRESH_TOKEN);
        }

        try {
            Claims claims = parseAndValidate(token);
            if (!"REFRESH".equals(claims.get("type", String.class))) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, ApiErrors.INVALID_TOKEN);
            }
            return Long.valueOf(claims.getSubject());
        } catch (JwtException | IllegalArgumentException ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, ApiErrors.TOKEN_EXPIRED);
        }
    }

    public Claims parseAndValidate(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public long getRefreshExpirationSeconds() {
        return refreshExpirationMs / 1000L;
    }
}
