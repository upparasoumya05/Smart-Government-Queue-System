package com.smartqueue.backend;

import com.smartqueue.backend.dto.LoginRequest;
import com.smartqueue.backend.entity.User;
import com.smartqueue.backend.repository.StaffRepository;
import com.smartqueue.backend.repository.UserRepository;
import com.smartqueue.backend.security.JwtService;
import com.smartqueue.backend.service.UserService;
import com.smartqueue.backend.service.UserService.AdminBootstrapOutcome;
import com.smartqueue.backend.service.UserService.AdminBootstrapResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import tools.jackson.databind.ObjectMapper;

import java.lang.reflect.Field;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AdminBootstrapTests {

    private UserRepository userRepository;
    private StaffRepository staffRepository;
    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private UserService userService;

    @BeforeEach
    void setUp() throws Exception {
        userRepository = mock(UserRepository.class);
        staffRepository = mock(StaffRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        jwtService = new JwtService(new ObjectMapper());
        Field secretField = JwtService.class.getDeclaredField("configuredSecret");
        secretField.setAccessible(true);
        secretField.set(jwtService, "test-jwt-secret-key-for-admin-bootstrap-tests-32b");
        Field expField = JwtService.class.getDeclaredField("expirationSeconds");
        expField.setAccessible(true);
        expField.setLong(jwtService, 3600L);
        var initMethod = JwtService.class.getDeclaredMethod("initKey");
        initMethod.setAccessible(true);
        initMethod.invoke(jwtService);
        userService = new UserService(userRepository, staffRepository, passwordEncoder, jwtService);
    }

    @Test
    void returnsMissingErrorWithoutCreatingDefaultWhenEnvVarsMissing() {
        when(userRepository.countByRoleIgnoreCase("Admin")).thenReturn(0L);

        AdminBootstrapResult result = userService.initializeFirstAdmin(null, null, null, null);

        assertEquals(AdminBootstrapOutcome.MISSING_CREDENTIALS, result.outcome());
        verify(userRepository, never()).save(any());
    }

    @Test
    void createsFirstAdminWithBCryptHashWhenZeroAdminsExist() {
        when(userRepository.countByRoleIgnoreCase("Admin")).thenReturn(0L);
        when(userRepository.existsByEmail("root.admin@smartqueue.test")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(99L);
            return u;
        });

        AdminBootstrapResult result = userService.initializeFirstAdmin(
                "Root.Admin@smartqueue.test", "StrongPass#2026", "Chief Admin", "9876543210");

        assertEquals(AdminBootstrapOutcome.CREATED, result.outcome());
        assertFalse(result.detail().contains("StrongPass#2026"));

        verify(userRepository).save(argThat(saved ->
                "root.admin@smartqueue.test".equals(saved.getEmail())
                        && "Admin".equals(saved.getRole())
                        && "Active".equals(saved.getStatus())
                        && !"StrongPass#2026".equals(saved.getPasswordHash())
                        && passwordEncoder.matches("StrongPass#2026", saved.getPasswordHash())
        ));
    }

    @Test
    void skipsWithoutOverwritingWhenAdminAlreadyExists() {
        when(userRepository.countByRoleIgnoreCase("Admin")).thenReturn(1L);

        AdminBootstrapResult result = userService.initializeFirstAdmin(
                "other.admin@smartqueue.test", "OtherPass#999", null, null);

        assertEquals(AdminBootstrapOutcome.SKIPPED_ALREADY_EXISTS, result.outcome());
        verify(userRepository, never()).save(any());
    }

    @Test
    void concurrentBootstrapCreatesOnlyOneAdmin() throws Exception {
        AtomicInteger adminCount = new AtomicInteger(0);
        when(userRepository.countByRoleIgnoreCase("Admin")).thenAnswer(inv -> (long) adminCount.get());
        when(userRepository.existsByEmail(anyString())).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            adminCount.incrementAndGet();
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch startGate = new CountDownLatch(1);
        try {
            Future<AdminBootstrapResult> f1 = pool.submit(() -> {
                startGate.await();
                return userService.initializeFirstAdmin("admin@test.local", "Pass#1234", null, null);
            });
            Future<AdminBootstrapResult> f2 = pool.submit(() -> {
                startGate.await();
                return userService.initializeFirstAdmin("admin@test.local", "Pass#1234", null, null);
            });
            startGate.countDown();

            AdminBootstrapResult r1 = f1.get();
            AdminBootstrapResult r2 = f2.get();
            assertEquals(1, adminCount.get());
            assertTrue(
                    (r1.outcome() == AdminBootstrapOutcome.CREATED && r2.outcome() == AdminBootstrapOutcome.SKIPPED_ALREADY_EXISTS)
                            || (r2.outcome() == AdminBootstrapOutcome.CREATED && r1.outcome() == AdminBootstrapOutcome.SKIPPED_ALREADY_EXISTS)
            );
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void adminLoginEnforcesActiveAdminAndRejectsOtherRolesOrInvalidPassword() {
        User admin = new User();
        admin.setId(10L);
        admin.setFullName("Chief Admin");
        admin.setEmail("admin@smartqueue.test");
        admin.setMobile("9876543210");
        admin.setPasswordHash(passwordEncoder.encode("AdminPass#1"));
        admin.setRole("Admin");
        admin.setStatus("Active");

        User citizen = new User();
        citizen.setId(11L);
        citizen.setFullName("Citizen User");
        citizen.setEmail("citizen@smartqueue.test");
        citizen.setMobile("9876543211");
        citizen.setPasswordHash(passwordEncoder.encode("CitizenPass#1"));
        citizen.setRole("Citizen");
        citizen.setStatus("Active");

        when(userRepository.findByEmail("admin@smartqueue.test")).thenReturn(Optional.of(admin));
        when(userRepository.findByEmail("citizen@smartqueue.test")).thenReturn(Optional.of(citizen));

        // 1. Valid active ADMIN login succeeds
        LoginRequest validAdmin = new LoginRequest();
        validAdmin.setEmail("admin@smartqueue.test");
        validAdmin.setPassword("AdminPass#1");
        Map<String, Object> loginRes = userService.login(validAdmin, "ADMIN");
        assertEquals("ADMIN", loginRes.get("normalizedRole"));
        assertNotNull(loginRes.get("token"));

        // 2. Wrong password rejected
        LoginRequest wrongPass = new LoginRequest();
        wrongPass.setEmail("admin@smartqueue.test");
        wrongPass.setPassword("WrongPass");
        assertThrows(SecurityException.class, () -> userService.login(wrongPass, "ADMIN"));

        // 3. Citizen rejected on ADMIN portal
        LoginRequest citOnAdmin = new LoginRequest();
        citOnAdmin.setEmail("citizen@smartqueue.test");
        citOnAdmin.setPassword("CitizenPass#1");
        SecurityException roleEx = assertThrows(SecurityException.class, () -> userService.login(citOnAdmin, "ADMIN"));
        assertEquals("Access denied for this portal role.", roleEx.getMessage());

        // 4. Existing Citizen login preserved
        Map<String, Object> citRes = userService.login(citOnAdmin, "CITIZEN");
        assertEquals("CITIZEN", citRes.get("normalizedRole"));

        // 5. Inactive ADMIN rejected
        admin.setStatus("Inactive");
        assertThrows(IllegalStateException.class, () -> userService.login(validAdmin, "ADMIN"));
    }
}
