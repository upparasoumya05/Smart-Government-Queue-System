package com.smartqueue.backend.service;

import com.smartqueue.backend.entity.Department;
import com.smartqueue.backend.entity.Token;
import com.smartqueue.backend.entity.User;

import com.smartqueue.backend.repository.DepartmentRepository;
import com.smartqueue.backend.repository.ServiceRepository;
import com.smartqueue.backend.repository.TokenRepository;
import com.smartqueue.backend.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class TokenService {

    private static final List<String> ACTIVE_TOKEN_STATUSES =
            List.of("Waiting", "Called", "In Progress");

    private final TokenRepository tokenRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final ServiceRepository serviceRepository;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;

    public TokenService(
            TokenRepository tokenRepository,
            UserRepository userRepository,
            DepartmentRepository departmentRepository,
            ServiceRepository serviceRepository,
            PasswordEncoder passwordEncoder,
            NotificationService notificationService) {

        this.tokenRepository = tokenRepository;
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.serviceRepository = serviceRepository;
        this.passwordEncoder = passwordEncoder;
        this.notificationService = notificationService;
    }

    // Generate a new online citizen token (existing behavior preserved)
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Token generateToken(
            Long citizenId,
            Long departmentId,
            Long serviceId) {
        return createTokenInternal(citizenId, departmentId, serviceId, "Online");
    }

    // Generate a walk-in or assisted walk-in token reusing the same token pipeline
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Token generateWalkInToken(
            Long citizenId,
            String fullName,
            String mobile,
            String email,
            Long departmentId,
            Long serviceId,
            String tokenType) {

        User citizen;

        if (citizenId != null) {
            citizen = userRepository.findById(citizenId)
                    .orElseThrow(() -> new RuntimeException("Registered citizen not found"));
        } else {
            if (fullName == null || fullName.isBlank()) {
                throw new IllegalArgumentException("Citizen name is required");
            }
            if (mobile == null || !mobile.trim().matches("^[6-9]\\d{9}$")) {
                throw new IllegalArgumentException("Please enter a valid 10-digit mobile number");
            }

            String trimmedMobile = mobile.trim();
            String normalizedEmail = (email != null && !email.isBlank())
                    ? email.trim().toLowerCase()
                    : null;

            citizen = (normalizedEmail != null
                    ? userRepository.findByEmail(normalizedEmail).orElse(null)
                    : null);

            if (citizen == null) {
                citizen = userRepository.findFirstByMobile(trimmedMobile).orElse(null);
            }

            if (citizen == null) {
                User walkInUser = new User();
                walkInUser.setFullName(fullName.trim());
                walkInUser.setMobile(trimmedMobile);
                walkInUser.setEmail(normalizedEmail != null
                        ? normalizedEmail
                        : "walkin." + trimmedMobile + "." + UUID.randomUUID().toString().substring(0, 6) + "@smartqueue.local");
                walkInUser.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
                walkInUser.setRole("Citizen");
                walkInUser.setStatus("Active");
                citizen = userRepository.save(walkInUser);
            }
        }

        // Prevent duplicate active walk-in request for the same citizen, department, and service
        if (tokenRepository.existsByCitizenIdAndDepartmentIdAndServiceIdAndStatusIn(
                citizen.getId(), departmentId, serviceId, ACTIVE_TOKEN_STATUSES)) {
            throw new IllegalStateException(
                    "This citizen already has an active token waiting or in progress for the selected service.");
        }

        String resolvedType = (tokenType != null && !tokenType.isBlank())
                ? tokenType.trim()
                : "Walk-in";

        return createTokenInternal(citizen.getId(), departmentId, serviceId, resolvedType);
    }

    private Token createTokenInternal(
            Long citizenId,
            Long departmentId,
            Long serviceId,
            String tokenType) {

        // Lock selected service row first inside READ_COMMITTED transaction to serialize concurrent sequence numbering
        com.smartqueue.backend.entity.Service selectedService =
                serviceRepository.findByIdForUpdate(serviceId)
                        .orElseThrow(() -> new RuntimeException("Service not found"));

        User citizen = userRepository.findById(citizenId)
                .orElseThrow(() -> new RuntimeException("Citizen not found"));

        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new RuntimeException("Department not found"));

        if (department.getStatus() != null && !"Active".equalsIgnoreCase(department.getStatus())) {
            throw new IllegalStateException("Selected department is currently inactive");
        }

        if (!selectedService.getDepartment().getId().equals(departmentId)) {
            throw new IllegalArgumentException(
                    "Selected service does not belong to this department");
        }

        if (selectedService.getStatus() != null && !"Active".equalsIgnoreCase(selectedService.getStatus())) {
            throw new IllegalStateException("Selected service is currently inactive");
        }

        if (tokenRepository.existsByCitizenIdAndDepartmentIdAndServiceIdAndStatusIn(
                citizenId, departmentId, serviceId, ACTIVE_TOKEN_STATUSES)) {
            throw new IllegalStateException(
                    "An active token already exists for this citizen and service.");
        }

        LocalDate today = LocalDate.now();
        LocalDateTime dayStart = today.atStartOfDay();
        LocalDateTime dayEnd = today.plusDays(1).atStartOfDay();

        long count = tokenRepository
                .countByDepartmentIdAndServiceIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                        departmentId, serviceId, dayStart, dayEnd);

        long nextNumber = count + 1;
        String datePart = today.format(DateTimeFormatter.ofPattern("yyyyMMdd"));

        String tokenNumber = buildTokenNumber(departmentId, serviceId, datePart, nextNumber);
        while (tokenRepository.existsByTokenNumber(tokenNumber)) {
            nextNumber++;
            tokenNumber = buildTokenNumber(departmentId, serviceId, datePart, nextNumber);
        }

        Token token = new Token();
        token.setTokenNumber(tokenNumber);
        token.setCitizen(citizen);
        token.setDepartment(department);
        token.setService(selectedService);
        token.setTokenType(tokenType);
        token.setStatus("Waiting");
        token.setCreatedAt(LocalDateTime.now());

        Token savedToken = tokenRepository.save(token);
        notificationService.notifyTokenGenerated(savedToken);
        return savedToken;
    }

    private String buildTokenNumber(Long departmentId, Long serviceId, String datePart, long seq) {
        return "D" + departmentId
                + "-S" + serviceId
                + "-" + datePart
                + "-" + String.format("%04d", seq);
    }

    // Get token history for a citizen
    public List<Token> getTokenHistory(Long citizenId) {
        if (!userRepository.existsById(citizenId)) {
            throw new RuntimeException("Citizen not found");
        }
        return tokenRepository.findByCitizenIdOrderByCreatedAtDesc(citizenId);
    }

    // Search token using token number
    public Token trackToken(String tokenNumber) {
        return tokenRepository.findByTokenNumber(tokenNumber)
                .orElseThrow(() -> new RuntimeException("Token not found"));
    }
}
