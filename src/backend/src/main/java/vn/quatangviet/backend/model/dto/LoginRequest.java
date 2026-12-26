package vn.quatangviet.backend.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
    @Schema(description = "Địa chỉ email", example = "an@example.com", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotBlank(message = "Vui lòng nhập địa chỉ email")
    @Email(message = "Địa chỉ email chưa hợp lệ")
    @Size(max = 100, message = "Email tối đa 100 ký tự")
    String email,

    @Schema(description = "Mật khẩu đã đăng ký.",
        example = "QuaTang2026", requiredMode = Schema.RequiredMode.REQUIRED, accessMode = Schema.AccessMode.WRITE_ONLY)
    @NotBlank(message = "Vui lòng nhập mật khẩu")
    @Size(max = 64, message = "Mật khẩu tối đa 64 ký tự")
    String password
) {}
