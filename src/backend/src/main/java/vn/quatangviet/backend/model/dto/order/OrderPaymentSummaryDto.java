package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record OrderPaymentSummaryDto(
        String congThanhToan,
        String maGiaoDich,
        BigDecimal soTien,
        String trangThai,
        String maXacThucPdf,
        LocalDateTime thoiDiemThanhToan) {
}
