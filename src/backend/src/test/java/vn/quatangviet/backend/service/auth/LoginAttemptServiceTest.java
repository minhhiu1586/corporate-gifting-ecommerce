package vn.quatangviet.backend.service.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class LoginAttemptServiceTest {

    @Mock
    private NguoiDungRepository users;

    @Mock
    private SecurityAuditService audit;

    private LoginAttemptService attempts;

    @BeforeEach
    void setUp() {
        attempts = new LoginAttemptService(users, audit);
    }

    @Test
    void shouldCountFailedPasswordsBeforeFifthAttempt() {
        NguoiDung user = userWithFailures(2);

        attempts.recordFailedPassword(user, "127.0.0.1");

        assertEquals(3, user.getSoLanSaiMk());
        assertNull(user.getKhoaDenLuc());
        verify(users).save(user);
        verify(audit).recordEvent(eq(user), eq("LOGIN_FAILED"), eq("LOW"),
            eq("/api/v1/auth/login"), eq("127.0.0.1"), contains("3"));
    }

    @Test
    void shouldLockAccountAndRecordHighAlertOnFifthFailedAttempt() {
        NguoiDung user = userWithFailures(4);

        AppException exception = assertThrows(AppException.class,
            () -> attempts.recordFailedPassword(user, "127.0.0.1"));

        assertEquals(HttpStatus.LOCKED, exception.getErrorCode().status());
        assertEquals("ACCOUNT_LOCKED", exception.getErrorCode().code());
        assertEquals(5, user.getSoLanSaiMk());
        assertEquals("Vui lòng đăng nhập lại sau 15 phút", exception.getMessage());
        assertNotNull(user.getKhoaDenLuc());
        verify(users).save(user);
        verify(audit).recordEvent(eq(user), eq("LOGIN_BRUTE_FORCE"), eq("HIGH"),
            eq("/api/v1/auth/login"), eq("127.0.0.1"), contains("5"));
    }

    @Test
    void shouldRejectAlreadyLockedAccount() {
        NguoiDung user = userWithFailures(5);
        user.setKhoaDenLuc(LocalDateTime.now().plusMinutes(9).plusSeconds(30));

        AppException exception = assertThrows(
            AppException.class,
            () -> attempts.assertAccountNotLocked(user)
        );

        assertEquals(HttpStatus.LOCKED, exception.getErrorCode().status());
        assertEquals("ACCOUNT_LOCKED", exception.getErrorCode().code());
        assertEquals("Vui lòng đăng nhập lại sau 10 phút", exception.getMessage());
    }

    @Test
    void shouldResetCounterAndLockTimestampAfterSuccessfulLogin() {
        NguoiDung user = userWithFailures(3);
        user.setKhoaDenLuc(LocalDateTime.now().minusMinutes(1));

        attempts.resetFailures(user);

        assertEquals(0, user.getSoLanSaiMk());
        assertNull(user.getKhoaDenLuc());
        verify(users).save(user);
    }

    @Test
    void shouldSkipSaveWhenUserHasNoPriorFailures() {
        NguoiDung user = userWithFailures(0);

        attempts.resetFailures(user);

        verify(users, never()).save(user);
    }

    @Test
    void shouldResetCounterAndStartFreshCycleAfterLockoutExpires() {
        NguoiDung user = userWithFailures(5);
        user.setKhoaDenLuc(LocalDateTime.now().minusMinutes(1));

        attempts.recordFailedPassword(user, "127.0.0.1");

        assertEquals(1, user.getSoLanSaiMk());
        assertNull(user.getKhoaDenLuc());
    }

    private NguoiDung userWithFailures(int failedAttempts) {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(1L);
        user.setEmail("hr@congtyabc.vn");
        user.setSoLanSaiMk(failedAttempts);
        return user;
    }
}
