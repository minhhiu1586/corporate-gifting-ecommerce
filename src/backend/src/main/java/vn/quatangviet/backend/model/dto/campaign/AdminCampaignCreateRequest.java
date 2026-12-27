package vn.quatangviet.backend.model.dto.campaign;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record AdminCampaignCreateRequest(
        @NotBlank(message = "Vui lòng nhập tên chiến dịch")
        @Size(max = 120, message = "Tên chiến dịch không vượt quá 120 ký tự")
        String tenChienDich,

        @Size(max = 140, message = "Đường dẫn slug không vượt quá 140 ký tự")
        String duongDanSlug,

        @NotBlank(message = "Vui lòng nhập dịp lễ")
        @Size(max = 50, message = "Dịp lễ không vượt quá 50 ký tự")
        String dipLe,

        @NotBlank(message = "Vui lòng chọn giao diện mùa vụ")
        @Pattern(
                regexp = "^(default|tet|noel|womens_day|mid_autumn|teachers_day)$",
                message = "Giao diện mùa vụ không hợp lệ")
        String khoaGiaoDien,

        @Pattern(
                regexp = "^(none|blossom|snow|lantern|confetti)$",
                message = "Hiệu ứng mùa vụ không hợp lệ")
        String hieuUngDong,

        @Pattern(
                regexp = "^#[0-9A-Fa-f]{6}$",
                message = "Mã màu chủ đạo chưa đúng định dạng")
        String mauChuDao,

        @Size(max = 255, message = "Đường dẫn ảnh máy tính không vượt quá 255 ký tự")
        String bannerDesktopUrl,

        @Size(max = 255, message = "Đường dẫn ảnh di động không vượt quá 255 ký tự")
        String bannerMobileUrl,

        @NotNull(message = "Vui lòng chọn ngày bắt đầu")
        LocalDate ngayBatDau,

        @NotNull(message = "Vui lòng chọn ngày kết thúc")
        LocalDate ngayKetThuc) {
}
