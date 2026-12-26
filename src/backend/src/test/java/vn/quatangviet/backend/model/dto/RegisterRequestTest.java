package vn.quatangviet.backend.model.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RegisterRequestTest {

    private static final ValidatorFactory factory = Validation.buildDefaultValidatorFactory();
    private static final Validator validator = factory.getValidator();

    @AfterAll
    static void closeValidatorFactory() {
        factory.close();
    }

    @ParameterizedTest
    @ValueSource(strings = {"KHACH_HANG", "DOANH_NGHIEP"})
    void shouldRequirePhoneForBothAccountTypes(String role) {
        RegisterRequest request = new RegisterRequest(
            "an@example.vn", "MatKhau1", "Nguyễn An", "  ", role, "Công ty ABC", "0312345678"
        );

        assertTrue(hasError(request, "soDienThoai"));
    }

    @Test
    void shouldValidateNameAfterStrippingWhitespace() {
        RegisterRequest request = new RegisterRequest(
            "an@example.vn", "MatKhau1", " A ", "0901234567", "KHACH_HANG", null, null
        );

        assertTrue(hasError(request, "hoTen"));
    }

    @Test
    void shouldKeepPasswordSpacesAndAllowPersonalRegistrationWithoutCompany() {
        RegisterRequest request = new RegisterRequest(
            " an@example.vn ", " MatKh1 ", " An ", " 0901234567 ", "KHACH_HANG", null, null
        );

        assertTrue(validator.validate(request).isEmpty());
        assertEquals(" MatKh1 ", request.password());
        assertEquals("An", request.hoTen());
        assertEquals("0901234567", request.soDienThoai());
        assertEquals("an@example.vn", request.email());
    }

    @ParameterizedTest
    @ValueSource(strings = {"MatKha1", "matkhau1", "MATKHAU1", "MatKhaux"})
    void shouldRejectShortOrIncompletePassword(String password) {
        RegisterRequest request = new RegisterRequest(
            "an@example.vn", password, "Nguyễn An", "0901234567", "KHACH_HANG", null, null
        );

        assertTrue(hasError(request, "password"));
    }

    private boolean hasError(RegisterRequest request, String field) {
        return validator.validateProperty(request, field).size() > 0;
    }
}
