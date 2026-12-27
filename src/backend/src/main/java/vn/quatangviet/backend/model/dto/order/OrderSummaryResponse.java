package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record OrderSummaryResponse(
        Long maDonHang,
        String soDonHang,
        BigDecimal tongThanhToan,
        String trangThai,
        LocalDateTime ngayTao) {
}
