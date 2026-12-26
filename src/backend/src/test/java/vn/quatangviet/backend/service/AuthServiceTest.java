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
import vn.quatangviet.backend.exception.ApiException;
import vn.quatangviet.backend.mapper.NguoiDungMapper;
import vn.quatangviet.backend.model.dto.AuthTokens;
import vn.quatangviet.backend.model.dto.LoginRequest;
import vn.quatangviet.backend.model.dto.RegisterRequest;
import vn.quatangviet.backend.model.dto.UserInfoResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.NguoiDungRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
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

    @Mock
    private NguoiDungRepository nguoiDungRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private LoginAttemptService loginAttemptService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(
            nguoiDungRepository,
            passwordEncoder,
            jwtService,
            loginAttemptService,
            new NguoiDungMapper(),
            new RegistrationValidator(new SpringValidatorAdapter(factory.getValidator()))
        );
    }

    @Test
    void shouldRejectDuplicateEmailOnRegister() {
        RegisterRequest request = new RegisterRequest(
            "hr@congtyabc.vn",
            "MatKhau123",
            "Nguyen Van An",
            "0901234567",
            "DOANH_NGHIEP",
            "Cong ty ABC",
            "0312345678"
        );
        when(nguoiDungRepository.existsByEmailIgnoreCase("hr@congtyabc.vn")).thenReturn(true);

        ApiException exception = assertThrows(ApiException.class, () -> authService.register(request));

        assertEquals(HttpStatus.CONFLICT, exception.getStatus());
        assertEquals("DUPLICATE_EMAIL", exception.getCode());
        assertEquals(exception.getMessage(), exception.getFields().get("email"));
    }

    @Test
    void shouldPreventSelfRegisteringAsAdminAndEncodePassword() {
        RegisterRequest request = new RegisterRequest(
            "USER@Example.VN",
            "MatKhau123",
            "Tran Minh",
            "0912345678",
            "ADMIN",
            null,
            null
        );
        when(nguoiDungRepository.existsByEmailIgnoreCase("user@example.vn")).thenReturn(false);
        when(passwordEncoder.encode("MatKhau123")).thenReturn("$2a$10$encodedHash");
        when(nguoiDungRepository.save(any(NguoiDung.class))).thenAnswer(invocation -> {
            NguoiDung saved = invocation.getArgument(0);
            saved.setMaNguoiDung(10L);
            return saved;
        });

        UserInfoResponse response = authService.register(request);

        ArgumentCaptor<NguoiDung> captor = ArgumentCaptor.forClass(NguoiDung.class);
        verify(nguoiDungRepository).save(captor.capture());
        assertEquals("KHACH_HANG", captor.getValue().getVaiTro());
        assertEquals("$2a$10$encodedHash", captor.getValue().getMatKhauBam());
        assertEquals("user@example.vn", response.email());
        assertEquals("KHACH_HANG", response.vaiTro());
    }

    @Test
    void shouldIssueTokensAndResetFailuresOnValidLogin() {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(1L);
        user.setEmail("hr@congtyabc.vn");
        user.setHoTen("Nguyen Van An");
        user.setMatKhauBam("$2a$10$encodedHash");
        user.setVaiTro("DOANH_NGHIEP");

        when(nguoiDungRepository.findByEmailIgnoreCase("hr@congtyabc.vn")).thenReturn(Optional.of(user));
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

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"12345", "0312345678-", "0312345678-01", "0312345678--001", "0312345678A001"})
    void shouldRejectCorporateRegistrationWithInvalidTaxCode(String taxCode) {
        RegisterRequest request = new RegisterRequest(
            "hr2@congtyabc.vn",
            "MatKhau123",
            "Nguyen Van An",
            "0901234567",
            "DOANH_NGHIEP",
            "Cong ty ABC",
            taxCode
        );

        ApiException exception = assertThrows(ApiException.class, () -> authService.register(request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
        assertEquals("VALIDATION_ERROR", exception.getCode());
        verifyNoInteractions(passwordEncoder);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"  ", " A "})
    void shouldRejectMissingOrShortCompanyName(String companyName) {
        RegisterRequest request = new RegisterRequest(
            "hr@congtyabc.vn", "MatKhau123", "Nguyen Van An", "0901234567",
            "DOANH_NGHIEP", companyName, "0312345678"
        );

        ApiException exception = assertThrows(ApiException.class, () -> authService.register(request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
        assertEquals("VALIDATION_ERROR", exception.getCode());
        verifyNoInteractions(passwordEncoder);
    }

    @ParameterizedTest
    @CsvSource({
        "0312345678, 0312345678",
        "0312345678-001, 0312345678-001",
        "0312345678001, 0312345678-001"
    })
    void shouldStoreCanonicalCorporateTaxCode(String taxCode, String expectedTaxCode) {
        RegisterRequest request = new RegisterRequest(
            "branch@congtyabc.vn",
            "MatKhau123",
            "Le Thi Hoa",
            "+84901234567",
            "DOANH_NGHIEP",
            "Cong ty ABC - Chi nhanh 1",
            taxCode
        );
        when(nguoiDungRepository.existsByEmailIgnoreCase("branch@congtyabc.vn")).thenReturn(false);
        when(passwordEncoder.encode("MatKhau123")).thenReturn("$2a$10$encodedHash");
        when(nguoiDungRepository.save(any(NguoiDung.class))).thenAnswer(invocation -> {
            NguoiDung saved = invocation.getArgument(0);
            saved.setMaNguoiDung(20L);
            return saved;
        });

        UserInfoResponse response = authService.register(request);

        assertEquals("DOANH_NGHIEP", response.vaiTro());
        assertEquals(expectedTaxCode, response.maSoThue());
    }

    @Test
    void shouldReportAllInvalidRegistrationFieldsTogether() {
        RegisterRequest request = new RegisterRequest(
            "abc", "", " A ", null, "DOANH_NGHIEP", "", "123"
        );

        ApiException exception = assertThrows(ApiException.class, () -> authService.register(request));

        assertEquals(java.util.Set.of("email", "password", "hoTen", "soDienThoai", "tenCongTy", "maSoThue"),
            exception.getFields().keySet());
        assertEquals("Vui lòng nhập mật khẩu", exception.getFields().get("password"));
        verifyNoInteractions(nguoiDungRepository, passwordEncoder);
    }

    @Test
    void shouldRejectLoginWhenAccountIsDisabled() {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(2L);
        user.setEmail("disabled@congtyabc.vn");
        user.setTrangThai("DISABLED");
        when(nguoiDungRepository.findByEmailIgnoreCase("disabled@congtyabc.vn")).thenReturn(Optional.of(user));

        ApiException exception = assertThrows(
            ApiException.class,
            () -> authService.login(new LoginRequest("disabled@congtyabc.vn", "MatKhau123"), "127.0.0.1")
        );

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        assertEquals("ACCOUNT_DISABLED", exception.getCode());
    }
}
