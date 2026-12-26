package vn.quatangviet.backend.model.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
    @NotBlank(message = "Vui lòng nhập email")
    @Email(message = "Email không hợp lệ")
    @Size(max = 100, message = "Email tối đa 100 ký tự")
    String email,

    @NotBlank(message = "Vui lòng nhập mật khẩu")
    @Size(max = 64, message = "Mật khẩu tối đa 64 ký tự")
    String password
) {}
