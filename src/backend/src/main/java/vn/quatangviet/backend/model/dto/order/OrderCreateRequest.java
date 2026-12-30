package vn.quatangviet.backend.model.dto.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record OrderCreateRequest(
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
        String nguonUtm) {
}
