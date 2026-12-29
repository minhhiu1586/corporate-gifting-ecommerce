package vn.quatangviet.backend.model.dto.premium;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record PremiumStatus(
        boolean conHieuLuc,
        LocalDateTime hetHanLuc,
        BigDecimal giaGoi,
        int soNgay,
        BigDecimal phiMoiHop,
        int gioiHanYeuThich,
        List<Long> maThietKeYeuThich) {
}
