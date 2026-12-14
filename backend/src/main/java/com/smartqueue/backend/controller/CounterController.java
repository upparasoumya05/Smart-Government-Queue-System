
package com.smartqueue.backend.controller;

import com.smartqueue.backend.entity.Counter;
import com.smartqueue.backend.service.CounterService;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/counters")
public class CounterController {

    private final CounterService counterService;

    public CounterController(CounterService counterService) {
        this.counterService = counterService;
    }

    // Get all counters
    @GetMapping
    public List<Counter> getAllCounters() {
        return counterService.getAllCounters();
    }

    // Get counters by department
    @GetMapping("/department/{departmentId}")
    public List<Counter> getCountersByDepartment(
            @PathVariable Long departmentId) {
        return counterService.getCountersByDepartment(departmentId);
    }

    // Add counter
    @PostMapping
    public Counter addCounter(
            @RequestBody Counter counter,
            @RequestParam Long departmentId) {
        return counterService.addCounter(counter, departmentId);
    }

    // Update counter
    @PutMapping("/{id}")
    public Counter updateCounter(
            @PathVariable Long id,
            @RequestBody Counter counter,
            @RequestParam Long departmentId) {
        return counterService.updateCounter(id, counter, departmentId);
    }

    // Delete counter
    @DeleteMapping("/{id}")
    public String deleteCounter(@PathVariable Long id) {
        counterService.deleteCounter(id);
        return "Counter deleted successfully";
    }
}
