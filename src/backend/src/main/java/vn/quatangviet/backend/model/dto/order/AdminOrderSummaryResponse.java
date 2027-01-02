package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdminOrderSummaryResponse(
        Long maDonHang,
        String soDonHang,
        String khachHang,
        String emailKhachHang,
        BigDecimal tongThanhToan,
        String trangThai,
        LocalDateTime ngayTao,
        String lyDoHuy,
        boolean huyTuDong) {

    public AdminOrderSummaryResponse(
            Long maDonHang,
            String soDonHang,
            String khachHang,
            String emailKhachHang,
            BigDecimal tongThanhToan,
            String trangThai,
            LocalDateTime ngayTao) {
        this(maDonHang, soDonHang, khachHang, emailKhachHang, tongThanhToan, trangThai, ngayTao, null, false);
    }
}
