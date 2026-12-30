package vn.quatangviet.backend.model.dto.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OrderCancelRequest(
        @NotBlank(message = "Vui lòng nhập lý do hủy đơn")
        @Size(max = 255, message = "Lý do hủy không vượt quá 255 ký tự")
        String lyDoHuy) {
}
