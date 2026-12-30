package vn.quatangviet.backend.service.design;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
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
import vn.quatangviet.backend.service.premium.PremiumService;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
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

    @Mock
    private PremiumService premium;

    private ObjectMapper objectMapper;
    private DesignService designService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        designService = new DesignService(
                designs,
                new GreetingQrService(qrCodes, new QrCodeGenerator(), "http://localhost:3000"),
                products,
                templates,
                users,
                new HtmlSanitizer(),
                objectMapper, premium
        );
    }

    private MauThiep preparePremiumTemplate() {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(1L);

        HopQua product = new HopQua();
        product.setDanhMuc(new vn.quatangviet.backend.model.entity.DanhMuc());
        product.setGiaCoBan(BigDecimal.TEN);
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
        return template;
    }

    private MauThiep prepareSave() {
        var template = preparePremiumTemplate();
        when(designs.save(any(ThietKeCaNhan.class))).thenAnswer(inv -> {
            ThietKeCaNhan d = inv.getArgument(0);
            d.setMaThietKe(10L);
            return d;
        });
        return template;
    }

    @ParameterizedTest
    @ValueSource(strings = {"Playfair Display", "Cormorant Garamond", "Dancing Script", "Great Vibes"})
    void premiumFontOnFreeTemplateKeepsBaseFeeAfterMembership(String font) {
        prepareSave().setGoiPremium(false);
        var canvas = objectMapper.createObjectNode();
        canvas.putArray("objects").addObject().put("fontFamily", font);
        var request = new DesignCreateRequest(2L, 3L, "Thiệp", canvas,
                null, null, null, false, null, null, null, null, null);
        when(premium.isActive(1L)).thenReturn(true);

        var response = designService.createDesign(request, 1L);

        assertEquals(BigDecimal.ZERO, response.phuPhiPremium());
        var saved = ArgumentCaptor.forClass(ThietKeCaNhan.class);
        verify(designs).save(saved.capture());
        assertTrue(saved.getValue().getDungGoiPremium());
        assertEquals(new BigDecimal("20000"), saved.getValue().getPhuPhiPremium());
    }

    private DesignCreateRequest request(String message, String video) {
        return new DesignCreateRequest(2L, 3L, "Thiệp Tết Công Ty", objectMapper.createObjectNode(),
                null, null, null, true, "Công ty ABC", "Anh Nam", message, video, null);
    }

    @Test
    void createDesign_validRequest_sanitizesGreetingAndGeneratesQr() {
        prepareSave();
        var request = request("<script>alert(1)</script>Chúc mừng năm mới!", null);

        DesignCreateResponse response = designService.createDesign(request, 1L);

        assertEquals(10L, response.maThietKe());
        assertEquals(new BigDecimal("20000"), response.phuPhiPremium());
        assertTrue(response.maQrDuyNhat().startsWith("QTV-"));
        assertTrue(response.urlQr().startsWith("http://localhost:3000/greeting/QTV-"));
        assertTrue(response.qrImageBase64().startsWith("data:image/png;base64,"));

        ArgumentCaptor<MaQrLoiChuc> qrCaptor = ArgumentCaptor.forClass(MaQrLoiChuc.class);
        verify(qrCodes).save(qrCaptor.capture());
        assertEquals("Chúc mừng năm mới!", qrCaptor.getValue().getLoiChuc());
        assertFalse(qrCaptor.getValue().getDaKichHoat());
    }

    @Test
    void noGreetingKeepsPremiumFeeWithoutGeneratingQr() {
        prepareSave();
        var saved = designService.createDesign(request(null, "   "), 1L);
        assertEquals(10L, saved.maThietKe());
        assertEquals(new BigDecimal("20000"), saved.phuPhiPremium());
        assertNull(saved.maQrDuyNhat());
        verifyNoInteractions(qrCodes);
    }

    @Test
    void videoAloneGeneratesQr() {
        prepareSave();
        var saved = designService.createDesign(request(null, " https://example.com/thiep.mp4 "), 1L);
        assertTrue(saved.maQrDuyNhat().startsWith("QTV-"));
        var qr = ArgumentCaptor.forClass(MaQrLoiChuc.class);
        verify(qrCodes).save(qr.capture());
        assertEquals("https://example.com/thiep.mp4", qr.getValue().getDuongDanVideo());
    }

    @ParameterizedTest
    @ValueSource(strings = {"http://example.com/video", "https://", "https:///video", "không phải liên kết"})
    void invalidVideoReportsFieldBeforeSaving(String video) {
        preparePremiumTemplate();
        var error = assertThrows(AppException.class,
                () -> designService.createDesign(request("Chúc mừng!", video), 1L));
        assertEquals(ErrorCode.VALIDATION_ERROR, error.getErrorCode());
        assertTrue(error.getFields().containsKey("duongDanVideo"));
        verifyNoInteractions(designs, qrCodes);
    }

    @Test
    void createDesign_nonCustomizableProduct_throwsBadRequest() {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(1L);

        HopQua product = new HopQua();
        product.setDanhMuc(new vn.quatangviet.backend.model.entity.DanhMuc());
        product.setGiaCoBan(BigDecimal.TEN);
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
