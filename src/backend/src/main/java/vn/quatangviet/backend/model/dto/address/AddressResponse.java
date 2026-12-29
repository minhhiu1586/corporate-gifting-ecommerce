package vn.quatangviet.backend.model.dto.address;

import java.math.BigDecimal;

public record AddressResponse(
        Long maDiaChi,
        String tenDiaChi,
        String tenNguoiNhan,
        String sdtNguoiNhan,
        String diaChiChiTiet,
        String maTinh,
        String tenTinh,
        String maPhuongXa,
        String tenPhuongXa,
        BigDecimal viDo,
        BigDecimal kinhDo,
        boolean macDinh) {
}
