package vn.quatangviet.backend.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import vn.quatangviet.backend.service.auth.JwtService;

import java.io.IOException;
import java.util.List;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER = "Bearer ";

    private final JwtService jwtService;

    private final AccountAccess accounts;
    private final RestSecurityExceptionHandler errors;

    public JwtAuthenticationFilter(JwtService jwtService, AccountAccess accounts, RestSecurityExceptionHandler errors) {
        this.accounts = accounts;
        this.errors = errors;
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith(BEARER)) {
            authenticate(header.substring(BEARER.length()), response);
            if (response.isCommitted()) return;
        }
        chain.doFilter(request, response);
    }

    private void authenticate(String token, HttpServletResponse response) throws IOException {
        try {
            Claims claims = jwtService.parseAndValidate(token);
            if (!"ACCESS".equals(claims.get("type", String.class))) {
                return;
            }

            Long userId = Long.parseLong(claims.getSubject());
            String role = claims.get("role", String.class);
            var rejection = accounts.rejection(userId, role);
            if (rejection != null) {
                SecurityContextHolder.clearContext();
                errors.writeError(response, rejection);
                response.flushBuffer();
                return;
            }
            var authority = new SimpleGrantedAuthority("ROLE_" + role);
            var authentication = new UsernamePasswordAuthenticationToken(userId, null, List.of(authority));
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (JwtException | IllegalArgumentException ignored) {
            SecurityContextHolder.clearContext();
        }
    }
}
