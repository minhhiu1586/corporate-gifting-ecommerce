package vn.quatangviet.backend.model.dto.design;

import com.fasterxml.jackson.databind.JsonNode;

import java.math.BigDecimal;

public record CardTemplateResponse(
        Long maMauThiep,
        String tenMauThiep,
        String dipLe,
        Boolean goiPremium,
        BigDecimal phuPhiPremium,
        JsonNode duLieuCanvasMau,
        String anhXemTruocUrl,
        String fontMacDinh) {
}
