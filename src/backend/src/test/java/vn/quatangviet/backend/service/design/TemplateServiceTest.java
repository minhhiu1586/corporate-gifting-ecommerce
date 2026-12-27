package vn.quatangviet.backend.service.design;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.mapper.DesignMapper;
import vn.quatangviet.backend.model.dto.design.CardTemplateResponse;
import vn.quatangviet.backend.model.entity.MauThiep;
import vn.quatangviet.backend.repository.design.MauThiepRepository;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TemplateServiceTest {

    @Mock
    private MauThiepRepository templates;

    private TemplateService templateService;

    @BeforeEach
    void setUp() {
        templateService = new TemplateService(templates, new DesignMapper(new ObjectMapper()));
    }

    @Test
    void listTemplates_noFilter_returnsAllActive() {
        MauThiep card = createTemplate(1L, "Thiệp Tết Hoàng Kim", "TET", true, new BigDecimal("25000"));
        when(templates.findByTrangThaiTrueOrderByMaMauThiepAsc()).thenReturn(List.of(card));

        List<CardTemplateResponse> result = templateService.listTemplates(null, null);

        assertEquals(1, result.size());
        assertEquals("Thiệp Tết Hoàng Kim", result.get(0).tenMauThiep());
        verify(templates).findByTrangThaiTrueOrderByMaMauThiepAsc();
    }

    @Test
    void listTemplates_withDipLeAndPremium_filtersBoth() {
        MauThiep card = createTemplate(2L, "Thiệp Noel Ép Kim", "NOEL", true, new BigDecimal("30000"));
        when(templates.findByTrangThaiTrueAndDipLeIgnoreCaseAndGoiPremiumOrderByMaMauThiepAsc("NOEL", true))
                .thenReturn(List.of(card));

        List<CardTemplateResponse> result = templateService.listTemplates(" NOEL ", true);

        assertEquals(1, result.size());
        assertEquals(new BigDecimal("30000"), result.get(0).phuPhiPremium());
    }

    private MauThiep createTemplate(Long id, String name, String dipLe, boolean premium, BigDecimal fee) {
        MauThiep t = new MauThiep();
        t.setMaMauThiep(id);
        t.setTenMauThiep(name);
        t.setDipLe(dipLe);
        t.setGoiPremium(premium);
        t.setPhuPhiPremium(fee);
        t.setDuLieuCanvasMau("{\"objects\":[]}");
        t.setTrangThai(true);
        return t;
    }
}
