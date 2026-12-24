package vn.quatangviet.backend.model.dto;

public record AuthTokens(
    String accessToken,
    String refreshToken,
    UserInfoResponse user
) {}
