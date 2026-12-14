package com.smartqueue.backend.security;

public class SmartQueuePrincipal {

    private final Long userId;
    private final String email;
    private final String fullName;
    private final String role;
    private final Long staffId;
    private final Long departmentId;
    private final Long counterId;

    public SmartQueuePrincipal(
            Long userId,
            String email,
            String fullName,
            String role,
            Long staffId,
            Long departmentId,
            Long counterId) {
        this.userId = userId;
        this.email = email;
        this.fullName = fullName;
        this.role = role;
        this.staffId = staffId;
        this.departmentId = departmentId;
        this.counterId = counterId;
    }

    public Long getUserId() {
        return userId;
    }

    public String getEmail() {
        return email;
    }

    public String getFullName() {
        return fullName;
    }

    public String getRole() {
        return role;
    }

    public Long getStaffId() {
        return staffId;
    }

    public Long getDepartmentId() {
        return departmentId;
    }

    public Long getCounterId() {
        return counterId;
    }

    public boolean hasRole(String expectedRole) {
        return role != null && role.equalsIgnoreCase(expectedRole);
    }
}
