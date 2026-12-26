package vn.quatangviet.backend.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.NguoiDungMapper;
import vn.quatangviet.backend.model.dto.AuthTokens;
import vn.quatangviet.backend.model.dto.LoginRequest;
import vn.quatangviet.backend.model.dto.RegisterRequest;
import vn.quatangviet.backend.model.dto.UserInfoResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.NguoiDungRepository;

import java.util.Locale;

@Service
public class AuthService {

    private final NguoiDungRepository users;
    private final PasswordEncoder passwords;
    private final JwtService jwt;
    private final LoginAttemptService attempts;
    private final NguoiDungMapper mapper;
    private final RegistrationValidator registration;

    public AuthService(NguoiDungRepository users, PasswordEncoder passwords, JwtService jwt,
                       LoginAttemptService attempts, NguoiDungMapper mapper, RegistrationValidator registration) {
        this.users = users;
        this.passwords = passwords;
        this.jwt = jwt;
        this.attempts = attempts;
        this.mapper = mapper;
        this.registration = registration;
    }

    @Transactional
    public UserInfoResponse register(RegisterRequest input) {
        registration.validate(input);
        String email = input.email().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCase(email)) {
            throw new AppException(ErrorCode.DUPLICATE_EMAIL);
        }

        String passwordHash = passwords.encode(input.password());
        NguoiDung user = mapper.toNewUser(input, email, passwordHash);
        return mapper.toUserInfo(users.save(user));
    }

    @Transactional(noRollbackFor = AppException.class)
    public AuthTokens login(LoginRequest input, String clientIp) {
        String email = input.email().trim();
        NguoiDung user = users.findByEmailIgnoreCase(email).orElse(null);
        if (user == null) {
            attempts.recordUnknownEmailFailure(email, clientIp);
            throw new AppException(ErrorCode.INVALID_CREDENTIALS);
        }

        checkAccountStatus(user);
        if (!passwords.matches(input.password(), user.getMatKhauBam())) {
            attempts.recordFailedPassword(user, clientIp);
            throw new AppException(ErrorCode.INVALID_CREDENTIALS);
        }

        attempts.resetFailures(user);
        String accessToken = jwt.generateAccessToken(user);
        String refreshToken = jwt.generateRefreshToken(user);
        return new AuthTokens(accessToken, refreshToken, mapper.toUserInfo(user));
    }

    public String refreshAccessToken(String refreshToken) {
        Long userId = jwt.refreshUserId(refreshToken);
        NguoiDung user = users.findById(userId)
            .orElseThrow(() -> new AppException(ErrorCode.SESSION_USER_NOT_FOUND));
        checkAccountStatus(user);
        return jwt.generateAccessToken(user);
    }

    public UserInfoResponse getCurrentUser(Long userId) {
        NguoiDung user = users.findById(userId)
            .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        return mapper.toUserInfo(user);
    }

    private void checkAccountStatus(NguoiDung user) {
        if (!"ACTIVE".equalsIgnoreCase(user.getTrangThai())) {
            throw new AppException(ErrorCode.ACCOUNT_DISABLED);
        }
        attempts.assertAccountNotLocked(user);
    }
}
