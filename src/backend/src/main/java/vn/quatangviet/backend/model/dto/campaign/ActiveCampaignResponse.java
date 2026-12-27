package vn.quatangviet.backend.model.dto.campaign;

import java.time.LocalDate;

public record ActiveCampaignResponse(
        Long maChienDich,
        String tenChienDich,
        String duongDanSlug,
        String dipLe,
        String khoaGiaoDien,
        String hieuUngDong,
        String mauChuDao,
        String bannerUrl,
        String bannerDesktopUrl,
        String bannerMobileUrl,
        LocalDate ngayBatDau,
        LocalDate ngayKetThuc) {
}
