package vn.quatangviet.backend.controller.analytics;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import vn.quatangviet.backend.controller.AbstractWebContractTest;
import vn.quatangviet.backend.model.dto.analytics.VerifiedPurchase;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.service.auth.JwtService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class EventTrackingApiContractTest extends AbstractWebContractTest {
    private static final String URL = "/api/v1/events/track";
    @Autowired ObjectMapper json;
    @Autowired JwtService jwt;

    private Map<String, Object> body(String type) {
        Map<String, Object> body = new HashMap<>();
        body.put("maPhien", UUID.randomUUID().toString());
        body.put("loaiSuKien", type);
        body.put("duongDanTrang", "/");
        return body;
    }

    @Test
    void publicPageViewReturnsContractAndCannotSpoofIdentityTimeOrIp() throws Exception {
        Map<String, Object> body = body("page_view");
        body.put("maNguoiDung", 99);
        body.put("thoiDiem", "2000-01-01T00:00:00");
        body.put("ipBam", "spoofed");
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.tracked").value(true));
        verify(behaviorEvents).saveAndFlush(argThat(row -> row.getNguoiDung() == null
                && row.getThoiDiem().getYear() != 2000 && !"spoofed".equals(row.getIpBam())
                && "direct".equals(row.getUtmSource())));
    }

    @ParameterizedTest
    @ValueSource(strings = {"product_view", "open_editor", "add_to_cart"})
    void productEventUsesProductId(String type) throws Exception {
        when(products.existsById(3L)).thenReturn(true);
        Map<String, Object> body = body(type); body.put("maDoiTuong", 3);
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)))
                .andExpect(status().isCreated());
        verify(behaviorEvents).saveAndFlush(argThat(row -> row.getMaDoiTuong().equals(3L)));
    }

    @ParameterizedTest
    @ValueSource(strings = {"signup", "PURCHASE", "", "<script>"})
    void unknownEventTypesAreFieldErrors(String type) throws Exception {
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body(type))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.fields.loaiSuKien").isString());
        verifyNoInteractions(behaviorEvents);
    }

    @Test
    void validatesRequiredFieldsLengthsAndPositiveObjectId() throws Exception {
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fields.maPhien").isString())
                .andExpect(jsonPath("$.error.fields.duongDanTrang").isString());
        Map<String, Object> body = body("page_view");
        body.put("maPhien", "s".repeat(65)); body.put("utmSource", "x".repeat(51));
        body.put("utmCampaign", "x".repeat(81)); body.put("maDoiTuong", -1);
        body.put("loaiThietBi", "anything");
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fields.maPhien").isString())
                .andExpect(jsonPath("$.error.fields.utmSource").isString())
                .andExpect(jsonPath("$.error.fields.utmCampaign").isString())
                .andExpect(jsonPath("$.error.fields.maDoiTuong").isString())
                .andExpect(jsonPath("$.error.fields.loaiThietBi").isString());
        verifyNoInteractions(behaviorEvents);
    }

    @Test
    void acceptsSchemaBoundaryLengths() throws Exception {
        Map<String, Object> body = body("page_view");
        body.put("maPhien", "s".repeat(64)); body.put("utmSource", "x".repeat(50));
        body.put("utmMedium", "x".repeat(50)); body.put("utmCampaign", "x".repeat(80));
        body.put("duongDanTrang", "/" + "x".repeat(254));
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)))
                .andExpect(status().isCreated());
    }

    @Test
    void purchaseRequiresLoginAndVerifiedOwnedOrder() throws Exception {
        Map<String, Object> body = body("purchase"); body.put("maDoiTuong", 22);
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)))
                .andExpect(status().isUnauthorized());
        NguoiDung user = new NguoiDung(); user.setMaNguoiDung(7L); user.setEmail("m53@example.invalid");
        when(users.findById(7L)).thenReturn(Optional.of(user));
        DonHang order = new DonHang(); order.setMaDonHang(22L); order.setNguoiDung(user);
        when(behaviorEvents.lockOrder(22L)).thenReturn(Optional.of(order));
        mvc.perform(post(URL).header("Authorization", "Bearer " + jwt.generateAccessToken(user))
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fields.maDoiTuong").isString());
        when(behaviorEvents.findVerifiedPurchases(List.of(22L))).thenReturn(List.of(new VerifiedPurchase(22L, 7L,
                BigDecimal.TEN, LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh")).minusMinutes(1))));
        mvc.perform(post(URL).header("Authorization", "Bearer " + jwt.generateAccessToken(user))
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.tracked").value(true));
    }

    @Test
    void rejectsUnknownDeviceAndCheckoutObjectAccordingToCurrentHandover() throws Exception {
        Map<String, Object> body = body("page_view");
        body.put("loaiThietBi", "unknown");
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fields.loaiThietBi").isString());
        body = body("begin_checkout"); body.put("maDoiTuong", 22);
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fields.maDoiTuong").isString());
    }

    @Test
    void publicEndpointStillRejectsUnsupportedMethodAndUnreadableJson() throws Exception {
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content("{"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("INVALID_REQUEST_BODY"));
        mvc.perform(get(URL)).andExpect(status().isMethodNotAllowed());
    }
}
