package vn.quatangviet.backend.model.dto.order;

import vn.quatangviet.backend.model.dto.design.GreetingQrDto;
import vn.quatangviet.backend.model.entity.ChiTietDon;

import java.math.BigDecimal;
import java.util.Map;

public record OrderItemDetailDto(
        Long maDongDon,
        Long maHopQua,
        Long maThietKe,
        String tenHopQuaLucDat,
        Integer soLuong,
        BigDecimal donGia,
        BigDecimal phanTramGiam,
        BigDecimal phuPhiPremium,
        BigDecimal thanhTien,
        GreetingQrDto qrLoiChuc) {

    public static OrderItemDetailDto from(ChiTietDon line, Map<Long, GreetingQrDto> images) {
        var design = line.getThietKeCaNhan();
        Long designId = design == null ? null : design.getMaThietKe();
        return new OrderItemDetailDto(
                line.getMaDongDon(), line.getHopQua().getMaHopQua(), designId,
                line.getTenHopQuaLucDat(), line.getSoLuong(), line.getDonGia(),
                line.getPhanTramGiam(), line.getPhuPhiPremium(), line.getThanhTien(),
                designId == null ? null : images.get(designId));
    }
}
