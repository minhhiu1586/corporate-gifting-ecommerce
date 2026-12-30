package vn.quatangviet.backend.service.campaign;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;
import vn.quatangviet.backend.mapper.CampaignMapper;
import vn.quatangviet.backend.mapper.SlugGenerator;
import vn.quatangviet.backend.model.entity.ChienDichMua;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.campaign.ChienDichMuaRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

@DataJpaTest(showSql = false)
@ActiveProfiles("test")
class CampaignActivationTest {
    @Autowired
    private ChienDichMuaRepository campaigns;
    @Autowired
    private EntityManager entityManager;

    @Test
    void repeatedActivationKeepsOnlyTheSelectedCampaignActive() {
        var service = new AdminCampaignService(campaigns, mock(NguoiDungRepository.class),
                mock(SecurityAuditService.class), new CampaignMapper(), mock(SlugGenerator.class));
        Long first = createCampaign("tet");
        Long second = createCampaign("noel");

        for (Long id : new Long[]{first, first, second, second}) {
            assertThat(service.activateCampaign(id, 1L, "127.0.0.1").dangKichHoat()).isTrue();
            entityManager.flush();
            entityManager.clear();
            assertThat(campaigns.findAll()).filteredOn(ChienDichMua::getDangKichHoat)
                    .extracting(ChienDichMua::getMaChienDich).containsExactly(id);
            entityManager.clear();
        }
    }

    private Long createCampaign(String slug) {
        var campaign = new ChienDichMua();
        campaign.setTenChienDich(slug);
        campaign.setDuongDanSlug(slug);
        campaign.setDipLe(slug);
        campaign.setKhoaGiaoDien(slug);
        campaign.setNgayBatDau(LocalDate.now());
        campaign.setNgayKetThuc(LocalDate.now().plusDays(1));
        return campaigns.saveAndFlush(campaign).getMaChienDich();
    }
}
