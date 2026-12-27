package vn.quatangviet.backend.model.dto.marketing;

import java.math.BigDecimal;

public record VoucherValidateResponse(
        boolean hopLe,
        BigDecimal soTienGiam,
        String thongBao) {
}
