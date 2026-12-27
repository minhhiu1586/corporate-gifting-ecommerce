package vn.quatangviet.backend.model.dto.campaign;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CampaignVoucherSummary(
        Long maVoucher,
        String maCode,
        String moTa,
        String loaiGiam,
        BigDecimal giaTriGiam,
        BigDecimal giamToiDa,
        BigDecimal donToiThieu,
        LocalDateTime ngayBatDau,
        LocalDateTime ngayHetHan) {
}
