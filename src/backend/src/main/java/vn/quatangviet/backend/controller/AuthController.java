package vn.quatangviet.backend.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.AuthTokens;
import vn.quatangviet.backend.model.dto.LoginRequest;
import vn.quatangviet.backend.model.dto.LoginResponse;
import vn.quatangviet.backend.model.dto.RegisterRequest;
import vn.quatangviet.backend.model.dto.TokenResponse;
import vn.quatangviet.backend.model.dto.UserInfoResponse;
import vn.quatangviet.backend.service.AuthCookieService;
import vn.quatangviet.backend.service.AuthService;
import vn.quatangviet.backend.model.dto.ApiResponse;

import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class AuthController {

    private final AuthService authService;
    private final AuthCookieService authCookieService;

    public AuthController(AuthService authService, AuthCookieService authCookieService) {
        this.authService = authService;
        this.authCookieService = authCookieService;
    }

    @PostMapping("/auth/register")
    public ResponseEntity<ApiResponse<UserInfoResponse>> register(
            @Valid @RequestBody RegisterRequest request) {
        UserInfoResponse user = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(user, "Đăng ký tài khoản thành công"));
    }

    @PostMapping("/auth/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        AuthTokens tokens = authService.login(request, resolveClientIp(httpRequest));
        authCookieService.attachRefreshCookie(httpResponse, tokens.refreshToken());
        return ResponseEntity.ok(ApiResponse.ok(new LoginResponse(tokens.accessToken(), tokens.user())));
    }

    @PostMapping("/auth/refresh")
    public ResponseEntity<ApiResponse<TokenResponse>> refresh(HttpServletRequest httpRequest) {
        String refreshToken = authCookieService.extractRefreshToken(httpRequest);
        String newAccessToken = authService.refreshAccessToken(refreshToken);
        return ResponseEntity.ok(ApiResponse.ok(new TokenResponse(newAccessToken)));
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<ApiResponse<Map<String, String>>> logout(HttpServletResponse httpResponse) {
        authCookieService.clearRefreshCookie(httpResponse);
        return ResponseEntity.ok(ApiResponse.ok(Map.of("message", "Đã đăng xuất")));
    }

    @GetMapping("/auth/me")
    public ResponseEntity<ApiResponse<UserInfoResponse>> me(Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ResponseEntity.ok(ApiResponse.ok(authService.getCurrentUser(userId)));
    }

    @GetMapping("/admin/ping")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> adminPing() {
        return ResponseEntity.ok(ApiResponse.ok(Map.of("status", "ADMIN_OK")));
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
