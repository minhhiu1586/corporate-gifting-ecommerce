package vn.quatangviet.backend.documentation;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.parameters.RequestBody;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import vn.quatangviet.backend.model.dto.auth.LoginRequest;
import vn.quatangviet.backend.model.dto.auth.LoginResponse;
import vn.quatangviet.backend.model.dto.auth.RegisterRequest;
import vn.quatangviet.backend.model.dto.auth.TokenResponse;
import vn.quatangviet.backend.model.dto.auth.UserInfoResponse;

import java.util.Map;

public interface AuthApi {

    String AUTH = "Tài khoản";
    String RESPONSES = "#/components/responses/";
    String EXAMPLES = "#/components/examples/";

    @Operation(tags = AUTH, summary = "Đăng ký tài khoản", description = """
        Dùng email mới và số điện thoại. Với DOANH_NGHIEP, nhập thêm tên công ty và mã số thuế.
        Bỏ qua thông tin công ty với tài khoản cá nhân. Đăng nhập sau khi tạo tài khoản.
        """, requestBody = @RequestBody(required = true, content = @Content(
            mediaType = "application/json", schema = @Schema(implementation = RegisterRequest.class),
            examples = {
                @ExampleObject(name = "Cá nhân", value = AuthExamples.PERSONAL),
                @ExampleObject(name = "Doanh nghiệp", value = AuthExamples.CORPORATE)
            })))
    @ApiResponse(responseCode = "201", description = "Đã tạo tài khoản", useReturnTypeSchema = true,
        content = @Content(examples = @ExampleObject(name = "Thành công", ref = EXAMPLES + "Registered")))
    @ApiResponse(responseCode = "400", ref = RESPONSES + "InvalidRegistration")
    @ApiResponse(responseCode = "409", ref = RESPONSES + "RegistrationConflict")
    @ApiResponse(responseCode = "415", ref = RESPONSES + "UnsupportedMedia")
    vn.quatangviet.backend.model.dto.common.ApiResponse<UserInfoResponse> register(RegisterRequest request);

    @Operation(tags = AUTH, summary = "Đăng nhập", description = """
        Nhập email và mật khẩu đã đăng ký. Trình duyệt tự lưu cookie refreshToken.
        Sao chép accessToken vào Authorize để thử các API cần đăng nhập.
        """)
    @ApiResponse(responseCode = "200", description = "Đăng nhập thành công", useReturnTypeSchema = true,
        headers = @Header(name = "Set-Cookie", description = "Đặt cookie refreshToken (HttpOnly)",
            schema = @Schema(type = "string")),
        content = @Content(examples = @ExampleObject(name = "Thành công", ref = EXAMPLES + "LoggedIn")))
    @ApiResponse(responseCode = "400", ref = RESPONSES + "InvalidLogin")
    @ApiResponse(responseCode = "401", ref = RESPONSES + "InvalidCredentials")
    @ApiResponse(responseCode = "403", ref = RESPONSES + "Disabled")
    @ApiResponse(responseCode = "415", ref = RESPONSES + "UnsupportedMedia")
    @ApiResponse(responseCode = "423", ref = RESPONSES + "Locked")
    vn.quatangviet.backend.model.dto.common.ApiResponse<LoginResponse> login(
        LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse);

    @Operation(tags = AUTH, summary = "Làm mới phiên đăng nhập",
        description = "Trình duyệt tự gửi cookie refreshToken sau khi đăng nhập.")
    @ApiResponse(responseCode = "200", description = "Đã cấp accessToken mới", useReturnTypeSchema = true,
        content = @Content(examples = @ExampleObject(name = "Thành công", ref = EXAMPLES + "Refreshed")))
    @ApiResponse(responseCode = "401", ref = RESPONSES + "InvalidSession")
    @ApiResponse(responseCode = "403", ref = RESPONSES + "Disabled")
    @ApiResponse(responseCode = "423", ref = RESPONSES + "Locked")
    vn.quatangviet.backend.model.dto.common.ApiResponse<TokenResponse> refresh(HttpServletRequest httpRequest);

    @Operation(tags = AUTH, summary = "Đăng xuất",
        description = "Xóa cookie refreshToken. Sau khi thử, xóa accessToken trong Authorize.")
    @ApiResponse(responseCode = "200", description = "Đã xóa cookie đăng nhập", useReturnTypeSchema = true,
        headers = @Header(name = "Set-Cookie", description = "Hết hạn cookie refreshToken",
            schema = @Schema(type = "string")),
        content = @Content(examples = @ExampleObject(name = "Thành công", ref = EXAMPLES + "LoggedOut")))
    vn.quatangviet.backend.model.dto.common.ApiResponse<Map<String, String>> logout(HttpServletResponse httpResponse);

    @Operation(tags = AUTH, summary = "Xem thông tin tài khoản",
        description = "Nhập accessToken vào Authorize để xem thông tin của chính bạn.")
    @SecurityRequirement(name = "BearerAuth")
    @ApiResponse(responseCode = "200", description = "Thông tin tài khoản hiện tại", useReturnTypeSchema = true,
        content = @Content(examples = @ExampleObject(name = "Thành công", ref = EXAMPLES + "CurrentUser")))
    @ApiResponse(responseCode = "401", ref = RESPONSES + "Unauthorized")
    @ApiResponse(responseCode = "404", ref = RESPONSES + "UserNotFound")
    vn.quatangviet.backend.model.dto.common.ApiResponse<UserInfoResponse> me(Authentication authentication);
}
