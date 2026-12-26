package vn.quatangviet.backend.model.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

public record ApiError(
    String code,
    String message,
    @Schema(description = "Mỗi trường nhập sai có một thông báo. Chỉ có khi cần sửa thông tin.")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    Map<String, String> fields
) {
    public ApiError {
        fields = fields == null || fields.isEmpty()
            ? Map.of()
            : Collections.unmodifiableMap(new LinkedHashMap<>(fields));
    }

    public ApiError(String code, String message) {
        this(code, message, Map.of());
    }
}
