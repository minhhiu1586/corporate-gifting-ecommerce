package vn.quatangviet.backend.service.design;

import org.springframework.util.StringUtils;
import vn.quatangviet.backend.model.dto.design.DesignCreateRequest;
import vn.quatangviet.backend.model.entity.MauThiep;

import java.util.Locale;
import java.util.Set;

final class PremiumDesign {

    private static final Set<String> FONTS = Set.of(
            "playfair display", "cormorant garamond", "dancing script", "great vibes");

    private PremiumDesign() {}

    static boolean matches(DesignCreateRequest request, MauThiep template) {
        return Boolean.TRUE.equals(request.dungGoiPremium())
                || Boolean.TRUE.equals(template.getGoiPremium())
                || StringUtils.hasText(request.urlLogo()) || StringUtils.hasText(request.urlChuKy())
                || StringUtils.hasText(request.duongDanVideo()) || StringUtils.hasText(request.nhacNenUrl())
                || usesPremiumFont(request);
    }

    private static boolean usesPremiumFont(DesignCreateRequest request) {
        if (request.duLieuCanvas() == null) {
            return false;
        }
        for (String font : request.duLieuCanvas().findValuesAsText("fontFamily")) {
            if (FONTS.contains(font.strip().toLowerCase(Locale.ROOT))) {
                return true;
            }
        }
        return false;
    }
}
