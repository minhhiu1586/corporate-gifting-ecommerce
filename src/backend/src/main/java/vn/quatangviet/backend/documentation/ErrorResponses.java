package vn.quatangviet.backend.documentation;

import io.swagger.v3.oas.models.examples.Example;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import vn.quatangviet.backend.exception.ErrorCode;

import java.util.Map;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.fail;

public final class ErrorResponses {

    private ErrorResponses() {}

    public static ApiResponse error(ErrorCode error) {
        return response(error.message(), media().example(fail(error)));
    }

    static ApiResponse invalidInput(Map<String, String> fields) {
        MediaType examples = media()
            .addExamples("Lỗi nhập liệu", new Example().value(fail(ErrorCode.VALIDATION_ERROR, fields)))
            .addExamples("Không đọc được JSON", new Example().value(fail(ErrorCode.INVALID_REQUEST_BODY)));
        return response("Thiếu thông tin hoặc dữ liệu không hợp lệ", examples);
    }

    static ApiResponse alternatives(String description, ErrorCode... errors) {
        MediaType examples = media();
        for (ErrorCode error : errors) {
            examples.addExamples(error.code(), new Example().value(fail(error)));
        }
        return response(description, examples);
    }

    private static ApiResponse response(String description, MediaType media) {
        return new ApiResponse().description(description)
            .content(new Content().addMediaType("application/json", media));
    }

    private static MediaType media() {
        return new MediaType().schema(new Schema<>().$ref("#/components/schemas/ErrorResponse"));
    }
}
