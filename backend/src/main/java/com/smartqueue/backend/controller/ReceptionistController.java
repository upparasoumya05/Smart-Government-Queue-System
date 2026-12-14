package com.smartqueue.backend.controller;

import com.smartqueue.backend.dto.LoginRequest;
import com.smartqueue.backend.dto.WalkInTokenRequest;
import com.smartqueue.backend.entity.Staff;
import com.smartqueue.backend.repository.StaffRepository;
import com.smartqueue.backend.security.SecurityUtils;
import com.smartqueue.backend.security.SmartQueuePrincipal;
import com.smartqueue.backend.service.ReceptionistService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/receptionist")
@CrossOrigin(origins = "http://localhost:5173")
public class ReceptionistController {

    private final ReceptionistService receptionistService;
    private final StaffRepository staffRepository;

    public ReceptionistController(
            ReceptionistService receptionistService,
            StaffRepository staffRepository) {
        this.receptionistService = receptionistService;
        this.staffRepository = staffRepository;
    }

    // Authorized Receptionist login (BCrypt + JWT)
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        try {
            return ResponseEntity.ok(
                    receptionistService.loginReceptionist(request.getEmail(), request.getPassword())
            );
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", ex.getMessage()));
        }
    }

    // Search registered citizens by name, email, or mobile
    @GetMapping("/citizens/search")
    public ResponseEntity<?> searchCitizens(@RequestParam(defaultValue = "") String query) {
        return ResponseEntity.ok(receptionistService.searchCitizens(query));
    }

    // Create Walk-in or Assisted Walk-in token using shared TokenService pipeline
    @PostMapping("/walk-in-tokens")
    public ResponseEntity<?> createWalkInToken(@Valid @RequestBody WalkInTokenRequest request) {
        enforceDepartmentScope(request.getDepartmentId());

        try {
            Map<String, Object> token = receptionistService.createWalkInToken(
                    request.getCitizenId(),
                    request.getFullName(),
                    request.getMobile(),
                    request.getEmail(),
                    request.getDepartmentId(),
                    request.getServiceId(),
                    request.getTokenType()
            );

            return ResponseEntity.ok(Map.of(
                    "message", "Token " + token.get("tokenNumber") + " generated successfully.",
                    "token", token
            ));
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

    // Get waiting tokens for the receptionist's assigned counter + department overview
    @GetMapping("/queue/counter/{counterId}")
    public ResponseEntity<?> getCounterQueue(@PathVariable Long counterId) {
        enforceCounterScope(counterId);
        try {
            return ResponseEntity.ok(receptionistService.getReceptionistQueue(counterId));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", ex.getMessage()));
        }
    }

    private void enforceDepartmentScope(Long requestedDepartmentId) {
        SmartQueuePrincipal principal = SecurityUtils.requirePrincipal();
        if (principal.hasRole("ADMIN")) {
            return;
        }
        Staff staff = requireActiveReceptionistStaff(principal);
        if (staff.getDepartment() == null || !staff.getDepartment().getId().equals(requestedDepartmentId)) {
            throw new AccessDeniedException(
                    "Access denied. Receptionists can only issue walk-in tokens for their assigned department.");
        }
    }

    private void enforceCounterScope(Long requestedCounterId) {
        SmartQueuePrincipal principal = SecurityUtils.requirePrincipal();
        if (principal.hasRole("ADMIN")) {
            return;
        }
        Staff staff = requireActiveReceptionistStaff(principal);
        if (staff.getCounter() == null || !staff.getCounter().getId().equals(requestedCounterId)) {
            throw new AccessDeniedException(
                    "Access denied. Receptionists can only view the queue for their assigned counter.");
        }
    }

    private Staff requireActiveReceptionistStaff(SmartQueuePrincipal principal) {
        if (!principal.hasRole("RECEPTIONIST") || principal.getStaffId() == null) {
            throw new AccessDeniedException("Only authorized receptionists can perform this action.");
        }
        Staff staff = staffRepository.findById(principal.getStaffId())
                .orElseThrow(() -> new AccessDeniedException("Receptionist profile not found."));
        if (!"Active".equalsIgnoreCase(staff.getStatus())) {
            throw new AccessDeniedException("Receptionist account is inactive.");
        }
        return staff;
    }
}
