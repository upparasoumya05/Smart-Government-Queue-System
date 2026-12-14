package com.smartqueue.backend.service;

import com.smartqueue.backend.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminReportService {

    private final UserRepository userRepository;
    private final StaffRepository staffRepository;
    private final DepartmentRepository departmentRepository;
    private final ServiceRepository serviceRepository;
    private final CounterRepository counterRepository;
    private final TokenRepository tokenRepository;
    private final StaffQueueService staffQueueService;

    public AdminReportService(
            UserRepository userRepository,
            StaffRepository staffRepository,
            DepartmentRepository departmentRepository,
            ServiceRepository serviceRepository,
            CounterRepository counterRepository,
            TokenRepository tokenRepository,
            StaffQueueService staffQueueService) {
        this.userRepository = userRepository;
        this.staffRepository = staffRepository;
        this.departmentRepository = departmentRepository;
        this.serviceRepository = serviceRepository;
        this.counterRepository = counterRepository;
        this.tokenRepository = tokenRepository;
        this.staffQueueService = staffQueueService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDashboardSummary(
            Long departmentId,
            LocalDate startDate,
            LocalDate endDate) {
        DateRange range = resolveDateRange(startDate, endDate);

        long totalCitizens = userRepository.countByRoleIgnoreCase("Citizen");
        long totalStaff = staffRepository.count();
        long activeStaff = staffRepository.countByStatusIgnoreCase("Active");
        long totalDepartments = departmentRepository.count();
        long activeDepartments = departmentRepository.countByStatusIgnoreCase("Active");
        long totalServices = serviceRepository.count();
        long activeServices = serviceRepository.countByStatusIgnoreCase("Active");
        long totalCounters = counterRepository.count();
        long activeCounters = counterRepository.countByStatusIgnoreCase("Active");

        Map<String, Long> tokenCounts = computeTokenStatusCounts(departmentId, range.startAt(), range.endAt());

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalCitizens", totalCitizens);
        summary.put("totalStaff", totalStaff);
        summary.put("activeStaff", activeStaff);
        summary.put("totalDepartments", totalDepartments);
        summary.put("activeDepartments", activeDepartments);
        summary.put("totalServices", totalServices);
        summary.put("activeServices", activeServices);
        summary.put("totalCounters", totalCounters);
        summary.put("activeCounters", activeCounters);
        summary.putAll(tokenCounts);

        return summary;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getComprehensiveReports(
            Long departmentId,
            LocalDate startDate,
            LocalDate endDate,
            String status) {
        DateRange range = resolveDateRange(startDate, endDate);
        String normalizedStatus = (status != null && !status.isBlank() && !"All".equalsIgnoreCase(status.trim()))
                ? status.trim()
                : null;

        Map<String, Object> summary = getDashboardSummary(departmentId, startDate, endDate);
        List<Map<String, Object>> dailyReport = getDailyReport(departmentId, range);
        List<Map<String, Object>> monthlyReport = getMonthlyReport(departmentId, range);
        List<Map<String, Object>> departmentStats = getDepartmentStats(departmentId, range);
        List<Map<String, Object>> serviceStats = getServiceStats(departmentId, range);
        List<Map<String, Object>> counterPerformance = getCounterPerformance(departmentId, range);
        List<Map<String, Object>> staffStats = getStaffStats(departmentId, range);

        List<Map<String, Object>> waitingVsCompletedByDept = departmentStats.stream()
                .map(dept -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("departmentId", dept.get("departmentId"));
                    row.put("departmentName", dept.get("departmentName"));
                    row.put("waitingTokens", dept.get("waitingTokens"));
                    row.put("completedTokens", dept.get("completedTokens"));
                    row.put("totalTokens", dept.get("totalTokens"));
                    return row;
                })
                .toList();

        Map<String, Object> waitingVsCompletedOverall = new LinkedHashMap<>();
        waitingVsCompletedOverall.put("waitingTokens", summary.get("waitingTokens"));
        waitingVsCompletedOverall.put("completedTokens", summary.get("completedTokens"));
        waitingVsCompletedOverall.put("totalTokens", summary.get("totalTokens"));
        waitingVsCompletedOverall.put("completionRate", summary.get("completionRate"));

        List<Map<String, Object>> recentTokens = tokenRepository
                .findFilteredTokensForReport(
                        departmentId,
                        normalizedStatus,
                        range.startAt(),
                        range.endAt(),
                        PageRequest.of(0, 200)
                )
                .stream()
                .map(staffQueueService::toTokenMap)
                .toList();

        Map<String, Object> filters = new LinkedHashMap<>();
        filters.put("departmentId", departmentId);
        filters.put("startDate", startDate != null ? startDate.toString() : null);
        filters.put("endDate", endDate != null ? endDate.toString() : null);
        filters.put("status", normalizedStatus != null ? normalizedStatus : "All");

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("filters", filters);
        payload.put("summary", summary);
        payload.put("waitingVsCompleted", Map.of(
                "overall", waitingVsCompletedOverall,
                "byDepartment", waitingVsCompletedByDept
        ));
        payload.put("dailyReport", dailyReport);
        payload.put("monthlyReport", monthlyReport);
        payload.put("departmentStats", departmentStats);
        payload.put("serviceStats", serviceStats);
        payload.put("counterPerformance", counterPerformance);
        payload.put("staffStats", staffStats);
        payload.put("recentTokens", recentTokens);
        return payload;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getDailyReport(Long departmentId, LocalDate startDate, LocalDate endDate) {
        return getDailyReport(departmentId, resolveDateRange(startDate, endDate));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMonthlyReport(Long departmentId, LocalDate startDate, LocalDate endDate) {
        return getMonthlyReport(departmentId, resolveDateRange(startDate, endDate));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getDepartmentStats(Long departmentId, LocalDate startDate, LocalDate endDate) {
        return getDepartmentStats(departmentId, resolveDateRange(startDate, endDate));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getServiceStats(Long departmentId, LocalDate startDate, LocalDate endDate) {
        return getServiceStats(departmentId, resolveDateRange(startDate, endDate));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getCounterPerformance(Long departmentId, LocalDate startDate, LocalDate endDate) {
        return getCounterPerformance(departmentId, resolveDateRange(startDate, endDate));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getStaffStats(Long departmentId, LocalDate startDate, LocalDate endDate) {
        return getStaffStats(departmentId, resolveDateRange(startDate, endDate));
    }

    private List<Map<String, Object>> getDailyReport(Long departmentId, DateRange range) {
        return tokenRepository.aggregateDailyTokens(departmentId, range.startAt(), range.endAt())
                .stream()
                .map(row -> mapPeriodRow("date", row))
                .toList();
    }

    private List<Map<String, Object>> getMonthlyReport(Long departmentId, DateRange range) {
        return tokenRepository.aggregateMonthlyTokens(departmentId, range.startAt(), range.endAt())
                .stream()
                .map(row -> mapPeriodRow("month", row))
                .toList();
    }

    private List<Map<String, Object>> getDepartmentStats(Long departmentId, DateRange range) {
        return tokenRepository.aggregateDepartmentTokenStats(departmentId, range.startAt(), range.endAt())
                .stream()
                .map(row -> {
                    long total = toLong(row[4]);
                    long waiting = toLong(row[5]);
                    long called = toLong(row[6]);
                    long inProgress = toLong(row[7]);
                    long completed = toLong(row[8]);
                    long skipped = toLong(row[9]);
                    long cancelled = toLong(row[10]);

                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("departmentId", row[0]);
                    item.put("departmentName", row[1]);
                    item.put("departmentCode", row[2]);
                    item.put("status", row[3]);
                    item.put("totalTokens", total);
                    item.put("waitingTokens", waiting);
                    item.put("calledTokens", called);
                    item.put("inProgressTokens", inProgress);
                    item.put("completedTokens", completed);
                    item.put("skippedTokens", skipped);
                    item.put("cancelledTokens", cancelled);
                    item.put("skippedAndCancelledTokens", skipped + cancelled);
                    item.put("completionRate", calculateRate(completed, total));
                    return item;
                })
                .toList();
    }

    private List<Map<String, Object>> getServiceStats(Long departmentId, DateRange range) {
        return tokenRepository.aggregateServiceTokenStats(departmentId, range.startAt(), range.endAt())
                .stream()
                .map(row -> {
                    long total = toLong(row[5]);
                    long waiting = toLong(row[6]);
                    long called = toLong(row[7]);
                    long inProgress = toLong(row[8]);
                    long completed = toLong(row[9]);
                    long skippedCancelled = toLong(row[10]);

                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("serviceId", row[0]);
                    item.put("serviceName", row[1]);
                    item.put("status", row[2]);
                    item.put("departmentId", row[3]);
                    item.put("departmentName", row[4]);
                    item.put("totalTokens", total);
                    item.put("waitingTokens", waiting);
                    item.put("calledTokens", called);
                    item.put("inProgressTokens", inProgress);
                    item.put("completedTokens", completed);
                    item.put("skippedAndCancelledTokens", skippedCancelled);
                    item.put("completionRate", calculateRate(completed, total));
                    return item;
                })
                .toList();
    }

    private List<Map<String, Object>> getCounterPerformance(Long departmentId, DateRange range) {
        return tokenRepository.aggregateCounterPerformanceStats(departmentId, range.startAt(), range.endAt())
                .stream()
                .map(row -> {
                    long totalHandled = toLong(row[6]);
                    long called = toLong(row[7]);
                    long inProgress = toLong(row[8]);
                    long completed = toLong(row[9]);
                    long skipped = toLong(row[10]);

                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("counterId", row[0]);
                    item.put("counterNumber", row[1]);
                    item.put("counterName", row[2]);
                    item.put("status", row[3]);
                    item.put("departmentId", row[4]);
                    item.put("departmentName", row[5]);
                    item.put("totalHandled", totalHandled);
                    item.put("calledTokens", called);
                    item.put("inProgressTokens", inProgress);
                    item.put("completedTokens", completed);
                    item.put("skippedTokens", skipped);
                    item.put("completionRate", calculateRate(completed, totalHandled));
                    return item;
                })
                .toList();
    }

    private List<Map<String, Object>> getStaffStats(Long departmentId, DateRange range) {
        return staffRepository.aggregateStaffServiceStats(departmentId, range.startAt(), range.endAt())
                .stream()
                .map(row -> {
                    long completedServices = toLong(row[9]);
                    long inProgress = toLong(row[10]);
                    long called = toLong(row[11]);
                    long skipped = toLong(row[12]);
                    long totalHandled = toLong(row[13]);

                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("staffId", row[0]);
                    item.put("employeeId", row[1]);
                    item.put("fullName", row[2]);
                    item.put("role", row[3]);
                    item.put("status", row[4]);
                    item.put("departmentId", row[5]);
                    item.put("departmentName", row[6]);
                    item.put("counterId", row[7]);
                    item.put("counterName", row[8] != null ? row[8] : "Unassigned");
                    item.put("completedServices", completedServices);
                    item.put("inProgressTokens", inProgress);
                    item.put("calledTokens", called);
                    item.put("skippedTokens", skipped);
                    item.put("totalCounterTokens", totalHandled);
                    item.put("completionRate", calculateRate(completedServices, totalHandled));
                    return item;
                })
                .toList();
    }

    private Map<String, Long> computeTokenStatusCounts(
            Long departmentId,
            LocalDateTime startAt,
            LocalDateTime endAt) {
        long waiting = 0;
        long called = 0;
        long inProgress = 0;
        long completed = 0;
        long skipped = 0;
        long cancelled = 0;
        long total = 0;

        for (Object[] row : tokenRepository.countTokensGroupedByStatus(departmentId, startAt, endAt)) {
            String status = row[0] != null ? row[0].toString() : "";
            long count = toLong(row[1]);
            total += count;

            if ("Waiting".equalsIgnoreCase(status)) waiting += count;
            else if ("Called".equalsIgnoreCase(status)) called += count;
            else if ("In Progress".equalsIgnoreCase(status)) inProgress += count;
            else if ("Completed".equalsIgnoreCase(status)) completed += count;
            else if ("Skipped".equalsIgnoreCase(status)) skipped += count;
            else if ("Cancelled".equalsIgnoreCase(status)) cancelled += count;
        }

        Map<String, Long> map = new LinkedHashMap<>();
        map.put("totalTokens", total);
        map.put("waitingTokens", waiting);
        map.put("calledTokens", called);
        map.put("inProgressTokens", inProgress);
        map.put("completedTokens", completed);
        map.put("skippedTokens", skipped);
        map.put("cancelledTokens", cancelled);
        map.put("skippedAndCancelledTokens", skipped + cancelled);
        map.put("completionRate", Math.round(calculateRate(completed, total)));
        return map;
    }

    private Map<String, Object> mapPeriodRow(String keyName, Object[] row) {
        long total = toLong(row[1]);
        long waiting = toLong(row[2]);
        long called = toLong(row[3]);
        long inProgress = toLong(row[4]);
        long completed = toLong(row[5]);
        long skippedCancelled = toLong(row[6]);

        Map<String, Object> item = new LinkedHashMap<>();
        item.put(keyName, row[0] != null ? row[0].toString() : "");
        item.put("totalTokens", total);
        item.put("waitingTokens", waiting);
        item.put("calledTokens", called);
        item.put("inProgressTokens", inProgress);
        item.put("completedTokens", completed);
        item.put("skippedAndCancelledTokens", skippedCancelled);
        item.put("completionRate", calculateRate(completed, total));
        return item;
    }

    private DateRange resolveDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new IllegalArgumentException("Start date cannot be after end date.");
        }
        LocalDateTime startAt = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime endAt = endDate != null ? endDate.plusDays(1).atStartOfDay() : null;
        return new DateRange(startAt, endAt);
    }

    private long toLong(Object val) {
        return val instanceof Number ? ((Number) val).longValue() : 0L;
    }

    private double calculateRate(long numerator, long denominator) {
        if (denominator <= 0) return 0.0;
        return Math.round((numerator * 1000.0) / denominator) / 10.0;
    }

    private record DateRange(LocalDateTime startAt, LocalDateTime endAt) {
    }
}
