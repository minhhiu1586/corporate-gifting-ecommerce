package vn.quatangviet.backend.service.auth;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AuthCookieServiceTest {

    private final JwtService jwt = mock(JwtService.class);
    private final AuthCookieService cookies = new AuthCookieService(jwt, true);

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void shouldSetRefreshCookieWithConfiguredSecurity(boolean secure) {
        when(jwt.getRefreshExpirationSeconds()).thenReturn(600L);
        var response = new MockHttpServletResponse();

        new AuthCookieService(jwt, secure).attachRefreshCookie(response, "refresh-value");

        String header = response.getHeader(HttpHeaders.SET_COOKIE);
        assertThat(header).contains("refreshToken=refresh-value", "Path=/api/v1/auth",
            "Max-Age=600", "HttpOnly", "SameSite=Lax");
        assertThat(header.contains("Secure")).isEqualTo(secure);
    }

    @Test
    void shouldExpireCookieOnTheSamePathWhenLoggingOut() {
        var response = new MockHttpServletResponse();
        cookies.clearRefreshCookie(response);

        assertThat(response.getHeader(HttpHeaders.SET_COOKIE))
            .contains("refreshToken=;", "Path=/api/v1/auth", "Max-Age=0", "Secure", "HttpOnly", "SameSite=Lax");
    }

    @Test
    void shouldReadOnlyTheRefreshCookie() {
        var request = new MockHttpServletRequest();
        request.setCookies(new Cookie("session", "other"), new Cookie("refreshToken", "refresh-value"));

        assertThat(cookies.extractRefreshToken(request)).isEqualTo("refresh-value");
    }

    @Test
    void shouldReturnNullWhenRefreshCookieIsMissing() {
        var request = new MockHttpServletRequest();
        assertThat(cookies.extractRefreshToken(request)).isNull();

        request.setCookies(new Cookie("session", "other"));
        assertThat(cookies.extractRefreshToken(request)).isNull();
    }
}
