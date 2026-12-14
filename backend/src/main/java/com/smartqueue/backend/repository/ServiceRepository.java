package com.smartqueue.backend.repository;

import com.smartqueue.backend.entity.Service;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ServiceRepository extends JpaRepository<Service, Long> {

    @Override
    @EntityGraph(attributePaths = "department")
    List<Service> findAll();

    @EntityGraph(attributePaths = "department")
    List<Service> findByDepartmentId(Long departmentId);

    boolean existsByNameIgnoreCaseAndDepartmentId(String name, Long departmentId);

    long countByDepartmentId(Long departmentId);

    long countByStatusIgnoreCase(String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Service s JOIN FETCH s.department WHERE s.id = :id")
    Optional<Service> findByIdForUpdate(@Param("id") Long id);
}
