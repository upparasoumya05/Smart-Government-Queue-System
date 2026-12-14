package com.smartqueue.backend.repository;

import com.smartqueue.backend.entity.Counter;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CounterRepository extends JpaRepository<Counter, Long> {

    List<Counter> findByDepartmentId(Long departmentId);

    boolean existsByCounterNumberAndDepartmentId(
        String counterNumber,
        Long departmentId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Counter c WHERE c.id = :id")
    Optional<Counter> findByIdForUpdate(@Param("id") Long id);

    long countByStatusIgnoreCase(String status);

    long countByDepartmentId(Long departmentId);
}
