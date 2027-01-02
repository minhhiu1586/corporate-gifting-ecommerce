package vn.quatangviet.backend.service.auth;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.NguoiDungMapper;
import vn.quatangviet.backend.model.dto.auth.AuthTokens;
import vn.quatangviet.backend.model.dto.auth.ChangePasswordRequest;
import vn.quatangviet.backend.model.dto.auth.LoginRequest;
import vn.quatangviet.backend.model.dto.auth.RegisterRequest;
import vn.quatangviet.backend.model.dto.auth.UpdateProfileRequest;
import vn.quatangviet.backend.model.dto.auth.UserInfoResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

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
        RegisterRequest request = registration.normalizeAndValidate(input);
        if (users.existsByEmailIgnoreCase(request.email())) {
            throw new AppException(ErrorCode.DUPLICATE_EMAIL);
        }

        String passwordHash = passwords.encode(request.password());
        NguoiDung user = mapper.toNewUser(request, passwordHash);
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

        requireActiveAccount(user);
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
        NguoiDung user = findUser(userId, ErrorCode.SESSION_USER_NOT_FOUND);
        requireActiveAccount(user);
        return jwt.generateAccessToken(user);
    }

    public UserInfoResponse getCurrentUser(Long userId) {
        return mapper.toUserInfo(findUser(userId, ErrorCode.USER_NOT_FOUND));
    }

    @Transactional
    public UserInfoResponse updateProfile(Long userId, UpdateProfileRequest request) {
        NguoiDung user = findUser(userId, ErrorCode.USER_NOT_FOUND);
        user.setHoTen(request.hoTen().trim());

        String phone = request.soDienThoai() == null ? "" : request.soDienThoai().trim();
        if (!phone.isEmpty() && !phone.matches("^(\\+?84|0)[0-9]{8,10}$")) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "soDienThoai", "Số điện thoại chưa đúng định dạng");
        }
        user.setSoDienThoai(phone.isEmpty() ? null : phone);

        String company = request.tenCongTy() == null ? "" : request.tenCongTy().trim();
        user.setTenCongTy(company.isEmpty() ? null : company);

        String taxCode = request.maSoThue() == null ? "" : request.maSoThue().trim();
        if (!taxCode.isEmpty() && !taxCode.matches("^[0-9]{10}(-[0-9]{3})?$")) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "maSoThue", "Mã số thuế gồm 10 hoặc 13 chữ số");
        }
        user.setMaSoThue(taxCode.isEmpty() ? null : taxCode);

        String vatAddress = request.diaChiXuatVat() == null ? "" : request.diaChiXuatVat().trim();
        user.setDiaChiXuatVat(vatAddress.isEmpty() ? null : vatAddress);

        return mapper.toUserInfo(users.save(user));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        NguoiDung user = findUser(userId, ErrorCode.USER_NOT_FOUND);
        if (!passwords.matches(request.currentPassword(), user.getMatKhauBam())) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "currentPassword", "Mật khẩu hiện tại chưa đúng");
        }
        String next = request.newPassword();
        boolean hasUpper = next.chars().anyMatch(Character::isUpperCase);
        boolean hasLower = next.chars().anyMatch(Character::isLowerCase);
        boolean hasDigit = next.chars().anyMatch(Character::isDigit);
        if (!hasUpper || !hasLower || !hasDigit) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "newPassword",
                    "Mật khẩu cần gồm chữ hoa, chữ thường và số");
        }
        if (passwords.matches(next, user.getMatKhauBam())) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "newPassword",
                    "Mật khẩu mới phải khác mật khẩu hiện tại");
        }
        user.setMatKhauBam(passwords.encode(next));
        users.save(user);
    }

    private NguoiDung findUser(Long userId, ErrorCode notFound) {
        return users.findById(userId).orElseThrow(() -> new AppException(notFound));
    }

    private void requireActiveAccount(NguoiDung user) {
        if (!"ACTIVE".equalsIgnoreCase(user.getTrangThai())) {
            throw new AppException(ErrorCode.ACCOUNT_DISABLED);
        }
        attempts.assertAccountNotLocked(user);
    }
}
