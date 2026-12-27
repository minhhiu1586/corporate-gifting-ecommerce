package vn.quatangviet.backend.model.dto.auth;

public record AuthTokens(
    String accessToken,
    String refreshToken,
    UserInfoResponse user
) {}
