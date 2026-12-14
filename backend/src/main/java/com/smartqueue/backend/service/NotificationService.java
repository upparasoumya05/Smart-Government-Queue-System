package com.smartqueue.backend.service;

import com.smartqueue.backend.entity.Counter;
import com.smartqueue.backend.entity.Notification;
import com.smartqueue.backend.entity.Token;
import com.smartqueue.backend.entity.User;
import com.smartqueue.backend.repository.NotificationRepository;
import com.smartqueue.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Notification createNotification(
            User citizen,
            Token token,
            String notificationType,
            String title,
            String message,
            String counterName) {
        if (citizen == null) {
            return null;
        }

        Notification notification = new Notification();
        notification.setCitizen(citizen);
        notification.setToken(token);
        notification.setNotificationType(notificationType);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setCounterName(counterName);
        notification.setRead(false);
        notification.setCreatedAt(LocalDateTime.now());

        return notificationRepository.save(notification);
    }

    @Transactional
    public void notifyTokenGenerated(Token token) {
        if (token == null || token.getCitizen() == null) {
            return;
        }

        String deptName = token.getDepartment() != null ? token.getDepartment().getName() : "Government Department";
        String svcName = token.getService() != null ? token.getService().getName() : "Service";
        String typeLabel = token.getTokenType() != null ? token.getTokenType() : "Queue";

        String title = "Token Generated Successfully";
        String message = String.format(
                "Your %s token %s has been generated for %s (%s). Please wait for your turn.",
                typeLabel,
                token.getTokenNumber(),
                svcName,
                deptName
        );

        createNotification(
                token.getCitizen(),
                token,
                "TOKEN_GENERATED",
                title,
                message,
                token.getCounter() != null ? token.getCounter().getName() : null
        );
    }

    @Transactional
    public void notifyTokenCalled(Token token, Counter counter) {
        if (token == null || token.getCitizen() == null) {
            return;
        }

        Counter resolvedCounter = counter != null ? counter : token.getCounter();
        String counterLabel = formatCounterLabel(resolvedCounter);
        String svcName = token.getService() != null ? token.getService().getName() : "Service";
        String deptName = token.getDepartment() != null ? token.getDepartment().getName() : "Department";

        String title = "Token Called — Proceed to " + counterLabel;
        String message = String.format(
                "Your token %s for %s (%s) has been called by staff. Please proceed to %s now.",
                token.getTokenNumber(),
                svcName,
                deptName,
                counterLabel
        );

        createNotification(
                token.getCitizen(),
                token,
                "TOKEN_CALLED",
                title,
                message,
                resolvedCounter != null ? resolvedCounter.getName() : null
        );
    }

    @Transactional
    public void notifyServiceStarted(Token token) {
        if (token == null || token.getCitizen() == null) {
            return;
        }

        Counter counter = token.getCounter();
        String counterLabel = formatCounterLabel(counter);
        String svcName = token.getService() != null ? token.getService().getName() : "Service";

        String title = "Service Started";
        String message = String.format(
                "Service has started for your token %s (%s) at %s.",
                token.getTokenNumber(),
                svcName,
                counterLabel
        );

        createNotification(
                token.getCitizen(),
                token,
                "SERVICE_STARTED",
                title,
                message,
                counter != null ? counter.getName() : null
        );
    }

    @Transactional
    public void notifyServiceCompleted(Token token) {
        if (token == null || token.getCitizen() == null) {
            return;
        }

        Counter counter = token.getCounter();
        String counterLabel = formatCounterLabel(counter);
        String svcName = token.getService() != null ? token.getService().getName() : "Service";

        String title = "Service Completed";
        String message = String.format(
                "Service for your token %s (%s) has been completed at %s. Thank you for using SmartQueue.",
                token.getTokenNumber(),
                svcName,
                counterLabel
        );

        createNotification(
                token.getCitizen(),
                token,
                "SERVICE_COMPLETED",
                title,
                message,
                counter != null ? counter.getName() : null
        );
    }

    @Transactional
    public void notifyTokenSkipped(Token token) {
        if (token == null || token.getCitizen() == null) {
            return;
        }

        Counter counter = token.getCounter();
        String counterLabel = counter != null ? formatCounterLabel(counter) : "the service counter";
        String svcName = token.getService() != null ? token.getService().getName() : "Service";

        String title = "Token Skipped";
        String message = String.format(
                "Your token %s (%s) was skipped at %s. Please contact the counter or wait for recall.",
                token.getTokenNumber(),
                svcName,
                counterLabel
        );

        createNotification(
                token.getCitizen(),
                token,
                "TOKEN_SKIPPED",
                title,
                message,
                counter != null ? counter.getName() : null
        );
    }

    @Transactional
    public void notifyTokenRecalled(Token token, Counter counter) {
        if (token == null || token.getCitizen() == null) {
            return;
        }

        Counter resolvedCounter = counter != null ? counter : token.getCounter();
        String counterLabel = formatCounterLabel(resolvedCounter);
        String svcName = token.getService() != null ? token.getService().getName() : "Service";

        String title = "Token Recalled — Proceed to " + counterLabel;
        String message = String.format(
                "Your token %s (%s) has been recalled by staff. Please proceed to %s immediately.",
                token.getTokenNumber(),
                svcName,
                counterLabel
        );

        createNotification(
                token.getCitizen(),
                token,
                "TOKEN_RECALLED",
                title,
                message,
                resolvedCounter != null ? resolvedCounter.getName() : null
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCitizenNotifications(Long citizenId, boolean unreadOnly) {
        if (!userRepository.existsById(citizenId)) {
            throw new NoSuchElementException("Citizen not found with ID: " + citizenId);
        }

        List<Notification> list = unreadOnly
                ? notificationRepository.findByCitizenIdAndReadFalseOrderByCreatedAtDescIdDesc(citizenId)
                : notificationRepository.findByCitizenIdOrderByCreatedAtDescIdDesc(citizenId);

        long unreadCount = notificationRepository.countByCitizenIdAndReadFalse(citizenId);
        List<Map<String, Object>> items = list.stream()
                .map(this::toNotificationMap)
                .toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("citizenId", citizenId);
        response.put("unreadCount", unreadCount);
        response.put("totalCount", items.size());
        response.put("notifications", items);
        return response;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getUnreadCount(Long citizenId) {
        if (!userRepository.existsById(citizenId)) {
            throw new NoSuchElementException("Citizen not found with ID: " + citizenId);
        }

        long unreadCount = notificationRepository.countByCitizenIdAndReadFalse(citizenId);
        return Map.of(
                "citizenId", citizenId,
                "unreadCount", unreadCount
        );
    }

    @Transactional
    public Map<String, Object> markAsRead(Long notificationId, Long citizenId) {
        Notification notification = (citizenId != null)
                ? notificationRepository.findByIdAndCitizenId(notificationId, citizenId)
                        .orElseThrow(() -> new NoSuchElementException(
                                "Notification not found for this citizen with ID: " + notificationId))
                : notificationRepository.findById(notificationId)
                        .orElseThrow(() -> new NoSuchElementException(
                                "Notification not found with ID: " + notificationId));

        if (!notification.isRead()) {
            notification.setRead(true);
            notification.setReadAt(LocalDateTime.now());
            notification = notificationRepository.save(notification);
        }

        Long resolvedCitizenId = notification.getCitizen().getId();
        long unreadCount = notificationRepository.countByCitizenIdAndReadFalse(resolvedCitizenId);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Notification marked as read.");
        response.put("notification", toNotificationMap(notification));
        response.put("unreadCount", unreadCount);
        return response;
    }

    @Transactional
    public Map<String, Object> markAllAsRead(Long citizenId) {
        if (!userRepository.existsById(citizenId)) {
            throw new NoSuchElementException("Citizen not found with ID: " + citizenId);
        }

        List<Notification> unreadList =
                notificationRepository.findByCitizenIdAndReadFalseOrderByCreatedAtDescIdDesc(citizenId);

        LocalDateTime now = LocalDateTime.now();
        for (Notification notification : unreadList) {
            notification.setRead(true);
            notification.setReadAt(now);
        }

        if (!unreadList.isEmpty()) {
            notificationRepository.saveAll(unreadList);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", unreadList.isEmpty()
                ? "All notifications are already read."
                : "Marked " + unreadList.size() + " notification(s) as read.");
        response.put("updatedCount", unreadList.size());
        response.put("unreadCount", 0L);
        return response;
    }

    public Map<String, Object> toNotificationMap(Notification notification) {
        Token token = notification.getToken();
        String counterName = notification.getCounterName();
        if (counterName == null && token != null && token.getCounter() != null) {
            counterName = token.getCounter().getName();
        }

        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", notification.getId());
        map.put("citizenId", notification.getCitizen() != null ? notification.getCitizen().getId() : null);
        map.put("tokenId", token != null ? token.getId() : null);
        map.put("tokenNumber", token != null ? token.getTokenNumber() : null);
        map.put("departmentName", token != null && token.getDepartment() != null ? token.getDepartment().getName() : null);
        map.put("serviceName", token != null && token.getService() != null ? token.getService().getName() : null);
        map.put("counterName", counterName);
        map.put("title", notification.getTitle());
        map.put("message", notification.getMessage());
        map.put("notificationType", notification.getNotificationType());
        map.put("isRead", notification.isRead());
        map.put("createdAt", notification.getCreatedAt());
        map.put("readAt", notification.getReadAt());
        return map;
    }

    private String formatCounterLabel(Counter counter) {
        if (counter == null) {
            return "Assigned Counter";
        }
        String name = counter.getName() != null ? counter.getName().trim() : "";
        String number = counter.getCounterNumber() != null ? counter.getCounterNumber().trim() : "";
        if (!name.isEmpty() && !number.isEmpty() && !name.equalsIgnoreCase(number)) {
            return name + " (" + number + ")";
        }
        return !name.isEmpty() ? name : (!number.isEmpty() ? number : "Assigned Counter");
    }
}
