package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;
import java.util.List;

public record CartResponse(
        List<CartItemDto> items,
        int tongSoLuong,
        BigDecimal tamTinh,
        BigDecimal giamTheoSoLuong,
        BigDecimal tongPhuPhiPremium,
        boolean mienPhiPremium,
        BigDecimal tongTamTinhThanhToan) {

    public BigDecimal merchandiseTotal() {
        return tamTinh.subtract(giamTheoSoLuong);
    }
}
