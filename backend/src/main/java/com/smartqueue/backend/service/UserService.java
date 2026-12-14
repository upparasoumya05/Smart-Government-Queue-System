package com.smartqueue.backend.service;

import com.smartqueue.backend.dto.LoginRequest;
import com.smartqueue.backend.dto.RegisterRequest;
import com.smartqueue.backend.dto.StaffActivationRequest;
import com.smartqueue.backend.entity.Counter;
import com.smartqueue.backend.entity.Staff;
import com.smartqueue.backend.entity.User;
import com.smartqueue.backend.repository.StaffRepository;
import com.smartqueue.backend.repository.UserRepository;
import com.smartqueue.backend.security.JwtService;
import com.smartqueue.backend.security.SmartQueuePrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

@Service
public class UserService {

    public enum AdminBootstrapOutcome {
        CREATED,
        SKIPPED_ALREADY_EXISTS,
        MISSING_CREDENTIALS,
        INVALID_CONFIGURATION,
        EMAIL_CONFLICT
    }

    public record AdminBootstrapResult(AdminBootstrapOutcome outcome, String detail) {
    }

    private static final Object ADMIN_BOOTSTRAP_LOCK = new Object();
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final UserRepository userRepository;
    private final StaffRepository staffRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserService(
            UserRepository userRepository,
            StaffRepository staffRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.staffRepository = staffRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public Map<String, Object> registerCitizen(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalArgumentException("Email is already registered");
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setMobile(request.getMobile().trim());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole("Citizen");
        user.setStatus("Active");

        User saved = userRepository.save(user);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Registration successful");
        response.putAll(toSanitizedUserMap(saved));
        return response;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> login(LoginRequest request, String expectedRole) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new SecurityException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new SecurityException("Invalid email or password");
        }

        if (!"Active".equalsIgnoreCase(user.getStatus())) {
            throw new IllegalStateException("Account is inactive");
        }

        Staff staff = user.getStaff();
        if (staff != null && !"Active".equalsIgnoreCase(staff.getStatus())) {
            throw new IllegalStateException("Assigned staff profile is inactive");
        }

        if (expectedRole != null && !expectedRole.isBlank()) {
            String actualNormalized = JwtService.normalizeRole(user.getRole());
            String expectedNormalized = JwtService.normalizeRole(expectedRole);
            if (!actualNormalized.equals(expectedNormalized)) {
                throw new SecurityException("Access denied for this portal role.");
            }
        }

        return buildAuthPayload(user, "Login successful");
    }

    @Transactional
    public AdminBootstrapResult initializeFirstAdmin(
            String email,
            String password,
            String fullName,
            String mobile) {
        synchronized (ADMIN_BOOTSTRAP_LOCK) {
            if (userRepository.countByRoleIgnoreCase("Admin") > 0) {
                return new AdminBootstrapResult(
                        AdminBootstrapOutcome.SKIPPED_ALREADY_EXISTS,
                        "An ADMIN account already exists in the database.");
            }

            if (email == null || email.isBlank() || password == null || password.isBlank()) {
                return new AdminBootstrapResult(
                        AdminBootstrapOutcome.MISSING_CREDENTIALS,
                        "SMARTQUEUE_ADMIN_EMAIL and SMARTQUEUE_ADMIN_PASSWORD must be configured when no ADMIN exists.");
            }

            String normalizedEmail = email.trim().toLowerCase();
            if (!EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
                return new AdminBootstrapResult(
                        AdminBootstrapOutcome.INVALID_CONFIGURATION,
                        "SMARTQUEUE_ADMIN_EMAIL is not a valid email address.");
            }

            if (password.length() < 6) {
                return new AdminBootstrapResult(
                        AdminBootstrapOutcome.INVALID_CONFIGURATION,
                        "SMARTQUEUE_ADMIN_PASSWORD must be at least 6 characters long.");
            }

            if (userRepository.existsByEmail(normalizedEmail)) {
                return new AdminBootstrapResult(
                        AdminBootstrapOutcome.EMAIL_CONFLICT,
                        "Configured SMARTQUEUE_ADMIN_EMAIL already belongs to an existing non-Admin account.");
            }

            User admin = new User();
            admin.setFullName(fullName != null && !fullName.isBlank()
                    ? fullName.trim()
                    : "System Administrator");
            admin.setEmail(normalizedEmail);
            admin.setMobile(mobile != null && !mobile.isBlank()
                    ? mobile.trim()
                    : "9000000000");
            admin.setPasswordHash(passwordEncoder.encode(password));
            admin.setRole("Admin");
            admin.setStatus("Active");

            userRepository.save(admin);

            return new AdminBootstrapResult(
                    AdminBootstrapOutcome.CREATED,
                    "Initialized first ADMIN account for email: " + normalizedEmail);
        }
    }

    @Transactional
    public Map<String, Object> activateStaffAccount(StaffActivationRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        String trimmedEmployeeId = request.getEmployeeId().trim();

        Staff staff = staffRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new SecurityException("No staff record found for this email."));

        if (staff.getEmployeeId() == null || !staff.getEmployeeId().equalsIgnoreCase(trimmedEmployeeId)) {
            throw new SecurityException("Invalid email or Employee ID.");
        }

        if (!"Active".equalsIgnoreCase(staff.getStatus())) {
            throw new IllegalStateException("Staff account is inactive. Contact an administrator.");
        }

        User existingByStaff = userRepository.findByStaffId(staff.getId()).orElse(null);
        User existingByEmail = userRepository.findByEmail(normalizedEmail).orElse(null);

        if (existingByStaff != null || existingByEmail != null) {
            throw new IllegalStateException(
                    "Login password is already configured for this account. Please sign in normally or contact Admin.");
        }

        User newUser = new User();
        newUser.setFullName(staff.getFullName());
        newUser.setEmail(staff.getEmail().trim().toLowerCase());
        newUser.setMobile(staff.getMobile());
        newUser.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        newUser.setRole(staff.getRole());
        newUser.setStatus("Active");
        newUser.setStaff(staff);

        User saved = userRepository.save(newUser);
        return buildAuthPayload(saved, "Account activated successfully.");
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCurrentUserProfile(SmartQueuePrincipal principal) {
        User user = userRepository.findById(principal.getUserId())
                .orElseThrow(() -> new IllegalStateException("Authenticated user no longer exists."));
        return toSanitizedUserMap(user);
    }

    public Map<String, Object> buildAuthPayload(User user, String message) {
        String jwt = jwtService.generateToken(user);
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("message", message);
        payload.put("token", jwt);
        payload.put("tokenType", "Bearer");
        payload.put("expiresInSeconds", jwtService.getExpirationSeconds());
        payload.putAll(toSanitizedUserMap(user));
        return payload;
    }

    public Map<String, Object> toSanitizedUserMap(User user) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", user.getId());
        map.put("fullName", user.getFullName());
        map.put("email", user.getEmail());
        map.put("mobile", user.getMobile());
        map.put("role", user.getRole());
        map.put("normalizedRole", JwtService.normalizeRole(user.getRole()));
        map.put("status", user.getStatus());

        Staff staff = user.getStaff();
        if (staff != null) {
            Counter counter = staff.getCounter();
            map.put("staffId", staff.getId());
            map.put("employeeId", staff.getEmployeeId());
            map.put("departmentId", staff.getDepartment() != null ? staff.getDepartment().getId() : null);
            map.put("departmentName", staff.getDepartment() != null ? staff.getDepartment().getName() : null);
            map.put("counterId", counter != null ? counter.getId() : null);
            map.put("counterName", counter != null ? counter.getName() : null);
            map.put("counterNumber", counter != null ? counter.getCounterNumber() : null);
        }
        return map;
    }
}
