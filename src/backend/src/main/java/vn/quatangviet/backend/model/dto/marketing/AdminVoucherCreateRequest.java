package vn.quatangviet.backend.model.dto.marketing;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdminVoucherCreateRequest(
        @NotBlank(message = "Vui lòng nhập mã giảm giá")
        @Size(max = 30, message = "Mã giảm giá không vượt quá 30 ký tự")
        String maCode,

        Long maChienDich,

        @Size(max = 255, message = "Mô tả không vượt quá 255 ký tự")
        String moTa,

        @NotBlank(message = "Vui lòng chọn loại giảm giá")
        @Pattern(regexp = "^(PERCENT|FIXED)$", message = "Loại giảm giá chỉ nhận PERCENT hoặc FIXED")
        String loaiGiam,

        @NotNull(message = "Vui lòng nhập giá trị giảm")
        @DecimalMin(value = "0.01", message = "Giá trị giảm phải lớn hơn 0")
        BigDecimal giaTriGiam,

        @DecimalMin(value = "0.01", message = "Mức giảm tối đa phải lớn hơn 0")
        BigDecimal giamToiDa,

        @NotNull(message = "Vui lòng nhập giá trị đơn tối thiểu")
        @DecimalMin(value = "0.00", message = "Đơn tối thiểu không được nhỏ hơn 0")
        BigDecimal donToiThieu,

        @NotNull(message = "Vui lòng nhập số lượt sử dụng tối đa")
        @Min(value = 1, message = "Số lượt sử dụng phải từ 1 trở lên")
        Integer soLuotToiDa,

        LocalDateTime ngayBatDau,

        @NotNull(message = "Vui lòng chọn ngày hết hạn")
        LocalDateTime ngayHetHan) {
}
