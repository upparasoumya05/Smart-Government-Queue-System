
package com.smartqueue.backend.repository;

import com.smartqueue.backend.entity.Staff;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface StaffRepository extends JpaRepository<Staff, Long> {

    Optional<Staff> findByEmployeeId(String employeeId);

    Optional<Staff> findByEmail(String email);

    boolean existsByEmployeeId(String employeeId);

    boolean existsByEmail(String email);

    List<Staff> findByDepartmentId(Long departmentId);

    List<Staff> findByCounterId(Long counterId);

    long countByStatusIgnoreCase(String status);

    long countByDepartmentId(Long departmentId);

    long countByCounterId(Long counterId);

    @Query("SELECT s.id, s.employeeId, s.fullName, s.role, s.status, d.id, d.name, c.id, c.name, " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Completed' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'In Progress' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Called' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Skipped' THEN 1L ELSE 0L END), 0L), " +
           "COUNT(t.id) " +
           "FROM Staff s " +
           "JOIN s.department d " +
           "LEFT JOIN s.counter c " +
           "LEFT JOIN Token t ON t.counter.id = c.id " +
           "AND (:departmentId IS NULL OR t.department.id = :departmentId) " +
           "AND (:startAt IS NULL OR t.createdAt >= :startAt) " +
           "AND (:endAt IS NULL OR t.createdAt < :endAt) " +
           "WHERE (:departmentId IS NULL OR d.id = :departmentId) " +
           "GROUP BY s.id, s.employeeId, s.fullName, s.role, s.status, d.id, d.name, c.id, c.name " +
           "ORDER BY COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Completed' THEN 1L ELSE 0L END), 0L) DESC, s.fullName ASC")
    List<Object[]> aggregateStaffServiceStats(
            @Param("departmentId") Long departmentId,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt
    );
}
