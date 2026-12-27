package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;

public record OrderShipmentDetailDto(
        Long maDiemGiao,
        String tenNguoiNhan,
        String sdtNguoiNhan,
        String diaChiChiTiet,
        String phuongXa,
        String quanHuyen,
        String tinhThanh,
        BigDecimal khoangCachKm,
        Integer soHopGiao,
        BigDecimal phiVanChuyen,
        String maVanDon,
        String trangThaiGiao) {
}
