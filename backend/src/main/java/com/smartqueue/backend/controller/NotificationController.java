package com.smartqueue.backend.controller;

import com.smartqueue.backend.security.SecurityUtils;
import com.smartqueue.backend.security.SmartQueuePrincipal;
import com.smartqueue.backend.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "http://localhost:5173")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping("/citizen/{citizenId}")
    public ResponseEntity<?> getCitizenNotifications(
            @PathVariable Long citizenId,
            @RequestParam(defaultValue = "false") boolean unreadOnly) {
        SecurityUtils.enforceCitizenAccess(citizenId);
        return handle(() -> ResponseEntity.ok(
                notificationService.getCitizenNotifications(citizenId, unreadOnly)
        ));
    }

    @GetMapping("/citizen/{citizenId}/unread-count")
    public ResponseEntity<?> getUnreadCount(@PathVariable Long citizenId) {
        SecurityUtils.enforceCitizenAccess(citizenId);
        return handle(() -> ResponseEntity.ok(
                notificationService.getUnreadCount(citizenId)
        ));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<?> markAsRead(
            @PathVariable Long id,
            @RequestParam(required = false) Long citizenId) {
        SmartQueuePrincipal principal = SecurityUtils.requirePrincipal();
        Long enforcedCitizenId;
        if (principal.hasRole("ADMIN")) {
            enforcedCitizenId = citizenId;
        } else {
            SecurityUtils.enforceCitizenAccess(citizenId != null ? citizenId : principal.getUserId());
            enforcedCitizenId = principal.getUserId();
        }
        return handle(() -> ResponseEntity.ok(
                notificationService.markAsRead(id, enforcedCitizenId)
        ));
    }

    @PatchMapping("/citizen/{citizenId}/read-all")
    public ResponseEntity<?> markAllAsRead(@PathVariable Long citizenId) {
        SecurityUtils.enforceCitizenAccess(citizenId);
        return handle(() -> ResponseEntity.ok(
                notificationService.markAllAsRead(citizenId)
        ));
    }

    @FunctionalInterface
    private interface Action {
        ResponseEntity<?> execute();
    }

    private ResponseEntity<?> handle(Action action) {
        try {
            return action.execute();
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", ex.getMessage()));
        } catch (RuntimeException ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", ex.getMessage() != null ? ex.getMessage() : "Notification operation failed"));
        }
    }
}
