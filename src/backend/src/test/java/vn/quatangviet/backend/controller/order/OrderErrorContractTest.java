package vn.quatangviet.backend.controller.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import vn.quatangviet.backend.controller.AbstractWebContractTest;
import vn.quatangviet.backend.model.entity.ChietKhauSoLuong;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.service.auth.JwtService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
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
    void emptyCart_rejectsVoucherEvenWithClientSubtotal() throws Exception {
        mvc.perform(post("/api/v1/vouchers/validate")
                        .header(HttpHeaders.AUTHORIZATION, bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"maCode":"TET","tamTinh":9999999}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("CART_EMPTY"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{\"maCode\":\"TET\"}", "{\"maCode\":\"TET\",\"tamTinh\":1}"})
    void voucherUsesCurrentCartWithoutPremium(String body) throws Exception {
        prepareCart();
        var voucher = new MaGiamGia();
        voucher.setLoaiGiam("PERCENT");
        voucher.setGiaTriGiam(BigDecimal.TEN);
        voucher.setDonToiThieu(new BigDecimal("1900000"));
        voucher.setNgayBatDau(LocalDateTime.now().minusDays(1));
        voucher.setNgayHetHan(LocalDateTime.now().plusDays(1));
        voucher.setSoLuotToiDa(2);
        when(vouchers.findByMaCodeIgnoreCase("TET")).thenReturn(Optional.of(voucher));

        mvc.perform(post("/api/v1/vouchers/validate")
                        .header(HttpHeaders.AUTHORIZATION, bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.soTienGiam").value(190000));
    }

    private void prepareCart() {
        var gift = new HopQua();
        gift.setMaHopQua(2L);
        gift.setGiaCoBan(new BigDecimal("200000"));
        var design = new ThietKeCaNhan();
        design.setPhuPhiPremium(new BigDecimal("20000"));
        var item = new MucGioHang();
        item.setHopQua(gift);
        item.setThietKeCaNhan(design);
        item.setSoLuong(10);
        var tier = new ChietKhauSoLuong();
        tier.setSoLuongToiThieu(10);
        tier.setPhanTramGiam(new BigDecimal("5"));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(item));
        when(discounts.findByHopQua_MaHopQuaAndTrangThaiTrueOrderBySoLuongToiThieuAsc(2L)).thenReturn(List.of(tier));
    }

    @Test
    void unknownVoucher_returnsFieldAndMessage() throws Exception {
        prepareCart();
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
