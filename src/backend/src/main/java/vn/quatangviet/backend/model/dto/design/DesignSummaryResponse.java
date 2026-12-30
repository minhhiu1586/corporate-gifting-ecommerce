package vn.quatangviet.backend.model.dto.design;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record DesignSummaryResponse(
        Long maThietKe,
        Long maHopQua,
        String tenHopQua,
        Long maMauThiep,
        String tenThietKe,
        String anhXemTruocUrl,
        Boolean dungGoiPremium,
        BigDecimal phuPhiPremium,
        LocalDateTime ngayCapNhat) {
}
