package vn.quatangviet.backend.model.dto.review;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ModerationRequest(
        @NotNull(message = "Vui lòng chọn trạng thái hiển thị") Boolean biAn,
        @NotBlank(message = "Vui lòng nhập lý do kiểm duyệt")
        @Size(max = 300, message = "Lý do tối đa 300 ký tự") String lyDo) {}
