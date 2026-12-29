package vn.quatangviet.backend.controller.address;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import vn.quatangviet.backend.controller.AbstractWebContractTest;
import vn.quatangviet.backend.model.entity.DiaChiGiaoHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.service.auth.JwtService;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AddressControllerTest extends AbstractWebContractTest {

    private static final String PATH = "/api/v1/addresses";
    private static final String BODY = """
            {"tenDiaChi":"Nhà riêng","tenNguoiNhan":" Nguyễn An ","sdtNguoiNhan":"090 123 4567",
             "diaChiChiTiet":"12 Lê Lợi","maTinh":"79","maPhuongXa":"26740","viDo":10.77,"kinhDo":106.7}
            """;

    @Autowired private JwtService jwt;

    @Test
    void onlyCustomersCanOpenAddressBook() throws Exception {
        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        mvc.perform(get(PATH).header(HttpHeaders.AUTHORIZATION, bearer("ADMIN")))
                .andExpect(status().isForbidden());
        verifyNoInteractions(addresses);
    }

    @ParameterizedTest
    @CsvSource({"KHACH_HANG,20", "DOANH_NGHIEP,100"})
    void acceptsLastSlotAndRejectsNextAddress(String role, long limit) throws Exception {
        String authorization = bearer(role);
        when(addresses.countByNguoiDung(any())).thenReturn(limit - 1, limit);
        when(addresses.save(any(DiaChiGiaoHang.class))).thenAnswer(call -> call.getArgument(0));

        mvc.perform(post(PATH).header(HttpHeaders.AUTHORIZATION, authorization)
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.tenNguoiNhan").value("Nguyễn An"))
                .andExpect(jsonPath("$.data.sdtNguoiNhan").value("0901234567"))
                .andExpect(jsonPath("$.data.tenPhuongXa").value("Phường Sài Gòn"))
                .andExpect(jsonPath("$.data.macDinh").value(false));

        mvc.perform(post(PATH).header(HttpHeaders.AUTHORIZATION, authorization)
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error.code").value("ADDRESS_LIMIT_REACHED"));
        verify(addresses).save(any(DiaChiGiaoHang.class));
    }

    @ParameterizedTest
    @CsvSource({"26740,00004,maPhuongXa", "79,99,maTinh", "10.77,91,viDo", "106.7,181,kinhDo",
            "090 123 4567,123,sdtNguoiNhan"})
    void rejectsInvalidAddress(String original, String invalid, String field) throws Exception {
        mvc.perform(post(PATH).header(HttpHeaders.AUTHORIZATION, bearer("KHACH_HANG"))
                        .contentType(MediaType.APPLICATION_JSON).content(BODY.replace(original, invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fields." + field).isString());
        verify(addresses, never()).save(any());
    }

    private String bearer(String role) {
        var user = new NguoiDung();
        user.setMaNguoiDung(1L);
        user.setVaiTro(role);
        user.setEmail("an@example.com");
        when(users.findLockedByMaNguoiDung(1L)).thenReturn(Optional.of(user));
        return "Bearer " + jwt.generateAccessToken(user);
    }
}
