package vn.quatangviet.backend.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.BooleanSchema;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import vn.quatangviet.backend.documentation.AuthExamples;
import vn.quatangviet.backend.exception.ErrorCode;

import static vn.quatangviet.backend.documentation.ErrorResponses.error;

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
        components
            .addResponses("Unauthorized", error(ErrorCode.UNAUTHORIZED))
            .addResponses("Forbidden", error(ErrorCode.FORBIDDEN))
            .addResponses("NotFound", error(ErrorCode.NOT_FOUND))
            .addResponses("GreetingUnavailable", error(ErrorCode.GREETING_NOT_FOUND))
            .addResponses("MethodNotAllowed", error(ErrorCode.METHOD_NOT_ALLOWED))
            .addResponses("UnsupportedMedia", error(ErrorCode.UNSUPPORTED_MEDIA_TYPE))
            .addResponses("ServerError", error(ErrorCode.INTERNAL_SERVER_ERROR));
        AuthExamples.addTo(components);
        return new OpenAPI()
            .info(new Info().title("Quà Tặng Việt API").version("v1")
                .description("Dùng Authorize cho API cần đăng nhập. Đường dẫn không tồn tại trả 404, "
                    + "phương thức không được hỗ trợ trả 405."))
            .components(components);
    }
}
