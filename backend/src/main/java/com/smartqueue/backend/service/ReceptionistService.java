package com.smartqueue.backend.service;

import com.smartqueue.backend.entity.Counter;
import com.smartqueue.backend.entity.Staff;
import com.smartqueue.backend.entity.Token;
import com.smartqueue.backend.entity.User;
import com.smartqueue.backend.repository.StaffRepository;
import com.smartqueue.backend.repository.TokenRepository;
import com.smartqueue.backend.repository.UserRepository;
import com.smartqueue.backend.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class ReceptionistService {

    private final UserRepository userRepository;
    private final StaffRepository staffRepository;
    private final TokenRepository tokenRepository;
    private final TokenService tokenService;
    private final StaffQueueService staffQueueService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public ReceptionistService(
            UserRepository userRepository,
            StaffRepository staffRepository,
            TokenRepository tokenRepository,
            TokenService tokenService,
            StaffQueueService staffQueueService,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.staffRepository = staffRepository;
        this.tokenRepository = tokenRepository;
        this.tokenService = tokenService;
        this.staffQueueService = staffQueueService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> loginReceptionist(String email, String password) {
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            throw new IllegalArgumentException("Email and password are required.");
        }

        String normalizedEmail = email.trim().toLowerCase();
        Optional<User> userOpt = userRepository.findByEmail(normalizedEmail);
        Staff linkedStaff = staffRepository.findByEmail(normalizedEmail).orElse(null);

        if (userOpt.isEmpty()) {
            if (linkedStaff != null) {
                if (!"Receptionist".equalsIgnoreCase(linkedStaff.getRole())) {
                    throw new SecurityException(
                            "Access denied. Only authorized Receptionist accounts can access this portal.");
                }
                throw new SecurityException(
                        "Account not activated yet. Please use First-Time Account Activation with your Employee ID to set a password.");
            }
            throw new SecurityException("Invalid email or password.");
        }

        User user = userOpt.get();
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new SecurityException("Invalid email or password.");
        }

        if (!"Active".equalsIgnoreCase(user.getStatus())) {
            throw new IllegalStateException("Receptionist account is inactive.");
        }

        if (user.getStaff() != null) {
            linkedStaff = user.getStaff();
        }

        boolean isReceptionistRole = "Receptionist".equalsIgnoreCase(user.getRole())
                || (linkedStaff != null && "Receptionist".equalsIgnoreCase(linkedStaff.getRole()));

        if (!isReceptionistRole) {
            throw new SecurityException(
                    "Access denied. Only authorized Receptionist accounts can access this portal.");
        }

        if (linkedStaff != null && !"Active".equalsIgnoreCase(linkedStaff.getStatus())) {
            throw new IllegalStateException("Receptionist staff profile is inactive.");
        }

        String jwt = jwtService.generateToken(user);
        Map<String, Object> profile = buildReceptionistProfile(user, linkedStaff);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Receptionist login successful");
        response.put("token", jwt);
        response.put("tokenType", "Bearer");
        response.put("expiresInSeconds", jwtService.getExpirationSeconds());
        response.put("receptionist", profile);
        return response;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> searchCitizens(String query) {
        if (query == null || query.isBlank()) {
            return List.of();
        }

        return userRepository.searchCitizens(query.trim()).stream()
                .limit(15)
                .map(citizen -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", citizen.getId());
                    item.put("fullName", citizen.getFullName());
                    item.put("email", citizen.getEmail());
                    item.put("mobile", citizen.getMobile());
                    item.put("status", citizen.getStatus());
                    return item;
                })
                .toList();
    }

    @Transactional
    public Map<String, Object> createWalkInToken(
            Long citizenId,
            String fullName,
            String mobile,
            String email,
            Long departmentId,
            Long serviceId,
            String tokenType) {
        if (departmentId == null || serviceId == null) {
            throw new IllegalArgumentException("Department and service are required.");
        }

        Token savedToken = tokenService.generateWalkInToken(
                citizenId,
                fullName,
                mobile,
                email,
                departmentId,
                serviceId,
                tokenType
        );

        return staffQueueService.toTokenMap(savedToken);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getReceptionistQueue(Long counterId) {
        Map<String, Object> counterQueue = staffQueueService.getCounterQueue(counterId);

        @SuppressWarnings("unchecked")
        Map<String, Object> counterInfo = (Map<String, Object>) counterQueue.get("counter");
        Long departmentId = ((Number) counterInfo.get("departmentId")).longValue();

        List<Token> deptTokens = tokenRepository.findByDepartmentIdOrderByCreatedAtDescIdDesc(departmentId);
        List<Map<String, Object>> allDepartmentTokens = deptTokens.stream()
                .map(staffQueueService::toTokenMap)
                .toList();

        long walkInCount = deptTokens.stream()
                .filter(t -> t.getTokenType() != null && !t.getTokenType().equalsIgnoreCase("Online"))
                .count();
        long departmentWaitingCount = deptTokens.stream()
                .filter(t -> "Waiting".equalsIgnoreCase(t.getStatus()))
                .count();
        long departmentCompletedCount = deptTokens.stream()
                .filter(t -> "Completed".equalsIgnoreCase(t.getStatus()))
                .count();

        Map<String, Object> response = new LinkedHashMap<>(counterQueue);
        response.put("departmentTokens", allDepartmentTokens);
        response.put("receptionStats", Map.of(
                "totalDepartmentTokens", deptTokens.size(),
                "walkInTokens", walkInCount,
                "waitingTokens", departmentWaitingCount,
                "completedTokens", departmentCompletedCount
        ));

        return response;
    }

    private Map<String, Object> buildReceptionistProfile(User user, Staff staff) {
        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("id", user.getId());
        profile.put("userId", user.getId());
        profile.put("staffId", staff != null ? staff.getId() : null);
        profile.put("employeeId", staff != null ? staff.getEmployeeId() : "REC-USER");
        profile.put("fullName", staff != null ? staff.getFullName() : user.getFullName());
        profile.put("email", staff != null ? staff.getEmail() : user.getEmail());
        profile.put("mobile", staff != null ? staff.getMobile() : user.getMobile());
        profile.put("role", "Receptionist");
        profile.put("departmentId", staff != null && staff.getDepartment() != null ? staff.getDepartment().getId() : null);
        profile.put("departmentName", staff != null && staff.getDepartment() != null ? staff.getDepartment().getName() : null);

        Counter counter = staff != null ? staff.getCounter() : null;
        profile.put("counterId", counter != null ? counter.getId() : null);
        profile.put("counterName", counter != null ? counter.getName() : null);
        profile.put("counterNumber", counter != null ? counter.getCounterNumber() : null);
        profile.put("status", staff != null ? staff.getStatus() : user.getStatus());
        return profile;
    }
}
