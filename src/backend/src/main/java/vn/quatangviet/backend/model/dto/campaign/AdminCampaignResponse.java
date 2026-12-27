package vn.quatangviet.backend.model.dto.campaign;

public record AdminCampaignResponse(
        Long maChienDich,
        String tenChienDich,
        String duongDanSlug,
        Boolean dangKichHoat) {
}
