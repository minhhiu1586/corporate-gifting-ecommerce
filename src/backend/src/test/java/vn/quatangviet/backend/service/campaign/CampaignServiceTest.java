package vn.quatangviet.backend.service.campaign;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.CampaignMapper;
import vn.quatangviet.backend.mapper.CatalogMapper;
import vn.quatangviet.backend.model.dto.campaign.ActiveCampaignResponse;
import vn.quatangviet.backend.model.dto.campaign.CampaignDetailResponse;
import vn.quatangviet.backend.model.entity.ChienDichMua;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.repository.campaign.ChienDichMuaRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CampaignServiceTest {

    @Mock
    private ChienDichMuaRepository campaigns;

    @Mock
    private HopQuaRepository products;

    @Mock
    private MaGiamGiaRepository vouchers;

    private CampaignService campaignService;

    @BeforeEach
    void setUp() {
        campaignService = new CampaignService(
                campaigns,
                products,
                vouchers,
                new CampaignMapper(),
                new CatalogMapper(new ObjectMapper())
        );
    }

    @Test
    void getActiveCampaign_whenNoneActive_returnsDefaultTheme() {
        when(campaigns.findFirstByDangKichHoatTrueOrderByMaChienDichDesc())
                .thenReturn(Optional.empty());

        ActiveCampaignResponse response = campaignService.getActiveCampaign();

        assertEquals("default", response.khoaGiaoDien());
        assertEquals("none", response.hieuUngDong());
        assertEquals("#1E293B", response.mauChuDao());
    }

    @Test
    void getActiveCampaign_whenActiveExists_returnsActiveConfig() {
        ChienDichMua tet = createCampaign(1L, "Tết Đoàn Viên 2027", "tet-2027", "TET", "tet", "blossom");
        tet.setBannerDesktopUrl("https://cdn.example.com/tet-banner.jpg");
        when(campaigns.findFirstByDangKichHoatTrueOrderByMaChienDichDesc())
                .thenReturn(Optional.of(tet));

        ActiveCampaignResponse response = campaignService.getActiveCampaign();

        assertEquals("tet", response.khoaGiaoDien());
        assertEquals("blossom", response.hieuUngDong());
        assertEquals("https://cdn.example.com/tet-banner.jpg", response.bannerUrl());
    }

    @Test
    void getActiveCampaign_whenActiveCampaignExpired_fallsBackToDefaultTheme() {
        ChienDichMua expired = createCampaign(2L, "Trung Thu Cũ", "trung-thu-cu", "TRUNG_THU", "midautumn", "lantern");
        expired.setNgayBatDau(LocalDate.now().minusDays(30));
        expired.setNgayKetThuc(LocalDate.now().minusDays(1));
        when(campaigns.findFirstByDangKichHoatTrueOrderByMaChienDichDesc())
                .thenReturn(Optional.of(expired));

        ActiveCampaignResponse response = campaignService.getActiveCampaign();

        assertEquals("default", response.khoaGiaoDien());
        assertEquals("none", response.hieuUngDong());
    }

    @Test
    void getCampaignBySlug_found_returnsProductsAndActiveVouchers() {
        ChienDichMua tet = createCampaign(1L, "Tết Đoàn Viên 2027", "tet-2027", "TET", "tet", "blossom");
        DanhMuc category = new DanhMuc();
        category.setMaDanhMuc(1L);
        category.setTenDanhMuc("Quà Tết");
        category.setDuongDanSlug("qua-tet");
        category.setDipLe("TET");

        HopQua gift = new HopQua();
        gift.setMaHopQua(5L);
        gift.setDanhMuc(category);
        gift.setMaSku("HQ-TET-05");
        gift.setTenHopQua("Hộp Quà Lộc Xuân");
        gift.setDuongDanSlug("hop-qua-loc-xuan");
        gift.setGiaCoBan(new BigDecimal("850000"));
        gift.setTonKho(50);
        gift.setTrangThai("ACTIVE");

        MaGiamGia voucher = new MaGiamGia();
        voucher.setMaVoucher(3L);
        voucher.setMaCode("TET2027");
        voucher.setLoaiGiam("PERCENT");
        voucher.setGiaTriGiam(new BigDecimal("10.00"));
        voucher.setNgayBatDau(LocalDateTime.now().minusDays(1));
        voucher.setNgayHetHan(LocalDateTime.now().plusDays(15));

        when(campaigns.findByDuongDanSlugIgnoreCase("tet-2027")).thenReturn(Optional.of(tet));
        when(products.findByTrangThaiAndDanhMuc_DipLeIgnoreCaseOrderByNgayTaoDesc("ACTIVE", "TET"))
                .thenReturn(List.of(gift));
        when(vouchers.findAvailableForCampaign(eq(1L), any(LocalDateTime.class)))
                .thenReturn(List.of(voucher));

        CampaignDetailResponse detail = campaignService.getCampaignBySlug("tet-2027");

        assertEquals("tet-2027", detail.chiTietChienDich().duongDanSlug());
        assertEquals(1, detail.danhSachHopQua().size());
        assertEquals(1, detail.danhSachVoucher().size());
        assertEquals("TET2027", detail.danhSachVoucher().get(0).maCode());
    }

    @Test
    void getCampaignBySlug_missing_throwsNotFound() {
        when(campaigns.findByDuongDanSlugIgnoreCase("unknown")).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class,
                () -> campaignService.getCampaignBySlug("unknown"));
        assertEquals(ErrorCode.CAMPAIGN_NOT_FOUND, ex.getErrorCode());
    }

    private ChienDichMua createCampaign(
            Long id, String name, String slug, String dipLe, String theme, String effect) {
        ChienDichMua campaign = new ChienDichMua();
        campaign.setMaChienDich(id);
        campaign.setTenChienDich(name);
        campaign.setDuongDanSlug(slug);
        campaign.setDipLe(dipLe);
        campaign.setKhoaGiaoDien(theme);
        campaign.setHieuUngDong(effect);
        campaign.setMauChuDao("#991B1B");
        campaign.setNgayBatDau(LocalDate.of(2027, 1, 1));
        campaign.setNgayKetThuc(LocalDate.of(2027, 2, 15));
        campaign.setDangKichHoat(true);
        return campaign;
    }
}
