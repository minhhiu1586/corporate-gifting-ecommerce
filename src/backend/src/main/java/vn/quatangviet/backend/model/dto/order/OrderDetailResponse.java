package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderDetailResponse(
        Long maDonHang,
        String soDonHang,
        String trangThai,
        BigDecimal tamTinh,
        BigDecimal giamTheoSoLuong,
        BigDecimal giamVoucher,
        BigDecimal tongPhuPhiPremium,
        Boolean mienPhiPremium,
        BigDecimal tongPhiShip,
        BigDecimal tongThanhToan,
        Boolean xuatHoaDonVat,
        String tenCongTyVat,
        String maSoThueVat,
        String lyDoHuy,
        LocalDateTime ngayTao,
        boolean choPhepTuHuy,
        List<OrderItemDetailDto> items,
        List<OrderShipmentDetailDto> shipments,
        OrderPaymentSummaryDto thanhToan) {
}
