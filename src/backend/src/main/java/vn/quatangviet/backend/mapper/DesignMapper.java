package vn.quatangviet.backend.mapper;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;
import vn.quatangviet.backend.model.dto.design.CardTemplateResponse;
import vn.quatangviet.backend.model.dto.design.GreetingDetailResponse;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.model.entity.MauThiep;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.service.premium.PremiumPlan;

@Component
public class DesignMapper {

    private final ObjectMapper objectMapper;

    public DesignMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public CardTemplateResponse toTemplateResponse(MauThiep template) {
        return new CardTemplateResponse(
                template.getMaMauThiep(),
                template.getTenMauThiep(),
                template.getDipLe(),
                template.getGoiPremium(),
                PremiumPlan.designFee(Boolean.TRUE.equals(template.getGoiPremium())),
                parseJson(template.getDuLieuCanvasMau()),
                template.getAnhXemTruocUrl(),
                template.getFontMacDinh()
        );
    }

    public GreetingDetailResponse toGreetingDetail(MaQrLoiChuc qr) {
        ThietKeCaNhan design = qr.getThietKeCaNhan();
        String cardImage = design != null ? design.getAnhXemTruocUrl() : null;
        return new GreetingDetailResponse(
                qr.getMaDuyNhat(),
                qr.getTenNguoiGui(),
                qr.getTenNguoiNhan(),
                qr.getLoiChuc(),
                qr.getDuongDanVideo(),
                qr.getNhacNenUrl(),
                cardImage,
                qr.getDaKichHoat()
        );
    }

    private JsonNode parseJson(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readTree(rawJson);
        } catch (JsonProcessingException ex) {
            return objectMapper.getNodeFactory().textNode(rawJson);
        }
    }
}
