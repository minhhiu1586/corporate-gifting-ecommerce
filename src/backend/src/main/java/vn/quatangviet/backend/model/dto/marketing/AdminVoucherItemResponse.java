package vn.quatangviet.backend.model.dto.marketing;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdminVoucherItemResponse(
        Long maVoucher,
        String maCode,
        String moTa,
        String loaiGiam,
        BigDecimal giaTriGiam,
        BigDecimal giamToiDa,
        BigDecimal donToiThieu,
        int soLuotDaDung,
        int soLuotToiDa,
        LocalDateTime ngayBatDau,
        LocalDateTime ngayHetHan,
        boolean trangThai,
        String tenChienDich
) {
}
