package com.smartqueue.backend.service;

import com.smartqueue.backend.entity.Department;
import com.smartqueue.backend.repository.DepartmentRepository;
import com.smartqueue.backend.repository.ServiceRepository;
import com.smartqueue.backend.repository.TokenRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ServiceService {

    private final ServiceRepository serviceRepository;
    private final DepartmentRepository departmentRepository;
    private final TokenRepository tokenRepository;

    public ServiceService(
            ServiceRepository serviceRepository,
            DepartmentRepository departmentRepository,
            TokenRepository tokenRepository) {
        this.serviceRepository = serviceRepository;
        this.departmentRepository = departmentRepository;
        this.tokenRepository = tokenRepository;
    }

    public List<com.smartqueue.backend.entity.Service> getAllServices() {
        return serviceRepository.findAll();
    }

    public List<com.smartqueue.backend.entity.Service> getServicesByDepartment(Long departmentId) {
        if (!departmentRepository.existsById(departmentId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found");
        }
        return serviceRepository.findByDepartmentId(departmentId);
    }

    public com.smartqueue.backend.entity.Service addService(
            com.smartqueue.backend.entity.Service service,
            Long departmentId) {
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found"));

        if (service.getName() == null || service.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Service name is required");
        }
        String trimmedName = service.getName().trim();
        if (serviceRepository.existsByNameIgnoreCaseAndDepartmentId(trimmedName, departmentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Service already exists in this department");
        }

        service.setName(trimmedName);
        service.setDepartment(department);
        return serviceRepository.save(service);
    }

    public com.smartqueue.backend.entity.Service updateService(
            Long id,
            com.smartqueue.backend.entity.Service updatedService,
            Long departmentId) {
        com.smartqueue.backend.entity.Service existingService = serviceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found"));

        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found"));

        if (updatedService.getName() == null || updatedService.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Service name is required");
        }
        String trimmedName = updatedService.getName().trim();
        if (serviceRepository.existsByNameIgnoreCaseAndDepartmentId(trimmedName, departmentId)
                && (!existingService.getName().equalsIgnoreCase(trimmedName)
                        || !existingService.getDepartment().getId().equals(departmentId))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Service already exists in this department");
        }

        existingService.setName(trimmedName);
        existingService.setDescription(updatedService.getDescription());
        existingService.setStatus(updatedService.getStatus());
        existingService.setFee(updatedService.getFee());
        existingService.setDepartment(department);

        return serviceRepository.save(existingService);
    }

    public void deleteService(Long id) {
        if (!serviceRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found");
        }
        if (tokenRepository.countByServiceId(id) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete service while historical or active tokens reference it. Deactivate it instead."
            );
        }
        serviceRepository.deleteById(id);
    }
}
