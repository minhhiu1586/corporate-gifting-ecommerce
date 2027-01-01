package vn.quatangviet.backend.service.campaign;


import vn.quatangviet.backend.service.auth.SecurityAuditService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.CampaignMapper;
import vn.quatangviet.backend.mapper.SlugGenerator;
import vn.quatangviet.backend.model.dto.campaign.AdminCampaignCreateRequest;
import vn.quatangviet.backend.model.dto.campaign.AdminCampaignResponse;
import vn.quatangviet.backend.model.dto.campaign.CampaignActivationResponse;
import vn.quatangviet.backend.model.entity.ChienDichMua;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.campaign.ChienDichMuaRepository;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminCampaignServiceTest {

    @Mock
    private ChienDichMuaRepository campaigns;

    @Mock
    private NguoiDungRepository users;

    @Mock
    private SecurityAuditService auditService;

    private AdminCampaignService adminCampaignService;

    @BeforeEach
    void setUp() {
        adminCampaignService = new AdminCampaignService(
                campaigns,
                users,
                auditService,
                new CampaignMapper(),
                new SlugGenerator()
        );
    }

    @Test
    void createCampaign_invalidDateRange_throwsBadRequest() {
        AdminCampaignCreateRequest request = new AdminCampaignCreateRequest(
                "Tết 2027", null, "TET", "tet", "blossom", "#991B1B",
                null, null,
                LocalDate.of(2027, 2, 10),
                LocalDate.of(2027, 1, 10)
        );

        AppException ex = assertThrows(AppException.class,
                () -> adminCampaignService.createCampaign(request, 1L, "127.0.0.1"));
        assertEquals(ErrorCode.INVALID_DATE_RANGE, ex.getErrorCode());
        assertEquals(ex.getMessage(), ex.getFields().get("ngayKetThuc"));
    }

    @Test
    void createCampaign_valid_generatesSlugAndRecordsAudit() {
        when(campaigns.existsByDuongDanSlugIgnoreCase("tet-doan-vien-2027")).thenReturn(false);
        when(campaigns.save(any(ChienDichMua.class))).thenAnswer(inv -> {
            ChienDichMua cd = inv.getArgument(0);
            cd.setMaChienDich(7L);
            return cd;
        });
        NguoiDung admin = new NguoiDung();
        admin.setMaNguoiDung(1L);
        when(users.findById(1L)).thenReturn(Optional.of(admin));

        AdminCampaignCreateRequest request = new AdminCampaignCreateRequest(
                "Tết Đoàn Viên 2027", null, "TET", "tet", "blossom", "#991B1B",
                null, null,
                LocalDate.of(2027, 1, 1),
                LocalDate.of(2027, 2, 15)
        );

        AdminCampaignResponse response = adminCampaignService.createCampaign(request, 1L, "127.0.0.1");

        assertEquals(7L, response.maChienDich());
        assertEquals("tet-doan-vien-2027", response.duongDanSlug());
        assertFalse(response.dangKichHoat());
        verify(auditService).recordEvent(
                eq(admin), eq("ADMIN_ACTION"), eq("LOW"),
                eq("/api/v1/admin/campaigns"), eq("127.0.0.1"), contains("tet-doan-vien-2027"));
    }

    @Test
    void activateCampaign_deactivatesOthersActivatesTargetAndLogsAudit() {
        ChienDichMua target = new ChienDichMua();
        target.setMaChienDich(3L);
        target.setDuongDanSlug("noel-2026");
        target.setDangKichHoat(false);

        ChienDichMua previous = new ChienDichMua();
        previous.setMaChienDich(2L);
        previous.setDangKichHoat(true);
        when(campaigns.findAllForActivation()).thenReturn(List.of(previous, target));
        when(users.findById(1L)).thenReturn(Optional.empty());

        CampaignActivationResponse response = adminCampaignService.activateCampaign(3L, 1L, "127.0.0.1");

        assertTrue(response.dangKichHoat());
        assertEquals("noel-2026", response.duongDanSlug());
        assertFalse(previous.getDangKichHoat());
        verify(auditService).recordEvent(
                eq(null), eq("ADMIN_ACTION"), eq("MEDIUM"),
                eq("/api/v1/admin/campaigns/3/activate"), eq("127.0.0.1"), contains("noel-2026"));
    }

    @Test
    void expiredCampaignCannotReplaceActiveCampaign() {
        ChienDichMua current = new ChienDichMua();
        current.setMaChienDich(1L);
        current.setDangKichHoat(true);
        ChienDichMua expired = new ChienDichMua();
        expired.setMaChienDich(2L);
        expired.setNgayKetThuc(LocalDate.now().minusDays(1));
        expired.setDangKichHoat(false);
        when(campaigns.findAllForActivation()).thenReturn(List.of(current, expired));
        AppException ex = assertThrows(AppException.class,
                () -> adminCampaignService.activateCampaign(2L, 1L, "127.0.0.1"));
        assertEquals(ErrorCode.INVALID_DATE_RANGE, ex.getErrorCode());
        assertTrue(current.getDangKichHoat());
        assertFalse(expired.getDangKichHoat());
    }

    @Test
    void activateCampaign_missing_throwsNotFound() {
        when(campaigns.findAllForActivation()).thenReturn(List.of());

        AppException ex = assertThrows(AppException.class,
                () -> adminCampaignService.activateCampaign(999L, 1L, "127.0.0.1"));
        assertEquals(ErrorCode.CAMPAIGN_NOT_FOUND, ex.getErrorCode());
    }
}
