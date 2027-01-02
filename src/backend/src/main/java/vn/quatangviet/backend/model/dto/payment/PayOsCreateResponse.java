package vn.quatangviet.backend.model.dto.payment;

import java.math.BigDecimal;

public record PayOsCreateResponse(
        String checkoutUrl,
        String qrCode,
        String maGiaoDich,
        BigDecimal soTien,
        String tenChuTaiKhoan) {

    public PayOsCreateResponse(String checkoutUrl, String qrCode, String maGiaoDich, BigDecimal soTien) {
        this(checkoutUrl, qrCode, maGiaoDich, soTien, null);
    }
}
