package com.smartqueue.backend.controller;

import com.smartqueue.backend.entity.Staff;
import com.smartqueue.backend.repository.StaffRepository;
import com.smartqueue.backend.security.SecurityUtils;
import com.smartqueue.backend.security.SmartQueuePrincipal;
import com.smartqueue.backend.service.StaffQueueService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/staff/queue")
@CrossOrigin(origins = "http://localhost:5173")
public class StaffQueueController {

    private final StaffQueueService staffQueueService;
    private final StaffRepository staffRepository;

    public StaffQueueController(
            StaffQueueService staffQueueService,
            StaffRepository staffRepository) {
        this.staffQueueService = staffQueueService;
        this.staffRepository = staffRepository;
    }

    // Get full queue state (waiting, current, skipped, stats) for a counter
    @GetMapping("/counter/{counterId}")
    public ResponseEntity<?> getCounterQueue(@PathVariable Long counterId) {
        Long authorizedCounterId = resolveAuthorizedCounterId(counterId, true);
        return handle(() -> ResponseEntity.ok(staffQueueService.getCounterQueue(authorizedCounterId)));
    }

    // Get currently serving/called token for a counter
    @GetMapping("/counter/{counterId}/current")
    public ResponseEntity<?> getCurrentToken(@PathVariable Long counterId) {
        Long authorizedCounterId = resolveAuthorizedCounterId(counterId, true);
        return handle(() -> {
            Map<String, Object> current = staffQueueService.getCurrentToken(authorizedCounterId);
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("currentToken", current);
            return ResponseEntity.ok(body);
        });
    }

    // Call the oldest eligible Waiting token for the counter's department
    @PostMapping("/counter/{counterId}/call-next")
    public ResponseEntity<?> callNextToken(@PathVariable Long counterId) {
        Long authorizedCounterId = resolveAuthorizedCounterId(counterId, true);
        return handle(() -> {
            Map<String, Object> token = staffQueueService.callNextToken(authorizedCounterId);
            return ResponseEntity.ok(Map.of(
                    "message", "Token " + token.get("tokenNumber") + " called.",
                    "token", token
            ));
        });
    }

    // Call a specific Waiting token for a counter
    @PostMapping("/tokens/{tokenId}/call")
    public ResponseEntity<?> callSpecificToken(
            @PathVariable Long tokenId,
            @RequestParam Long counterId) {
        Long authorizedCounterId = resolveAuthorizedCounterId(counterId, true);
        return handle(() -> {
            Map<String, Object> token = staffQueueService.callSpecificToken(tokenId, authorizedCounterId);
            return ResponseEntity.ok(Map.of(
                    "message", "Token " + token.get("tokenNumber") + " called.",
                    "token", token
            ));
        });
    }

    // Start service (Called -> In Progress)
    @PatchMapping("/tokens/{tokenId}/start")
    public ResponseEntity<?> startService(
            @PathVariable Long tokenId,
            @RequestParam(required = false) Long counterId) {
        Long authorizedCounterId = resolveAuthorizedCounterId(counterId, false);
        return handle(() -> {
            Map<String, Object> token = staffQueueService.startService(tokenId, authorizedCounterId);
            return ResponseEntity.ok(Map.of(
                    "message", "Service started for token " + token.get("tokenNumber") + ".",
                    "token", token
            ));
        });
    }

    // Complete service (In Progress -> Completed)
    @PatchMapping("/tokens/{tokenId}/complete")
    public ResponseEntity<?> completeService(
            @PathVariable Long tokenId,
            @RequestParam(required = false) Long counterId) {
        Long authorizedCounterId = resolveAuthorizedCounterId(counterId, false);
        return handle(() -> {
            Map<String, Object> token = staffQueueService.completeService(tokenId, authorizedCounterId);
            return ResponseEntity.ok(Map.of(
                    "message", "Service completed for token " + token.get("tokenNumber") + ".",
                    "token", token
            ));
        });
    }

    // Skip token (Waiting / Called / In Progress -> Skipped)
    @PatchMapping("/tokens/{tokenId}/skip")
    public ResponseEntity<?> skipToken(
            @PathVariable Long tokenId,
            @RequestParam(required = false) Long counterId) {
        Long authorizedCounterId = resolveAuthorizedCounterId(counterId, false);
        return handle(() -> {
            Map<String, Object> token = staffQueueService.skipToken(tokenId, authorizedCounterId);
            return ResponseEntity.ok(Map.of(
                    "message", "Token " + token.get("tokenNumber") + " skipped.",
                    "token", token
            ));
        });
    }

    // Recall an already Called or Skipped token
    @PatchMapping("/tokens/{tokenId}/recall")
    public ResponseEntity<?> recallToken(
            @PathVariable Long tokenId,
            @RequestParam(required = false) Long counterId) {
        Long authorizedCounterId = resolveAuthorizedCounterId(counterId, false);
        return handle(() -> {
            Map<String, Object> token = staffQueueService.recallToken(tokenId, authorizedCounterId);
            return ResponseEntity.ok(Map.of(
                    "message", "Token " + token.get("tokenNumber") + " recalled.",
                    "token", token
            ));
        });
    }

    private Long resolveAuthorizedCounterId(Long requestedCounterId, boolean counterRequired) {
        SmartQueuePrincipal principal = SecurityUtils.requirePrincipal();

        if (principal.hasRole("ADMIN")) {
            return requestedCounterId;
        }

        if (!principal.hasRole("STAFF") || principal.getStaffId() == null) {
            throw new AccessDeniedException("Only authorized counter staff may manage queues.");
        }

        Staff staff = staffRepository.findById(principal.getStaffId())
                .orElseThrow(() -> new AccessDeniedException("Staff profile not found."));

        if (!"Active".equalsIgnoreCase(staff.getStatus())) {
            throw new AccessDeniedException("Staff account is inactive.");
        }

        if (staff.getCounter() == null) {
            throw new AccessDeniedException("No service counter is assigned to your staff account.");
        }

        Long assignedCounterId = staff.getCounter().getId();
        if (requestedCounterId != null && !assignedCounterId.equals(requestedCounterId)) {
            throw new AccessDeniedException(
                    "Access denied. You are only authorized to manage counter " + staff.getCounter().getName() + ".");
        }

        return counterRequired || requestedCounterId == null ? assignedCounterId : requestedCounterId;
    }

    @FunctionalInterface
    private interface Action {
        ResponseEntity<?> execute();
    }

    private ResponseEntity<?> handle(Action action) {
        try {
            return action.execute();
        } catch (AccessDeniedException ex) {
            throw ex;
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", ex.getMessage()));
        } catch (RuntimeException ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", ex.getMessage() != null ? ex.getMessage() : "Queue operation failed"));
        }
    }
}
