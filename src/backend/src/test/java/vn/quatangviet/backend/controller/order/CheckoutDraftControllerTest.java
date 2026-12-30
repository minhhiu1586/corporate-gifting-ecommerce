package vn.quatangviet.backend.controller.order;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import vn.quatangviet.backend.controller.AbstractWebContractTest;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.service.auth.JwtService;

import java.util.Optional;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CheckoutDraftControllerTest extends AbstractWebContractTest {

    private static final String PATH = "/api/v1/checkout/draft";

    @Autowired private JwtService jwt;

    @Test
    void requiresCustomerLogin() throws Exception {
        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        mvc.perform(put(PATH).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete(PATH)).andExpect(status().isUnauthorized());
        mvc.perform(get(PATH).header(HttpHeaders.AUTHORIZATION, bearer("ADMIN")))
                .andExpect(status().isForbidden());
        verifyNoInteractions(drafts);
    }

    @Test
    void readsOnlyAuthenticatedCustomersDraft() throws Exception {
        mvc.perform(get(PATH).param("maNguoiDung", "99")
                        .header(HttpHeaders.AUTHORIZATION, bearer("DOANH_NGHIEP")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.coBanNhap").value(false))
                .andExpect(jsonPath("$.data.duLieu").doesNotExist());
        verify(drafts).findById(1L);
    }

    @Test
    void reportsInvalidCoordinatesAndPreservesExistingDraft() throws Exception {
        mvc.perform(put(PATH).header(HttpHeaders.AUTHORIZATION, bearer("KHACH_HANG"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"duLieu":{"shipments":[{"viDo":91,"kinhDo":181,"soHopGiao":1.5}]}}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fields['duLieu.shipments[0].viDo']").exists())
                .andExpect(jsonPath("$.error.fields['duLieu.shipments[0].soHopGiao']").exists())
                .andExpect(jsonPath("$.error.fields['duLieu.shipments[0].kinhDo']").exists());
        verifyNoInteractions(drafts);
    }

    @Test
    void lateFirstSaveAfterCheckoutRequiresCart() throws Exception {
        when(users.findLockedByMaNguoiDung(1L)).thenReturn(Optional.of(new NguoiDung()));
        mvc.perform(put(PATH).header(HttpHeaders.AUTHORIZATION, bearer("KHACH_HANG"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"duLieu":{"shipments":[{"sdtNguoiNhan":"090"}]}}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("CART_EMPTY"));
    }

    @Test
    void cannotDiscardWithoutVersion() throws Exception {
        mvc.perform(delete(PATH).header(HttpHeaders.AUTHORIZATION, bearer("KHACH_HANG")))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(drafts);
    }

    private String bearer(String role) {
        var user = new NguoiDung();
        user.setMaNguoiDung(1L);
        user.setEmail("nhap@example.com");
        user.setVaiTro(role);
        return "Bearer " + jwt.generateAccessToken(user);
    }
}
