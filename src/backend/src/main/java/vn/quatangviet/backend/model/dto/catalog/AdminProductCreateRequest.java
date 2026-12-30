package vn.quatangviet.backend.model.dto.catalog;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record AdminProductCreateRequest(
        @NotNull(message = "Vui lòng chọn danh mục sản phẩm")
        Long maDanhMuc,

        @NotBlank(message = "Vui lòng nhập mã SKU")
        @Size(max = 40, message = "Mã SKU không vượt quá 40 ký tự")
        String maSku,

        @NotBlank(message = "Vui lòng nhập tên hộp quà")
        @Size(max = 150, message = "Tên hộp quà không vượt quá 150 ký tự")
        String tenHopQua,

        @Size(max = 160, message = "Đường dẫn slug không vượt quá 160 ký tự")
        String duongDanSlug,

        @Size(max = 300, message = "Mô tả ngắn không vượt quá 300 ký tự")
        String moTaNgan,

        String moTaChiTiet,

        JsonNode thanhPhanCombo,

        @NotNull(message = "Vui lòng nhập giá bán")
        @DecimalMin(value = "0.01", message = "Giá bán phải lớn hơn 0")
        BigDecimal giaCoBan,

        @DecimalMin(value = "0.01", message = "Giá niêm yết phải lớn hơn 0")
        BigDecimal giaNiemYet,

        @NotNull(message = "Vui lòng nhập số lượng tồn kho")
        @Min(value = 0, message = "Tồn kho không được nhỏ hơn 0")
        Integer tonKho,

        @Min(value = 0, message = "Trọng lượng không được nhỏ hơn 0")
        Integer trongLuongGram,

        Boolean choPhepCaNhanHoa,

        @Size(max = 255, message = "Đường dẫn ảnh không vượt quá 255 ký tự")
        String anhDaiDienUrl,

        @Size(max = 20, message = "Trạng thái không vượt quá 20 ký tự")
        String trangThai,

        @Valid
        List<@NotNull(message = "Vui lòng nhập bậc chiết khấu") QuantityDiscountDto> chietKhauSoLuong,

        @Size(max = 8, message = "Chỉ chọn tối đa 8 nhóm người nhận")
        List<@NotBlank(message = "Vui lòng chọn nhóm người nhận") String> doiTuongNhan) {
}
