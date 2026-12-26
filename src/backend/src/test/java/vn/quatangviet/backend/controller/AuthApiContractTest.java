package vn.quatangviet.backend.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.NguoiDungRepository;
import vn.quatangviet.backend.repository.NhatKyAnToanRepository;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.not;
import static org.mockito.AdditionalAnswers.returnsFirstArg;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.autoconfigure.exclude="
    + "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration")
@AutoConfigureMockMvc
class AuthApiContractTest {

    private static final String PERSONAL_ACCOUNT = """
        {"email":"an@example.com","password":"QuaTang2026","hoTen":"Nguyễn An",
         "soDienThoai":"0901234567","vaiTro":"KHACH_HANG"}
        """;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @MockitoBean
    private NguoiDungRepository users;

    @MockitoBean
    private NhatKyAnToanRepository auditLogs;

    @Test
    void shouldReturnPersonalAndCompanyErrorsTogether() throws Exception {
        postJson("register", """
                {"email":"abc","password":"","hoTen":" A ","vaiTro":"DOANH_NGHIEP","maSoThue":"123"}
                """)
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
    void shouldRejectAdminRegistrationWithAFieldError() throws Exception {
        postJson("register", PERSONAL_ACCOUNT.replace("KHACH_HANG", "ADMIN"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
            .andExpect(jsonPath("$.error.fields.vaiTro").value("Loại tài khoản không hợp lệ"));
        verifyNoInteractions(users);
    }

    @Test
    void shouldRequireAnAccountTypeBeforeRegistration() throws Exception {
        postJson("register", """
                {"email":"an@example.com","password":"QuaTang2026","hoTen":"Nguyễn An","soDienThoai":"0901234567"}
                """)
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error.fields.vaiTro").value("Vui lòng chọn loại tài khoản"));
        verifyNoInteractions(users);
    }

    @Test
    void shouldKeepConflictCodeAndIdentifyEmailField() throws Exception {
        when(users.existsByEmailIgnoreCase("an@example.com")).thenReturn(true);
        postJson("register", PERSONAL_ACCOUNT)
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.error.code").value("DUPLICATE_EMAIL"))
            .andExpect(jsonPath("$.error.fields.email").value("Email này đã được sử dụng"));
    }

    @Test
    void shouldReturnCreatedWithUserDetailsOnly() throws Exception {
        when(users.save(any(NguoiDung.class))).thenAnswer(returnsFirstArg());

        postJson("register", PERSONAL_ACCOUNT)
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.data.email").value("an@example.com"))
            .andExpect(jsonPath("$.data.soDienThoai").value("0901234567"))
            .andExpect(jsonPath("$.data.password").doesNotExist())
            .andExpect(jsonPath("$.data.matKhauBam").doesNotExist())
            .andExpect(jsonPath("$.error").doesNotExist());
    }

    @Test
    void shouldReturnOneMessageForEachMissingLoginField() throws Exception {
        postJson("login", "{}")
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error.fields.email").value("Vui lòng nhập địa chỉ email"))
            .andExpect(jsonPath("$.error.fields.password").value("Vui lòng nhập mật khẩu"));
    }

    @Test
    void shouldOmitFieldErrorsForUnreadableJsonAndMissingSession() throws Exception {
        postJson("login", "{")
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error.code").value("INVALID_REQUEST_BODY"))
            .andExpect(jsonPath("$.error.fields").doesNotExist());

        mvc.perform(get("/api/v1/auth/me"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"))
            .andExpect(jsonPath("$.error.fields").doesNotExist());
    }

    @Test
    void shouldRejectMissingAndMalformedRefreshCookies() throws Exception {
        String path = "/api/v1/auth/refresh";
        mvc.perform(post(path))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.error.code").value("MISSING_REFRESH_TOKEN"));

        mvc.perform(post(path).cookie(new Cookie("refreshToken", "invalid")))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.error.code").value("TOKEN_EXPIRED"));
        verifyNoInteractions(users);
    }

    @Test
    void shouldReturnNotFoundForMissingPublicResource() throws Exception {
        mvc.perform(get("/api/v1/products/missing-resource"))
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
    }

    @Test
    void shouldListAllowedMethodsForLogin() throws Exception {
        mvc.perform(get("/api/v1/auth/login"))
            .andExpect(status().isMethodNotAllowed())
            .andExpect(header().string("Allow", containsString("POST")))
            .andExpect(jsonPath("$.error.code").value("METHOD_NOT_ALLOWED"));
    }

    @Test
    void shouldRejectUnsupportedRequestFormat() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.TEXT_PLAIN).content("plain text"))
            .andExpect(status().isUnsupportedMediaType())
            .andExpect(jsonPath("$.error.code").value("UNSUPPORTED_MEDIA_TYPE"));
    }

    @Test
    void shouldHideConstraintDetailsAndAvoidBlamingEmail() throws Exception {
        when(users.save(any(NguoiDung.class)))
            .thenThrow(new DataIntegrityViolationException("private_constraint_name"));

        postJson("register", PERSONAL_ACCOUNT)
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.success").value(false))
            .andExpect(jsonPath("$.error.code").value("DATA_CONFLICT"))
            .andExpect(jsonPath("$.error.fields").doesNotExist())
            .andExpect(content().string(not(containsString("private_constraint_name"))));
    }

    @ParameterizedTest
    @CsvSource({"Cá nhân,KHACH_HANG", "Doanh nghiệp,DOANH_NGHIEP"})
    void shouldAcceptRegistrationExampleFromSwagger(String name, String role) throws Exception {
        byte[] docs = mvc.perform(get("/v3/api-docs")).andExpect(status().isOk())
            .andReturn().getResponse().getContentAsByteArray();
        JsonNode example = json.readTree(docs).path("paths").path("/api/v1/auth/register")
            .path("post").path("requestBody").path("content").path("application/json")
            .path("examples").path(name).path("value");
        when(users.save(any(NguoiDung.class))).thenAnswer(returnsFirstArg());

        postJson("register", example.toString())
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.data.vaiTro").value(role));
    }

    @Test
    void shouldDocumentRegistrationAndOtherAuthResponses() throws Exception {
        ResultActions docs = mvc.perform(get("/v3/api-docs")).andExpect(status().isOk());

        expectResponses(docs, "register", "post", "201", "400", "409", "415", "500");
        expectResponses(docs, "login", "post", "200", "400", "401", "403", "415", "423", "500");
        expectResponses(docs, "refresh", "post", "200", "401", "403", "423", "500");
        expectResponses(docs, "logout", "post", "200", "500");
        expectResponses(docs, "me", "get", "200", "401", "404", "500");

        String conflict = "$.components.responses.RegistrationConflict.content['application/json'].examples";
        docs.andExpect(jsonPath("$.paths['/api/v1/auth/register'].post.responses['200']").doesNotExist())
            .andExpect(jsonPath("$.components.examples.Registered.value.data.email").value("an@example.com"))
            .andExpect(jsonPath("$.components.examples.LoggedIn.value.data.accessToken").isString())
            .andExpect(jsonPath("$.components.schemas.ApiError.properties.fields").exists())
            .andExpect(jsonPath(conflict + ".DUPLICATE_EMAIL.value.error.fields.email").isString())
            .andExpect(jsonPath(conflict + ".DATA_CONFLICT.value.error.fields").doesNotExist())
            .andExpect(jsonPath(conflict + ".DATA_CONFLICT.value.error.code").value("DATA_CONFLICT"));
    }

    private ResultActions postJson(String action, String body) throws Exception {
        return mvc.perform(post("/api/v1/auth/" + action).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private void expectResponses(ResultActions docs, String action, String method, String... codes) throws Exception {
        String path = "$.paths['/api/v1/auth/%s'].%s.responses".formatted(action, method);
        for (String code : codes) {
            docs.andExpect(jsonPath(path, hasKey(code)));
        }
    }
}
