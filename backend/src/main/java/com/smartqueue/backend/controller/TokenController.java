
package com.smartqueue.backend.controller;

import com.smartqueue.backend.entity.Token;
import com.smartqueue.backend.security.SecurityUtils;
import com.smartqueue.backend.security.SmartQueuePrincipal;
import com.smartqueue.backend.service.TokenService;

import jakarta.validation.constraints.Positive;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/tokens")
@CrossOrigin(origins = "http://localhost:5173")
@Validated
public class TokenController {

    private final TokenService tokenService;

    public TokenController(TokenService tokenService) {
        this.tokenService = tokenService;
    }

    // Generate a new token
    @PostMapping
    public ResponseEntity<?> generateToken(
            @RequestParam @Positive(message = "Invalid citizenId") Long citizenId,
            @RequestParam @Positive(message = "Invalid departmentId") Long departmentId,
            @RequestParam @Positive(message = "Invalid serviceId") Long serviceId) {

        SecurityUtils.enforceCitizenAccess(citizenId);

        try {
            Token token = tokenService.generateToken(
                    citizenId, departmentId, serviceId);

            return ResponseEntity.ok(convertTokenToMap(token));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", ex.getMessage()));
        } catch (RuntimeException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", ex.getMessage()));
        }
    }

    // Get token history of a citizen
    @GetMapping("/citizen/{citizenId}")
    public ResponseEntity<?> getTokenHistory(
            @PathVariable @Positive(message = "Invalid citizenId") Long citizenId) {

        SecurityUtils.enforceCitizenAccess(citizenId);

        List<Token> tokens =
                tokenService.getTokenHistory(citizenId);

        List<Map<String, Object>> response = tokens.stream()
                .map(this::convertTokenToMap)
                .collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }

    // Track token using token number
    @GetMapping("/track/{tokenNumber}")
    public ResponseEntity<?> trackToken(
            @PathVariable String tokenNumber) {

        if (tokenNumber == null || tokenNumber.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Token number is required."));
        }

        try {
            Token token = tokenService.trackToken(tokenNumber.trim());

            SmartQueuePrincipal principal = SecurityUtils.requirePrincipal();
            if (principal.hasRole("CITIZEN")
                    && (token.getCitizen() == null || !principal.getUserId().equals(token.getCitizen().getId()))) {
                throw new AccessDeniedException("Access denied. Citizens can only track their own tokens.");
            }

            return ResponseEntity.ok(convertTokenToMap(token));
        } catch (AccessDeniedException ex) {
            throw ex;
        } catch (RuntimeException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", ex.getMessage() != null ? ex.getMessage() : "Token not found"));
        }
    }

    // Convert token details into JSON response
    private Map<String, Object> convertTokenToMap(Token token) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("id", token.getId());
        response.put("tokenNumber", token.getTokenNumber());
        response.put("citizenId", token.getCitizen().getId());
        response.put("departmentId", token.getDepartment().getId());
        response.put("departmentName", token.getDepartment().getName());
        response.put("serviceId", token.getService().getId());
        response.put("serviceName", token.getService().getName());
        response.put("tokenType", token.getTokenType());
        response.put("status", token.getStatus());
        response.put("createdAt", token.getCreatedAt());

        return response;
    }
}
