package vn.quatangviet.backend.exception;

import org.springframework.http.HttpStatus;
import org.springframework.validation.Errors;
import org.springframework.validation.FieldError;

import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.Map;

public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;
    private final Map<String, String> fields;

    public ApiException(HttpStatus status, String code, String message) {
        this(status, code, message, Map.of());
    }

    public ApiException(HttpStatus status, String code, String message, Map<String, String> fields) {
        super(message);
        this.fields = Collections.unmodifiableMap(new LinkedHashMap<>(fields));
        this.status = status;
        this.code = code;
    }

    public static ApiException validation(Errors errors) {
        Map<String, String> fields = new LinkedHashMap<>();
        errors.getFieldErrors().stream()
            .sorted(Comparator.comparingInt(ApiException::priority).thenComparing(FieldError::getField))
            .forEach(error -> fields.putIfAbsent(error.getField(), error.getDefaultMessage()));
        return new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
            "Vui lòng kiểm tra lại thông tin đã nhập", fields);
    }

    private static int priority(FieldError error) {
        return switch (error.getCode()) {
            case "NotBlank", "NotNull", "NotEmpty" -> 0;
            case "Size" -> 1;
            case null, default -> 2;
        };
    }

    public Map<String, String> getFields() { return fields; }
    public HttpStatus getStatus() { return status; }
    public String getCode() { return code; }
}
