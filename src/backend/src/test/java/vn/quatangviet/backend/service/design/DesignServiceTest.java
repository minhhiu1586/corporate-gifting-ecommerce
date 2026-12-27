package vn.quatangviet.backend.service.design;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.design.DesignCreateRequest;
import vn.quatangviet.backend.model.dto.design.DesignCreateResponse;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.model.entity.MauThiep;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.design.MauThiepRepository;
import vn.quatangviet.backend.repository.design.ThietKeCaNhanRepository;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DesignServiceTest {

    @Mock
    private ThietKeCaNhanRepository designs;

    @Mock
    private MaQrLoiChucRepository qrCodes;

    @Mock
    private HopQuaRepository products;

    @Mock
    private MauThiepRepository templates;

    @Mock
    private NguoiDungRepository users;

    private ObjectMapper objectMapper;
    private DesignService designService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        designService = new DesignService(
                designs,
                qrCodes,
                products,
                templates,
                users,
                new QrCodeGenerator(),
                new HtmlSanitizer(),
                objectMapper,
                "http://localhost:3000"
        );
    }

    @Test
    void createDesign_validRequest_sanitizesGreetingAndGeneratesQr() {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(1L);

        HopQua product = new HopQua();
        product.setMaHopQua(2L);
        product.setTrangThai("ACTIVE");
        product.setChoPhepCaNhanHoa(true);

        MauThiep template = new MauThiep();
        template.setMaMauThiep(3L);
        template.setGoiPremium(true);
        template.setPhuPhiPremium(new BigDecimal("25000"));
        template.setTrangThai(true);

        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(products.findById(2L)).thenReturn(Optional.of(product));
        when(templates.findById(3L)).thenReturn(Optional.of(template));
        when(designs.save(any(ThietKeCaNhan.class))).thenAnswer(inv -> {
            ThietKeCaNhan d = inv.getArgument(0);
            d.setMaThietKe(10L);
            return d;
        });
        when(qrCodes.existsByMaDuyNhatIgnoreCase(anyString())).thenReturn(false);
        when(qrCodes.save(any(MaQrLoiChuc.class))).thenAnswer(inv -> inv.getArgument(0));

        ObjectNode canvas = objectMapper.createObjectNode().put("version", "6.0");
        DesignCreateRequest request = new DesignCreateRequest(
                2L, 3L, "Thiệp Tết Công Ty", canvas,
                null, null, null, true,
                "Công ty ABC", "Anh Nam",
                "<script>alert(1)</script>Chúc mừng năm mới!",
                null, null
        );

        DesignCreateResponse response = designService.createDesign(request, 1L);

        assertEquals(10L, response.maThietKe());
        assertEquals(new BigDecimal("25000"), response.phuPhiPremium());
        assertTrue(response.maQrDuyNhat().startsWith("QTV-"));
        assertTrue(response.urlQr().startsWith("http://localhost:3000/greeting/QTV-"));
        assertTrue(response.qrImageBase64().startsWith("data:image/png;base64,"));

        ArgumentCaptor<MaQrLoiChuc> qrCaptor = ArgumentCaptor.forClass(MaQrLoiChuc.class);
        verify(qrCodes).save(qrCaptor.capture());
        assertEquals("Chúc mừng năm mới!", qrCaptor.getValue().getLoiChuc());
        assertFalse(qrCaptor.getValue().getDaKichHoat());
    }

    @Test
    void createDesign_nonCustomizableProduct_throwsBadRequest() {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(1L);

        HopQua product = new HopQua();
        product.setMaHopQua(2L);
        product.setTrangThai("ACTIVE");
        product.setChoPhepCaNhanHoa(false);

        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(products.findById(2L)).thenReturn(Optional.of(product));

        ObjectNode canvas = objectMapper.createObjectNode().put("version", "6.0");
        DesignCreateRequest request = new DesignCreateRequest(
                2L, 3L, null, canvas, null, null, null, false, null, null, null, null, null);

        AppException ex = assertThrows(AppException.class, () -> designService.createDesign(request, 1L));
        assertEquals(ErrorCode.PRODUCT_NOT_CUSTOMIZABLE, ex.getErrorCode());
    }
}
