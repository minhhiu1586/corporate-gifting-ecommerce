package vn.quatangviet.backend.exception;

import org.springframework.http.HttpStatus;
import org.springframework.validation.Errors;
import org.springframework.validation.FieldError;
import vn.quatangviet.backend.model.dto.ApiError;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.Map;

public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final ApiError error;

    public ApiException(HttpStatus status, ApiError error) {
        super(error.message());
        this.status = status;
        this.error = error;
    }

    public static ApiException duplicateEmail() {
        return new ApiException(HttpStatus.CONFLICT, ApiErrors.duplicateEmail());
    }

    public static ApiException invalidCredentials() {
        return new ApiException(HttpStatus.UNAUTHORIZED, ApiErrors.INVALID_CREDENTIALS);
    }

    public static ApiException accountLocked() {
        return new ApiException(HttpStatus.LOCKED, ApiErrors.ACCOUNT_LOCKED);
    }

    public static ApiException accountDisabled() {
        return new ApiException(HttpStatus.FORBIDDEN, ApiErrors.ACCOUNT_DISABLED);
    }

    public static ApiException userNotFound() {
        return new ApiException(HttpStatus.NOT_FOUND, ApiErrors.USER_NOT_FOUND);
    }

    public static ApiException sessionUserNotFound() {
        return new ApiException(HttpStatus.UNAUTHORIZED, ApiErrors.SESSION_USER_NOT_FOUND);
    }

    public static ApiException validation(Errors errors) {
        Map<String, String> fields = new LinkedHashMap<>();
        errors.getFieldErrors().stream()
            .sorted(Comparator.comparingInt(ApiException::priority).thenComparing(FieldError::getField))
            .forEach(error -> fields.putIfAbsent(error.getField(), error.getDefaultMessage()));
        return new ApiException(HttpStatus.BAD_REQUEST, ApiErrors.validation(fields));
    }

    private static int priority(FieldError error) {
        return switch (error.getCode()) {
            case "NotBlank", "NotNull", "NotEmpty" -> 0;
            case "Size" -> 1;
            case null, default -> 2;
        };
    }

    public ApiError getError() { return error; }
    public Map<String, String> getFields() { return error.fields(); }
    public HttpStatus getStatus() { return status; }
    public String getCode() { return error.code(); }
}
