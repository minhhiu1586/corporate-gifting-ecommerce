package vn.quatangviet.backend.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.NguoiDungRepository;
import vn.quatangviet.backend.repository.NhatKyAnToanRepository;
import vn.quatangviet.backend.service.JwtService;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.autoconfigure.exclude="
    + "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration")
@AutoConfigureMockMvc
class AdminControllerTest {

    private static final String PING = "/api/v1/admin/ping";

    @Autowired private MockMvc mvc;
    @Autowired private JwtService jwt;
    @MockitoBean private NguoiDungRepository users;
    @MockitoBean private NhatKyAnToanRepository auditLogs;

    @Test
    void shouldRequireLogin() throws Exception {
        mvc.perform(get(PING))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
    }

    @Test
    void shouldRejectCustomer() throws Exception {
        mvc.perform(get(PING).header(HttpHeaders.AUTHORIZATION, bearer("KHACH_HANG")))
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.error.code").value("FORBIDDEN"));
    }

    @Test
    void shouldAllowAdmin() throws Exception {
        mvc.perform(get(PING).header(HttpHeaders.AUTHORIZATION, bearer("ADMIN")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.status").value("ADMIN_OK"));
    }

    @Test
    void shouldDocumentAdminAccess() throws Exception {
        String operation = "$.paths['/api/v1/admin/ping'].get";
        mvc.perform(get("/v3/api-docs"))
            .andExpect(status().isOk())
            .andExpect(jsonPath(operation + ".security[0].BearerAuth").isArray())
            .andExpect(jsonPath(operation + ".responses['200']").exists())
            .andExpect(jsonPath(operation + ".responses['401']").exists())
            .andExpect(jsonPath(operation + ".responses['403']").exists())
            .andExpect(jsonPath(operation + ".responses['500']").exists());
    }

    private String bearer(String role) {
        var user = new NguoiDung();
        user.setMaNguoiDung(1L);
        user.setEmail("an@example.com");
        user.setVaiTro(role);
        return "Bearer " + jwt.generateAccessToken(user);
    }
}
