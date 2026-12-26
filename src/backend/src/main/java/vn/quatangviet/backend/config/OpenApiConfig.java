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
import vn.quatangviet.backend.exception.ApiErrors;
import vn.quatangviet.backend.model.dto.ApiError;
import vn.quatangviet.backend.model.dto.LoginResponse;
import vn.quatangviet.backend.model.dto.TokenResponse;
import vn.quatangviet.backend.model.dto.UserInfoResponse;

import java.util.Map;

import static vn.quatangviet.backend.model.dto.ApiResponse.fail;
import static vn.quatangviet.backend.model.dto.ApiResponse.ok;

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
        addAuthExamples(components);
        addAuthErrors(components);
        return new OpenAPI()
            .info(new Info().title("Quà Tặng Việt API").version("v1")
                .description("Đăng ký bằng email mới, sau đó đăng nhập để thử các chức năng tài khoản."))
            .components(components);
    }

    private void addAuthExamples(Components components) {
        var user = new UserInfoResponse(5L, "an@example.com", "Nguyễn An", "0901234567",
            "DOANH_NGHIEP", "Công ty TNHH An Việt", "0312345678-001");
        var login = new LoginResponse("access-token-mau", user);
        var refresh = new TokenResponse("access-token-moi");
        components
            .addExamples("Registered", success(user, "Bạn đã đăng ký thành công"))
            .addExamples("LoggedIn", success(login, "Bạn đã đăng nhập thành công"))
            .addExamples("Refreshed", success(refresh, "Đã làm mới phiên đăng nhập"))
            .addExamples("LoggedOut", success(Map.of("message", "Đã đăng xuất"), "Bạn đã đăng xuất thành công"))
            .addExamples("CurrentUser", success(user, "Đã tải thông tin tài khoản"))
            .addExamples("AdminAccess", success(Map.of("status", "ADMIN_OK"), "Bạn có quyền quản trị"));
    }

    private void addAuthErrors(Components components) {
        components
            .addResponses("InvalidRegistration", invalidInput(Map.of(
                "hoTen", "Vui lòng nhập họ tên", "maSoThue", "Mã số thuế chưa đúng định dạng")))
            .addResponses("InvalidLogin", invalidInput(Map.of(
                "email", "Địa chỉ email chưa hợp lệ", "password", "Vui lòng nhập mật khẩu")))
            .addResponses("DuplicateEmail", error(ApiErrors.duplicateEmail()))
            .addResponses("InvalidCredentials", error(ApiErrors.INVALID_CREDENTIALS))
            .addResponses("Unauthorized", error(ApiErrors.UNAUTHORIZED))
            .addResponses("InvalidSession", error(ApiErrors.TOKEN_EXPIRED))
            .addResponses("Disabled", error(ApiErrors.ACCOUNT_DISABLED))
            .addResponses("Locked", error(ApiErrors.ACCOUNT_LOCKED))
            .addResponses("UserNotFound", error(ApiErrors.USER_NOT_FOUND))
            .addResponses("Forbidden", error(ApiErrors.FORBIDDEN))
            .addResponses("ServerError", error(ApiErrors.SERVER_ERROR));
    }

    private ApiResponse invalidInput(Map<String, String> fields) {
        MediaType examples = errorMediaType()
            .addExamples("Lỗi nhập liệu", new Example().value(fail(ApiErrors.validation(fields))))
            .addExamples("Không đọc được JSON", new Example().value(fail(ApiErrors.INVALID_REQUEST_BODY)));
        return new ApiResponse().description("Thiếu thông tin hoặc dữ liệu không hợp lệ")
            .content(new Content().addMediaType("application/json", examples));
    }

    private ApiResponse error(ApiError error) {
        return new ApiResponse().description(error.message())
            .content(new Content().addMediaType("application/json", errorMediaType().example(fail(error))));
    }

    private MediaType errorMediaType() {
        return new MediaType().schema(new Schema<>().$ref("#/components/schemas/ErrorResponse"));
    }

    private Example success(Object data, String message) {
        return new Example().value(ok(data, message));
    }
}
