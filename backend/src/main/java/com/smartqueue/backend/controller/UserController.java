package com.smartqueue.backend.controller;

import com.smartqueue.backend.dto.LoginRequest;
import com.smartqueue.backend.dto.RegisterRequest;
import com.smartqueue.backend.dto.StaffActivationRequest;
import com.smartqueue.backend.security.SecurityUtils;
import com.smartqueue.backend.security.SmartQueuePrincipal;
import com.smartqueue.backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    // Citizen Registration using RegisterRequest DTO (with plaintext password -> BCrypt)
    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@Valid @RequestBody RegisterRequest request) {
        try {
            return ResponseEntity.ok(userService.registerCitizen(request));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    // Unified JWT Login (supports CITIZEN, RECEPTIONIST, STAFF, ADMIN + optional expectedRole enforcement)
    @PostMapping("/login")
    public ResponseEntity<?> loginUser(
            @Valid @RequestBody LoginRequest request,
            @RequestParam(required = false) String role) {
        try {
            return ResponseEntity.ok(userService.login(request, role));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", ex.getMessage()));
        }
    }

    // First-time activation for pre-existing Staff/Receptionist records without a User login yet
    @PostMapping("/staff/activate")
    public ResponseEntity<?> activateStaffAccount(@Valid @RequestBody StaffActivationRequest request) {
        try {
            return ResponseEntity.ok(userService.activateStaffAccount(request));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", ex.getMessage()));
        }
    }

    // Retrieve current authenticated user profile from JWT + live DB
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser() {
        SmartQueuePrincipal principal = SecurityUtils.requirePrincipal();
        return ResponseEntity.ok(userService.getCurrentUserProfile(principal));
    }
}
