package vn.quatangviet.backend.model.dto.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record AdminOrderStatusRequest(
        @NotBlank(message = "Vui lòng chọn trạng thái đơn hàng")
        @Pattern(
                regexp = "^(preparing|shipping|delivered)$",
                message = "Trạng thái đơn hàng không hợp lệ")
        String trangThai) {
}
