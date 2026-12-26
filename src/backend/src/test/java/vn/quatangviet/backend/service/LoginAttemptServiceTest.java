package vn.quatangviet.backend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import vn.quatangviet.backend.exception.ApiException;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.NguoiDungRepository;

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
    private NguoiDungRepository nguoiDungRepository;

    @Mock
    private SecurityAuditService securityAuditService;

    private LoginAttemptService loginAttemptService;

    @BeforeEach
    void setUp() {
        loginAttemptService = new LoginAttemptService(nguoiDungRepository, securityAuditService);
    }

    @Test
    void shouldIncrementCounterAndReturnUnauthorizedBeforeFifthAttempt() {
        NguoiDung user = createUserWithFailedAttempts(2);

        ApiException exception = assertThrows(
            ApiException.class,
            () -> loginAttemptService.handleFailedPassword(user, "127.0.0.1")
        );

        assertEquals(HttpStatus.UNAUTHORIZED, exception.getStatus());
        assertEquals("INVALID_CREDENTIALS", exception.getCode());
        assertEquals(3, user.getSoLanSaiMk());
        assertNull(user.getKhoaDenLuc());
        verify(nguoiDungRepository).save(user);
        verify(securityAuditService).recordEvent(
            eq(user),
            eq("LOGIN_FAILED"),
            eq("LOW"),
            eq("/api/v1/auth/login"),
            eq("127.0.0.1"),
            contains("3")
        );
    }

    @Test
    void shouldLockAccountAndRecordHighAlertOnFifthFailedAttempt() {
        NguoiDung user = createUserWithFailedAttempts(4);

        ApiException exception = assertThrows(
            ApiException.class,
            () -> loginAttemptService.handleFailedPassword(user, "127.0.0.1")
        );

        assertEquals(HttpStatus.LOCKED, exception.getStatus());
        assertEquals("ACCOUNT_LOCKED", exception.getCode());
        assertEquals(5, user.getSoLanSaiMk());
        assertNotNull(user.getKhoaDenLuc());
        verify(nguoiDungRepository).save(user);
        verify(securityAuditService).recordEvent(
            eq(user),
            eq("LOGIN_BRUTE_FORCE"),
            eq("HIGH"),
            eq("/api/v1/auth/login"),
            eq("127.0.0.1"),
            contains("5")
        );
    }

    @Test
    void shouldRejectAlreadyLockedAccount() {
        NguoiDung user = createUserWithFailedAttempts(5);
        user.setKhoaDenLuc(LocalDateTime.now().plusMinutes(10));

        ApiException exception = assertThrows(
            ApiException.class,
            () -> loginAttemptService.assertAccountNotLocked(user)
        );

        assertEquals(HttpStatus.LOCKED, exception.getStatus());
        assertEquals("ACCOUNT_LOCKED", exception.getCode());
    }

    @Test
    void shouldResetCounterAndLockTimestampAfterSuccessfulLogin() {
        NguoiDung user = createUserWithFailedAttempts(3);
        user.setKhoaDenLuc(LocalDateTime.now().minusMinutes(1));

        loginAttemptService.resetFailures(user);

        assertEquals(0, user.getSoLanSaiMk());
        assertNull(user.getKhoaDenLuc());
        verify(nguoiDungRepository).save(user);
    }

    @Test
    void shouldSkipSaveWhenUserHasNoPriorFailures() {
        NguoiDung user = createUserWithFailedAttempts(0);

        loginAttemptService.resetFailures(user);

        verify(nguoiDungRepository, never()).save(user);
    }

    @Test
    void shouldResetCounterAndStartFreshCycleAfterLockoutExpires() {
        NguoiDung user = createUserWithFailedAttempts(5);
        user.setKhoaDenLuc(LocalDateTime.now().minusMinutes(1));

        ApiException exception = assertThrows(
            ApiException.class,
            () -> loginAttemptService.handleFailedPassword(user, "127.0.0.1")
        );

        assertEquals(HttpStatus.UNAUTHORIZED, exception.getStatus());
        assertEquals(1, user.getSoLanSaiMk());
        assertNull(user.getKhoaDenLuc());
    }

    private NguoiDung createUserWithFailedAttempts(int failedAttempts) {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(1L);
        user.setEmail("hr@congtyabc.vn");
        user.setSoLanSaiMk(failedAttempts);
        return user;
    }
}
