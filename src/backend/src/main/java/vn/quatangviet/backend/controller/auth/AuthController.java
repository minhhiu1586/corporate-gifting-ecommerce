package vn.quatangviet.backend.controller.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.documentation.AuthApi;
import vn.quatangviet.backend.model.dto.auth.AuthTokens;
import vn.quatangviet.backend.model.dto.auth.ChangePasswordRequest;
import vn.quatangviet.backend.model.dto.auth.LoginRequest;
import vn.quatangviet.backend.model.dto.auth.LoginResponse;
import vn.quatangviet.backend.model.dto.auth.RegisterRequest;
import vn.quatangviet.backend.model.dto.auth.TokenResponse;
import vn.quatangviet.backend.model.dto.auth.UpdateProfileRequest;
import vn.quatangviet.backend.model.dto.auth.UserInfoResponse;
import vn.quatangviet.backend.model.dto.common.ApiResponse;
import vn.quatangviet.backend.service.auth.AuthCookieService;
import vn.quatangviet.backend.service.auth.AuthService;

import java.util.Map;

@RestController
@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
@RequestMapping(value = "/api/v1/auth", produces = MediaType.APPLICATION_JSON_VALUE)
public class AuthController implements AuthApi {

    private final AuthService authService;
    private final AuthCookieService cookies;

    public AuthController(AuthService authService, AuthCookieService cookies) {
        this.authService = authService;
        this.cookies = cookies;
    }

    @Override
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UserInfoResponse> register(@RequestBody RegisterRequest request) {
        return ApiResponse.ok(authService.register(request), "Bạn đã đăng ký thành công");
    }

    @Override
    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        AuthTokens tokens = authService.login(request, resolveClientIp(httpRequest));
        cookies.attachRefreshCookie(httpResponse, tokens.refreshToken());
        LoginResponse login = new LoginResponse(tokens.accessToken(), tokens.user());
        return ApiResponse.ok(login, "Bạn đã đăng nhập thành công");
    }

    @Override
    @PostMapping("/refresh")
    public ApiResponse<TokenResponse> refresh(HttpServletRequest httpRequest) {
        String refreshToken = cookies.extractRefreshToken(httpRequest);
        String accessToken = authService.refreshAccessToken(refreshToken);
        return ApiResponse.ok(new TokenResponse(accessToken), "Đã làm mới phiên đăng nhập");
    }

    @Override
    @PostMapping("/logout")
    public ApiResponse<Map<String, String>> logout(HttpServletResponse httpResponse) {
        cookies.clearRefreshCookie(httpResponse);
        return ApiResponse.ok(Map.of("message", "Đã đăng xuất"), "Bạn đã đăng xuất thành công");
    }

    @Override
    @GetMapping("/me")
    public ApiResponse<UserInfoResponse> me(Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ApiResponse.ok(authService.getCurrentUser(userId), "Đã tải thông tin tài khoản");
    }

    @PatchMapping("/me")
    public ApiResponse<UserInfoResponse> updateProfile(
            @Valid @RequestBody UpdateProfileRequest request,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ApiResponse.ok(authService.updateProfile(userId, request), "Đã cập nhật hồ sơ");
    }

    @PostMapping("/change-password")
    public ApiResponse<Map<String, Boolean>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        authService.changePassword(userId, request);
        return ApiResponse.ok(Map.of("changed", true), "Đã đổi mật khẩu thành công");
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
