package com.smartqueue.backend.controller;

import com.smartqueue.backend.service.AdminReportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:5173")
public class AdminReportController {

    private final AdminReportService adminReportService;

    public AdminReportController(AdminReportService adminReportService) {
        this.adminReportService = adminReportService;
    }

    @GetMapping("/dashboard/summary")
    public ResponseEntity<?> getDashboardSummary(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return handle(() -> ResponseEntity.ok(
                adminReportService.getDashboardSummary(departmentId, startDate, endDate)
        ));
    }

    @GetMapping("/reports")
    public ResponseEntity<?> getComprehensiveReports(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String status) {
        return handle(() -> ResponseEntity.ok(
                adminReportService.getComprehensiveReports(departmentId, startDate, endDate, status)
        ));
    }

    @GetMapping("/reports/daily")
    public ResponseEntity<?> getDailyReport(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return handle(() -> ResponseEntity.ok(
                adminReportService.getDailyReport(departmentId, startDate, endDate)
        ));
    }

    @GetMapping("/reports/monthly")
    public ResponseEntity<?> getMonthlyReport(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return handle(() -> ResponseEntity.ok(
                adminReportService.getMonthlyReport(departmentId, startDate, endDate)
        ));
    }

    @GetMapping("/reports/departments")
    public ResponseEntity<?> getDepartmentReport(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return handle(() -> ResponseEntity.ok(
                adminReportService.getDepartmentStats(departmentId, startDate, endDate)
        ));
    }

    @GetMapping("/reports/services")
    public ResponseEntity<?> getServiceReport(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return handle(() -> ResponseEntity.ok(
                adminReportService.getServiceStats(departmentId, startDate, endDate)
        ));
    }

    @GetMapping("/reports/counters")
    public ResponseEntity<?> getCounterPerformance(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return handle(() -> ResponseEntity.ok(
                adminReportService.getCounterPerformance(departmentId, startDate, endDate)
        ));
    }

    @GetMapping("/reports/staff")
    public ResponseEntity<?> getStaffReport(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return handle(() -> ResponseEntity.ok(
                adminReportService.getStaffStats(departmentId, startDate, endDate)
        ));
    }

    @FunctionalInterface
    private interface Action {
        ResponseEntity<?> execute();
    }

    private ResponseEntity<?> handle(Action action) {
        try {
            return action.execute();
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", ex.getMessage()));
        } catch (RuntimeException ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", ex.getMessage() != null ? ex.getMessage() : "Failed to load admin report"));
        }
    }
}
