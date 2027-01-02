package vn.quatangviet.backend.model.dto.marketing;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AvailableVoucherResponse(
        String maCode,
        String moTa,
        String loaiGiam,
        BigDecimal giaTriGiam,
        BigDecimal giamToiDa,
        BigDecimal donToiThieu,
        LocalDateTime ngayHetHan,
        int soLuotConLai
) {
}
