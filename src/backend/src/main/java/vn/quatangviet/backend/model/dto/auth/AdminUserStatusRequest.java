package vn.quatangviet.backend.model.dto.auth;

import jakarta.validation.constraints.NotBlank;

public record AdminUserStatusRequest(
        @NotBlank(message = "Vui lòng chọn trạng thái tài khoản")
        String trangThai
) {
}
