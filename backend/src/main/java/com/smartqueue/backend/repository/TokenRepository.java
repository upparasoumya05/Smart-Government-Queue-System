package com.smartqueue.backend.repository;

import com.smartqueue.backend.entity.Token;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface TokenRepository extends JpaRepository<Token, Long> {

    // Get token history of a citizen
    List<Token> findByCitizenIdOrderByCreatedAtDesc(Long citizenId);

    // Check whether a token number already exists
    boolean existsByTokenNumber(String tokenNumber);

    // Search token using token number
    Optional<Token> findByTokenNumber(String tokenNumber);

    // Waiting tokens for a department with active services, oldest first
    @Query("SELECT t FROM Token t WHERE t.department.id = :departmentId AND t.status = 'Waiting' AND (t.service.status IS NULL OR t.service.status = 'Active') ORDER BY t.createdAt ASC, t.id ASC")
    List<Token> findEligibleWaitingTokensByDepartment(@Param("departmentId") Long departmentId);

    // Skipped tokens for a department, oldest first
    List<Token> findByDepartmentIdAndStatusOrderByCreatedAtAscIdAsc(Long departmentId, String status);

    // Active tokens assigned to a counter (Called / In Progress)
    List<Token> findByCounterIdAndStatusInOrderByCalledAtDescIdDesc(Long counterId, List<String> statuses);

    // Completed token count for a counter
    long countByCounterIdAndStatus(Long counterId, String status);

    // Dependency & fast indexed counts (replaces findAll().stream()...count())
    long countByDepartmentIdAndServiceIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            Long departmentId,
            Long serviceId,
            LocalDateTime startAt,
            LocalDateTime endAt
    );

    long countByCounterId(Long counterId);

    long countByDepartmentId(Long departmentId);

    long countByServiceId(Long serviceId);

    // Skipped token count for a department
    long countByDepartmentIdAndStatus(Long departmentId, String status);

    // Transaction-safe pessimistic write lock for picking the oldest eligible waiting token
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Token t WHERE t.department.id = :departmentId AND t.status = 'Waiting' AND (t.service.status IS NULL OR t.service.status = 'Active') ORDER BY t.createdAt ASC, t.id ASC")
    List<Token> findEligibleWaitingTokensForUpdate(@Param("departmentId") Long departmentId, Pageable pageable);

    // Transaction-safe pessimistic write lock on a single token
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Token t WHERE t.id = :id")
    Optional<Token> findByIdForUpdate(@Param("id") Long id);

    // Department tokens ordered most recent first (for receptionist queue overview)
    List<Token> findByDepartmentIdOrderByCreatedAtDescIdDesc(Long departmentId);

    // Prevent duplicate active walk-in tokens for the same citizen, department, and service
    boolean existsByCitizenIdAndDepartmentIdAndServiceIdAndStatusIn(
            Long citizenId,
            Long departmentId,
            Long serviceId,
            List<String> statuses
    );

    // Count tokens grouped by status in MySQL
    @Query("SELECT t.status, COUNT(t) FROM Token t " +
           "WHERE (:departmentId IS NULL OR t.department.id = :departmentId) " +
           "AND (:startAt IS NULL OR t.createdAt >= :startAt) " +
           "AND (:endAt IS NULL OR t.createdAt < :endAt) " +
           "GROUP BY t.status")
    List<Object[]> countTokensGroupedByStatus(
            @Param("departmentId") Long departmentId,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt
    );

    // Daily aggregated token report directly in MySQL
    @Query(value = "SELECT DATE_FORMAT(t.created_at, '%Y-%m-%d') AS report_date, " +
                   "COUNT(*) AS total_count, " +
                   "COALESCE(SUM(CASE WHEN t.status = 'Waiting' THEN 1 ELSE 0 END), 0) AS waiting_count, " +
                   "COALESCE(SUM(CASE WHEN t.status = 'Called' THEN 1 ELSE 0 END), 0) AS called_count, " +
                   "COALESCE(SUM(CASE WHEN t.status = 'In Progress' THEN 1 ELSE 0 END), 0) AS in_progress_count, " +
                   "COALESCE(SUM(CASE WHEN t.status = 'Completed' THEN 1 ELSE 0 END), 0) AS completed_count, " +
                   "COALESCE(SUM(CASE WHEN t.status IN ('Skipped', 'Cancelled') THEN 1 ELSE 0 END), 0) AS skipped_cancelled_count " +
                   "FROM tokens t " +
                   "WHERE (:departmentId IS NULL OR t.department_id = :departmentId) " +
                   "AND (:startAt IS NULL OR t.created_at >= :startAt) " +
                   "AND (:endAt IS NULL OR t.created_at < :endAt) " +
                   "GROUP BY report_date " +
                   "ORDER BY report_date ASC",
           nativeQuery = true)
    List<Object[]> aggregateDailyTokens(
            @Param("departmentId") Long departmentId,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt
    );

    // Monthly aggregated token report directly in MySQL
    @Query(value = "SELECT DATE_FORMAT(t.created_at, '%Y-%m') AS report_month, " +
                   "COUNT(*) AS total_count, " +
                   "COALESCE(SUM(CASE WHEN t.status = 'Waiting' THEN 1 ELSE 0 END), 0) AS waiting_count, " +
                   "COALESCE(SUM(CASE WHEN t.status = 'Called' THEN 1 ELSE 0 END), 0) AS called_count, " +
                   "COALESCE(SUM(CASE WHEN t.status = 'In Progress' THEN 1 ELSE 0 END), 0) AS in_progress_count, " +
                   "COALESCE(SUM(CASE WHEN t.status = 'Completed' THEN 1 ELSE 0 END), 0) AS completed_count, " +
                   "COALESCE(SUM(CASE WHEN t.status IN ('Skipped', 'Cancelled') THEN 1 ELSE 0 END), 0) AS skipped_cancelled_count " +
                   "FROM tokens t " +
                   "WHERE (:departmentId IS NULL OR t.department_id = :departmentId) " +
                   "AND (:startAt IS NULL OR t.created_at >= :startAt) " +
                   "AND (:endAt IS NULL OR t.created_at < :endAt) " +
                   "GROUP BY report_month " +
                   "ORDER BY report_month ASC",
           nativeQuery = true)
    List<Object[]> aggregateMonthlyTokens(
            @Param("departmentId") Long departmentId,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt
    );

    // Department-wise token statistics
    @Query("SELECT d.id, d.name, d.code, d.status, " +
           "COUNT(t.id), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Waiting' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Called' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'In Progress' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Completed' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Skipped' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Cancelled' THEN 1L ELSE 0L END), 0L) " +
           "FROM Department d " +
           "LEFT JOIN Token t ON t.department.id = d.id " +
           "AND (:startAt IS NULL OR t.createdAt >= :startAt) " +
           "AND (:endAt IS NULL OR t.createdAt < :endAt) " +
           "WHERE (:departmentId IS NULL OR d.id = :departmentId) " +
           "GROUP BY d.id, d.name, d.code, d.status " +
           "ORDER BY COUNT(t.id) DESC, d.name ASC")
    List<Object[]> aggregateDepartmentTokenStats(
            @Param("departmentId") Long departmentId,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt
    );

    // Service-wise token statistics
    @Query("SELECT s.id, s.name, s.status, d.id, d.name, " +
           "COUNT(t.id), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Waiting' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Called' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'In Progress' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Completed' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status IN ('Skipped', 'Cancelled') THEN 1L ELSE 0L END), 0L) " +
           "FROM Service s " +
           "JOIN s.department d " +
           "LEFT JOIN Token t ON t.service.id = s.id " +
           "AND (:startAt IS NULL OR t.createdAt >= :startAt) " +
           "AND (:endAt IS NULL OR t.createdAt < :endAt) " +
           "WHERE (:departmentId IS NULL OR d.id = :departmentId) " +
           "GROUP BY s.id, s.name, s.status, d.id, d.name " +
           "ORDER BY COUNT(t.id) DESC, s.name ASC")
    List<Object[]> aggregateServiceTokenStats(
            @Param("departmentId") Long departmentId,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt
    );

    // Counter-wise performance statistics
    @Query("SELECT c.id, c.counterNumber, c.name, c.status, d.id, d.name, " +
           "COUNT(t.id), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Called' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'In Progress' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Completed' THEN 1L ELSE 0L END), 0L), " +
           "COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Skipped' THEN 1L ELSE 0L END), 0L) " +
           "FROM Counter c " +
           "JOIN c.department d " +
           "LEFT JOIN Token t ON t.counter.id = c.id " +
           "AND (:startAt IS NULL OR t.createdAt >= :startAt) " +
           "AND (:endAt IS NULL OR t.createdAt < :endAt) " +
           "WHERE (:departmentId IS NULL OR d.id = :departmentId) " +
           "GROUP BY c.id, c.counterNumber, c.name, c.status, d.id, d.name " +
           "ORDER BY COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status = 'Completed' THEN 1L ELSE 0L END), 0L) DESC, COUNT(t.id) DESC, c.name ASC")
    List<Object[]> aggregateCounterPerformanceStats(
            @Param("departmentId") Long departmentId,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt
    );

    // Filtered token activity list capped with Pageable for reports table & CSV export
    @Query("SELECT t FROM Token t " +
           "WHERE (:departmentId IS NULL OR t.department.id = :departmentId) " +
           "AND (:status IS NULL OR LOWER(t.status) = LOWER(:status)) " +
           "AND (:startAt IS NULL OR t.createdAt >= :startAt) " +
           "AND (:endAt IS NULL OR t.createdAt < :endAt) " +
           "ORDER BY t.createdAt DESC, t.id DESC")
    List<Token> findFilteredTokensForReport(
            @Param("departmentId") Long departmentId,
            @Param("status") String status,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt,
            Pageable pageable
    );
}
