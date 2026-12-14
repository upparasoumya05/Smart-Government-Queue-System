package com.smartqueue.backend.config;

import com.smartqueue.backend.service.UserService;
import com.smartqueue.backend.service.UserService.AdminBootstrapOutcome;
import com.smartqueue.backend.service.UserService.AdminBootstrapResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

@Component
public class AdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);
    private static final String MYSQL_ADVISORY_LOCK_NAME = "smartqueue_admin_bootstrap_lock";
    private static final int LOCK_TIMEOUT_SECONDS = 10;

    private final UserService userService;
    private final Environment environment;
    private final DataSource dataSource;

    public AdminBootstrapRunner(
            UserService userService,
            Environment environment,
            DataSource dataSource) {
        this.userService = userService;
        this.environment = environment;
        this.dataSource = dataSource;
    }

    @Override
    public void run(ApplicationArguments args) {
        String email = environment.getProperty("SMARTQUEUE_ADMIN_EMAIL");
        String password = environment.getProperty("SMARTQUEUE_ADMIN_PASSWORD");
        String fullName = environment.getProperty("SMARTQUEUE_ADMIN_NAME");
        String mobile = environment.getProperty("SMARTQUEUE_ADMIN_MOBILE");

        AdminBootstrapResult result = executeWithAdvisoryLock(
                () -> userService.initializeFirstAdmin(email, password, fullName, mobile));

        if (result.outcome() == AdminBootstrapOutcome.CREATED) {
            log.info("[SmartQueue Bootstrap] {}", result.detail());
        } else if (result.outcome() == AdminBootstrapOutcome.SKIPPED_ALREADY_EXISTS) {
            log.info("[SmartQueue Bootstrap] {} Existing administrator details were not modified.", result.detail());
        } else {
            log.error("[SmartQueue Bootstrap ERROR] {} No default ADMIN account was created.", result.detail());
        }
    }

    private AdminBootstrapResult executeWithAdvisoryLock(java.util.function.Supplier<AdminBootstrapResult> action) {
        try (Connection conn = dataSource.getConnection()) {
            String dbProduct = conn.getMetaData().getDatabaseProductName();
            boolean isMySql = dbProduct != null && dbProduct.toLowerCase().contains("mysql");
            if (!isMySql) {
                return action.get();
            }

            boolean lockAcquired = false;
            try {
                try (PreparedStatement lockStmt = conn.prepareStatement("SELECT GET_LOCK(?, ?)")) {
                    lockStmt.setString(1, MYSQL_ADVISORY_LOCK_NAME);
                    lockStmt.setInt(2, LOCK_TIMEOUT_SECONDS);
                    try (ResultSet rs = lockStmt.executeQuery()) {
                        lockAcquired = rs.next() && rs.getInt(1) == 1;
                    }
                }

                if (!lockAcquired) {
                    throw new IllegalStateException("Timed out waiting for MySQL admin bootstrap advisory lock.");
                }

                return action.get();
            } finally {
                if (lockAcquired) {
                    try (PreparedStatement unlockStmt = conn.prepareStatement("SELECT RELEASE_LOCK(?)")) {
                        unlockStmt.setString(1, MYSQL_ADVISORY_LOCK_NAME);
                        unlockStmt.execute();
                    } catch (SQLException ex) {
                        log.warn("[SmartQueue Bootstrap] Failed to release advisory lock cleanly: {}", ex.getMessage());
                    }
                }
            }
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to coordinate startup admin initialization with database.", ex);
        }
    }
}
