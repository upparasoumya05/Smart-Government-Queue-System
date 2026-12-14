package com.smartqueue.backend.controller;

import com.smartqueue.backend.dto.StaffRequest;
import com.smartqueue.backend.entity.Staff;
import com.smartqueue.backend.service.StaffService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/staff")
@CrossOrigin(origins = "http://localhost:5173")
public class StaffController {

    private final StaffService staffService;

    public StaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    @GetMapping
    public List<Staff> getAllStaff() {
        return staffService.getAllStaff();
    }

    @GetMapping("/{id}")
    public Staff getStaffById(@PathVariable Long id) {
        return staffService.getStaffById(id);
    }

    @PostMapping
    public Staff addStaff(
            @Valid @RequestBody StaffRequest staff,
            @RequestParam Long departmentId,
            @RequestParam(required = false) Long counterId) {
        return staffService.addStaff(staff, departmentId, counterId);
    }

    @PutMapping("/{id}")
    public Staff updateStaff(
            @PathVariable Long id,
            @Valid @RequestBody StaffRequest staff,
            @RequestParam Long departmentId,
            @RequestParam(required = false) Long counterId) {
        return staffService.updateStaff(id, staff, departmentId, counterId);
    }

    @DeleteMapping("/{id}")
    public String deleteStaff(@PathVariable Long id) {
        staffService.deleteStaff(id);
        return "Staff deleted successfully";
    }

    @PatchMapping("/{id}/status")
    public Staff updateStaffStatus(
            @PathVariable Long id,
            @RequestParam String status) {
        return staffService.updateStaffStatus(id, status);
    }

    @PatchMapping("/{id}/assign-counter/{counterId}")
    public Staff assignCounter(
            @PathVariable Long id,
            @PathVariable Long counterId) {
        return staffService.assignCounter(id, counterId);
    }

    @PatchMapping("/{id}/remove-counter")
    public Staff removeCounterAssignment(@PathVariable Long id) {
        return staffService.removeCounterAssignment(id);
    }

    @GetMapping("/department/{departmentId}")
    public List<Staff> getStaffByDepartment(@PathVariable Long departmentId) {
        return staffService.getStaffByDepartment(departmentId);
    }

    @GetMapping("/counter/{counterId}")
    public List<Staff> getStaffByCounter(@PathVariable Long counterId) {
        return staffService.getStaffByCounter(counterId);
    }
}
