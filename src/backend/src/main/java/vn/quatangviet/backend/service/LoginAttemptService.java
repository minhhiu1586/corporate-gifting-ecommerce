package vn.quatangviet.backend.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.quatangviet.backend.exception.ApiException;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.NguoiDungRepository;

import java.time.LocalDateTime;

@Service
public class LoginAttemptService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_DURATION_MINUTES = 15;
    private static final String LOGIN_ENDPOINT = "/api/v1/auth/login";

    private final NguoiDungRepository nguoiDungRepository;
    private final SecurityAuditService securityAuditService;

    public LoginAttemptService(
            NguoiDungRepository nguoiDungRepository,
            SecurityAuditService securityAuditService) {
        this.nguoiDungRepository = nguoiDungRepository;
        this.securityAuditService = securityAuditService;
    }

    public void assertAccountNotLocked(NguoiDung user) {
        if (user.kiemTraDangKhoa()) {
            throw lockedException();
        }
        clearExpiredLock(user);
    }

    public void recordUnknownEmailFailure(String email, String clientIp) {
        securityAuditService.recordEvent(
            null,
            "LOGIN_FAILED",
            "LOW",
            LOGIN_ENDPOINT,
            clientIp,
            "Đăng nhập thất bại với email chưa tồn tại: " + email
        );
    }

    public void handleFailedPassword(NguoiDung user, String clientIp) {
        clearExpiredLock(user);
        int failedCount = user.getSoLanSaiMk() + 1;
        user.setSoLanSaiMk(failedCount);

        if (failedCount >= MAX_FAILED_ATTEMPTS) {
            user.setKhoaDenLuc(LocalDateTime.now().plusMinutes(LOCK_DURATION_MINUTES));
            nguoiDungRepository.save(user);
            securityAuditService.recordEvent(
                user,
                "LOGIN_BRUTE_FORCE",
                "HIGH",
                LOGIN_ENDPOINT,
                clientIp,
                "Khóa tạm tài khoản 15 phút sau " + failedCount + " lần nhập sai mật khẩu"
            );
            throw lockedException();
        }

        nguoiDungRepository.save(user);
        securityAuditService.recordEvent(
            user,
            "LOGIN_FAILED",
            "LOW",
            LOGIN_ENDPOINT,
            clientIp,
            "Sai mật khẩu lần thứ " + failedCount
        );
        throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng");
    }

    public void resetFailures(NguoiDung user) {
        if (user.getSoLanSaiMk() > 0 || user.getKhoaDenLuc() != null) {
            user.setSoLanSaiMk(0);
            user.setKhoaDenLuc(null);
            nguoiDungRepository.save(user);
        }
    }

    private void clearExpiredLock(NguoiDung user) {
        if (user.getKhoaDenLuc() != null && !user.kiemTraDangKhoa()) {
            user.setSoLanSaiMk(0);
            user.setKhoaDenLuc(null);
            nguoiDungRepository.save(user);
        }
    }

    private ApiException lockedException() {
        return new ApiException(
            HttpStatus.LOCKED,
            "ACCOUNT_LOCKED",
            "Nhập sai quá 5 lần, vui lòng thử lại sau 15 phút"
        );
    }
}
