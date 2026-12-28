package vn.quatangviet.backend.exception;

import org.springframework.validation.Errors;
import org.springframework.validation.FieldError;

import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.Map;

public class AppException extends RuntimeException {

    private final ErrorCode errorCode;
    private final Map<String, String> fields;

    public AppException(ErrorCode errorCode) {
        this(errorCode, errorCode.fields());
    }

    public AppException(ErrorCode errorCode, Map<String, String> fields) {
        this(errorCode, errorCode.message(), fields);
    }

    public AppException(ErrorCode errorCode, String message) {
        this(errorCode, message, errorCode.fields());
    }

    private AppException(ErrorCode errorCode, String message, Map<String, String> fields) {
        super(message);
        this.errorCode = errorCode;
        this.fields = Collections.unmodifiableMap(new LinkedHashMap<>(fields));
    }

    public static AppException forField(ErrorCode error, String field) {
        return forField(error, field, error.message());
    }

    public static AppException forField(ErrorCode error, String field, String message) {
        return new AppException(error, message, Map.of(field, message));
    }

    public static AppException validation(Errors errors) {
        Map<String, String> fields = new LinkedHashMap<>();
        errors.getFieldErrors().stream()
            .sorted(Comparator.comparingInt(AppException::priority).thenComparing(FieldError::getField))
            .forEach(error -> fields.putIfAbsent(error.getField(), error.getDefaultMessage()));
        return new AppException(ErrorCode.VALIDATION_ERROR, fields);
    }

    private static int priority(FieldError error) {
        return switch (error.getCode()) {
            case "NotBlank", "NotNull", "NotEmpty" -> 0;
            case "Size" -> 1;
            case null, default -> 2;
        };
    }

    public ErrorCode getErrorCode() { return errorCode; }
    public Map<String, String> getFields() { return fields; }
}
