package vn.quatangviet.backend.model.dto.order;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CartItemAddRequest(
        @NotNull(message = "Vui lòng chọn hộp quà")
        Long maHopQua,

        Long maThietKe,

        @NotNull(message = "Vui lòng nhập số lượng")
        @Min(value = 1, message = "Số lượng phải từ 1 trở lên")
        Integer soLuong) {
}
