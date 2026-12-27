package vn.quatangviet.backend.model.dto.common;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;

import java.util.Map;

@Schema(name = "ApiError")
public record ErrorResponse(
    String code,
    String message,
    @Schema(description = "Mỗi trường nhập sai có một thông báo.")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    Map<String, String> fields
) {}
