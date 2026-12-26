package vn.quatangviet.backend.service;

import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.validation.beanvalidation.SpringValidatorAdapter;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.mapper.NguoiDungMapper;
import vn.quatangviet.backend.model.dto.AuthTokens;
import vn.quatangviet.backend.model.dto.LoginRequest;
import vn.quatangviet.backend.model.dto.RegisterRequest;
import vn.quatangviet.backend.model.dto.UserInfoResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.NguoiDungRepository;

import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.AdditionalAnswers.returnsFirstArg;
import static org.mockito.ArgumentMatchers.any;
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
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtService jwtService;
    @Mock private LoginAttemptService loginAttemptService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        var validator = new SpringValidatorAdapter(factory.getValidator());
        authService = new AuthService(users, passwordEncoder, jwtService, loginAttemptService,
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

    @ParameterizedTest
    @ValueSource(strings = {"ADMIN", "admin", "ABC", "  "})
    void shouldRejectInvalidAccountTypesBeforeSaving(String role) {
        var request = new RegisterRequest("an@example.vn", "MatKhau123", "Nguyễn An",
            "0901234567", role, null, null);
        assertInvalidRegistration(request, "vaiTro");
    }

    @Test
    void shouldValidateNameAfterStrippingWhitespace() {
        var request = new RegisterRequest("an@example.vn", "MatKhau123", " A ",
            "0901234567", "KHACH_HANG", null, null);
        assertInvalidRegistration(request, "hoTen");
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
        verify(passwordEncoder).encode(" MatKh1 ");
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

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"12345", "0312345678-", "0312345678-01", "0312345678--001", "0312345678A001"})
    void shouldRejectCorporateRegistrationWithInvalidTaxCode(String taxCode) {
        assertInvalidRegistration(corporateRequest("Công ty An Việt", taxCode), "maSoThue");
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"  ", " A "})
    void shouldRejectMissingOrShortCompanyName(String companyName) {
        assertInvalidRegistration(corporateRequest(companyName, "0312345678"), "tenCongTy");
    }

    @ParameterizedTest
    @CsvSource({
        "0312345678, 0312345678",
        "0312345678-001, 0312345678-001",
        "0312345678001, 0312345678-001"
    })
    void shouldStoreCanonicalCorporateTaxCode(String taxCode, String expectedTaxCode) {
        RegisterRequest request = corporateRequest("Công ty An Việt", taxCode);
        mockUserSave(request);

        UserInfoResponse response = authService.register(request);

        assertEquals("DOANH_NGHIEP", response.vaiTro());
        assertEquals(expectedTaxCode, response.maSoThue());
    }

    @Test
    void shouldReportAllInvalidRegistrationFieldsTogether() {
        RegisterRequest request = new RegisterRequest(
            "abc", "", " A ", null, "DOANH_NGHIEP", "", "123"
        );

        AppException exception = assertThrows(AppException.class, () -> authService.register(request));

        assertEquals(Set.of("email", "password", "hoTen", "soDienThoai", "tenCongTy", "maSoThue"),
            exception.getFields().keySet());
        assertEquals("Vui lòng nhập mật khẩu", exception.getFields().get("password"));
        verifyNoInteractions(users, passwordEncoder);
    }

    @Test
    void shouldIssueTokensAndResetFailuresOnValidLogin() {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(1L);
        user.setEmail("hr@congtyabc.vn");
        user.setHoTen("Nguyen Van An");
        user.setMatKhauBam("$2a$10$encodedHash");
        user.setVaiTro("DOANH_NGHIEP");

        when(users.findByEmailIgnoreCase("hr@congtyabc.vn")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("MatKhau123", "$2a$10$encodedHash")).thenReturn(true);
        when(jwtService.generateAccessToken(user)).thenReturn("access-jwt");
        when(jwtService.generateRefreshToken(user)).thenReturn("refresh-jwt");

        AuthTokens tokens = authService.login(new LoginRequest("hr@congtyabc.vn", "MatKhau123"), "127.0.0.1");

        verify(loginAttemptService).assertAccountNotLocked(user);
        verify(loginAttemptService).resetFailures(user);
        assertEquals("access-jwt", tokens.accessToken());
        assertEquals("refresh-jwt", tokens.refreshToken());
        assertEquals("hr@congtyabc.vn", tokens.user().email());
    }

    @Test
    void shouldRejectLoginWhenAccountIsDisabled() {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(2L);
        user.setEmail("disabled@congtyabc.vn");
        user.setTrangThai("DISABLED");
        when(users.findByEmailIgnoreCase("disabled@congtyabc.vn")).thenReturn(Optional.of(user));

        AppException exception = assertThrows(
            AppException.class,
            () -> authService.login(new LoginRequest("disabled@congtyabc.vn", "MatKhau123"), "127.0.0.1")
        );

        assertEquals(HttpStatus.FORBIDDEN, exception.getErrorCode().status());
        assertEquals("ACCOUNT_DISABLED", exception.getErrorCode().code());
    }

    @Test
    void shouldRejectUnknownEmail() {
        var input = new LoginRequest("unknown@example.com", "MatKhau123");

        assertInvalidCredentials(input);

        verify(loginAttemptService).recordUnknownEmailFailure(input.email(), "127.0.0.1");
        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void shouldRecordWrongPasswordWithoutIssuingTokens() {
        var input = new LoginRequest("an@example.com", "MatKhau123");
        var user = new NguoiDung();
        user.setMatKhauBam("hash");
        when(users.findByEmailIgnoreCase(input.email())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(input.password(), "hash")).thenReturn(false);

        assertInvalidCredentials(input);

        verify(loginAttemptService).recordFailedPassword(user, "127.0.0.1");
    }

    @Test
    void shouldNotReportDatabaseFailureAsExpiredSession() {
        when(jwtService.refreshUserId("refresh-jwt")).thenReturn(1L);
        when(users.findById(1L)).thenThrow(new IllegalStateException("Database unavailable"));

        assertThrows(IllegalStateException.class, () -> authService.refreshAccessToken("refresh-jwt"));
    }

    private void assertInvalidCredentials(LoginRequest input) {
        AppException error = assertThrows(AppException.class, () -> authService.login(input, "127.0.0.1"));
        assertEquals(HttpStatus.UNAUTHORIZED, error.getErrorCode().status());
        assertEquals("INVALID_CREDENTIALS", error.getErrorCode().code());
        verifyNoInteractions(jwtService);
    }

    private void mockUserSave(RegisterRequest request) {
        when(passwordEncoder.encode(request.password())).thenReturn("$2a$10$encodedHash");
        when(users.save(any(NguoiDung.class))).thenAnswer(returnsFirstArg());
    }

    private RegisterRequest corporateRequest(String companyName, String taxCode) {
        return new RegisterRequest("hr@congtyabc.vn", "MatKhau123", "Nguyễn An", "+84901234567",
            "DOANH_NGHIEP", companyName, taxCode);
    }

    private void assertInvalidRegistration(RegisterRequest request, String field) {
        AppException exception = assertThrows(AppException.class, () -> authService.register(request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getErrorCode().status());
        assertEquals("VALIDATION_ERROR", exception.getErrorCode().code());
        assertEquals(Set.of(field), exception.getFields().keySet());
        verifyNoInteractions(users, passwordEncoder);
    }
}
