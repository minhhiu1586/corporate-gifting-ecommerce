package vn.quatangviet.backend.service.auth;

import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.validation.beanvalidation.SpringValidatorAdapter;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.NguoiDungMapper;
import vn.quatangviet.backend.model.dto.auth.AuthTokens;
import vn.quatangviet.backend.model.dto.auth.LoginRequest;
import vn.quatangviet.backend.model.dto.auth.RegisterRequest;
import vn.quatangviet.backend.model.dto.auth.UserInfoResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.AdditionalAnswers.returnsFirstArg;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final ValidatorFactory factory = Validation.buildDefaultValidatorFactory();

    @AfterAll
    static void closeValidatorFactory() {
        factory.close();
    }

    @Mock private NguoiDungRepository users;
    @Mock private PasswordEncoder passwords;
    @Mock private JwtService jwt;
    @Mock private LoginAttemptService attempts;

    private static final LoginRequest LOGIN = new LoginRequest("an@example.com", "MatKhau123");
    private static final String IP = "127.0.0.1";

    private AuthService authService;

    @BeforeEach
    void setUp() {
        var validator = new SpringValidatorAdapter(factory.getValidator());
        authService = new AuthService(users, passwords, jwt, attempts,
            new NguoiDungMapper(), new RegistrationValidator(validator));
    }

    @Test
    void shouldRejectDuplicateEmailOnRegister() {
        RegisterRequest request = corporateRequest("Công ty An Việt", "0312345678");
        when(users.existsByEmailIgnoreCase(request.email())).thenReturn(true);

        AppException exception = assertThrows(AppException.class, () -> authService.register(request));

        assertEquals(HttpStatus.CONFLICT, exception.getErrorCode().status());
        assertEquals("DUPLICATE_EMAIL", exception.getErrorCode().code());
        assertEquals(exception.getMessage(), exception.getFields().get("email"));
    }

    @Test
    void shouldNormalizePersonalDetailsAndKeepPasswordSpaces() {
        var request = new RegisterRequest(" USER@Example.VN ", " MatKh1 ", " Trần Minh ",
            " 0912345678 ", " khach_hang ", null, null);
        mockUserSave(request);

        UserInfoResponse response = authService.register(request);

        var saved = ArgumentCaptor.forClass(NguoiDung.class);
        verify(users).save(saved.capture());
        verify(users).existsByEmailIgnoreCase("user@example.vn");
        assertEquals("KHACH_HANG", saved.getValue().getVaiTro());
        assertEquals("$2a$10$encodedHash", saved.getValue().getMatKhauBam());
        verify(passwords).encode(" MatKh1 ");
        assertEquals("Trần Minh", response.hoTen());
        assertEquals("0912345678", response.soDienThoai());
        assertEquals("user@example.vn", response.email());
        assertEquals("KHACH_HANG", response.vaiTro());
    }

    @Test
    void shouldIgnoreCompanyFieldsForPersonalAccounts() {
        var request = new RegisterRequest("an@example.vn", "MatKhau123", "Nguyễn An",
            "0901234567", "KHACH_HANG", "A".repeat(151), "X".repeat(21));
        mockUserSave(request);

        UserInfoResponse response = authService.register(request);

        assertNull(response.tenCongTy());
        assertNull(response.maSoThue());
    }

    @Test
    void shouldSaveNormalizedCorporateTaxCode() {
        RegisterRequest request = corporateRequest("Công ty An Việt", "0312345678001");
        mockUserSave(request);

        UserInfoResponse response = authService.register(request);

        assertEquals("DOANH_NGHIEP", response.vaiTro());
        assertEquals("0312345678-001", response.maSoThue());
    }

    @Test
    void shouldStopBeforeSavingInvalidRegistration() {
        var input = corporateRequest("Công ty An Việt", "123");
        assertThrows(AppException.class, () -> authService.register(input));
        verifyNoInteractions(users, passwords);
    }

    @Test
    void shouldIssueTokensAndResetFailuresOnValidLogin() {
        NguoiDung user = loginUser();
        when(passwords.matches(LOGIN.password(), user.getMatKhauBam())).thenReturn(true);
        when(jwt.generateAccessToken(user)).thenReturn("access-jwt");
        when(jwt.generateRefreshToken(user)).thenReturn("refresh-jwt");

        AuthTokens tokens = authService.login(LOGIN, IP);

        verify(attempts).assertAccountNotLocked(user);
        verify(attempts).resetFailures(user);
        assertEquals("access-jwt", tokens.accessToken());
        assertEquals("refresh-jwt", tokens.refreshToken());
        assertEquals(LOGIN.email(), tokens.user().email());
    }

    @Test
    void shouldRejectLoginWhenAccountIsDisabled() {
        loginUser().setTrangThai("DISABLED");

        AppException exception = assertThrows(AppException.class, () -> authService.login(LOGIN, IP));

        verifyNoInteractions(passwords, jwt);
        assertEquals(HttpStatus.FORBIDDEN, exception.getErrorCode().status());
        assertEquals("ACCOUNT_DISABLED", exception.getErrorCode().code());
    }

    @Test
    void shouldRejectUnknownEmail() {
        assertInvalidCredentials();

        verify(attempts).recordUnknownEmailFailure(LOGIN.email(), IP);
        verifyNoInteractions(passwords);
    }

    @Test
    void shouldRecordWrongPasswordWithoutIssuingTokens() {
        NguoiDung user = loginUser();
        when(passwords.matches(LOGIN.password(), user.getMatKhauBam())).thenReturn(false);

        assertInvalidCredentials();

        verify(attempts).recordFailedPassword(user, IP);
    }

    @Test
    void shouldNotReportDatabaseFailureAsExpiredSession() {
        when(jwt.refreshUserId("refresh-jwt")).thenReturn(1L);
        when(users.findById(1L)).thenThrow(new IllegalStateException("Database unavailable"));

        assertThrows(IllegalStateException.class, () -> authService.refreshAccessToken("refresh-jwt"));
    }

    @Test
    void shouldStopBeforeCheckingPasswordForLockedAccount() {
        NguoiDung user = loginUser();
        doThrow(new AppException(ErrorCode.ACCOUNT_LOCKED)).when(attempts).assertAccountNotLocked(user);

        AppException error = assertThrows(AppException.class, () -> authService.login(LOGIN, IP));

        assertEquals(ErrorCode.ACCOUNT_LOCKED, error.getErrorCode());
        verifyNoInteractions(passwords, jwt);
        verify(attempts, never()).resetFailures(user);
    }

    @Test
    void shouldRefuseRefreshForLockedAccount() {
        var user = new NguoiDung();
        when(jwt.refreshUserId("refresh-jwt")).thenReturn(1L);
        when(users.findById(1L)).thenReturn(Optional.of(user));
        doThrow(new AppException(ErrorCode.ACCOUNT_LOCKED)).when(attempts).assertAccountNotLocked(user);

        AppException error = assertThrows(AppException.class, () -> authService.refreshAccessToken("refresh-jwt"));

        assertEquals(ErrorCode.ACCOUNT_LOCKED, error.getErrorCode());
        verify(jwt, never()).generateAccessToken(user);
    }

    @Test
    void shouldDistinguishMissingProfileFromInvalidSession() {
        when(jwt.refreshUserId("refresh-jwt")).thenReturn(1L);

        AppException profile = assertThrows(AppException.class, () -> authService.getCurrentUser(1L));
        AppException refresh = assertThrows(AppException.class, () -> authService.refreshAccessToken("refresh-jwt"));

        assertEquals(HttpStatus.NOT_FOUND, profile.getErrorCode().status());
        assertEquals(HttpStatus.UNAUTHORIZED, refresh.getErrorCode().status());
        verify(jwt, never()).generateAccessToken(any());
    }

    private NguoiDung loginUser() {
        var user = new NguoiDung();
        user.setMaNguoiDung(1L);
        user.setEmail(LOGIN.email());
        user.setMatKhauBam("$2a$10$encodedHash");
        when(users.findByEmailIgnoreCase(LOGIN.email())).thenReturn(Optional.of(user));
        return user;
    }

    private void assertInvalidCredentials() {
        AppException error = assertThrows(AppException.class, () -> authService.login(LOGIN, IP));
        assertEquals(HttpStatus.UNAUTHORIZED, error.getErrorCode().status());
        assertEquals("INVALID_CREDENTIALS", error.getErrorCode().code());
        verifyNoInteractions(jwt);
    }

    private void mockUserSave(RegisterRequest request) {
        when(passwords.encode(request.password())).thenReturn("$2a$10$encodedHash");
        when(users.save(any(NguoiDung.class))).thenAnswer(returnsFirstArg());
    }

    private RegisterRequest corporateRequest(String companyName, String taxCode) {
        return new RegisterRequest("hr@congtyabc.vn", "MatKhau123", "Nguyễn An", "+84901234567",
            "DOANH_NGHIEP", companyName, taxCode);
    }
}
