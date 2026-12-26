package vn.quatangviet.backend.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.examples.Example;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.BooleanSchema;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import vn.quatangviet.backend.model.dto.ApiError;

import java.util.Map;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI quaTangVietOpenAPI() {
        Components components = new Components()
            .addSecuritySchemes("BearerAuth", new SecurityScheme()
                .type(SecurityScheme.Type.HTTP)
                .scheme("bearer")
                .bearerFormat("JWT")
                .description("Chỉ dán giá trị accessToken, không thêm tiền tố Bearer."))
            .addSchemas("ErrorResponse", new ObjectSchema()
                .addProperty("success", new BooleanSchema().example(false))
                .addProperty("error", new Schema<>().$ref("#/components/schemas/ApiError")));
        addAuthErrors(components);
        return new OpenAPI()
            .info(new Info().title("Quà Tặng Việt API").version("v1")
                .description("Đăng ký bằng email mới, sau đó đăng nhập để thử các chức năng tài khoản."))
            .components(components);
    }

    private void addAuthErrors(Components components) {
        String emailTaken = "Email này đã được sử dụng";
        components
            .addResponses("InvalidRegistration", invalidInput(Map.of(
                "hoTen", "Vui lòng nhập họ tên", "maSoThue", "Mã số thuế chưa đúng định dạng")))
            .addResponses("InvalidLogin", invalidInput(Map.of(
                "email", "Địa chỉ email chưa hợp lệ", "password", "Vui lòng nhập mật khẩu")))
            .addResponses("DuplicateEmail", error(new ApiError("DUPLICATE_EMAIL", emailTaken, Map.of("email", emailTaken))))
            .addResponses("InvalidCredentials", error("INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng"))
            .addResponses("Unauthorized", error("UNAUTHORIZED", "Vui lòng đăng nhập để tiếp tục"))
            .addResponses("InvalidSession", error("TOKEN_EXPIRED", "Phiên đăng nhập đã hết hạn"))
            .addResponses("Disabled", error("ACCOUNT_DISABLED", "Tài khoản của bạn đã bị vô hiệu hóa"))
            .addResponses("Locked", error("ACCOUNT_LOCKED", "Tài khoản tạm khóa, vui lòng thử lại sau"))
            .addResponses("UserNotFound", error("USER_NOT_FOUND", "Không tìm thấy tài khoản"))
            .addResponses("Forbidden", error("FORBIDDEN", "Bạn không có quyền truy cập"))
            .addResponses("ServerError", error("INTERNAL_SERVER_ERROR", "Đã xảy ra lỗi, vui lòng thử lại"));
    }

    private ApiResponse invalidInput(Map<String, String> fields) {
        ApiError validation = new ApiError("VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin đã nhập", fields);
        ApiError malformed = new ApiError("INVALID_REQUEST_BODY", "Định dạng dữ liệu chưa hợp lệ", Map.of());
        return new ApiResponse().description("Thiếu thông tin hoặc dữ liệu không hợp lệ")
            .content(new Content().addMediaType("application/json", errorMediaType()
                .addExamples("Lỗi nhập liệu", new Example().value(errorBody(validation)))
                .addExamples("Không đọc được JSON", new Example().value(errorBody(malformed)))));
    }

    private ApiResponse error(String code, String message) {
        return error(new ApiError(code, message, Map.of()));
    }

    private ApiResponse error(ApiError error) {
        return new ApiResponse().description(error.message())
            .content(new Content().addMediaType("application/json", errorMediaType().example(errorBody(error))));
    }

    private MediaType errorMediaType() {
        return new MediaType().schema(new Schema<>().$ref("#/components/schemas/ErrorResponse"));
    }

    private Map<String, Object> errorBody(ApiError error) {
        return Map.of("success", false, "error", error);
    }
}
