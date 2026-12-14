
package com.smartqueue.backend.controller;

import com.smartqueue.backend.entity.Service;
import com.smartqueue.backend.service.ServiceService;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/services")
public class ServiceController {

    private final ServiceService serviceService;

    public ServiceController(ServiceService serviceService) {
        this.serviceService = serviceService;
    }

    // Get all services
    @GetMapping
    public List<Service> getAllServices() {
        return serviceService.getAllServices();
    }

    // Get services by department
    @GetMapping("/department/{departmentId}")
    public List<Service> getServicesByDepartment(
            @PathVariable Long departmentId) {
        return serviceService.getServicesByDepartment(departmentId);
    }

    // Add service
    @PostMapping
    public Service addService(
            @RequestBody Service service,
            @RequestParam Long departmentId) {
        return serviceService.addService(service, departmentId);
    }

    // Update service
    @PutMapping("/{id}")
    public Service updateService(
            @PathVariable Long id,
            @RequestBody Service service,
            @RequestParam Long departmentId) {
        return serviceService.updateService(id, service, departmentId);
    }

    // Delete service
    @DeleteMapping("/{id}")
    public String deleteService(@PathVariable Long id) {
        serviceService.deleteService(id);
        return "Service deleted successfully";
    }
}
