package vn.quatangviet.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import vn.quatangviet.backend.model.dto.LoginRequest;
import vn.quatangviet.backend.model.dto.LoginResponse;
import vn.quatangviet.backend.model.dto.RegisterRequest;
import vn.quatangviet.backend.model.dto.TokenResponse;
import vn.quatangviet.backend.model.dto.UserInfoResponse;

import java.util.Map;

public interface AuthApi {

    String AUTH = "Tài khoản";
    String USER = """
        {"maNguoiDung":5,"email":"an@example.com","hoTen":"Nguyễn An","soDienThoai":"0901234567",
         "vaiTro":"DOANH_NGHIEP","tenCongTy":"Công ty TNHH An Việt","maSoThue":"0312345678-001"}
        """;

    @Operation(tags = AUTH, summary = "Đăng ký tài khoản", description = """
        Chọn KHACH_HANG cho cá nhân hoặc DOANH_NGHIEP cho doanh nghiệp.
        Cả hai cần số điện thoại. Doanh nghiệp cần thêm tên công ty và mã số thuế.
        Mỗi lần đăng ký cần dùng email mới. Gọi API đăng nhập sau khi tạo tài khoản.
        """)
    @ApiResponse(responseCode = "201", description = "Đã tạo tài khoản", useReturnTypeSchema = true,
        content = @Content(examples = @ExampleObject(value =
            "{\"success\":true,\"data\":" + USER + ",\"message\":\"Bạn đã đăng ký thành công\"}")))
    @ApiResponse(responseCode = "400", ref = "#/components/responses/InvalidRegistration")
    @ApiResponse(responseCode = "409", ref = "#/components/responses/DuplicateEmail")
    ResponseEntity<vn.quatangviet.backend.model.dto.ApiResponse<UserInfoResponse>> register(RegisterRequest request);

    @Operation(tags = AUTH, summary = "Đăng nhập", description = """
        Nhập email và mật khẩu đã đăng ký. Trình duyệt tự lưu cookie refreshToken.
        Sao chép accessToken vào Authorize để thử các API cần đăng nhập.
        """)
    @ApiResponse(responseCode = "200", description = "Đăng nhập thành công", useReturnTypeSchema = true,
        headers = @Header(name = "Set-Cookie", description = "Đặt cookie refreshToken (HttpOnly)", schema = @Schema(type = "string")),
        content = @Content(examples = @ExampleObject(value =
            "{\"success\":true,\"data\":{\"accessToken\":\"access-token-mau\",\"user\":" + USER
                + "},\"message\":\"Bạn đã đăng nhập thành công\"}")))
    @ApiResponse(responseCode = "400", ref = "#/components/responses/InvalidLogin")
    @ApiResponse(responseCode = "401", ref = "#/components/responses/InvalidCredentials")
    @ApiResponse(responseCode = "403", ref = "#/components/responses/Disabled")
    @ApiResponse(responseCode = "423", ref = "#/components/responses/Locked")
    ResponseEntity<vn.quatangviet.backend.model.dto.ApiResponse<LoginResponse>> login(
        LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse);

    @Operation(tags = AUTH, summary = "Làm mới phiên đăng nhập",
        description = "Đăng nhập trước trên cùng trình duyệt. Cookie refreshToken được gửi tự động, không cần nhập dữ liệu.")
    @ApiResponse(responseCode = "200", description = "Đã cấp accessToken mới", useReturnTypeSchema = true,
        content = @Content(examples = @ExampleObject(value = """
            {"success":true,"data":{"accessToken":"access-token-moi"},"message":"Đã làm mới phiên đăng nhập"}
            """)))
    @ApiResponse(responseCode = "401", ref = "#/components/responses/InvalidSession")
    @ApiResponse(responseCode = "403", ref = "#/components/responses/Disabled")
    @ApiResponse(responseCode = "423", ref = "#/components/responses/Locked")
    ResponseEntity<vn.quatangviet.backend.model.dto.ApiResponse<TokenResponse>> refresh(HttpServletRequest httpRequest);

    @Operation(tags = AUTH, summary = "Đăng xuất",
        description = "Xóa cookie refreshToken trên trình duyệt. Xóa cả accessToken trong Authorize sau khi thử.")
    @ApiResponse(responseCode = "200", description = "Đã xóa cookie đăng nhập", useReturnTypeSchema = true,
        headers = @Header(name = "Set-Cookie", description = "Hết hạn cookie refreshToken", schema = @Schema(type = "string")),
        content = @Content(examples = @ExampleObject(value = """
            {"success":true,"data":{"message":"Đã đăng xuất"},"message":"Bạn đã đăng xuất thành công"}
            """)))
    ResponseEntity<vn.quatangviet.backend.model.dto.ApiResponse<Map<String, String>>> logout(HttpServletResponse httpResponse);

    @Operation(tags = AUTH, summary = "Xem thông tin tài khoản",
        description = "Nhập accessToken vào Authorize để xem thông tin của chính bạn.")
    @SecurityRequirement(name = "BearerAuth")
    @ApiResponse(responseCode = "200", description = "Thông tin tài khoản hiện tại", useReturnTypeSchema = true,
        content = @Content(examples = @ExampleObject(value =
            "{\"success\":true,\"data\":" + USER + ",\"message\":\"Đã tải thông tin tài khoản\"}")))
    @ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
    @ApiResponse(responseCode = "404", ref = "#/components/responses/UserNotFound")
    ResponseEntity<vn.quatangviet.backend.model.dto.ApiResponse<UserInfoResponse>> me(Authentication authentication);

    @Operation(tags = "Kiểm tra phân quyền", summary = "Kiểm tra quyền quản trị",
        description = "Dùng tài khoản quản trị để kiểm tra quyền truy cập.")
    @SecurityRequirement(name = "BearerAuth")
    @ApiResponse(responseCode = "200", description = "Có quyền quản trị", useReturnTypeSchema = true,
        content = @Content(examples = @ExampleObject(value = """
            {"success":true,"data":{"status":"ADMIN_OK"},"message":"Bạn có quyền quản trị"}
            """)))
    @ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
    @ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
    ResponseEntity<vn.quatangviet.backend.model.dto.ApiResponse<Map<String, String>>> adminPing();
}
