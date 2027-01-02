package vn.quatangviet.backend.model.dto.checkout;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import vn.quatangviet.backend.model.dto.order.ShipmentLineRequest;

import java.math.BigDecimal;
import java.util.List;

public record DraftShipment(
        @Schema(example = "Nguyễn An")
        @Size(max = 100, message = "Tên người nhận tối đa 100 ký tự")
        String tenNguoiNhan,

        @Schema(example = "09012")
        @Size(max = 30, message = "Số điện thoại tối đa 30 ký tự")
        String sdtNguoiNhan,

        @Schema(example = "\"12 Lê Lợi\"")
        @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
        String diaChiChiTiet,

        @Schema(example = "\"79\"")
        @Size(max = 2, message = "Mã tỉnh tối đa hai ký tự")
        String maTinh,

        @Schema(example = "\"26740\"")
        @Size(max = 5, message = "Mã phường, xã tối đa năm ký tự")
        String maPhuongXa,

        @Schema(example = "Thành phố Hồ Chí Minh")
        @Size(max = 80, message = "Tên tỉnh tối đa 80 ký tự")
        String tinhThanh,

        @Schema(example = "Phường Sài Gòn")
        @Size(max = 80, message = "Tên phường, xã tối đa 80 ký tự")
        String phuongXa,

        @Size(max = 80, message = "Tên quận, huyện tối đa 80 ký tự")
        String quanHuyen,

        @Schema(example = "10.7735")
        @DecimalMin(value = "-90", message = "Vui lòng chọn lại vị trí trên bản đồ")
        @DecimalMax(value = "90", message = "Vui lòng chọn lại vị trí trên bản đồ")
        BigDecimal viDo,

        @Schema(example = "106.7025")
        @DecimalMin(value = "-180", message = "Vui lòng chọn lại vị trí trên bản đồ")
        @DecimalMax(value = "180", message = "Vui lòng chọn lại vị trí trên bản đồ")
        BigDecimal kinhDo,

        @Schema(type = "integer", example = "1")
        @Digits(integer = 10, fraction = 0, message = "Số hộp giao phải là số nguyên")
        @DecimalMax(value = "2147483647", message = "Số hộp giao quá lớn")
        @Min(value = 1, message = "Số hộp giao phải từ 1 trở lên")
        BigDecimal soHopGiao,

        @Valid
        List<@NotNull(message = "Vui lòng kiểm tra dòng quà") ShipmentLineRequest> phanBo,

        @Size(max = 254, message = "Email tối đa 254 ký tự")
        String emailNhanThiep) {
    public DraftShipment(String tenNguoiNhan, String sdtNguoiNhan, String diaChiChiTiet, String maTinh, String maPhuongXa, String tinhThanh, String phuongXa, String quanHuyen, BigDecimal viDo, BigDecimal kinhDo, BigDecimal soHopGiao, List<ShipmentLineRequest> phanBo) {
        this(tenNguoiNhan, sdtNguoiNhan, diaChiChiTiet, maTinh, maPhuongXa, tinhThanh, phuongXa, quanHuyen, viDo, kinhDo, soHopGiao, phanBo, null);
    }
}
