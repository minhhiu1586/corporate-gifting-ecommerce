package vn.quatangviet.backend.model.dto.checkout;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CheckoutDraftData(
        @Valid
        @Size(max = 1000, message = "Bản nháp chứa tối đa 1.000 điểm giao")
        List<@NotNull(message = "Vui lòng kiểm tra lại điểm giao") DraftShipment> shipments,

        @Size(max = 30, message = "Mã giảm giá tối đa 30 ký tự")
        String maVoucher,

        Boolean xuatHoaDonVat,

        @Size(max = 150, message = "Tên công ty tối đa 150 ký tự")
        String tenCongTyVat,

        @Size(max = 20, message = "Mã số thuế tối đa 20 ký tự")
        String maSoThueVat,

        @Size(max = 254, message = "Email tối đa 254 ký tự")
        String emailHoaDon) {
    public CheckoutDraftData(List<DraftShipment> shipments, String maVoucher, Boolean xuatHoaDonVat, String tenCongTyVat, String maSoThueVat) {
        this(shipments, maVoucher, xuatHoaDonVat, tenCongTyVat, maSoThueVat, null);
    }

    public CheckoutDraftData {
        shipments = shipments == null ? List.of() : shipments;
    }
}
