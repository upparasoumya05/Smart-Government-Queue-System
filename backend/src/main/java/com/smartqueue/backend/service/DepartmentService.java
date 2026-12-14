package com.smartqueue.backend.service;

import com.smartqueue.backend.entity.Department;
import com.smartqueue.backend.repository.CounterRepository;
import com.smartqueue.backend.repository.DepartmentRepository;
import com.smartqueue.backend.repository.ServiceRepository;
import com.smartqueue.backend.repository.StaffRepository;
import com.smartqueue.backend.repository.TokenRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final ServiceRepository serviceRepository;
    private final CounterRepository counterRepository;
    private final StaffRepository staffRepository;
    private final TokenRepository tokenRepository;

    public DepartmentService(
            DepartmentRepository departmentRepository,
            ServiceRepository serviceRepository,
            CounterRepository counterRepository,
            StaffRepository staffRepository,
            TokenRepository tokenRepository) {
        this.departmentRepository = departmentRepository;
        this.serviceRepository = serviceRepository;
        this.counterRepository = counterRepository;
        this.staffRepository = staffRepository;
        this.tokenRepository = tokenRepository;
    }

    public List<Department> getAllDepartments() {
        return departmentRepository.findAll();
    }

    public Department addDepartment(Department department) {
        return departmentRepository.save(department);
    }

    public Department updateDepartment(Long id, Department updatedDepartment) {
        Department existing = departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Department not found"
                ));

        existing.setName(updatedDepartment.getName());
        existing.setCode(updatedDepartment.getCode());
        existing.setDescription(updatedDepartment.getDescription());
        existing.setStatus(updatedDepartment.getStatus());

        return departmentRepository.save(existing);
    }

    public void deleteDepartment(Long id) {
        Department existing = departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Department not found"
                ));

        if (serviceRepository.countByDepartmentId(id) > 0
                || counterRepository.countByDepartmentId(id) > 0
                || staffRepository.countByDepartmentId(id) > 0
                || tokenRepository.countByDepartmentId(id) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete department while services, counters, staff, or tokens depend on it."
            );
        }

        departmentRepository.delete(existing);
    }
}
