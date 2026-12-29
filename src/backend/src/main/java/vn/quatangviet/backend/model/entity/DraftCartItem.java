package vn.quatangviet.backend.model.entity;

import java.math.BigDecimal;
import java.util.List;

public record DraftCartItem(Long maMucGioHang, int soLuong, BigDecimal donGia) {

    public static List<DraftCartItem> snapshot(List<MucGioHang> items) {
        return items.stream().map(item -> new DraftCartItem(item.getMaMucGioHang(),
                item.getSoLuong(), item.getHopQua().getGiaCoBan())).toList();
    }

    public DraftCartItem {
        donGia = donGia.stripTrailingZeros();
    }
}
