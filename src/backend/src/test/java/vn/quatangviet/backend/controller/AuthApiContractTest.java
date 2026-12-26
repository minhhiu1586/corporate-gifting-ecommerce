package vn.quatangviet.backend.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import vn.quatangviet.backend.repository.NguoiDungRepository;
import vn.quatangviet.backend.repository.NhatKyAnToanRepository;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.autoconfigure.exclude=org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration")
@AutoConfigureMockMvc
class AuthApiContractTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private NguoiDungRepository users;

    @MockitoBean
    private NhatKyAnToanRepository auditLogs;

    @Test
    void shouldReturnPersonalAndCompanyErrorsTogether() throws Exception {
        mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content("""
                {"email":"abc","password":"","hoTen":" A ","vaiTro":"DOANH_NGHIEP","maSoThue":"123"}
                """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.success").value(false))
            .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
            .andExpect(jsonPath("$.error.message").isString())
            .andExpect(jsonPath("$.error.fields.password").value("Vui lòng nhập mật khẩu"))
            .andExpect(jsonPath("$.error.fields.email").isString())
            .andExpect(jsonPath("$.error.fields.hoTen").isString())
            .andExpect(jsonPath("$.error.fields.soDienThoai").isString())
            .andExpect(jsonPath("$.error.fields.tenCongTy").isString())
            .andExpect(jsonPath("$.error.fields.maSoThue").isString());
        verifyNoInteractions(users);
    }

    @Test
    void shouldRequireAnAccountTypeBeforeRegistration() throws Exception {
        mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content("""
                {"email":"an@example.com","password":"QuaTang2026","hoTen":"Nguyễn An","soDienThoai":"0901234567"}
                """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error.fields.vaiTro").value("Vui lòng chọn loại tài khoản"));
        verifyNoInteractions(users);
    }

    @Test
    void shouldKeepConflictCodeAndIdentifyEmailField() throws Exception {
        when(users.existsByEmailIgnoreCase("an@example.com")).thenReturn(true);
        mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content("""
                {"email":"an@example.com","password":"QuaTang2026","hoTen":"Nguyễn An",
                 "soDienThoai":"0901234567","vaiTro":"KHACH_HANG"}
                """))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.error.code").value("DUPLICATE_EMAIL"))
            .andExpect(jsonPath("$.error.fields.email").value("Email này đã được sử dụng"));
    }

    @Test
    void shouldReturnOneMessageForEachMissingLoginField() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error.fields.email").value("Vui lòng nhập địa chỉ email"))
            .andExpect(jsonPath("$.error.fields.password").value("Vui lòng nhập mật khẩu"));
    }

    @Test
    void shouldOmitFieldErrorsForUnreadableJsonAndMissingSession() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content("{"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error.code").value("INVALID_REQUEST_BODY"))
            .andExpect(jsonPath("$.error.fields").doesNotExist());

        mvc.perform(get("/api/v1/auth/me"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"))
            .andExpect(jsonPath("$.error.fields").doesNotExist());
    }

    @Test
    void shouldDocumentRegistrationAndOtherAuthResponses() throws Exception {
        mvc.perform(get("/v3/api-docs"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.paths['/api/v1/auth/register'].post.responses['201']").exists())
            .andExpect(jsonPath("$.paths['/api/v1/auth/register'].post.responses['200']").doesNotExist())
            .andExpect(jsonPath("$.paths['/api/v1/auth/register'].post.responses['400']").exists())
            .andExpect(jsonPath("$.paths['/api/v1/auth/register'].post.responses['409']").exists())
            .andExpect(jsonPath("$.paths['/api/v1/auth/register'].post.responses['500']").exists())
            .andExpect(jsonPath("$.paths['/api/v1/auth/login'].post.responses['423']").exists())
            .andExpect(jsonPath("$.paths['/api/v1/auth/refresh'].post.responses['401']").exists())
            .andExpect(jsonPath("$.paths['/api/v1/auth/logout'].post.responses['200']").exists())
            .andExpect(jsonPath("$.paths['/api/v1/auth/me'].get.responses['401']").exists())
            .andExpect(jsonPath("$.components.schemas.ApiError.properties.fields").exists())
            .andExpect(jsonPath("$.components.responses.DuplicateEmail.content['application/json'].example.error.fields.email").isString());
    }
}
