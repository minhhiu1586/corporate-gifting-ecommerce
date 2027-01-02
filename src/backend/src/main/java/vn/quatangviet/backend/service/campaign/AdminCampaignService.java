package vn.quatangviet.backend.service.campaign;


import vn.quatangviet.backend.service.auth.SecurityAuditService;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.CampaignMapper;
import vn.quatangviet.backend.mapper.SlugGenerator;
import vn.quatangviet.backend.model.dto.campaign.ActiveCampaignResponse;
import vn.quatangviet.backend.model.dto.campaign.AdminCampaignCreateRequest;
import vn.quatangviet.backend.model.dto.campaign.AdminCampaignResponse;
import vn.quatangviet.backend.model.dto.campaign.CampaignActivationResponse;
import vn.quatangviet.backend.model.entity.ChienDichMua;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.campaign.ChienDichMuaRepository;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

import java.time.LocalDate;
import java.util.List;

@Service
public class AdminCampaignService {

    private final ChienDichMuaRepository campaigns;
    private final NguoiDungRepository users;
    private final SecurityAuditService auditService;
    private final CampaignMapper mapper;
    private final SlugGenerator slugGenerator;

    public AdminCampaignService(
            ChienDichMuaRepository campaigns,
            NguoiDungRepository users,
            SecurityAuditService auditService,
            CampaignMapper mapper,
            SlugGenerator slugGenerator) {
        this.campaigns = campaigns;
        this.users = users;
        this.auditService = auditService;
        this.mapper = mapper;
        this.slugGenerator = slugGenerator;
    }

    @Transactional(readOnly = true)
    public List<ActiveCampaignResponse> listCampaigns() {
        return campaigns.findAll(Sort.by(Sort.Direction.DESC, "maChienDich"))
                .stream()
                .map(mapper::toActiveCampaign)
                .toList();
    }

    @Transactional
    public AdminCampaignResponse createCampaign(
            AdminCampaignCreateRequest request,
            Long adminId,
            String clientIp) {
        if (request.ngayKetThuc().isBefore(request.ngayBatDau())) {
            throw AppException.forField(ErrorCode.INVALID_DATE_RANGE, "ngayKetThuc",
                    "Ngày kết thúc không được trước ngày bắt đầu");
        }

        String rawSlug = (request.duongDanSlug() != null && !request.duongDanSlug().isBlank())
                ? request.duongDanSlug()
                : request.tenChienDich();
        String slug = slugGenerator.toSlug(rawSlug);
        if (slug.isBlank()) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "duongDanSlug",
                    "Đường dẫn cần có chữ hoặc số");
        }
        if (campaigns.existsByDuongDanSlugIgnoreCase(slug)) {
            throw AppException.forField(ErrorCode.DUPLICATE_SLUG, "duongDanSlug");
        }

        ChienDichMua campaign = new ChienDichMua();
        campaign.setTenChienDich(request.tenChienDich().trim());
        campaign.setDuongDanSlug(slug);
        campaign.setDipLe(request.dipLe().trim());
        campaign.setKhoaGiaoDien(request.khoaGiaoDien().trim());
        campaign.setHieuUngDong(request.hieuUngDong() != null && !request.hieuUngDong().isBlank()
                ? request.hieuUngDong().trim()
                : "none");
        campaign.setMauChuDao(trimToNull(request.mauChuDao()));
        campaign.setBannerDesktopUrl(trimToNull(request.bannerDesktopUrl()));
        campaign.setBannerMobileUrl(trimToNull(request.bannerMobileUrl()));
        campaign.setNgayBatDau(request.ngayBatDau());
        campaign.setNgayKetThuc(request.ngayKetThuc());
        campaign.setDangKichHoat(false);

        ChienDichMua saved = campaigns.save(campaign);
        recordAdminAction(
                adminId,
                "LOW",
                "/api/v1/admin/campaigns",
                clientIp,
                "Tạo chiến dịch " + saved.getDuongDanSlug() + " (ID=" + saved.getMaChienDich() + ")"
        );
        return mapper.toAdminCampaignResponse(saved);
    }

    @Transactional
    public CampaignActivationResponse activateCampaign(Long campaignId, Long adminId, String clientIp) {
        List<ChienDichMua> lockedCampaigns = campaigns.findAllForActivation();
        ChienDichMua selected = lockedCampaigns.stream()
                .filter(campaign -> campaign.getMaChienDich().equals(campaignId))
                .findFirst()
                .orElseThrow(() -> new AppException(ErrorCode.CAMPAIGN_NOT_FOUND));

        if (selected.getNgayKetThuc() != null && selected.getNgayKetThuc().isBefore(LocalDate.now())) {
            throw new AppException(ErrorCode.INVALID_DATE_RANGE, "Chiến dịch này đã kết thúc.");
        }

        for (ChienDichMua campaign : lockedCampaigns) {
            campaign.setDangKichHoat(campaign.getMaChienDich().equals(campaignId));
        }

        recordAdminAction(
                adminId,
                "MEDIUM",
                "/api/v1/admin/campaigns/" + campaignId + "/activate",
                clientIp,
                "Kích hoạt chiến dịch " + selected.getDuongDanSlug() + " (ID=" + selected.getMaChienDich() + ")"
        );
        return mapper.toActivationResponse(selected);
    }

    private void recordAdminAction(Long adminId, String severity, String endpoint, String clientIp, String details) {
        NguoiDung admin = adminId != null ? users.findById(adminId).orElse(null) : null;
        auditService.recordEvent(admin, "ADMIN_ACTION", severity, endpoint, clientIp, details);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
