package vn.quatangviet.backend.controller.order;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import vn.quatangviet.backend.controller.AbstractWebContractTest;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.service.auth.JwtService;

import java.util.Optional;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class OrderErrorContractTest extends AbstractWebContractTest {

    @Autowired private JwtService jwt;

    @Test
    void unknownVoucher_returnsFieldAndMessage() throws Exception {
        mvc.perform(post("/api/v1/vouchers/validate")
                        .header(HttpHeaders.AUTHORIZATION, bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"maCode":"KHONGTONTAI","tamTinh":500000}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("INVALID_VOUCHER"))
                .andExpect(jsonPath("$.error.fields.maCode").value("Mã giảm giá không tồn tại"))
                .andExpect(jsonPath("$.error.message").value("Mã giảm giá không tồn tại"));
    }

    @Test
    void cancelledOrder_returnsJsonInsteadOfInvoice() throws Exception {
        var user = new NguoiDung();
        user.setMaNguoiDung(1L);
        var order = new DonHang();
        order.setNguoiDung(user);
        order.setTrangThai(TrangThaiDon.CANCELLED);
        when(orders.findBySoDonHangIgnoreCase("QTV-01")).thenReturn(Optional.of(order));

        mvc.perform(get("/api/v1/orders/QTV-01/invoice")
                        .header(HttpHeaders.AUTHORIZATION, bearer()).accept(MediaType.APPLICATION_PDF))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.error.code").value("INVOICE_NOT_AVAILABLE"));
    }

    private String bearer() {
        var user = new NguoiDung();
        user.setMaNguoiDung(1L);
        user.setEmail("an@example.com");
        return "Bearer " + jwt.generateAccessToken(user);
    }
}
