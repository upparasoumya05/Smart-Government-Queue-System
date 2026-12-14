
package com.smartqueue.backend.repository;

import com.smartqueue.backend.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DepartmentRepository extends JpaRepository<Department, Long> {

    long countByStatusIgnoreCase(String status);
}
