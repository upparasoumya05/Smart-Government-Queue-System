package com.smartqueue.backend.security;

import com.smartqueue.backend.entity.Staff;
import com.smartqueue.backend.entity.User;
import com.smartqueue.backend.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            UserRepository userRepository,
            ObjectMapper objectMapper) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String header = request.getHeader("Authorization");

        if (header == null || !header.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = header.substring(7).trim();
        if (token.isEmpty()) {
            writeUnauthorized(response, "INVALID_TOKEN", "Empty authentication token.");
            return;
        }

        try {
            Map<String, Object> claims = jwtService.parseAndValidate(token);
            Long userId = ((Number) claims.get("uid")).longValue();

            Optional<User> userOpt = userRepository.findById(userId);
            if (userOpt.isEmpty()) {
                writeUnauthorized(response, "INVALID_TOKEN", "User account no longer exists.");
                return;
            }

            User user = userOpt.get();
            if (!"Active".equalsIgnoreCase(user.getStatus())) {
                writeUnauthorized(response, "ACCOUNT_INACTIVE", "User account is inactive.");
                return;
            }

            String normalizedRole = JwtService.normalizeRole(user.getRole());
            Staff staff = user.getStaff();
            if (staff != null && !"Active".equalsIgnoreCase(staff.getStatus())) {
                writeUnauthorized(response, "STAFF_INACTIVE", "Assigned staff profile is inactive.");
                return;
            }

            SmartQueuePrincipal principal = new SmartQueuePrincipal(
                    user.getId(),
                    user.getEmail(),
                    user.getFullName(),
                    normalizedRole,
                    staff != null ? staff.getId() : null,
                    staff != null && staff.getDepartment() != null ? staff.getDepartment().getId() : null,
                    staff != null && staff.getCounter() != null ? staff.getCounter().getId() : null
            );

            List<SimpleGrantedAuthority> authorities = List.of(
                    new SimpleGrantedAuthority("ROLE_" + normalizedRole)
            );

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(principal, null, authorities);
            authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

            SecurityContextHolder.getContext().setAuthentication(authentication);
            filterChain.doFilter(request, response);
        } catch (JwtService.JwtValidationException ex) {
            SecurityContextHolder.clearContext();
            writeUnauthorized(response, ex.getErrorCode(), ex.getMessage());
        }
    }

    private void writeUnauthorized(HttpServletResponse response, String errorCode, String message)
            throws IOException {
        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getWriter(), Map.of(
                "error", errorCode,
                "message", message
        ));
    }
}
