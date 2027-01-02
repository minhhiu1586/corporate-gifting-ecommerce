package vn.quatangviet.backend.model.dto.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record OrderCreateRequest(
        @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
        @NotEmpty(message = "Vui lòng nhập ít nhất một địa chỉ giao hàng")
        @Valid
        List<@NotNull(message = "Vui lòng bổ sung điểm giao hàng") OrderShipmentRequest> shipments,

        @Size(max = 30, message = "Mã giảm giá không vượt quá 30 ký tự")
        String maVoucher,

        Boolean xuatHoaDonVat,

        @Size(max = 150, message = "Tên công ty VAT không vượt quá 150 ký tự")
        String tenCongTyVat,

        @Size(max = 20, message = "Mã số thuế VAT không vượt quá 20 ký tự")
        String maSoThueVat,

        @Size(max = 80, message = "Nguồn UTM không vượt quá 80 ký tự")
        String nguonUtm,

        @Schema(description = "Tổng tiền khách xác nhận, gồm phí giao hàng và mọi khoản giảm", example = "253625")
        @NotNull(message = "Vui lòng xác nhận tổng tiền đơn hàng")
        @DecimalMin(value = "0", message = "Tổng tiền không được âm")
        @Digits(integer = 10, fraction = 2, message = "Vui lòng kiểm tra lại tổng tiền")
        BigDecimal tongThanhToanDaXem,

        @jakarta.validation.constraints.Email(message = "Địa chỉ email không hợp lệ")
        @Size(max = 254, message = "Email tối đa 254 ký tự")
        String emailHoaDon) {
    public OrderCreateRequest(List<OrderShipmentRequest> shipments, String maVoucher, Boolean xuatHoaDonVat, String tenCongTyVat, String maSoThueVat, String nguonUtm, BigDecimal tongThanhToanDaXem) {
        this(shipments, maVoucher, xuatHoaDonVat, tenCongTyVat, maSoThueVat, nguonUtm, tongThanhToanDaXem, null);
    }
}
