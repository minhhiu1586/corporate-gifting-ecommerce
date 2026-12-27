package vn.quatangviet.backend.model.dto.auth;

public record LoginResponse(
    String accessToken,
    UserInfoResponse user
) {}
