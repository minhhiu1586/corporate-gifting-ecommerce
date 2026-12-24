package vn.quatangviet.backend.service;

import io.jsonwebtoken.Claims;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.model.dto.AuthTokens;
import vn.quatangviet.backend.model.dto.LoginRequest;
import vn.quatangviet.backend.model.dto.RegisterRequest;
import vn.quatangviet.backend.model.dto.UserInfoResponse;
import vn.quatangviet.backend.mapper.NguoiDungMapper;
import vn.quatangviet.backend.exception.ApiException;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.NguoiDungRepository;

@Service
public class AuthService {

    private static final String ROLE_CUSTOMER = "KHACH_HANG";
    private static final String ROLE_CORPORATE = "DOANH_NGHIEP";

    private final NguoiDungRepository nguoiDungRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginAttemptService loginAttemptService;
    private final NguoiDungMapper nguoiDungMapper;

    public AuthService(
            NguoiDungRepository nguoiDungRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            LoginAttemptService loginAttemptService,
            NguoiDungMapper nguoiDungMapper) {
        this.nguoiDungRepository = nguoiDungRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.loginAttemptService = loginAttemptService;
        this.nguoiDungMapper = nguoiDungMapper;
    }

    @Transactional
    public UserInfoResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (nguoiDungRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_EMAIL", "Email đã được đăng ký trong hệ thống");
        }

        NguoiDung user = buildNewUser(request, normalizedEmail);
        NguoiDung savedUser = nguoiDungRepository.save(user);
        return nguoiDungMapper.toUserInfo(savedUser);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public AuthTokens login(LoginRequest request, String clientIp) {
        String normalizedEmail = request.email().trim();
        NguoiDung user = nguoiDungRepository.findByEmailIgnoreCase(normalizedEmail)
            .orElseThrow(() -> {
                loginAttemptService.recordUnknownEmailFailure(normalizedEmail, clientIp);
                return new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng");
            });

        loginAttemptService.assertAccountNotLocked(user);

        if (!passwordEncoder.matches(request.password(), user.getMatKhauBam())) {
            loginAttemptService.handleFailedPassword(user, clientIp);
        }

        loginAttemptService.resetFailures(user);

        return new AuthTokens(
            jwtService.generateAccessToken(user),
            jwtService.generateRefreshToken(user),
            nguoiDungMapper.toUserInfo(user)
        );
    }

    public String refreshAccessToken(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "MISSING_REFRESH_TOKEN", "Phiên đăng nhập đã hết hạn");
        }
        try {
            Claims claims = jwtService.parseAndValidate(refreshToken);
            if (!"REFRESH".equals(claims.get("type", String.class))) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_TOKEN", "Token không hợp lệ");
            }
            Long userId = Long.parseLong(claims.getSubject());
            NguoiDung user = nguoiDungRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "USER_NOT_FOUND", "Tài khoản không tồn tại"));
            return jwtService.generateAccessToken(user);
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "TOKEN_EXPIRED", "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại");
        }
    }

    public UserInfoResponse getCurrentUser(Long userId) {
        NguoiDung user = nguoiDungRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Không tìm thấy tài khoản"));
        return nguoiDungMapper.toUserInfo(user);
    }

    private NguoiDung buildNewUser(RegisterRequest request, String normalizedEmail) {
        String resolvedRole = ROLE_CORPORATE.equalsIgnoreCase(request.vaiTro())
            ? ROLE_CORPORATE
            : ROLE_CUSTOMER;

        NguoiDung user = new NguoiDung();
        user.setEmail(normalizedEmail);
        user.setMatKhauBam(passwordEncoder.encode(request.password()));
        user.setHoTen(request.hoTen().trim());
        user.setSoDienThoai(request.soDienThoai());
        user.setVaiTro(resolvedRole);

        if (ROLE_CORPORATE.equals(resolvedRole)) {
            user.setTenCongTy(request.tenCongTy());
            user.setMaSoThue(request.maSoThue());
        }
        return user;
    }
}
