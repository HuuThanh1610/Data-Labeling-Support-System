package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class ProjectActivationScheduler {

    private final ProjectRepository projectRepository;
    private final ProjectService projectService;
    private final NotificationService notificationService;

    @Scheduled(fixedDelayString = "${project.activation.check-interval-ms:10000}")
    @Transactional
    public void activateDraftProjectsByStartDate() {
        LocalDateTime now = LocalDateTime.now();
        List<Project> projectsToActivate = projectRepository
                .findByStatusAndStartDateLessThanEqualAndIsDeletedFalse(ProjectStatus.DRAFT, now);

        if (projectsToActivate.isEmpty()) {
            return;
        }

        for (Project project : projectsToActivate) {
            Long projectId = project.getId();
            project.setStatus(ProjectStatus.ACTIVE);
            projectRepository.save(project);

            // Notify UI: project is now ACTIVE
            notificationService.notifyProjectStatusChanged(projectId, "DRAFT", "ACTIVE");

            projectService.autoCreateTasksForProject(projectId);
            log.info("Auto-activated project {} and created tasks", projectId);

            // Notify UI: tasks have been auto-created
            notificationService.notifyTasksAutoCreated(projectId, 0);
        }
    }
}
