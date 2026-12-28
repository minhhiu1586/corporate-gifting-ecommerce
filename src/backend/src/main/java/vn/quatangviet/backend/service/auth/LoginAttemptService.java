package vn.quatangviet.backend.service.auth;

import org.springframework.stereotype.Service;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

import java.time.Duration;
import java.time.LocalDateTime;

@Service
public class LoginAttemptService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_DURATION_MINUTES = 15;
    private static final String LOGIN_ENDPOINT = "/api/v1/auth/login";

    private final NguoiDungRepository users;
    private final SecurityAuditService audit;

    public LoginAttemptService(NguoiDungRepository users, SecurityAuditService audit) {
        this.users = users;
        this.audit = audit;
    }

    public void assertAccountNotLocked(NguoiDung user) {
        if (user.kiemTraDangKhoa()) {
            throw lockedAccount(user);
        }
        clearExpiredLock(user);
    }

    public void recordUnknownEmailFailure(String email, String clientIp) {
        recordFailure(null, clientIp, "Đăng nhập thất bại với email chưa tồn tại: " + email);
    }

    public void recordFailedPassword(NguoiDung user, String clientIp) {
        clearExpiredLock(user);
        int failedCount = user.getSoLanSaiMk() + 1;
        user.setSoLanSaiMk(failedCount);

        if (failedCount >= MAX_FAILED_ATTEMPTS) {
            lockAccount(user, clientIp);
            throw lockedAccount(user);
        }

        users.save(user);
        recordFailure(user, clientIp, "Sai mật khẩu lần thứ " + failedCount);
    }

    private AppException lockedAccount(NguoiDung user) {
        Duration remaining = Duration.between(LocalDateTime.now(), user.getKhoaDenLuc());
        long minutes = Math.max(1, Math.ceilDiv(remaining.toMillis(), 60_000L));
        return new AppException(ErrorCode.ACCOUNT_LOCKED, "Vui lòng đăng nhập lại sau " + minutes + " phút");
    }

    private void lockAccount(NguoiDung user, String clientIp) {
        user.setKhoaDenLuc(LocalDateTime.now().plusMinutes(LOCK_DURATION_MINUTES));
        users.save(user);
        String reason = "Khóa tạm tài khoản %d phút sau %d lần nhập sai mật khẩu"
            .formatted(LOCK_DURATION_MINUTES, user.getSoLanSaiMk());
        audit.recordEvent(user, "LOGIN_BRUTE_FORCE", "HIGH", LOGIN_ENDPOINT, clientIp, reason);
    }

    public void resetFailures(NguoiDung user) {
        if (user.getSoLanSaiMk() > 0 || user.getKhoaDenLuc() != null) {
            user.setSoLanSaiMk(0);
            user.setKhoaDenLuc(null);
            users.save(user);
        }
    }

    private void clearExpiredLock(NguoiDung user) {
        if (user.getKhoaDenLuc() != null && !user.kiemTraDangKhoa()) {
            resetFailures(user);
        }
    }

    private void recordFailure(NguoiDung user, String clientIp, String reason) {
        audit.recordEvent(user, "LOGIN_FAILED", "LOW", LOGIN_ENDPOINT, clientIp, reason);
    }
}
