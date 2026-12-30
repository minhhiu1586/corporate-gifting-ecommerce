package vn.quatangviet.backend.controller.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import vn.quatangviet.backend.controller.AbstractWebContractTest;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.service.auth.JwtService;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ShipmentApiContractTest extends AbstractWebContractTest {

    private static final String QUOTE = "/api/v1/shipping/quote";
    private static final String ORDER = "/api/v1/orders";
    private static final String RECIPIENT = """
            {"tenNguoiNhan":"Nguyễn An","sdtNguoiNhan":"090 123 4567","diaChiChiTiet":"12 Lê Lợi",
             "tinhThanh":"TP.HCM","viDo":10.77,"kinhDo":106.7,"soHopGiao":2}
            """;

    @Autowired private JwtService jwt;

    @Test
    void documentsRequiredOrderFields() throws Exception {
        mvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paths['/api/v1/orders'].post.requestBody.content['application/json'].schema['$ref']")
                        .value("#/components/schemas/OrderCreateRequest"))
                .andExpect(jsonPath("$.components.schemas.OrderCreateRequest.required",
                        containsInAnyOrder("shipments", "tongThanhToanDaXem")));
    }

    @ParameterizedTest
    @ValueSource(strings = {QUOTE, ORDER})
    void rejectsMissingSecondShipment(String path) throws Exception {
        submit(path, RECIPIENT + ",null")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.fields['shipments[1]']").isString());
        verifyNoInteractions(users, orders, products);
    }

    @ParameterizedTest
    @ValueSource(strings = {"1.5", "0", "-1", "2147483648", "null", "\"3\""})
    void requiresPositiveIntegerForBothEndpoints(String quantity) throws Exception {
        String invalid = RECIPIENT.replace("\"soHopGiao\":2", "\"soHopGiao\":" + quantity);
        for (String path : new String[]{QUOTE, ORDER}) {
            submit(path, invalid)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error.fields['shipments[0].soHopGiao']").isString());
        }
        verifyNoInteractions(users, orders, products);
    }

    @Test
    void reportsEachInvalidFieldOnSecondRecipient() throws Exception {
        String invalid = """
                {"tenNguoiNhan":" A ","sdtNguoiNhan":"abc123","diaChiChiTiet":" X ",
                 "tinhThanh":" ","viDo":91,"soHopGiao":1}
                """;
        submit(ORDER, RECIPIENT + "," + invalid)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fields['shipments[0].sdtNguoiNhan']").doesNotExist())
                .andExpect(jsonPath("$.error.fields['shipments[1].tenNguoiNhan']").isString())
                .andExpect(jsonPath("$.error.fields['shipments[1].sdtNguoiNhan']")
                        .value("Số điện thoại người nhận không hợp lệ"))
                .andExpect(jsonPath("$.error.fields['shipments[1].diaChiChiTiet']").isString())
                .andExpect(jsonPath("$.error.fields['shipments[1].tinhThanh']").isString())
                .andExpect(jsonPath("$.error.fields['shipments[1].viDo']")
                        .value("Vui lòng chọn lại vị trí trên bản đồ"))
                .andExpect(jsonPath("$.error.fields['shipments[1].kinhDo']").isString());
        verifyNoInteractions(users, orders, products);
    }

    @Test
    void quoteChargesEachDeliveryAtSameLocation() throws Exception {
        String point = """
                {"tinhThanh":"TP.HCM","viDo":10.77,"kinhDo":106.7,"soHopGiao":2}
                """;
        submit(QUOTE, point + "," + point)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.chiTietPhi.length()").value(2))
                .andExpect(jsonPath("$.data.chiTietPhi[1].soHopGiao").value(2));
    }

    private ResultActions submit(String path, String points) throws Exception {
        var user = new NguoiDung();
        user.setMaNguoiDung(1L);
        user.setEmail("an@example.com");
        return mvc.perform(post(path)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwt.generateAccessToken(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"shipments\":[" + points + "]}"));
    }
}
