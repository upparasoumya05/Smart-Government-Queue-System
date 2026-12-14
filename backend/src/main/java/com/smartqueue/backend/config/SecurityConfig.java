package com.smartqueue.backend.config;

import com.smartqueue.backend.security.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;

@Configuration
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final ObjectMapper objectMapper;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            ObjectMapper objectMapper) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.objectMapper = objectMapper;
    }

    @Bean
    public UserDetailsService userDetailsService() {
        return username -> {
            throw new UsernameNotFoundException("JWT authentication is required");
        };
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of("http://localhost:5173"));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With"));
        configuration.setExposedHeaders(List.of("Authorization"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((request, response, authException) -> {
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                    objectMapper.writeValue(response.getWriter(), Map.of(
                        "error", "UNAUTHORIZED",
                        "message", "Authentication required. Please log in."
                    ));
                })
                .accessDeniedHandler((request, response, accessDeniedException) -> {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                    objectMapper.writeValue(response.getWriter(), Map.of(
                        "error", "FORBIDDEN",
                        "message", "Access denied. You do not have permission for this action."
                    ));
                })
            )
            .authorizeHttpRequests(auth -> auth
                // Preflight CORS requests
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                // Public health & authentication endpoints
                .requestMatchers("/error").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/health").permitAll()
                .requestMatchers(HttpMethod.POST,
                        "/api/auth/register",
                        "/api/auth/login",
                        "/api/auth/staff/activate",
                        "/api/receptionist/login").permitAll()
                .requestMatchers("/api/auth/me").authenticated()

                // Public read-only department & service catalog for landing page
                .requestMatchers(HttpMethod.GET, "/api/departments", "/api/departments/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/services", "/api/services/**").permitAll()

                // Admin-only catalog & administrative APIs
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/departments/**", "/api/services/**", "/api/counters/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/departments/**", "/api/services/**", "/api/counters/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/departments/**", "/api/services/**", "/api/counters/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/departments/**", "/api/services/**", "/api/counters/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/counters", "/api/counters/**").hasAnyRole("ADMIN", "STAFF", "RECEPTIONIST")

                // Staff queue APIs vs Admin staff management APIs
                .requestMatchers("/api/staff/queue/**").hasAnyRole("STAFF", "ADMIN")
                .requestMatchers("/api/staff", "/api/staff/**").hasRole("ADMIN")

                // Receptionist portal APIs
                .requestMatchers("/api/receptionist/**").hasAnyRole("RECEPTIONIST", "ADMIN")

                // Token & Notification APIs (ownership verified inside controllers)
                .requestMatchers(HttpMethod.GET, "/api/tokens/track/**").hasAnyRole("CITIZEN", "RECEPTIONIST", "STAFF", "ADMIN")
                .requestMatchers("/api/tokens/**").hasAnyRole("CITIZEN", "ADMIN")
                .requestMatchers("/api/notifications/**").hasAnyRole("CITIZEN", "ADMIN")

                // Protect all remaining endpoints
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
            .httpBasic(basic -> basic.disable())
            .formLogin(form -> form.disable());

        return http.build();
    }
}
