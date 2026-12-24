package vn.quatangviet.backend.model.dto;

public record LoginResponse(
    String accessToken,
    UserInfoResponse user
) {}
