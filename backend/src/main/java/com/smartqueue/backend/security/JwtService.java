package com.smartqueue.backend.security;

import com.smartqueue.backend.entity.User;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class JwtService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();

    private final ObjectMapper objectMapper;

    @Value("${app.jwt.secret:}")
    private String configuredSecret;

    @Value("${app.jwt.expiration-seconds:28800}")
    private long expirationSeconds;

    private byte[] signingKey;

    public JwtService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @PostConstruct
    void initKey() {
        if (configuredSecret != null && !configuredSecret.isBlank()) {
            byte[] raw = configuredSecret.trim().getBytes(StandardCharsets.UTF_8);
            if (raw.length < 32) {
                try {
                    signingKey = MessageDigest.getInstance("SHA-256").digest(raw);
                } catch (Exception ex) {
                    throw new IllegalStateException("Unable to initialize JWT key", ex);
                }
            } else {
                signingKey = raw;
            }
        } else {
            // Generate cryptographically random key in memory when JWT_SECRET env var is unset
            byte[] generated = new byte[32];
            new SecureRandom().nextBytes(generated);
            signingKey = generated;
        }
    }

    public long getExpirationSeconds() {
        return expirationSeconds;
    }

    public String generateToken(User user) {
        if (user == null || user.getId() == null) {
            throw new IllegalArgumentException("User is required to generate JWT");
        }

        Instant now = Instant.now();
        Instant exp = now.plusSeconds(expirationSeconds);

        Map<String, Object> header = Map.of(
                "alg", "HS256",
                "typ", "JWT"
        );

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", user.getEmail());
        payload.put("uid", user.getId());
        payload.put("name", user.getFullName());
        payload.put("role", normalizeRole(user.getRole()));
        if (user.getStaff() != null) {
            payload.put("staffId", user.getStaff().getId());
            if (user.getStaff().getDepartment() != null) {
                payload.put("deptId", user.getStaff().getDepartment().getId());
            }
            if (user.getStaff().getCounter() != null) {
                payload.put("counterId", user.getStaff().getCounter().getId());
            }
        }
        payload.put("iat", now.getEpochSecond());
        payload.put("exp", exp.getEpochSecond());

        try {
            String encodedHeader = URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(header));
            String encodedPayload = URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(payload));
            String signingInput = encodedHeader + "." + encodedPayload;
            String signature = sign(signingInput);
            return signingInput + "." + signature;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to sign authentication token", ex);
        }
    }

    public Map<String, Object> parseAndValidate(String token) {
        if (token == null || token.isBlank()) {
            throw new JwtValidationException("INVALID_TOKEN", "Authentication token is missing.");
        }

        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new JwtValidationException("INVALID_TOKEN", "Malformed authentication token.");
        }

        String signingInput = parts[0] + "." + parts[1];
        String expectedSig = sign(signingInput);
        byte[] actualSigBytes = parts[2].getBytes(StandardCharsets.UTF_8);
        byte[] expectedSigBytes = expectedSig.getBytes(StandardCharsets.UTF_8);

        if (!MessageDigest.isEqual(actualSigBytes, expectedSigBytes)) {
            throw new JwtValidationException("INVALID_TOKEN", "Invalid authentication token signature.");
        }

        try {
            byte[] payloadBytes = URL_DECODER.decode(parts[1]);
            Map<String, Object> claims = objectMapper.readValue(
                    payloadBytes,
                    new TypeReference<Map<String, Object>>() {}
            );

            Object expObj = claims.get("exp");
            if (!(expObj instanceof Number)) {
                throw new JwtValidationException("INVALID_TOKEN", "Token expiration claim is missing.");
            }
            long expEpoch = ((Number) expObj).longValue();
            if (Instant.now().getEpochSecond() >= expEpoch) {
                throw new JwtValidationException("TOKEN_EXPIRED", "Authentication token has expired. Please log in again.");
            }

            if (!(claims.get("uid") instanceof Number) || claims.get("role") == null) {
                throw new JwtValidationException("INVALID_TOKEN", "Token claims are incomplete.");
            }

            return claims;
        } catch (JwtValidationException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new JwtValidationException("INVALID_TOKEN", "Unable to parse authentication token.");
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(signingKey, HMAC_ALGORITHM));
            byte[] signatureBytes = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return URL_ENCODER.encodeToString(signatureBytes);
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC signing failure", ex);
        }
    }

    public static String normalizeRole(String role) {
        if (role == null) return "CITIZEN";
        return role.trim().toUpperCase().replace(' ', '_');
    }

    public static class JwtValidationException extends RuntimeException {
        private final String errorCode;

        public JwtValidationException(String errorCode, String message) {
            super(message);
            this.errorCode = errorCode;
        }

        public String getErrorCode() {
            return errorCode;
        }
    }
}
