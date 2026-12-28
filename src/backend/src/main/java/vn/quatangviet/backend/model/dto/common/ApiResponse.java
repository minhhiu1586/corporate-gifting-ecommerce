package vn.quatangviet.backend.model.dto.common;

import com.fasterxml.jackson.annotation.JsonInclude;
import vn.quatangviet.backend.exception.ErrorCode;

import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(boolean success, T data, Object meta, String message, ErrorResponse error) {

    public static <T> ApiResponse<T> ok(T data) {
        return ok(data, "OK");
    }

    public static <T> ApiResponse<T> ok(T data, String message) {
        return new ApiResponse<>(true, data, null, message, null);
    }

    public static <T> ApiResponse<T> ok(T data, Object meta) {
        return new ApiResponse<>(true, data, meta, "OK", null);
    }

    public static ApiResponse<Void> fail(ErrorCode error) {
        return fail(error, error.fields());
    }

    public static ApiResponse<Void> fail(ErrorCode error, Map<String, String> fields) {
        return fail(error, error.message(), fields);
    }

    public static ApiResponse<Void> fail(ErrorCode error, String message, Map<String, String> fields) {
        var detail = new ErrorResponse(error.code(), message, fields);
        return new ApiResponse<>(false, null, null, null, detail);
    }
}
