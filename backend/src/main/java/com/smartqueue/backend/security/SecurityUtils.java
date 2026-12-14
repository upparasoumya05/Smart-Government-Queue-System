package com.smartqueue.backend.security;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static SmartQueuePrincipal getCurrentPrincipal() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof SmartQueuePrincipal principal)) {
            return null;
        }
        return principal;
    }

    public static SmartQueuePrincipal requirePrincipal() {
        SmartQueuePrincipal principal = getCurrentPrincipal();
        if (principal == null) {
            throw new AccessDeniedException("Authentication is required.");
        }
        return principal;
    }

    public static void enforceCitizenAccess(Long requestedCitizenId) {
        SmartQueuePrincipal principal = requirePrincipal();
        if (principal.hasRole("ADMIN")) {
            return;
        }
        if (!principal.hasRole("CITIZEN")) {
            throw new AccessDeniedException("Only authorized citizens may access citizen token resources.");
        }
        if (requestedCitizenId == null || !principal.getUserId().equals(requestedCitizenId)) {
            throw new AccessDeniedException("Access denied. Citizens can only access their own records.");
        }
    }
}
