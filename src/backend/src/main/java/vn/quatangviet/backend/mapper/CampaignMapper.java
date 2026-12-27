package vn.quatangviet.backend.mapper;

import org.springframework.stereotype.Component;
import vn.quatangviet.backend.model.dto.campaign.ActiveCampaignResponse;
import vn.quatangviet.backend.model.dto.campaign.AdminCampaignResponse;
import vn.quatangviet.backend.model.dto.campaign.CampaignActivationResponse;
import vn.quatangviet.backend.model.dto.campaign.CampaignVoucherSummary;
import vn.quatangviet.backend.model.entity.ChienDichMua;
import vn.quatangviet.backend.model.entity.MaGiamGia;

@Component
public class CampaignMapper {

    public ActiveCampaignResponse toActiveCampaign(ChienDichMua campaign) {
        String primaryBanner = campaign.getBannerDesktopUrl() != null && !campaign.getBannerDesktopUrl().isBlank()
                ? campaign.getBannerDesktopUrl()
                : campaign.getBannerMobileUrl();
        return new ActiveCampaignResponse(
                campaign.getMaChienDich(),
                campaign.getTenChienDich(),
                campaign.getDuongDanSlug(),
                campaign.getDipLe(),
                campaign.getKhoaGiaoDien(),
                campaign.getHieuUngDong(),
                campaign.getMauChuDao(),
                primaryBanner,
                campaign.getBannerDesktopUrl(),
                campaign.getBannerMobileUrl(),
                campaign.getNgayBatDau(),
                campaign.getNgayKetThuc()
        );
    }

    public ActiveCampaignResponse defaultActiveCampaign() {
        return new ActiveCampaignResponse(
                null,
                "Quà Tặng Doanh Nghiệp Chuẩn Gu",
                "doanh-nghiep",
                "Tiêu chuẩn B2B",
                "default",
                "none",
                "#1E293B",
                null,
                null,
                null,
                null,
                null
        );
    }

    public CampaignVoucherSummary toVoucherSummary(MaGiamGia voucher) {
        return new CampaignVoucherSummary(
                voucher.getMaVoucher(),
                voucher.getMaCode(),
                voucher.getMoTa(),
                voucher.getLoaiGiam(),
                voucher.getGiaTriGiam(),
                voucher.getGiamToiDa(),
                voucher.getDonToiThieu(),
                voucher.getNgayBatDau(),
                voucher.getNgayHetHan()
        );
    }

    public AdminCampaignResponse toAdminCampaignResponse(ChienDichMua campaign) {
        return new AdminCampaignResponse(
                campaign.getMaChienDich(),
                campaign.getTenChienDich(),
                campaign.getDuongDanSlug(),
                campaign.getDangKichHoat()
        );
    }

    public CampaignActivationResponse toActivationResponse(ChienDichMua campaign) {
        return new CampaignActivationResponse(
                campaign.getMaChienDich(),
                campaign.getDuongDanSlug(),
                campaign.getDangKichHoat()
        );
    }
}
