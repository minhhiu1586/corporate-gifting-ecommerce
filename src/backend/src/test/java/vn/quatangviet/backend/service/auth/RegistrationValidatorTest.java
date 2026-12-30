package vn.quatangviet.backend.service.auth;

import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpStatus;
import org.springframework.validation.beanvalidation.SpringValidatorAdapter;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.model.dto.auth.RegisterRequest;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class RegistrationValidatorTest {

    private static final ValidatorFactory factory = Validation.buildDefaultValidatorFactory();
    private final RegistrationValidator validator =
        new RegistrationValidator(new SpringValidatorAdapter(factory.getValidator()));

    @AfterAll
    static void closeValidatorFactory() {
        factory.close();
    }

    @ParameterizedTest
    @ValueSource(strings = {"ADMIN", "admin", "ABC", "  "})
    void shouldRejectInvalidAccountTypes(String role) {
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
    void shouldNormalizeCorporateTaxCode(String taxCode, String expectedTaxCode) {
        RegisterRequest request = corporateRequest("Công ty An Việt", taxCode);
        RegisterRequest response = validator.normalizeAndValidate(request);

        assertEquals("DOANH_NGHIEP", response.vaiTro());
        assertEquals(expectedTaxCode, response.maSoThue());
    }

    @Test
    void shouldReportAllInvalidRegistrationFieldsTogether() {
        RegisterRequest request = new RegisterRequest(
            "abc", "", " A ", null, "DOANH_NGHIEP", "", "123"
        );

        AppException exception = assertThrows(AppException.class, () -> validator.normalizeAndValidate(request));

        assertEquals(Set.of("email", "password", "hoTen", "soDienThoai", "tenCongTy", "maSoThue"),
            exception.getFields().keySet());
        assertEquals("Vui lòng nhập mật khẩu", exception.getFields().get("password"));
    }

    private RegisterRequest corporateRequest(String companyName, String taxCode) {
        return new RegisterRequest("hr@congtyabc.vn", "MatKhau123", "Nguyễn An", "+84901234567",
            "DOANH_NGHIEP", companyName, taxCode);
    }

    private void assertInvalidRegistration(RegisterRequest request, String field) {
        AppException exception = assertThrows(AppException.class, () -> validator.normalizeAndValidate(request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getErrorCode().status());
        assertEquals("VALIDATION_ERROR", exception.getErrorCode().code());
        assertEquals(Set.of(field), exception.getFields().keySet());
    }
}
