package com.smartqueue.backend.service;

import com.smartqueue.backend.entity.Counter;
import com.smartqueue.backend.entity.Token;
import com.smartqueue.backend.repository.CounterRepository;
import com.smartqueue.backend.repository.TokenRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@Service
public class StaffQueueService {

    private static final List<String> ACTIVE_COUNTER_STATUSES = List.of("Called", "In Progress");

    private final TokenRepository tokenRepository;
    private final CounterRepository counterRepository;
    private final NotificationService notificationService;

    public StaffQueueService(
            TokenRepository tokenRepository,
            CounterRepository counterRepository,
            NotificationService notificationService) {
        this.tokenRepository = tokenRepository;
        this.counterRepository = counterRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCounterQueue(Long counterId) {
        Counter counter = counterRepository.findById(counterId)
                .orElseThrow(() -> new NoSuchElementException("Counter not found with ID: " + counterId));

        Long departmentId = counter.getDepartment().getId();

        List<Token> waitingTokens = tokenRepository.findEligibleWaitingTokensByDepartment(departmentId);
        List<Token> skippedTokens = tokenRepository.findByDepartmentIdAndStatusOrderByCreatedAtAscIdAsc(
                departmentId, "Skipped");
        List<Token> activeTokens = tokenRepository.findByCounterIdAndStatusInOrderByCalledAtDescIdDesc(
                counterId, ACTIVE_COUNTER_STATUSES);

        Token currentToken = activeTokens.isEmpty() ? null : activeTokens.get(0);
        long completedCount = tokenRepository.countByCounterIdAndStatus(counterId, "Completed");

        Map<String, Object> counterMap = new LinkedHashMap<>();
        counterMap.put("id", counter.getId());
        counterMap.put("counterNumber", counter.getCounterNumber());
        counterMap.put("name", counter.getName());
        counterMap.put("status", counter.getStatus());
        counterMap.put("departmentId", counter.getDepartment().getId());
        counterMap.put("departmentName", counter.getDepartment().getName());

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("waitingCount", waitingTokens.size());
        stats.put("inProgressCount", currentToken != null && "In Progress".equals(currentToken.getStatus()) ? 1 : 0);
        stats.put("calledCount", currentToken != null && "Called".equals(currentToken.getStatus()) ? 1 : 0);
        stats.put("completedCount", completedCount);
        stats.put("skippedCount", skippedTokens.size());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("counter", counterMap);
        response.put("currentToken", currentToken != null ? toTokenMap(currentToken) : null);
        response.put("waitingTokens", waitingTokens.stream().map(this::toTokenMap).toList());
        response.put("skippedTokens", skippedTokens.stream().map(this::toTokenMap).toList());
        response.put("stats", stats);

        return response;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCurrentToken(Long counterId) {
        if (!counterRepository.existsById(counterId)) {
            throw new NoSuchElementException("Counter not found with ID: " + counterId);
        }

        List<Token> activeTokens = tokenRepository.findByCounterIdAndStatusInOrderByCalledAtDescIdDesc(
                counterId, ACTIVE_COUNTER_STATUSES);

        return activeTokens.isEmpty() ? null : toTokenMap(activeTokens.get(0));
    }

    @Transactional
    public Map<String, Object> callNextToken(Long counterId) {
        Counter counter = counterRepository.findByIdForUpdate(counterId)
                .orElseThrow(() -> new NoSuchElementException("Counter not found with ID: " + counterId));

        validateCounterReadyForCall(counter);

        List<Token> candidates = tokenRepository.findEligibleWaitingTokensForUpdate(
                counter.getDepartment().getId(), PageRequest.of(0, 1));

        if (candidates.isEmpty()) {
            throw new IllegalStateException(
                    "No waiting tokens available for " + counter.getDepartment().getName());
        }

        Token nextToken = candidates.get(0);
        nextToken.setStatus("Called");
        nextToken.setCounter(counter);
        nextToken.setCalledAt(LocalDateTime.now());

        Token saved = tokenRepository.save(nextToken);
        notificationService.notifyTokenCalled(saved, counter);
        return toTokenMap(saved);
    }

    @Transactional
    public Map<String, Object> callSpecificToken(Long tokenId, Long counterId) {
        if (counterId == null) {
            throw new IllegalArgumentException("counterId is required to call a token");
        }

        Counter counter = counterRepository.findByIdForUpdate(counterId)
                .orElseThrow(() -> new NoSuchElementException("Counter not found with ID: " + counterId));

        validateCounterReadyForCall(counter);

        Token token = tokenRepository.findByIdForUpdate(tokenId)
                .orElseThrow(() -> new NoSuchElementException("Token not found with ID: " + tokenId));

        if (!token.getDepartment().getId().equals(counter.getDepartment().getId())) {
            throw new IllegalArgumentException(
                    "Token belongs to " + token.getDepartment().getName()
                            + " and cannot be called at " + counter.getName());
        }

        if (!"Waiting".equals(token.getStatus())) {
            throw new IllegalStateException(
                    "Token " + token.getTokenNumber() + " is already " + token.getStatus()
                            + " and cannot be called.");
        }

        if (token.getService().getStatus() != null && !"Active".equalsIgnoreCase(token.getService().getStatus())) {
            throw new IllegalStateException("Service for this token is currently inactive.");
        }

        token.setStatus("Called");
        token.setCounter(counter);
        token.setCalledAt(LocalDateTime.now());

        Token saved = tokenRepository.save(token);
        notificationService.notifyTokenCalled(saved, counter);
        return toTokenMap(saved);
    }

    @Transactional
    public Map<String, Object> startService(Long tokenId, Long counterId) {
        Token token = tokenRepository.findByIdForUpdate(tokenId)
                .orElseThrow(() -> new NoSuchElementException("Token not found with ID: " + tokenId));

        if (!"Called".equals(token.getStatus())) {
            throw new IllegalStateException(
                    "Only a Called token can be started. Current status: " + token.getStatus());
        }

        verifyTokenCounterOwnership(token, counterId);

        token.setStatus("In Progress");
        Token saved = tokenRepository.save(token);
        notificationService.notifyServiceStarted(saved);
        return toTokenMap(saved);
    }

    @Transactional
    public Map<String, Object> completeService(Long tokenId, Long counterId) {
        Token token = tokenRepository.findByIdForUpdate(tokenId)
                .orElseThrow(() -> new NoSuchElementException("Token not found with ID: " + tokenId));

        if (!"In Progress".equals(token.getStatus())) {
            throw new IllegalStateException(
                    "Only an In Progress token can be completed. Current status: " + token.getStatus());
        }

        verifyTokenCounterOwnership(token, counterId);

        token.setStatus("Completed");
        token.setCompletedAt(LocalDateTime.now());
        Token saved = tokenRepository.save(token);
        notificationService.notifyServiceCompleted(saved);
        return toTokenMap(saved);
    }

    @Transactional
    public Map<String, Object> skipToken(Long tokenId, Long counterId) {
        Token token = tokenRepository.findByIdForUpdate(tokenId)
                .orElseThrow(() -> new NoSuchElementException("Token not found with ID: " + tokenId));

        String status = token.getStatus();
        if (!"Waiting".equals(status) && !"Called".equals(status) && !"In Progress".equals(status)) {
            throw new IllegalStateException(
                    "Cannot skip token with status: " + status);
        }

        if (counterId != null) {
            if (token.getCounter() != null && !token.getCounter().getId().equals(counterId)) {
                throw new IllegalStateException("Token is currently assigned to another counter.");
            }
            if (token.getCounter() == null) {
                Counter counter = counterRepository.findByIdForUpdate(counterId)
                        .orElseThrow(() -> new NoSuchElementException("Counter not found with ID: " + counterId));
                if (!token.getDepartment().getId().equals(counter.getDepartment().getId())) {
                    throw new IllegalArgumentException("Counter belongs to a different department.");
                }
                token.setCounter(counter);
            }
        }

        token.setStatus("Skipped");
        Token saved = tokenRepository.save(token);
        notificationService.notifyTokenSkipped(saved);
        return toTokenMap(saved);
    }

    @Transactional
    public Map<String, Object> recallToken(Long tokenId, Long counterId) {
        Counter counter = null;
        if (counterId != null) {
            counter = counterRepository.findByIdForUpdate(counterId)
                    .orElseThrow(() -> new NoSuchElementException("Counter not found with ID: " + counterId));
        }

        Token token = tokenRepository.findByIdForUpdate(tokenId)
                .orElseThrow(() -> new NoSuchElementException("Token not found with ID: " + tokenId));

        String currentStatus = token.getStatus();

        if ("Called".equals(currentStatus)) {
            verifyTokenCounterOwnership(token, counterId);
            token.setCalledAt(LocalDateTime.now());
            Token saved = tokenRepository.save(token);
            notificationService.notifyTokenRecalled(saved, saved.getCounter());
            return toTokenMap(saved);
        }

        if ("Skipped".equals(currentStatus)) {
            Counter targetCounter = counter != null ? counter : token.getCounter();
            if (targetCounter == null) {
                throw new IllegalArgumentException("counterId is required to recall a skipped token");
            }
            if (targetCounter.getStatus() != null && !"Active".equalsIgnoreCase(targetCounter.getStatus())) {
                throw new IllegalStateException("Assigned counter is inactive.");
            }
            if (!token.getDepartment().getId().equals(targetCounter.getDepartment().getId())) {
                throw new IllegalArgumentException("Counter belongs to a different department.");
            }

            List<Token> activeOnCounter = tokenRepository.findByCounterIdAndStatusInOrderByCalledAtDescIdDesc(
                    targetCounter.getId(), ACTIVE_COUNTER_STATUSES);
            boolean hasDifferentActive = activeOnCounter.stream()
                    .anyMatch(active -> !active.getId().equals(token.getId()));
            if (hasDifferentActive) {
                throw new IllegalStateException(
                        "Counter already has an active token (" + activeOnCounter.get(0).getTokenNumber()
                                + "). Complete or skip it before recalling another token.");
            }

            token.setStatus("Called");
            token.setCounter(targetCounter);
            token.setCalledAt(LocalDateTime.now());
            Token saved = tokenRepository.save(token);
            notificationService.notifyTokenRecalled(saved, targetCounter);
            return toTokenMap(saved);
        }

        throw new IllegalStateException(
                "Only Called or Skipped tokens can be recalled. Current status: " + currentStatus);
    }

    private void validateCounterReadyForCall(Counter counter) {
        if (counter.getStatus() != null && !"Active".equalsIgnoreCase(counter.getStatus())) {
            throw new IllegalStateException("Counter " + counter.getName() + " is inactive.");
        }

        List<Token> activeOnCounter = tokenRepository.findByCounterIdAndStatusInOrderByCalledAtDescIdDesc(
                counter.getId(), ACTIVE_COUNTER_STATUSES);

        if (!activeOnCounter.isEmpty()) {
            Token current = activeOnCounter.get(0);
            throw new IllegalStateException(
                    "Counter already has an active token (" + current.getTokenNumber()
                            + " - " + current.getStatus()
                            + "). Complete or skip it before calling the next token.");
        }
    }

    private void verifyTokenCounterOwnership(Token token, Long counterId) {
        if (counterId != null && token.getCounter() != null && !token.getCounter().getId().equals(counterId)) {
            throw new IllegalStateException(
                    "Token " + token.getTokenNumber() + " is assigned to " + token.getCounter().getName());
        }
    }

    public Map<String, Object> toTokenMap(Token token) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", token.getId());
        map.put("tokenNumber", token.getTokenNumber());
        map.put("citizenId", token.getCitizen() != null ? token.getCitizen().getId() : null);
        map.put("citizenName", token.getCitizen() != null ? token.getCitizen().getFullName() : null);
        map.put("citizenMobile", token.getCitizen() != null ? token.getCitizen().getMobile() : null);
        map.put("citizenEmail", token.getCitizen() != null ? token.getCitizen().getEmail() : null);
        map.put("departmentId", token.getDepartment() != null ? token.getDepartment().getId() : null);
        map.put("departmentName", token.getDepartment() != null ? token.getDepartment().getName() : null);
        map.put("serviceId", token.getService() != null ? token.getService().getId() : null);
        map.put("serviceName", token.getService() != null ? token.getService().getName() : null);
        map.put("tokenType", token.getTokenType());
        map.put("status", token.getStatus());
        map.put("counterId", token.getCounter() != null ? token.getCounter().getId() : null);
        map.put("counterName", token.getCounter() != null ? token.getCounter().getName() : null);
        map.put("createdAt", token.getCreatedAt());
        map.put("calledAt", token.getCalledAt());
        map.put("completedAt", token.getCompletedAt());
        return map;
    }
}
