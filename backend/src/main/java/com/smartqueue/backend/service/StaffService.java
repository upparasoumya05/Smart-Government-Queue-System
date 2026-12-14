package com.smartqueue.backend.service;

import com.smartqueue.backend.dto.StaffRequest;
import com.smartqueue.backend.entity.Counter;
import com.smartqueue.backend.entity.Department;
import com.smartqueue.backend.entity.Staff;
import com.smartqueue.backend.entity.User;
import com.smartqueue.backend.repository.CounterRepository;
import com.smartqueue.backend.repository.DepartmentRepository;
import com.smartqueue.backend.repository.StaffRepository;
import com.smartqueue.backend.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class StaffService {

    private final StaffRepository staffRepository;
    private final DepartmentRepository departmentRepository;
    private final CounterRepository counterRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public StaffService(
            StaffRepository staffRepository,
            DepartmentRepository departmentRepository,
            CounterRepository counterRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.staffRepository = staffRepository;
        this.departmentRepository = departmentRepository;
        this.counterRepository = counterRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<Staff> getAllStaff() {
        return staffRepository.findAll();
    }

    public Staff getStaffById(Long id) {
        return staffRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Staff not found with ID: " + id));
    }

    @Transactional
    public Staff addStaff(StaffRequest request, Long departmentId, Long counterId) {
        String employeeId = request.getEmployeeId().trim();
        String email = request.getEmail().trim().toLowerCase();

        if (staffRepository.existsByEmployeeId(employeeId)) {
            throw new IllegalArgumentException("Employee ID already exists");
        }

        if (staffRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already exists");
        }

        if (request.getPassword() != null && !request.getPassword().isBlank()
                && userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("A login account with this email already exists");
        }

        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new RuntimeException("Department not found"));

        Staff staff = new Staff();
        staff.setEmployeeId(employeeId);
        staff.setFullName(request.getFullName().trim());
        staff.setEmail(email);
        staff.setMobile(request.getMobile().trim());
        staff.setRole(request.getRole().trim());
        staff.setStatus(request.getStatus() != null ? request.getStatus() : "Active");
        staff.setDepartment(department);

        assignCounterIfPresent(staff, departmentId, counterId);
        Staff saved = staffRepository.save(staff);

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            User linkedUser = new User();
            linkedUser.setFullName(saved.getFullName());
            linkedUser.setEmail(saved.getEmail());
            linkedUser.setMobile(saved.getMobile());
            linkedUser.setPasswordHash(passwordEncoder.encode(request.getPassword()));
            linkedUser.setRole(saved.getRole());
            linkedUser.setStatus(saved.getStatus());
            linkedUser.setStaff(saved);
            userRepository.save(linkedUser);
        }

        return saved;
    }

    @Transactional
    public Staff updateStaff(Long id, StaffRequest request, Long departmentId, Long counterId) {
        Staff existingStaff = getStaffById(id);
        String employeeId = request.getEmployeeId().trim();
        String email = request.getEmail().trim().toLowerCase();

        if (staffRepository.existsByEmployeeId(employeeId)
                && !existingStaff.getEmployeeId().equalsIgnoreCase(employeeId)) {
            throw new IllegalArgumentException("Employee ID already exists");
        }

        if (staffRepository.existsByEmail(email)
                && !existingStaff.getEmail().equalsIgnoreCase(email)) {
            throw new IllegalArgumentException("Email already exists");
        }

        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new RuntimeException("Department not found"));

        existingStaff.setEmployeeId(employeeId);
        existingStaff.setFullName(request.getFullName().trim());
        existingStaff.setEmail(email);
        existingStaff.setMobile(request.getMobile().trim());
        existingStaff.setRole(request.getRole().trim());
        existingStaff.setStatus(request.getStatus() != null ? request.getStatus() : existingStaff.getStatus());
        existingStaff.setDepartment(department);

        assignCounterIfPresent(existingStaff, departmentId, counterId);
        Staff saved = staffRepository.save(existingStaff);

        syncLinkedUser(saved, request.getPassword());
        return saved;
    }

    @Transactional
    public Staff assignCounter(Long staffId, Long counterId) {
        Staff staff = getStaffById(staffId);
        Counter counter = counterRepository.findById(counterId)
                .orElseThrow(() -> new RuntimeException("Counter not found"));

        if (!counter.getDepartment().getId().equals(staff.getDepartment().getId())) {
            throw new IllegalArgumentException("Counter must belong to the staff department");
        }

        staff.setCounter(counter);
        return staffRepository.save(staff);
    }

    @Transactional
    public Staff removeCounterAssignment(Long staffId) {
        Staff staff = getStaffById(staffId);
        staff.setCounter(null);
        return staffRepository.save(staff);
    }

    @Transactional
    public Staff updateStaffStatus(Long id, String status) {
        Staff staff = getStaffById(id);

        if (!"Active".equals(status) && !"Inactive".equals(status)) {
            throw new IllegalArgumentException("Invalid staff status");
        }

        staff.setStatus(status);
        Staff saved = staffRepository.save(staff);

        userRepository.findByStaffId(saved.getId()).ifPresent(user -> {
            user.setStatus(status);
            userRepository.save(user);
        });

        return saved;
    }

    @Transactional
    public void deleteStaff(Long id) {
        Staff staff = getStaffById(id);
        userRepository.findByStaffId(staff.getId()).ifPresent(userRepository::delete);
        staffRepository.delete(staff);
    }

    public List<Staff> getStaffByDepartment(Long departmentId) {
        return staffRepository.findByDepartmentId(departmentId);
    }

    public List<Staff> getStaffByCounter(Long counterId) {
        return staffRepository.findByCounterId(counterId);
    }

    private void assignCounterIfPresent(Staff staff, Long departmentId, Long counterId) {
        if (counterId != null) {
            Counter counter = counterRepository.findById(counterId)
                    .orElseThrow(() -> new RuntimeException("Counter not found"));
            if (!counter.getDepartment().getId().equals(departmentId)) {
                throw new IllegalArgumentException("Counter must belong to the selected department");
            }
            staff.setCounter(counter);
        } else {
            staff.setCounter(null);
        }
    }

    private void syncLinkedUser(Staff staff, String newPassword) {
        Optional<User> linkedOpt = userRepository.findByStaffId(staff.getId());
        if (linkedOpt.isPresent()) {
            User linked = linkedOpt.get();
            linked.setFullName(staff.getFullName());
            linked.setEmail(staff.getEmail());
            linked.setMobile(staff.getMobile());
            linked.setRole(staff.getRole());
            linked.setStatus(staff.getStatus());
            if (newPassword != null && !newPassword.isBlank()) {
                linked.setPasswordHash(passwordEncoder.encode(newPassword));
            }
            userRepository.save(linked);
        } else if (newPassword != null && !newPassword.isBlank()) {
            if (userRepository.existsByEmail(staff.getEmail())) {
                throw new IllegalArgumentException("Email already belongs to an existing user login");
            }
            User linked = new User();
            linked.setFullName(staff.getFullName());
            linked.setEmail(staff.getEmail());
            linked.setMobile(staff.getMobile());
            linked.setPasswordHash(passwordEncoder.encode(newPassword));
            linked.setRole(staff.getRole());
            linked.setStatus(staff.getStatus());
            linked.setStaff(staff);
            userRepository.save(linked);
        }
    }
}
