package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.GuidelineResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.LabelResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.LabelSchemaResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.CompleteProjectSetupRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.CompleteProjectSetupResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.CreateProjectRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.ProjectResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.BadRequestException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProjectWizardService {

    private final ProjectService projectService;
    private final DatasetService datasetService;
    private final LabelSchemaService labelSchemaService;
    private final LabelService labelService;
    private final LabelingGuidelineService guidelineService;

    @Transactional
    public CompleteProjectSetupResponse setupCompleteProject(CompleteProjectSetupRequest request) {
        CreateProjectRequest projectRequest = resolveProjectRequest(request);

        // Add members to project request (from wizard or legacy field)
        if (request.getMembers() != null && !request.getMembers().isEmpty()) {
            projectRequest.setMembers(request.getMembers());
        }

        log.info("Starting complete project setup: {}", projectRequest.getName());

        // Step 1: Create project
        ProjectResponse project = projectService.createProject(projectRequest);
        log.info("Created project with id: {} with {} members", project.getId(),
                project.getMembers() != null ? project.getMembers().size() : 0);

        // Step 2: Create label schema (if provided)
        LabelSchemaResponse labelSchema = null;
        if (request.getLabelSchema() != null) {
            labelSchema = labelSchemaService.createLabelSchema(project.getId(), request.getLabelSchema());
            log.info("Created label schema with id: {}", labelSchema.getId());
        }

        // Step 3: Create labels (if provided)
        List<LabelResponse> labels = new ArrayList<>();
        if (request.getLabels() != null && labelSchema != null) {
            for (var labelRequest : request.getLabels()) {
                if (labelRequest == null || !hasText(labelRequest.getLabelName())) {
                    continue;
                }
                LabelResponse label = labelService.createLabel(labelSchema.getId(), labelRequest);
                labels.add(label);
            }
            log.info("Created {} labels", labels.size());
        }

        // Step 4: Link existing datasets selected in wizard (attach-only flow)
        List<DatasetResponse> datasets = attachSelectedDatasets(project.getId(), request.getSelectedDatasetIds(),
                request.getProjectPayload().getEndDate());
        log.info("Processed {} dataset(s) for project {}", datasets.size(), project.getId());

        // Step 5: Create guidelines (if provided)
        List<GuidelineResponse> guidelines = new ArrayList<>();
        if (request.getGuidelines() != null) {
            for (var guidelineRequest : request.getGuidelines()) {
                if (guidelineRequest == null || !hasText(guidelineRequest.getTitle())) {
                    continue;
                }
                GuidelineResponse guideline = guidelineService.createGuideline(project.getId(), guidelineRequest);
                guidelines.add(guideline);
            }
            log.info("Created {} guidelines", guidelines.size());
        }

        // Step 6: Auto-create tasks if project is ACTIVE and has members + datasets
        if (projectRequest.getStatus() == com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus.ACTIVE
                && !datasets.isEmpty()
                && projectRequest.getMembers() != null && !projectRequest.getMembers().isEmpty()) {
            log.info("Project is ACTIVE with {} datasets and {} members. Auto-creating tasks...",
                    datasets.size(), projectRequest.getMembers().size());
            projectService.autoCreateTasksForProject(project.getId());
            log.info("Auto-created tasks for wizard project: {}", project.getId());
        } else {
            log.info("Skipping task creation. Status: {}, Datasets: {}, Members: {}",
                    projectRequest.getStatus(),
                    datasets.size(),
                    projectRequest.getMembers() != null ? projectRequest.getMembers().size() : 0);
        }

        CompleteProjectSetupResponse response = new CompleteProjectSetupResponse();
        response.setProject(project);
        response.setDatasets(datasets);
        response.setLabelSchema(labelSchema);
        response.setLabels(labels);
        response.setGuidelines(guidelines);
        response.setMessage("Project setup completed successfully");

        log.info("Complete project setup finished for project: {}", project.getId());
        return response;
    }

    private CreateProjectRequest resolveProjectRequest(CompleteProjectSetupRequest request) {
        if (request.getProjectPayload() != null) {
            return request.getProjectPayload();
        }

        if (!hasText(request.getName())) {
            throw new BadRequestException("Project name is required");
        }
        if (request.getStatus() == null) {
            throw new BadRequestException("Project status is required");
        }

        CreateProjectRequest legacyProject = new CreateProjectRequest();
        legacyProject.setName(request.getName());
        legacyProject.setDescription(request.getDescription());
        legacyProject.setStatus(request.getStatus());
        return legacyProject;
    }

    private List<DatasetResponse> attachSelectedDatasets(Long projectId, List<Long> selectedDatasetIds,
            LocalDateTime endDate) {
        if (selectedDatasetIds == null || selectedDatasetIds.isEmpty()) {
            throw new BadRequestException("At least one selected dataset is required.");
        }

        Set<Long> uniqueIds = new LinkedHashSet<>();
        for (Long datasetId : selectedDatasetIds) {
            if (datasetId != null) {
                uniqueIds.add(datasetId);
            }
        }

        if (uniqueIds.isEmpty()) {
            throw new BadRequestException("At least one valid selected dataset is required.");
        }

        List<DatasetResponse> datasets = new ArrayList<>();
        for (Long datasetId : uniqueIds) {
            datasetService.linkDatasetToProject(projectId, datasetId, endDate);
            datasets.add(datasetService.getDatasetById(datasetId));
        }

        return datasets;
    }

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }
}
