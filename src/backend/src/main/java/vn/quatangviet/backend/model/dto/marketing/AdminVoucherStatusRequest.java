package vn.quatangviet.backend.model.dto.marketing;

import jakarta.validation.constraints.NotNull;

public record AdminVoucherStatusRequest(
        @NotNull(message = "Vui lòng chọn trạng thái mã giảm giá")
        Boolean trangThai
) {
}
