package vn.quatangviet.backend.model.dto.order;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record OrderShipmentRequest(
        @NotBlank(message = "Vui lòng nhập tên người nhận")
        @Size(max = 100, message = "Tên người nhận không vượt quá 100 ký tự")
        String tenNguoiNhan,

        @NotBlank(message = "Vui lòng nhập số điện thoại người nhận")
        @Size(max = 15, message = "Số điện thoại không vượt quá 15 ký tự")
        String sdtNguoiNhan,

        @NotBlank(message = "Vui lòng nhập địa chỉ giao hàng")
        @Size(max = 255, message = "Địa chỉ không vượt quá 255 ký tự")
        String diaChiChiTiet,

        @Size(max = 80, message = "Phường xã không vượt quá 80 ký tự")
        String phuongXa,

        @Size(max = 80, message = "Quận huyện không vượt quá 80 ký tự")
        String quanHuyen,

        @NotBlank(message = "Vui lòng nhập tỉnh hoặc thành phố")
        @Size(max = 80, message = "Tỉnh thành không vượt quá 80 ký tự")
        String tinhThanh,

        @NotNull(message = "Vui lòng chọn vị trí trên bản đồ")
        @DecimalMin(value = "-90.0", message = "Vĩ độ chưa hợp lệ")
        @DecimalMax(value = "90.0", message = "Vĩ độ chưa hợp lệ")
        BigDecimal viDo,

        @NotNull(message = "Vui lòng chọn vị trí trên bản đồ")
        @DecimalMin(value = "-180.0", message = "Kinh độ chưa hợp lệ")
        @DecimalMax(value = "180.0", message = "Kinh độ chưa hợp lệ")
        BigDecimal kinhDo,

        @NotNull(message = "Vui lòng nhập số hộp giao")
        @Min(value = 1, message = "Số hộp giao phải từ 1 trở lên")
        Integer soHopGiao) {
}
