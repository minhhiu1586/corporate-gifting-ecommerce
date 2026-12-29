package vn.quatangviet.backend.service.campaign;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.CampaignMapper;
import vn.quatangviet.backend.mapper.CatalogMapper;
import vn.quatangviet.backend.model.dto.campaign.ActiveCampaignResponse;
import vn.quatangviet.backend.model.dto.campaign.CampaignDetailResponse;
import vn.quatangviet.backend.model.dto.campaign.CampaignVoucherSummary;
import vn.quatangviet.backend.model.dto.catalog.ProductSummaryResponse;
import vn.quatangviet.backend.model.entity.ChienDichMua;
import vn.quatangviet.backend.repository.campaign.ChienDichMuaRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class CampaignService {

    private final ChienDichMuaRepository campaigns;
    private final HopQuaRepository products;
    private final MaGiamGiaRepository vouchers;
    private final CampaignMapper campaignMapper;
    private final CatalogMapper catalogMapper;

    public CampaignService(
            ChienDichMuaRepository campaigns,
            HopQuaRepository products,
            MaGiamGiaRepository vouchers,
            CampaignMapper campaignMapper,
            CatalogMapper catalogMapper) {
        this.campaigns = campaigns;
        this.products = products;
        this.vouchers = vouchers;
        this.campaignMapper = campaignMapper;
        this.catalogMapper = catalogMapper;
    }

    @Transactional(readOnly = true)
    public ActiveCampaignResponse getActiveCampaign() {
        LocalDate today = LocalDate.now();
        return campaigns.findFirstByDangKichHoatTrueOrderByMaChienDichDesc()
                .filter(campaign -> !isExpired(campaign, today))
                .map(campaignMapper::toActiveCampaign)
                .orElseGet(campaignMapper::defaultActiveCampaign);
    }

    private boolean isExpired(ChienDichMua campaign, LocalDate today) {
        return campaign.getNgayKetThuc() != null && today.isAfter(campaign.getNgayKetThuc());
    }

    @Transactional(readOnly = true)
    public CampaignDetailResponse getCampaignBySlug(String slug) {
        ChienDichMua campaign = campaigns.findByDuongDanSlugIgnoreCase(slug)
                .orElseThrow(() -> new AppException(ErrorCode.CAMPAIGN_NOT_FOUND));

        List<ProductSummaryResponse> campaignProducts = products
                .findByTrangThaiAndDanhMuc_DipLeIgnoreCaseOrderByNgayTaoDesc("ACTIVE", campaign.getDipLe())
                .stream()
                .map(catalogMapper::toProductSummary)
                .toList();

        List<CampaignVoucherSummary> campaignVouchers = vouchers
                .findAvailableForCampaign(campaign.getMaChienDich(), LocalDateTime.now())
                .stream()
                .map(campaignMapper::toVoucherSummary)
                .toList();

        return new CampaignDetailResponse(
                campaignMapper.toActiveCampaign(campaign),
                campaignProducts,
                campaignVouchers
        );
    }
}
