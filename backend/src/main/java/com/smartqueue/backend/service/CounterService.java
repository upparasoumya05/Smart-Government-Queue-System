package com.smartqueue.backend.service;

import com.smartqueue.backend.entity.Counter;
import com.smartqueue.backend.entity.Department;
import com.smartqueue.backend.repository.CounterRepository;
import com.smartqueue.backend.repository.DepartmentRepository;
import com.smartqueue.backend.repository.StaffRepository;
import com.smartqueue.backend.repository.TokenRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class CounterService {

    private final CounterRepository counterRepository;
    private final DepartmentRepository departmentRepository;
    private final StaffRepository staffRepository;
    private final TokenRepository tokenRepository;

    public CounterService(
            CounterRepository counterRepository,
            DepartmentRepository departmentRepository,
            StaffRepository staffRepository,
            TokenRepository tokenRepository) {
        this.counterRepository = counterRepository;
        this.departmentRepository = departmentRepository;
        this.staffRepository = staffRepository;
        this.tokenRepository = tokenRepository;
    }

    public List<Counter> getAllCounters() {
        return counterRepository.findAll();
    }

    public List<Counter> getCountersByDepartment(Long departmentId) {
        return counterRepository.findByDepartmentId(departmentId);
    }

    public Counter addCounter(Counter counter, Long departmentId) {
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found"));

        validateCounterNumber(counter.getCounterNumber(), departmentId);

        counter.setDepartment(department);
        return counterRepository.save(counter);
    }

    public Counter updateCounter(
            Long id,
            Counter updatedCounter,
            Long departmentId) {
        Counter existingCounter = counterRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Counter not found"));

        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found"));

        if (!existingCounter.getCounterNumber().equals(updatedCounter.getCounterNumber())
                || !existingCounter.getDepartment().getId().equals(departmentId)) {
            validateCounterNumber(updatedCounter.getCounterNumber(), departmentId);
        }

        existingCounter.setCounterNumber(updatedCounter.getCounterNumber());
        existingCounter.setName(updatedCounter.getName());
        existingCounter.setLocation(updatedCounter.getLocation());
        existingCounter.setDescription(updatedCounter.getDescription());
        existingCounter.setStatus(updatedCounter.getStatus());
        existingCounter.setDepartment(department);

        return counterRepository.save(existingCounter);
    }

    public void deleteCounter(Long id) {
        if (!counterRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Counter not found");
        }
        if (staffRepository.countByCounterId(id) > 0 || tokenRepository.countByCounterId(id) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete counter while staff or tokens reference it. Unassign staff or deactivate the counter instead."
            );
        }
        counterRepository.deleteById(id);
    }

    private void validateCounterNumber(String counterNumber, Long departmentId) {
        if (counterNumber == null || counterNumber.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Counter number is required");
        }
        if (counterRepository.existsByCounterNumberAndDepartmentId(counterNumber, departmentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Counter number already exists in this department");
        }
    }
}
