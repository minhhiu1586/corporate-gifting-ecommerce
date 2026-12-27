package vn.quatangviet.backend.model.dto.catalog;

import java.math.BigDecimal;

public record ProductSummaryResponse(
        Long maHopQua,
        String maSku,
        String tenHopQua,
        String duongDanSlug,
        String moTaNgan,
        BigDecimal giaCoBan,
        BigDecimal giaNiemYet,
        Integer tonKho,
        Integer trongLuongGram,
        Boolean choPhepCaNhanHoa,
        String anhDaiDienUrl,
        String trangThai,
        Long maDanhMuc,
        String tenDanhMuc,
        String danhMucSlug,
        String dipLe) {
}
