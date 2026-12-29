package vn.quatangviet.backend.model.dto.address;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import vn.quatangviet.backend.model.dto.common.PhoneNumber;

import java.math.BigDecimal;

import static io.swagger.v3.oas.annotations.media.Schema.RequiredMode.REQUIRED;

public record AddressRequest(
        @Schema(example = "Nhà riêng")
        @Size(max = 40, message = "Tên địa chỉ tối đa 40 ký tự")
        String tenDiaChi,

        @Schema(example = "Nguyễn An", requiredMode = REQUIRED)
        @NotBlank(message = "Vui lòng nhập tên người nhận")
        @Size(min = 2, max = 100, message = "Tên người nhận từ 2 đến 100 ký tự")
        String tenNguoiNhan,

        @Schema(example = "0901234567", requiredMode = REQUIRED)
        @NotBlank(message = "Vui lòng nhập số điện thoại người nhận")
        @Pattern(regexp = PhoneNumber.PATTERN, message = "Số điện thoại người nhận không hợp lệ")
        String sdtNguoiNhan,

        @Schema(example = "\"12 Lê Lợi\"", requiredMode = REQUIRED)
        @NotBlank(message = "Vui lòng nhập địa chỉ giao hàng")
        @Size(min = 2, max = 255, message = "Địa chỉ từ 2 đến 255 ký tự")
        String diaChiChiTiet,

        @Schema(example = "\"79\"", requiredMode = REQUIRED)
        @NotBlank(message = "Vui lòng chọn tỉnh hoặc thành phố")
        @Pattern(regexp = "[0-9]{2}", message = "Mã tỉnh phải gồm hai chữ số")
        String maTinh,

        @Schema(example = "\"26740\"", requiredMode = REQUIRED)
        @NotBlank(message = "Vui lòng chọn phường, xã hoặc đặc khu")
        @Pattern(regexp = "[0-9]{5}", message = "Mã phường, xã phải gồm năm chữ số")
        String maPhuongXa,

        @Schema(example = "10.77350")
        @NotNull(message = "Vui lòng chọn vị trí trên bản đồ")
        @DecimalMin(value = "-90", message = "Vui lòng chọn lại vị trí trên bản đồ")
        @DecimalMax(value = "90", message = "Vui lòng chọn lại vị trí trên bản đồ")
        BigDecimal viDo,

        @Schema(example = "106.70250")
        @NotNull(message = "Vui lòng chọn vị trí trên bản đồ")
        @DecimalMin(value = "-180", message = "Vui lòng chọn lại vị trí trên bản đồ")
        @DecimalMax(value = "180", message = "Vui lòng chọn lại vị trí trên bản đồ")
        BigDecimal kinhDo) {

    public AddressRequest {
        tenDiaChi = tenDiaChi == null || tenDiaChi.isBlank() ? null : tenDiaChi.strip();
        tenNguoiNhan = tenNguoiNhan == null ? null : tenNguoiNhan.strip();
        sdtNguoiNhan = PhoneNumber.withoutSpaces(sdtNguoiNhan);
        diaChiChiTiet = diaChiChiTiet == null ? null : diaChiChiTiet.strip();
    }
}
