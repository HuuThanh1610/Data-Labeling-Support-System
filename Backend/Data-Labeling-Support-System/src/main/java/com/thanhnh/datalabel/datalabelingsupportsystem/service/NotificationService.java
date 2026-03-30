package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import java.time.LocalDateTime;
import java.util.Map;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Central service for sending real-time WebSocket notifications to connected clients.
 *
 * Topic conventions:
 *   /topic/projects/{projectId}/status  — project status changed
 *   /topic/projects/{projectId}/tasks   — tasks auto-created for a project
 *   /topic/annotator-tasks/refresh      — annotator task pages should reload data
 *   /topic/review-tasks/refresh         — review task pages should reload data
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Notify all subscribers that a project's status changed (e.g. DRAFT → ACTIVE).
     *
     * @param projectId the affected project
     * @param oldStatus previous status string
     * @param newStatus new status string
     */
    public void notifyProjectStatusChanged(Long projectId, String oldStatus, String newStatus) {
        Map<String, Object> payload = Map.of(
                "type", "PROJECT_STATUS_CHANGED",
                "projectId", projectId,
                "oldStatus", oldStatus,
                "newStatus", newStatus,
                "timestamp", LocalDateTime.now().toString()
        );

        // Per-project topic: subscribers watching this specific project
        messagingTemplate.convertAndSend("/topic/projects/" + projectId + "/status", (Object) payload);

        // Global topic: subscribers monitoring all project updates (e.g. admin dashboard)
        messagingTemplate.convertAndSend("/topic/projects/updates", (Object) payload);

        log.debug("Sent PROJECT_STATUS_CHANGED event for project {}: {} → {}", projectId, oldStatus, newStatus);
    }

    /**
     * Notify all subscribers that tasks were automatically created for a project.
     *
     * @param projectId     the project for which tasks were created
     * @param tasksCreated  number of tasks created
     */
    public void notifyTasksAutoCreated(Long projectId, int tasksCreated) {
        Map<String, Object> payload = Map.of(
                "type", "TASKS_AUTO_CREATED",
                "projectId", projectId,
                "tasksCreated", tasksCreated,
                "reloadAnnotatorTasks", true,
                "reloadReviewTasks", true,
                "reason", "PROJECT_ACTIVATED",
                "timestamp", LocalDateTime.now().toString()
        );

        messagingTemplate.convertAndSend("/topic/projects/" + projectId + "/tasks", (Object) payload);
        messagingTemplate.convertAndSend("/topic/annotator-tasks/refresh", (Object) payload);
        messagingTemplate.convertAndSend("/topic/review-tasks/refresh", (Object) payload);
        messagingTemplate.convertAndSend("/topic/projects/updates", (Object) payload);

        log.debug("Sent TASKS_AUTO_CREATED event for project {}: {} tasks", projectId, tasksCreated);
    }

    /**
     * Notify task-related UIs that all tasks belonging to a project should be reloaded.
     * This is used when a project status change affects task visibility or task status.
     *
     * @param projectId the affected project id
     * @param reason the business reason, e.g. PROJECT_DELETED or PROJECT_ARCHIVED
     */
    public void notifyProjectTaskRefresh(Long projectId, String reason) {
        Map<String, Object> payload = Map.of(
                "type", "PROJECT_TASK_REFRESH_REQUIRED",
                "projectId", projectId,
                "reloadAnnotatorTasks", true,
                "reloadReviewTasks", true,
                "reason", reason,
                "timestamp", LocalDateTime.now().toString()
        );

        messagingTemplate.convertAndSend("/topic/projects/" + projectId + "/tasks", (Object) payload);
        messagingTemplate.convertAndSend("/topic/annotator-tasks/refresh", (Object) payload);
        messagingTemplate.convertAndSend("/topic/review-tasks/refresh", (Object) payload);
        messagingTemplate.convertAndSend("/topic/projects/updates", (Object) payload);

        log.debug("Sent PROJECT_TASK_REFRESH_REQUIRED event for project {} with reason {}", projectId, reason);
    }
}
