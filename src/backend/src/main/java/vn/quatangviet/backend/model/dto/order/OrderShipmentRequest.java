package vn.quatangviet.backend.model.dto.order;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import vn.quatangviet.backend.model.dto.common.PhoneNumber;

import java.math.BigDecimal;
import java.util.List;

public record OrderShipmentRequest(
        @NotBlank(message = "Vui lòng nhập tên người nhận")
        @Size(min = 2, max = 100, message = "Tên người nhận từ 2 đến 100 ký tự")
        String tenNguoiNhan,

        @NotBlank(message = "Vui lòng nhập số điện thoại người nhận")
        @Pattern(regexp = PhoneNumber.PATTERN, message = "Số điện thoại người nhận không hợp lệ")
        String sdtNguoiNhan,

        @NotBlank(message = "Vui lòng nhập địa chỉ giao hàng")
        @Size(min = 2, max = 255, message = "Địa chỉ từ 2 đến 255 ký tự")
        String diaChiChiTiet,

        @Size(max = 80, message = "Phường xã không vượt quá 80 ký tự")
        String phuongXa,

        @Size(max = 80, message = "Quận huyện không vượt quá 80 ký tự")
        String quanHuyen,

        @NotBlank(message = "Vui lòng nhập tỉnh hoặc thành phố")
        @Size(max = 80, message = "Tỉnh thành không vượt quá 80 ký tự")
        String tinhThanh,

        @NotNull(message = "Vui lòng chọn vị trí trên bản đồ")
        @DecimalMin(value = "-90.0", message = "Vui lòng chọn lại vị trí trên bản đồ")
        @DecimalMax(value = "90.0", message = "Vui lòng chọn lại vị trí trên bản đồ")
        BigDecimal viDo,

        @NotNull(message = "Vui lòng chọn vị trí trên bản đồ")
        @DecimalMin(value = "-180.0", message = "Vui lòng chọn lại vị trí trên bản đồ")
        @DecimalMax(value = "180.0", message = "Vui lòng chọn lại vị trí trên bản đồ")
        BigDecimal kinhDo,

        @JsonDeserialize(converter = ShipmentQuantityConverter.class)
        @NotNull(message = "Số hộp giao phải là số nguyên dương")
        @Min(value = 1, message = "Số hộp giao phải từ 1 trở lên")
        Integer soHopGiao,

        @Schema(description = "Bắt buộc khi giỏ có nhiều dòng và giao nhiều nơi")
        @Valid
        List<@NotNull(message = "Vui lòng kiểm tra dòng quà") ShipmentLineRequest> phanBo,

        @jakarta.validation.constraints.Email(message = "Địa chỉ email không hợp lệ")
        @Size(max = 254, message = "Email tối đa 254 ký tự")
        String emailNhanThiep) {
    public OrderShipmentRequest(String tenNguoiNhan, String sdtNguoiNhan, String diaChiChiTiet, String phuongXa, String quanHuyen, String tinhThanh, BigDecimal viDo, BigDecimal kinhDo, Integer soHopGiao, List<ShipmentLineRequest> phanBo) {
        this(tenNguoiNhan, sdtNguoiNhan, diaChiChiTiet, phuongXa, quanHuyen, tinhThanh, viDo, kinhDo, soHopGiao, phanBo, null);
    }

    public OrderShipmentRequest {
        tenNguoiNhan = tenNguoiNhan == null ? null : tenNguoiNhan.strip();
        sdtNguoiNhan = PhoneNumber.withoutSpaces(sdtNguoiNhan);
        diaChiChiTiet = diaChiChiTiet == null ? null : diaChiChiTiet.strip();
        tinhThanh = tinhThanh == null ? null : tinhThanh.strip();
    }
}
