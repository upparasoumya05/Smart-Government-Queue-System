package com.smartqueue.backend;

import com.smartqueue.backend.entity.User;
import com.smartqueue.backend.security.JwtService;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.lang.reflect.Field;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTests {

    private JwtService createJwtService(String secret, long expirationSeconds) throws Exception {
        JwtService service = new JwtService(new ObjectMapper());
        Field secretField = JwtService.class.getDeclaredField("configuredSecret");
        secretField.setAccessible(true);
        secretField.set(service, secret);

        Field expField = JwtService.class.getDeclaredField("expirationSeconds");
        expField.setAccessible(true);
        expField.setLong(service, expirationSeconds);

        Field init = JwtService.class.getDeclaredField("signingKey");
        assertNotNull(init);
        var initMethod = JwtService.class.getDeclaredMethod("initKey");
        initMethod.setAccessible(true);
        initMethod.invoke(service);
        return service;
    }

    @Test
    void generatesAndValidatesJwtClaims() throws Exception {
        JwtService jwtService = createJwtService("unit-test-secret-key-minimum-32bytes!", 3600);
        User user = new User();
        user.setId(42L);
        user.setEmail("citizen@example.com");
        user.setFullName("Citizen Tester");
        user.setRole("Citizen");

        String token = jwtService.generateToken(user);
        Map<String, Object> claims = jwtService.parseAndValidate(token);

        assertEquals(42L, ((Number) claims.get("uid")).longValue());
        assertEquals("citizen@example.com", claims.get("sub"));
        assertEquals("CITIZEN", claims.get("role"));
    }

    @Test
    void rejectsTamperedToken() throws Exception {
        JwtService jwtService = createJwtService("unit-test-secret-key-minimum-32bytes!", 3600);
        User user = new User();
        user.setId(42L);
        user.setEmail("citizen@example.com");
        user.setFullName("Citizen Tester");
        user.setRole("Citizen");

        String token = jwtService.generateToken(user) + "x";
        JwtService.JwtValidationException ex = assertThrows(
                JwtService.JwtValidationException.class,
                () -> jwtService.parseAndValidate(token)
        );
        assertEquals("INVALID_TOKEN", ex.getErrorCode());
    }

    @Test
    void rejectsExpiredToken() throws Exception {
        JwtService jwtService = createJwtService("unit-test-secret-key-minimum-32bytes!", -60);
        User user = new User();
        user.setId(42L);
        user.setEmail("citizen@example.com");
        user.setFullName("Citizen Tester");
        user.setRole("Citizen");

        String token = jwtService.generateToken(user);
        JwtService.JwtValidationException ex = assertThrows(
                JwtService.JwtValidationException.class,
                () -> jwtService.parseAndValidate(token)
        );
        assertEquals("TOKEN_EXPIRED", ex.getErrorCode());
    }
}
