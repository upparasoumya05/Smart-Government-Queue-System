
package com.smartqueue.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "counters",
    uniqueConstraints = {
        @UniqueConstraint(
            columnNames = {"counter_number", "department_id"}
        )
    }
)
public class Counter {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "counter_number", nullable = false)
    private String counterNumber;

    @Column(nullable = false)
    private String name;

    private String location;

    private String description;

    private String status = "Active";

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    public Counter() {
    }

    public Counter(String counterNumber, String name,
                   String location, String description,
                   Department department) {
        this.counterNumber = counterNumber;
        this.name = name;
        this.location = location;
        this.description = description;
        this.department = department;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCounterNumber() {
        return counterNumber;
    }

    public void setCounterNumber(String counterNumber) {
        this.counterNumber = counterNumber;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Department getDepartment() {
        return department;
    }

    public void setDepartment(Department department) {
        this.department = department;
    }
}
