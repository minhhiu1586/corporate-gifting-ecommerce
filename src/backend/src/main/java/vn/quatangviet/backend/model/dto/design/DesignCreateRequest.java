package vn.quatangviet.backend.model.dto.design;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record DesignCreateRequest(
        @NotNull(message = "Vui lòng chọn hộp quà cần cá nhân hóa")
        Long maHopQua,

        @NotNull(message = "Vui lòng chọn mẫu thiệp")
        Long maMauThiep,

        @Size(max = 150, message = "Tên thiết kế không vượt quá 150 ký tự")
        String tenThietKe,

        @NotNull(message = "Vui lòng gửi dữ liệu thiết kế thiệp")
        JsonNode duLieuCanvas,

        @Size(max = 255, message = "Đường dẫn logo không vượt quá 255 ký tự")
        String urlLogo,

        @Size(max = 255, message = "Đường dẫn chữ ký không vượt quá 255 ký tự")
        String urlChuKy,

        @Size(max = 255, message = "Đường dẫn ảnh xem trước không vượt quá 255 ký tự")
        String anhXemTruocUrl,

        Boolean dungGoiPremium,

        @Size(max = 120, message = "Tên người gửi không vượt quá 120 ký tự")
        String tenNguoiGui,

        @Size(max = 120, message = "Tên người nhận không vượt quá 120 ký tự")
        String tenNguoiNhan,

        @Size(max = 2000, message = "Lời chúc không vượt quá 2000 ký tự")
        String loiChuc,

        @Size(max = 255, message = "Đường dẫn video không vượt quá 255 ký tự")
        String duongDanVideo,

        @Size(max = 255, message = "Đường dẫn nhạc nền không vượt quá 255 ký tự")
        String nhacNenUrl) {
}
