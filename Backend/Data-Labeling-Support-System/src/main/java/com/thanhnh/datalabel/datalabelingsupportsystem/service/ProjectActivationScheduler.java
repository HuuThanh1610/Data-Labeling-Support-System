package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class ProjectActivationScheduler {

    private final ProjectRepository projectRepository;
    private final ProjectService projectService;
    private final NotificationService notificationService;

    @Value("${app.timezone:Asia/Ho_Chi_Minh}")
    private String appTimeZone;

    @Scheduled(fixedDelayString = "${project.activation.check-interval-ms:10000}")
    public void activateDraftProjectsByStartDate() {
        LocalDateTime now = LocalDateTime.now(resolveZoneId());
        List<Project> projectsToActivate = projectRepository
                .findByStatusAndStartDateLessThanEqualAndIsDeletedFalse(ProjectStatus.DRAFT, now);

        if (projectsToActivate.isEmpty()) {
            return;
        }

        for (Project project : projectsToActivate) {
            Long projectId = project.getId();
            try {
                project.setStatus(ProjectStatus.ACTIVE);
                projectRepository.save(project);

                // Notify UI immediately when status changes.
                notificationService.notifyProjectStatusChanged(projectId, "DRAFT", "ACTIVE");

                try {
                    projectService.autoCreateTasksForProject(projectId);
                    log.info("Auto-activated project {} and created tasks", projectId);
                } catch (Exception taskEx) {
                    // Keep status transition even if task creation fails.
                    log.error("Project {} was activated but task auto-creation failed", projectId, taskEx);
                }
            } catch (Exception ex) {
                log.error("Failed to auto-activate project {}", projectId, ex);
            }
        }
    }

    private ZoneId resolveZoneId() {
        try {
            return ZoneId.of(appTimeZone);
        } catch (Exception ex) {
            log.warn("Invalid app.timezone '{}', fallback to system default", appTimeZone);
            return ZoneId.systemDefault();
        }
    }
}
