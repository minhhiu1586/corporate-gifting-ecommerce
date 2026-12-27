package vn.quatangviet.backend.model.dto.marketing;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record SavedEventCreateRequest(
        @NotBlank(message = "Vui lòng nhập tên sự kiện")
        @Size(max = 150, message = "Tên sự kiện không vượt quá 150 ký tự")
        String tenSuKien,

        @Size(max = 50, message = "Loại sự kiện không vượt quá 50 ký tự")
        String loaiSuKien,

        @NotNull(message = "Vui lòng chọn ngày diễn ra sự kiện")
        LocalDate ngayDienRa,

        @NotNull(message = "Vui lòng nhập số ngày nhắc trước")
        @Min(value = 1, message = "Số ngày nhắc trước tối thiểu là 1")
        @Max(value = 90, message = "Số ngày nhắc trước tối đa là 90")
        Integer nhacTruocSoNgay,

        @Size(max = 300, message = "Ghi chú không vượt quá 300 ký tự")
        String ghiChu) {
}
